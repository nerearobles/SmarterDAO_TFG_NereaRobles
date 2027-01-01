const { before, after, test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { randomBytes, createHash } = require("node:crypto");
const bcrypt = require("bcrypt");
const express = require("express");
require("dotenv").config({
  path: path.join(__dirname, "../.env"),
  quiet: true,
});
const { PrismaClient } = require("@prisma/client");
const {
  seedDemo,
  addDemoMaster,
  validateData,
  data,
  DEMO_PASSWORD,
  MODELS,
} = require("../prisma/seed-demo.cjs");
const { loadCurrentModule } = require("./load-current-api.cjs");

const schema = `seed_demo_test_${randomBytes(8).toString("hex")}`;
const globalKey = "seedDemoIntegrationPrisma";
const now = new Date("2027-01-15T12:00:00.000Z");
let admin,
  db,
  server,
  baseURL,
  originalFingerprint,
  schemaCreated = false;

function projectTitle(key) {
  return data.projects.find((project) => project.key === key).title;
}

async function fingerprint(client) {
  const rows = await Promise.all(
    MODELS.map((model) => client[model].findMany({ orderBy: { id: "asc" } })),
  );
  return createHash("sha256").update(JSON.stringify(rows)).digest("hex");
}

async function totalCounts() {
  return Promise.all(MODELS.map((model) => db[model].count()));
}

function assertPrivateSchema() {
  assert.match(schema, /^seed_demo_test_[a-f0-9]{16}$/);
  assert.notEqual(
    new URL(process.env.DATABASE_URL).searchParams.get("schema"),
    schema,
  );
}

async function clearPrivateData() {
  assertPrivateSchema();
  await db.$transaction(async (tx) => {
    await tx.project.deleteMany();
    await tx.user.deleteMany();
  });
}

before(async () => {
  assert.ok(
    process.env.DATABASE_URL,
    "Configura DATABASE_URL para las pruebas de carga.",
  );
  assert.ok(
    process.env.JWT_SECRET,
    "Configura JWT_SECRET para las pruebas HTTP.",
  );
  admin = new PrismaClient();
  originalFingerprint = await fingerprint(admin);
  assertPrivateSchema();
  await admin.$executeRawUnsafe(`CREATE SCHEMA "${schema}"`);
  schemaCreated = true;
  const url = new URL(process.env.DATABASE_URL);
  url.searchParams.set("schema", schema);
  db = new PrismaClient({ datasources: { db: { url: url.toString() } } });
  const migration = spawnSync(
    process.execPath,
    [require.resolve("prisma/build/index.js"), "migrate", "deploy"],
    {
      cwd: path.resolve(__dirname, ".."),
      encoding: "utf8",
      env: { ...process.env, DATABASE_URL: url.toString() },
    },
  );
  assert.equal(migration.status, 0, migration.stderr || migration.stdout);
  globalThis[globalKey] = db;
  const app = express();
  app.use(express.json({ limit: "3mb" }));
  for (const [prefix, route] of [
    ["/auth", "auth"],
    ["/api/profile", "profile"],
    ["/api/master", "master"],
    ["/api/projects", "projects"],
  ]) {
    const module = await loadCurrentModule(`routes/${route}.js`, globalKey);
    app.use(prefix, module.default);
  }
  server = await new Promise((resolve) => {
    const instance = app.listen(0, "127.0.0.1", () => resolve(instance));
  });
  baseURL = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  try {
    if (server)
      await new Promise((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
    delete globalThis[globalKey];
    if (db) await db.$disconnect();
  } finally {
    if (admin) {
      try {
        if (schemaCreated) {
          assertPrivateSchema();
          await admin.$executeRawUnsafe(`DROP SCHEMA "${schema}" CASCADE`);
        }
        if (originalFingerprint)
          assert.equal(
            await fingerprint(admin),
            originalFingerprint,
            "Los registros de la base original deben permanecer intactos.",
          );
      } finally {
        await admin.$disconnect();
      }
    }
  }
});

test("el catálogo contiene solo identidades ficticias y referencias completas", () => {
  validateData(data);
  assert.equal(data.users.length, 10);
  assert.equal(data.projects.length, 10);
  assert.equal(
    data.projects.flatMap((project) => project.milestones).length,
    20,
  );
  for (const user of data.users) {
    assert.equal("id" in user, false);
    assert.equal("passwordHash" in user, false);
    assert.equal("avatarUrl" in user, false);
  }
  const invalid = structuredClone(data);
  invalid.projects[0].clientKey = "unknown";
  assert.throws(() => validateData(invalid), /usuario desconocido/);
});

test("la carga crea los escenarios y las diez cuentas acceden por la API real", async () => {
  const result = await seedDemo(db, { now });
  assert.equal(result.status, "created");
  assert.deepEqual(result.counts, {
    user: 10,
    project: 10,
    projectObjective: data.projects.flatMap((p) => p.objectives).length,
    projectConstraint: data.projects.flatMap((p) => p.constraints).length,
    milestone: 20,
    milestoneAssignment: 16,
    milestoneDelivery: 12,
    projectRating: 8,
  });
  const sessions = new Map();
  for (const user of data.users) {
    const response = await fetch(`${baseURL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: user.email,
        password: DEMO_PASSWORD,
        role: user.role === "master" ? undefined : user.role,
      }),
    });
    assert.equal(response.status, 200, user.email);
    const body = await response.json();
    sessions.set(user.key, { Authorization: `Bearer ${body.token}` });
    const endpoint = user.role === "master" ? "/api/master/session" : "/api/profile";
    const profile = await fetch(`${baseURL}${endpoint}`, {
      headers: sessions.get(user.key),
    });
    assert.equal(profile.status, 200);
    const profileBody = await profile.json();
    assert.equal(profileBody.profile.email, user.email);
    const stored = await db.user.findUnique({ where: { email: user.email } });
    assert.equal(
      await bcrypt.compare(DEMO_PASSWORD, stored.passwordHash),
      true,
    );
  }
  const projectsFor = async (key) => {
    const response = await fetch(`${baseURL}/api/projects`, {
      headers: sessions.get(key),
    });
    assert.equal(response.status, 200);
    return (await response.json()).projects;
  };
  const lucia = await projectsFor("lucia");
  assert.equal(lucia.length, 6);
  assert.equal((await projectsFor("marcos")).length, 2);
  assert.equal((await projectsFor("elena")).length, 2);
  const network = lucia.find((p) => p.title === projectTitle("brava-commerce"));
  const inventory = network.milestones.find((m) =>
    m.title.startsWith("Inventory API"),
  );
  assert.equal(inventory.status, "MilestoneCompleted");
  assert.deepEqual(
    inventory.deliveries.map((d) => d.status),
    ["Accepted", "ChangesRequested"],
  );
  assert.equal(inventory.payment.status, "SimulatedPaid");
  const pending = network.milestones.find((m) =>
    m.title.startsWith("Customer portal"),
  );
  assert.equal(pending.deliveries[0].status, "Submitted");
  const andrea = await projectsFor("andrea");
  const monitor = andrea.find(
    (p) => p.title === projectTitle("circularis-monitor"),
  );
  assert.equal(monitor.milestones.length, 1);
  assert.equal(
    monitor.milestones[0].title,
    "Reporting and operational handover",
  );
  const nuria = await projectsFor("nuria");
  assert.equal(
    nuria.find((p) => p.title === projectTitle("circularis-care")).milestones
      .length,
    1,
  );
});

test("el maestro ve la cartera completa sin acceder a los flujos de otros roles", async () => {
  const request = (path, token, options = {}) =>
    fetch(baseURL + path, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
    });
  const master = {
    name: "Master",
    email: "master@testing.example",
    role: "master",
    password: DEMO_PASSWORD,
  };
  const publicSignup = await request("/auth/register", null, {
    method: "POST",
    body: JSON.stringify(master),
  });
  assert.equal(publicSignup.status, 400);
  const account = await db.user.create({
    data: {
      name: master.name,
      role: master.role,
      email: master.email,
      passwordHash: await bcrypt.hash(master.password, 10),
    },
  });
  const login = async (email) => {
    const response = await request("/auth/login", null, {
      method: "POST",
      body: JSON.stringify({ email, password: DEMO_PASSWORD }),
    });
    assert.equal(response.status, 200);
    return (await response.json()).token;
  };
  try {
    assert.equal((await request("/api/master")).status, 401);
    for (const key of ["lucia", "andrea", "pablo"]) {
      const token = await login(
        data.users.find((user) => user.key === key).email,
      );
      for (const path of ["/api/master", "/api/master/session"])
        assert.equal((await request(path, token)).status, 403);
    }
    const token = await login("maestro@smarter.example");
    const before = await fingerprint(db);
    const session = await request("/api/master/session", token);
    assert.equal((await session.json()).profile.role, "master");
    for (const [path, method] of [
      ["/api/profile", "GET"],
      ["/api/profile", "PUT"],
      ["/api/projects", "GET"],
      ["/api/projects", "POST"],
      ["/api/projects/1", "GET"],
    ])
      assert.equal((await request(path, token, { method })).status, 403);
    const response = await request("/api/master", token);
    assert.equal(response.status, 200);
    const overview = await response.json();
    assert.equal(overview.projects.length, 10);
    assert.equal(overview.developers.length, 6);
    assert.equal(overview.developers.filter((d) => d.canConsult).length, 2);
    assert.ok(!JSON.stringify(overview).includes("passwordHash"));
    const milestones = overview.projects.flatMap((p) => p.milestones);
    assert.equal(milestones.length, 20);
    const payments = milestones.filter((m) => m.payment);
    assert.equal(payments.length, 16);
    assert.equal(
      payments.filter((m) => m.payment.status === "SimulatedPaid").length,
      9,
    );
    assert.ok(payments.every((m) => m.developer && m.payment.simulated));
    assert.equal(await fingerprint(db), before);
    const temporaryToken = await login(master.email);
    await db.user.update({
      where: { id: account.id },
      data: { role: "client" },
    });
    assert.equal((await request("/api/master", temporaryToken)).status, 401);
  } finally {
    await db.user.delete({ where: { id: account.id } });
  }
});

test("una segunda carga no duplica ni pisa cambios o cuentas añadidas", async () => {
  const project = await db.project.findFirst({
    where: { title: projectTitle("brava-assist") },
  });
  await db.project.update({
    where: { id: project.id },
    data: {
      summary: "Cambio conservado por la segunda carga",
      version: { increment: 1 },
    },
  });
  await db.user.create({
    data: {
      name: "Otra cuenta de prueba",
      email: "extra@seed-tests.example",
      role: "client",
      passwordHash: "test-only",
    },
  });
  const email = "maestro@smarter.example";
  await db.user.delete({ where: { email } });
  assert.equal((await addDemoMaster(db)).count, 1);
  const restored = await db.user.findUniqueOrThrow({ where: { email } });
  assert.equal(restored.role, "master");
  assert.ok(await bcrypt.compare(DEMO_PASSWORD, restored.passwordHash));
  const previous = await fingerprint(db);
  assert.equal((await addDemoMaster(db)).count, 0);
  assert.equal((await seedDemo(db, { now })).status, "already-loaded");
  assert.equal(await fingerprint(db), previous);
});

test("una base con otros datos se rechaza sin modificar sus registros", async () => {
  await clearPrivateData();
  await db.user.create({
    data: {
      name: "Cuenta previa",
      email: "previous@seed-tests.example",
      role: "client",
      passwordHash: "test-only",
    },
  });
  const previous = await fingerprint(db);
  await assert.rejects(seedDemo(db, { now }), {
    code: "DEMO_DATABASE_NOT_EMPTY",
  });
  assert.equal(await fingerprint(db), previous);
});

test("un fallo después de crear usuarios e hitos revierte toda la carga", async () => {
  await clearPrivateData();
  const failing = {
    $transaction: (work, options) =>
      db.$transaction(
        (tx) =>
          work({
            ...tx,
            milestoneDelivery: {
              ...tx.milestoneDelivery,
              create: async () => {
                throw new Error("FALLO_DE_PRUEBA_EN_ENTREGA");
              },
            },
          }),
        options,
      ),
  };
  await assert.rejects(
    seedDemo(failing, { now }),
    /FALLO_DE_PRUEBA_EN_ENTREGA/,
  );
  assert.deepEqual(
    await totalCounts(),
    MODELS.map(() => 0),
  );
});

test("las fechas permiten probar los planes en instalaciones posteriores", async () => {
  const later = new Date("2029-03-16T12:00:00.000Z");
  await seedDemo(db, { now: later });
  const pending = await db.milestone.findMany({
    where: { status: { not: "MilestoneCompleted" } },
  });
  assert.ok(
    pending.every((m) => m.dueDate >= new Date("2029-03-23T00:00:00.000Z")),
  );
  const completed = await db.milestone.findMany({
    where: { status: "MilestoneCompleted" },
  });
  assert.ok(completed.every((m) => m.dueDate < later));
});
