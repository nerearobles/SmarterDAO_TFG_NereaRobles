const path = require("node:path");
const bcrypt = require("bcrypt");
const data = require("./demo-data.json");

const DEMO_PASSWORD = "SmarterDemo!2026";
const DAY = 24 * 60 * 60 * 1000;
const MODELS = [
  "user",
  "project",
  "projectObjective",
  "projectConstraint",
  "milestone",
  "milestoneAssignment",
  "milestoneDelivery",
  "projectRating",
];

function validateData(fixture) {
  if (fixture.schemaVersion !== 1 || fixture.fictionalData !== true) {
    throw new Error(
      "El archivo no corresponde a la demostración de Smarter DAO.",
    );
  }
  const keys = new Set(fixture.users.map((user) => user.key));
  const emails = new Set(fixture.users.map((user) => user.email));
  if (
    keys.size !== fixture.users.length ||
    emails.size !== keys.size ||
    fixture.users.some((user) => !user.email.endsWith(".example"))
  ) {
    throw new Error(
      "Las identidades de demostración no son válidas o están duplicadas.",
    );
  }
  const projectKeys = new Set();
  const reference = new Date(`${fixture.snapshotDate}T00:00:00.000Z`);
  if (!Number.isFinite(reference.getTime()))
    throw new Error("Fecha de referencia inválida.");
  for (const project of fixture.projects) {
    if (projectKeys.has(project.key))
      throw new Error("Proyecto duplicado en la demostración.");
    projectKeys.add(project.key);
    const references = [
      project.clientKey,
      project.consultantKey,
      ...project.milestones.flatMap((m) => [
        m.developerKey,
        ...m.assignments.map((a) => a.developerKey),
      ]),
      ...project.ratings.flatMap((r) => [r.evaluatorKey, r.evaluateeKey]),
    ];
    if (references.some((key) => key !== null && !keys.has(key))) {
      throw new Error(
        "La demostración contiene una referencia a un usuario desconocido.",
      );
    }
  }
}

async function counts(db) {
  return Object.fromEntries(
    await Promise.all(
      MODELS.map(async (model) => [model, await db[model].count()]),
    ),
  );
}

async function alreadyLoaded(db) {
  const users = await db.user.findMany({
    where: { email: { in: data.users.map((user) => user.email) } },
    select: { id: true, email: true, role: true },
  });
  if (users.length !== data.users.length) return false;
  const identities = new Map(users.map((user) => [user.email, user]));
  if (data.users.some((user) => identities.get(user.email).role !== user.role))
    return false;
  const ids = new Map(
    data.users.map((user) => [user.key, identities.get(user.email).id]),
  );
  const projects = await db.project.findMany({
    where: { clientId: { in: [...ids.values()] } },
    select: { clientId: true, title: true },
  });
  return data.projects.every((project) =>
    projects.some(
      (existing) =>
        existing.clientId === ids.get(project.clientKey) &&
        existing.title === project.title,
    ),
  );
}

function datePolicy(now) {
  const today = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );
  const shift =
    today - new Date(`${data.snapshotDate}T00:00:00.000Z`).getTime();
  const pending = data.projects
    .flatMap((project) => project.milestones)
    .filter((milestone) => milestone.status !== "MilestoneCompleted");
  const earliest = Math.min(
    ...pending.map(
      (milestone) => new Date(milestone.dueDate).getTime() + shift,
    ),
  );
  // Keep the historical intervals, and leave at least a week to try pending work.
  return { shift, pendingShift: Math.max(0, today + 7 * DAY - earliest) };
}

function dates(record, fields, shift) {
  const result = { ...record };
  for (const field of fields) {
    if (result[field] != null)
      result[field] = new Date(new Date(result[field]).getTime() + shift);
  }
  return result;
}

async function insertDemo(db, now) {
  const { shift, pendingShift } = datePolicy(now);
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const ids = new Map();
  for (const { key, ...user } of data.users) {
    const created = await db.user.create({
      data: {
        ...dates(user, ["createdAt", "updatedAt"], shift),
        avatarUrl: null,
        passwordHash,
      },
    });
    ids.set(key, created.id);
  }

  for (const spec of data.projects) {
    const {
      key,
      clientKey,
      consultantKey,
      objectives,
      constraints,
      milestones,
      ratings,
      ...project
    } = spec;
    const created = await db.project.create({
      data: {
        ...dates(
          project,
          [
            "createdAt",
            "updatedAt",
            "deliveryDate",
            "submittedAt",
            "reviewedAt",
            "scopeSubmittedAt",
            "scopeReviewedAt",
          ],
          shift,
        ),
        clientId: ids.get(clientKey),
        consultantId: ids.get(consultantKey) ?? null,
        objectives: { create: objectives },
        constraints: { create: constraints },
      },
    });
    for (const {
      developerKey,
      assignments,
      deliveries,
      ...milestone
    } of milestones) {
      const record = dates(milestone, ["createdAt", "updatedAt"], shift);
      record.dueDate = new Date(
        new Date(milestone.dueDate).getTime() +
          shift +
          (milestone.status === "MilestoneCompleted" ? 0 : pendingShift),
      );
      const saved = await db.milestone.create({
        data: {
          ...record,
          projectId: created.id,
          developerId: ids.get(developerKey) ?? null,
        },
      });
      for (const { developerKey: assignedKey, ...assignment } of assignments) {
        await db.milestoneAssignment.create({
          data: {
            ...dates(assignment, ["assignedAt", "respondedAt"], shift),
            milestoneId: saved.id,
            developerId: ids.get(assignedKey),
          },
        });
      }
      for (const delivery of deliveries) {
        await db.milestoneDelivery.create({
          data: {
            ...dates(delivery, ["submittedAt", "reviewedAt"], shift),
            milestoneId: saved.id,
          },
        });
      }
    }
    for (const { evaluatorKey, evaluateeKey, ...rating } of ratings) {
      await db.projectRating.create({
        data: {
          ...dates(rating, ["createdAt", "updatedAt"], shift),
          projectId: created.id,
          evaluatorId: ids.get(evaluatorKey),
          evaluateeId: ids.get(evaluateeKey),
        },
      });
    }
  }
  return { status: "created", counts: await counts(db) };
}

async function seedDemo(db, { now = new Date() } = {}) {
  validateData(data);
  if (!Number.isFinite(now.getTime()))
    throw new Error("Fecha de carga inválida.");
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await db.$transaction(
        async (tx) => {
          const existing = await counts(tx);
          if (Object.values(existing).some((count) => count > 0)) {
            if (await alreadyLoaded(tx))
              return { status: "already-loaded", counts: existing };
            const error = new Error(
              "La base contiene otros datos. No se ha modificado nada. " +
                "Utiliza una base vacía y migrada para cargar la demostración.",
            );
            error.code = "DEMO_DATABASE_NOT_EMPTY";
            throw error;
          }
          return insertDemo(tx, now);
        },
        { isolationLevel: "Serializable", maxWait: 10000, timeout: 60000 },
      );
    } catch (error) {
      if (!["P2034", "P2002"].includes(error.code) || attempt === 2)
        throw error;
    }
  }
}

// Actualiza solo la demo portátil ya inicializada. Nunca cambia una cuenta existente.
async function addDemoMaster(db) {
  const { key, ...master } = data.users.find((user) => user.role === "master");
  return db.user.createMany({
    data: [{ ...master, passwordHash: await bcrypt.hash(DEMO_PASSWORD, 10) }],
    skipDuplicates: true,
  });
}

async function main() {
  require("dotenv").config({
    path: path.resolve(__dirname, "../.env"),
    quiet: true,
  });
  const { PrismaClient } = require("@prisma/client");
  const db = new PrismaClient();
  try {
    if (process.argv[2] === "--add-demo-master") {
      if (process.env.SMARTER_DEMO_LOCAL !== "1") {
        throw new Error("Esta actualización solo se aplica a la demostración portátil.");
      }
      const { count } = await addDemoMaster(db);
      console.log(count ? "Maestro de demostración añadido." : "Cuenta existente conservada.");
      return;
    }
    const result = await seedDemo(db);
    if (result.status === "already-loaded") {
      console.log(
        "La demostración ya está instalada. Se conservan sus datos y cambios.",
      );
    } else {
      console.log(`Demostración creada: ${result.counts.user} cuentas, ${result.counts.project} proyectos y ${result.counts.milestone} hitos.`);
      console.table(
        data.users.map((user) => ({
          nombre: user.name,
          correo: user.email,
          acceso: { client: "Client", dev: "Developer", master: "Maestro (/login)" }[user.role],
        })),
      );
      console.log(`Contraseña inicial de demostración: ${DEMO_PASSWORD}`);
      console.log("Las fechas pendientes se han adaptado al día de la carga.");
    }
  } finally {
    await db.$disconnect();
  }
}

module.exports = { seedDemo, addDemoMaster, validateData, data, DEMO_PASSWORD, MODELS };
if (require.main === module)
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
