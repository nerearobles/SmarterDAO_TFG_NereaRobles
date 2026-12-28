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
const tag = `delivery-check-${Date.now()}`;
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
            summary: "Delivery integration",
            status: "ProjectInProgress",
            milestones: {
              create: [
                {
                  title: "Frontend",
                  description: "Dashboard",
                  amount: "100.25",
                  dueDate: new Date("2099-11-10"),
                  position: 0,
                  developerId: a.id,
                  status: "MilestoneInProgress",
                },
                {
                  title: "Backend",
                  description: "API",
                  amount: "200.50",
                  dueDate: new Date("2099-11-15"),
                  position: 1,
                  developerId: b.id,
                  status: "MilestoneInProgress",
                },
              ],
            },
          },
        });
        const path = `/${created.id}`;
        await call(null, "GET", path, null, 401);
        let p = (await call(consultant, "GET", path)).project;
        const first = p.milestones[0].id,
          second = p.milestones[1].id;
        const submitPath = path + `/milestones/${first}/delivery`;
        const reviewPath = submitPath + "/review";
        await call(
          a,
          "POST",
          submitPath,
          { version: p.version, description: "Ready" },
          403,
        );
        await call(
          b,
          "POST",
          submitPath,
          { version: p.version, description: "Ready" },
          403,
        );
        await call(
          client,
          "POST",
          submitPath,
          { version: p.version, description: "Ready" },
          403,
        );
        await call(
          consultant,
          "POST",
          path + "/milestones/invalid/delivery",
          { version: p.version, description: "Ready" },
          400,
        );
        await call(
          consultant,
          "POST",
          path + "/milestones/2147483647/delivery",
          { version: p.version, description: "Ready" },
          404,
        );
        await call(
          consultant,
          "POST",
          submitPath,
          { version: p.version, description: " " },
          400,
        );
        await call(
          consultant,
          "POST",
          submitPath,
          { version: p.version, description: "Ready", url: "javascript:alert(1)" },
          400,
        );
        await call(
          consultant,
          "POST",
          submitPath,
          { version: p.version, description: "Ready" },
          400,
        );
        await call(
          consultant,
          "POST",
          submitPath,
          { version: p.version, description: "Ready", url: "  " },
          400,
        );
        p = (
          await call(consultant, "POST", submitPath, {
            version: p.version,
            description: "First frontend delivery",
            url: "https://example.com/demo",
          })
        ).project;
        assert.equal(p.milestones.length, 2);
        assert.equal(p.milestones[0].status, "WaitingClientAcceptSubmission");
        assert.equal(
          p.milestones[0].deliveries[0].description,
          "First frontend delivery",
        );
        await call(
          consultant,
          "POST",
          submitPath,
          { version: p.version, description: "Duplicate" },
          409,
        );
        p = (await call(client, "GET", path)).project;
        const firstDelivery = p.milestones[0].deliveries[0].id;
        await call(
          consultant,
          "POST",
          reviewPath,
          { version: p.version, deliveryId: firstDelivery, decision: "accept" },
          403,
        );
        await call(
          a,
          "POST",
          reviewPath,
          { version: p.version, deliveryId: firstDelivery, decision: "accept" },
          403,
        );
        await call(
          client,
          "POST",
          reviewPath,
          {
            version: p.version,
            deliveryId: firstDelivery,
            decision: "reject",
            reason: " ",
          },
          400,
        );
        await call(
          client,
          "POST",
          reviewPath,
          { version: p.version, deliveryId: firstDelivery + 1000, decision: "accept" },
          409,
        );
        p = (
          await call(client, "POST", reviewPath, {
            version: p.version,
            deliveryId: firstDelivery,
            decision: "reject",
            reason: "Correct the mobile layout",
          })
        ).project;
        assert.equal(p.status, "ProjectInProgress");
        assert.equal(p.milestones[0].status, "SubmissionRejectedByClient");
        assert.equal(
          p.milestones[0].deliveries[0].reviewReason,
          "Correct the mobile layout",
        );
        assert.ok(p.milestones[0].deliveries[0].reviewedAt);
        p = (
          await call(consultant, "POST", submitPath, {
            version: p.version,
            description: "Mobile layout fixed",
            url: "https://example.com/corrected",
          })
        ).project;
        assert.equal(p.milestones[0].deliveries.length, 2);
        assert.equal(p.milestones[0].deliveries[0].url, "https://example.com/corrected");
        assert.equal(p.milestones[0].deliveries[1].id, firstDelivery);
        const latest = p.milestones[0].deliveries[0].id;
        p = (
          await call(client, "POST", reviewPath, {
            version: p.version,
            deliveryId: latest,
            decision: "accept",
          })
        ).project;
        assert.equal(p.status, "ProjectInProgress");
        assert.equal(p.milestones[0].status, "MilestoneCompleted");
        await call(
          consultant,
          "POST",
          submitPath,
          { version: p.version, description: "Already completed" },
          409,
        );
        const secondPath = path + `/milestones/${second}/delivery`;
        p = (
          await call(consultant, "POST", secondPath, {
            version: p.version,
            description: "API ready",
            url: "https://example.com/api",
          })
        ).project;
        assert.equal(p.milestones.length, 2);
        const stale = p.version;
        p = (
          await call(consultant, "POST", path + "/team/assign", { version: p.version })
        ).project;
        assert.equal(p.status, "ProjectInProgress");
        const secondDelivery = p.milestones[1].deliveries[0].id;
        await call(
          client,
          "POST",
          secondPath + "/review",
          { version: stale, deliveryId: secondDelivery, decision: "accept" },
          409,
        );
        p = (
          await call(client, "POST", secondPath + "/review", {
            version: p.version,
            deliveryId: secondDelivery,
            decision: "accept",
          })
        ).project;
        assert.equal(p.status, "Completed");
        assert.ok(p.milestones.every((m) => m.status === "MilestoneCompleted"));
        assert.equal((await call(consultant, "GET", path)).project.status, "Completed");
        assert.equal((await call(a, "GET", "")).projects[0].status, "Completed");
        await call(
          client,
          "POST",
          secondPath + "/review",
          {
            version: p.version,
            deliveryId: secondDelivery,
            decision: "reject",
            reason: "Too late",
          },
          409,
        );
        assert.equal(
          await db.milestoneDelivery.count({
            where: { milestoneId: { in: [first, second] } },
          }),
          3,
        );
        console.log(
          "HTTP + PostgreSQL: entregas, enlaces, permisos, historial, correcciones/reenvío, versiones, aceptación parcial y finalización automática correctos.",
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
