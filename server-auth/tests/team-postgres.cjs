const assert = require("node:assert/strict");
const pathModule = require("node:path");
const { createRequire } = require("node:module");
const req = createRequire(pathModule.join(__dirname, "../package.json"));
req("dotenv").config({ path: pathModule.join(__dirname, "../.env"), quiet: true });
const { PrismaClient } = req("@prisma/client");
const prisma = new PrismaClient();
const express = req("express");
const jwt = req("jsonwebtoken");
const esbuild = require("esbuild");
const tag = `team-check-${Date.now()}`;
const rollback = new Error("TEST_SUCCESS_ROLLBACK");
const complete = {
  skills: "JavaScript",
  background: "Software development",
  developerRole: "Full-stack",
  languages: "en",
  availability: "Full-time",
};
let server;
(async () => {
  const bundle = await esbuild.build({
    entryPoints: [pathModule.join(__dirname, "../src/api/routes/projects.js")],
    bundle: true,
    write: false,
    platform: "node",
    format: "cjs",
    packages: "external",
    plugins: [
      {
        name: "isolated-database",
        setup(build) {
          build.onLoad({ filter: /[\\/]lib[\\/]prisma\.js$/ }, () => ({
            contents: "export default globalThis.assignmentIntegrationPrisma;",
            loader: "js",
          }));
        },
      },
    ],
  });
  try {
    await prisma.$transaction(
      async (db) => {
        const make = (name, role = "dev") =>
          db.user.create({
            data: {
              name,
              role,
              email: `${tag}-${name}@example.invalid`,
              passwordHash: "test-only",
            },
          });
        const client = await make("client", "client"),
          consultant = await make("consultant");
        const a = await make("a"),
          b = await make("b"),
          c = await make("c");
        const candidates = [a.id, b.id, c.id];
        const scoped = {
          ...db,
          user: {
            ...db.user,
            findMany: (args) =>
              db.user.findMany({
                ...args,
                where: { ...args.where, id: { in: candidates } },
              }),
          },
        };
        globalThis.assignmentIntegrationPrisma = {
          ...scoped,
          $transaction: (work) => work(scoped),
        };
        const module = { exports: {} };
        new Function("require", "module", "exports", bundle.outputFiles[0].text)(
          req,
          module,
          module.exports,
        );
        const app = express();
        app.use(express.json());
        app.use("/api/projects", module.exports.default);
        server = await new Promise((resolve) => {
          const s = app.listen(0, "127.0.0.1", () => resolve(s));
        });
        const base = `http://127.0.0.1:${server.address().port}/api/projects`;
        const call = async (user, method, path, body, expected = 200) => {
          const headers = { "Content-Type": "application/json" };
          if (user)
            headers.Authorization = `Bearer ${jwt.sign({ userId: user.id, role: user.role }, process.env.JWT_SECRET)}`;
          const res = await fetch(base + path, {
            method,
            headers,
            ...(body ? { body: JSON.stringify(body) } : {}),
          });
          const data = await res.json();
          assert.equal(res.status, expected, JSON.stringify(data));
          return data;
        };
        const created = await db.project.create({
          data: {
            clientId: client.id,
            consultantId: consultant.id,
            title: tag,
            summary: "Isolated integration",
            status: "ScopingInProgress",
          },
        });
        const path = `/${created.id}`;
        await call(null, "GET", path, null, 401);
        let p = (await call(consultant, "GET", path)).project;
        const item = (title) => ({
          title,
          description: "A deliverable",
          amount: "100.25",
          dueDate: "2099-11-10",
        });
        p = (
          await call(consultant, "PUT", path + "/scope", {
            version: p.version,
            milestones: [item("Frontend"), item("Backend")],
          })
        ).project;
        p = (
          await call(consultant, "POST", path + "/scope/submit", { version: p.version })
        ).project;
        p = (
          await call(client, "POST", path + "/scope/review", {
            version: p.version,
            decision: "reject",
            reason: "Include tests",
          })
        ).project;
        assert.equal(p.status, "ScopingInProgress");
        p = (
          await call(consultant, "POST", path + "/scope/submit", { version: p.version })
        ).project;
        await db.user.update({ where: { id: a.id }, data: complete });
        p = (
          await call(client, "POST", path + "/scope/review", {
            version: p.version,
            decision: "accept",
          })
        ).project;
        assert.ok(
          p.milestones.every(
            (m) =>
              m.developerId === a.id && m.status === "WaitingDeveloperAcceptAssignation",
          ),
        );
        const first = p.milestones[0].id,
          second = p.milestones[1].id;
        await call(client, "POST", path + "/team/assign", { version: p.version }, 403);
        await call(
          b,
          "POST",
          path + `/milestones/${first}/assignment`,
          { version: p.version, decision: "accept" },
          403,
        );
        await db.user.update({ where: { id: b.id }, data: complete });
        await call(a, "POST", path + `/milestones/${first}/assignment`, {
          version: p.version,
          decision: "reject",
          reason: "Unavailable",
        });
        p = (await call(consultant, "GET", path)).project;
        assert.equal(p.milestones[0].developerId, b.id);
        const own = (await call(a, "GET", path)).project;
        assert.deepEqual(
          own.milestones.map((m) => m.id),
          [second],
        );
        assert.ok(!("assignmentAttempts" in own.milestones[0]));
        assert.equal((await call(a, "GET", "")).projects[0].milestones.length, 1);
        await call(a, "POST", path + "/team/assign", { version: p.version }, 403);
        await call(
          a,
          "PUT",
          path + "/scope",
          { version: p.version, milestones: [] },
          403,
        );
        await call(a, "POST", path + `/milestones/${second}/assignment`, {
          version: p.version,
          decision: "accept",
        });
        p = (await call(consultant, "GET", path)).project;
        assert.equal(p.status, "WaitingForTeamAssignment");
        const rejected = await call(b, "POST", path + `/milestones/${first}/assignment`, {
          version: p.version,
          decision: "reject",
        });
        assert.equal(rejected.project, null);
        await call(b, "GET", path, null, 403);
        p = (await call(consultant, "GET", path)).project;
        assert.equal(p.milestones[0].developerId, null);
        assert.equal(p.milestones[1].status, "MilestoneInProgress");
        p = (
          await call(consultant, "POST", path + "/team/assign", { version: p.version })
        ).project;
        assert.equal(p.milestones[0].developerId, null);
        await db.user.update({ where: { id: c.id }, data: complete });
        p = (
          await call(consultant, "POST", path + "/team/assign", { version: p.version })
        ).project;
        assert.equal(p.milestones[0].developerId, c.id);
        await call(
          c,
          "POST",
          path + `/milestones/${first}/assignment`,
          { version: p.version - 1, decision: "accept" },
          409,
        );
        const accepted = await call(c, "POST", path + `/milestones/${first}/assignment`, {
          version: p.version,
          decision: "accept",
        });
        assert.equal(accepted.project.status, "ProjectInProgress");
        await call(
          c,
          "POST",
          path + `/milestones/${first}/assignment`,
          { version: p.version, decision: "accept" },
          409,
        );
        assert.equal(
          (await call(client, "GET", path)).project.status,
          "ProjectInProgress",
        );
        const attempts = await db.milestoneAssignment.findMany({
          where: { milestoneId: first },
        });
        assert.equal(attempts.filter((x) => x.status === "Rejected").length, 2);
        assert.equal(attempts.find((x) => x.developerId === a.id).reason, "Unavailable");
        assert.ok(attempts.every((x) => x.respondedAt));
        console.log(
          "HTTP + PostgreSQL: scope, asignación automática, permisos, vistas por usuario, aceptación parcial, rechazo/reasignación, agotamiento de candidatos, reintento y estado final correctos.",
        );
        throw rollback;
      },
      { timeout: 30000 },
    );
  } catch (err) {
    if (err !== rollback) throw err;
  }
  assert.equal(await prisma.user.count({ where: { email: { startsWith: tag } } }), 0);
  assert.equal(await prisma.project.count({ where: { title: tag } }), 0);
  console.log("Datos temporales revertidos correctamente.");
})()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (server) {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    }
    delete globalThis.assignmentIntegrationPrisma;
    await prisma.$disconnect();
  });
