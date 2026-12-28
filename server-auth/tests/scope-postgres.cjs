const path = require("node:path");
const assert = require("node:assert/strict");
require("dotenv").config({ path: path.join(__dirname, "../.env"), quiet: true });
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const tag = `scope-check-${Date.now()}`;
const rollback = new Error("ROLLBACK_SCOPE_TEST_SUCCESS");
const future = new Date(Date.now() + 86400000 * 30).toISOString().slice(0, 10);
const item = (extra = {}) => ({
  title: "Frontend",
  description: "React dashboard",
  amount: "100.25",
  dueDate: future,
  ...extra,
});
const rejects = (fn, code) => assert.rejects(fn, (e) => e.status === code);

(async () => {
  try {
    await prisma.$transaction(
      async (db) => {
        const c = await db.user.create({
          data: {
            name: "Scope client",
            role: "client",
            email: `${tag}-client@example.invalid`,
            passwordHash: "test-only",
          },
        });
        const d = await db.user.create({
          data: {
            name: "Scope consultant",
            role: "dev",
            email: `${tag}-dev@example.invalid`,
            passwordHash: "test-only",
          },
        });
        const client = { id: c.id, role: c.role },
          dev = { id: d.id, role: d.role };
        const scoped = {
          ...db,
          user: { ...db.user, findMany: () => Promise.resolve([]) },
        };
        globalThis.scopeIntegrationPrisma = {
          ...scoped,
          $transaction: (work) => work(scoped),
        };
        const { loadCurrentModule } = require("./load-current-api.cjs");
        const scope = await loadCurrentModule(
          "services/scope.js",
          "scopeIntegrationPrisma",
        );
        const proposals = await loadCurrentModule(
          "services/proposals.js",
          "scopeIntegrationPrisma",
        );
        const created = await db.project.create({
          data: {
            title: tag,
            summary: "Temporary scope integration test",
            clientId: c.id,
            consultantId: d.id,
            status: "ScopingInProgress",
          },
        });
        let p = await proposals.show(client, created.id);
        assert.deepEqual(p.milestones, []);
        await rejects(() => scope.submit(dev, p.id, { version: p.version }), 400);
        await rejects(
          () => scope.save(client, p.id, { version: p.version, milestones: [] }),
          403,
        );
        p = await scope.save(dev, p.id, {
          version: p.version,
          milestones: [item(), item({ title: "Backend", amount: "200.10" })],
        });
        assert.equal(p.milestones[0].amount.toFixed(2), "100.25");
        assert.equal(p.milestones[0].dueDate.toISOString().slice(0, 10), future);
        const first = p.milestones[0].id,
          second = p.milestones[1].id;
        p = await scope.save(dev, p.id, {
          version: p.version,
          milestones: [
            p.milestones[1],
            { ...p.milestones[0], title: "Updated React frontend" },
            item({ title: "Documentation" }),
          ],
        });
        assert.deepEqual(
          p.milestones.map((m) => m.position),
          [0, 1, 2],
        );
        assert.equal(p.milestones[0].id, second);
        assert.equal(p.milestones[1].id, first);
        const docs = p.milestones[2].id;
        p = await scope.save(dev, p.id, {
          version: p.version,
          milestones: [p.milestones[0], p.milestones[1]],
        });
        assert.equal(await db.milestone.count({ where: { id: docs } }), 0);
        await rejects(
          () =>
            scope.save(dev, p.id, {
              version: p.version,
              milestones: [item({ id: 2147483647 })],
            }),
          400,
        );
        p = await scope.submit(dev, p.id, { version: p.version });
        assert.equal(p.status, "ScopeValidationNeeded");
        await rejects(
          () => scope.save(dev, p.id, { version: p.version, milestones: [] }),
          409,
        );
        await rejects(
          () =>
            scope.review({ id: d.id, role: "client" }, p.id, {
              version: p.version,
              decision: "accept",
            }),
          403,
        );
        p = await scope.review(client, p.id, {
          version: p.version,
          decision: "reject",
          reason: "Include tests in the backend delivery",
        });
        assert.equal(p.status, "ScopingInProgress");
        assert.equal(p.scopeRejectionReason, "Include tests in the backend delivery");
        // Mimic a real JSON roundtrip: decimals become strings, and dates are ISO strings.
        const json = JSON.parse(JSON.stringify(p));
        p = await scope.save(dev, p.id, {
          version: p.version,
          milestones: json.milestones.map((m) => ({
            ...m,
            dueDate: m.dueDate.slice(0, 10),
            description: m.title === "Backend" ? "API and tests" : m.description,
          })),
        });
        assert.equal(p.milestones[0].description, "API and tests");
        p = await scope.submit(dev, p.id, { version: p.version });
        const stale = p.version;
        p = await scope.withdraw(dev, p.id, { version: p.version });
        await rejects(
          () => scope.review(client, p.id, { version: stale, decision: "accept" }),
          409,
        );
        p = await scope.submit(dev, p.id, { version: p.version });
        const concurrent = await Promise.allSettled([
          scope.review(client, p.id, { version: p.version, decision: "accept" }),
          scope.review(client, p.id, { version: p.version, decision: "accept" }),
        ]);
        assert.equal(concurrent.filter((r) => r.status === "fulfilled").length, 1);
        assert.equal(concurrent.find((r) => r.status === "rejected").reason.status, 409);
        p = concurrent.find((r) => r.status === "fulfilled").value;
        assert.equal(p.status, "WaitingForTeamAssignment");
        assert.ok(p.milestones.every((m) => m.status === "WaitingDeveloperAssignation"));
        await rejects(
          () => scope.save(dev, p.id, { version: p.version, milestones: [] }),
          409,
        );
        assert.equal((await proposals.show(client, p.id)).status, p.status);
        assert.equal((await proposals.show(dev, p.id)).milestones.length, 2);
        console.log(
          "PostgreSQL: CRUD/orden, precisión de importes, fechas, JSON, permisos, rechazo/corrección, retirada, concurrencia y aceptación correctos.",
        );
        throw rollback;
      },
      { timeout: 20000 },
    );
  } catch (err) {
    if (err !== rollback) throw err;
  }
  assert.equal(await prisma.user.count({ where: { email: { startsWith: tag } } }), 0);
  assert.equal(await prisma.project.count({ where: { title: tag } }), 0);
  console.log(
    "Prueba revertida: no se han conservado cuentas, proyectos ni hitos temporales.",
  );
})()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
