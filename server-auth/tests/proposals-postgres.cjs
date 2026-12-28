const path = require("node:path");
const assert = require("node:assert/strict");
require("dotenv").config({ path: path.join(__dirname, "../.env"), quiet: true });
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const tag = `proposal-check-${Date.now()}`;
const rollback = new Error("ROLLBACK_TEST_SUCCESS");

(async () => {
  try {
    await prisma.$transaction(
      async (db) => {
        const clientUser = await db.user.create({
          data: {
            name: "Test client",
            email: `${tag}-client@example.invalid`,
            passwordHash: "test-only",
            role: "client",
          },
        });
        const consultantUser = await db.user.create({
          data: {
            name: "Test consultant",
            email: `${tag}-consultant@example.invalid`,
            passwordHash: "test-only",
            role: "dev",
            canConsult: false,
            skills: "React",
            background: "Experience",
            developerRole: "Full-stack",
            languages: "es,en",
            availability: "Full-time",
          },
        });
        const client = { id: clientUser.id, role: "client" },
          consultant = { id: consultantUser.id, role: "dev" };
        // Only consider the test consultant; existing users are never changed or assigned test projects.
        const scopedDb = {
          ...db,
          user: {
            findMany: (args) =>
              db.user.findMany({
                ...args,
                where: { ...args.where, id: consultantUser.id },
              }),
          },
        };
        globalThis.integrationPrisma = {
          ...scopedDb,
          $transaction: (work) => work(scopedDb),
        };
        const { loadCurrentModule } = require("./load-current-api.cjs");
        const service = await loadCurrentModule(
          "services/proposals.js",
          "integrationPrisma",
        );
        let p = await service.create(client, {
          title: "Integration proposal",
          summary: "Summary",
          budget: "10k_50k",
          deliveryTime: "1_3m",
          objectives: ["One", "Two"],
          constraints: ["React"],
        });
        assert.equal(p.status, "Draft");
        p = await service.submit(client, p.id, p.version);
        assert.equal(p.status, "ProposalPending");
        await db.user.update({
          where: { id: consultant.id },
          data: { canConsult: true },
        });
        p = await service.submit(client, p.id, p.version);
        assert.equal(p.consultantId, consultant.id);
        assert.equal(p.status, "WaitingForProposalApproval");
        await assert.rejects(
          () =>
            service.review({ id: client.id, role: "dev" }, p.id, {
              version: p.version,
              decision: "approve",
            }),
          (error) => error.status === 403,
        );
        await assert.rejects(
          () => service.edit(client, p.id, { version: p.version }),
          (error) => error.status === 409,
        );
        p = await service.review(consultant, p.id, {
          version: p.version,
          decision: "reject",
          reason: "Clarify scope",
        });
        assert.equal(p.rejectionReason, "Clarify scope");
        p = await service.edit(client, p.id, {
          ...p,
          objectives: ["Two", "One"],
          constraints: ["React", "PostgreSQL"],
        });
        assert.deepEqual(
          p.objectives.map((o) => o.text),
          ["Two", "One"],
        );
        assert.deepEqual(
          p.objectives.map((o) => o.position),
          [0, 1],
        );
        const oldVersion = p.version;
        p = await service.submit(client, p.id, oldVersion);
        await assert.rejects(
          () => service.submit(client, p.id, oldVersion),
          (error) => error.status === 409,
        );
        const concurrent = await Promise.allSettled([
          service.review(consultant, p.id, { version: p.version, decision: "approve" }),
          service.review(consultant, p.id, { version: p.version, decision: "approve" }),
        ]);
        assert.equal(
          concurrent.filter((result) => result.status === "fulfilled").length,
          1,
        );
        assert.equal(
          concurrent.find((result) => result.status === "rejected").reason.status,
          409,
        );
        p = concurrent.find((result) => result.status === "fulfilled").value;
        assert.equal(p.status, "ScopingInProgress");
        assert.equal(
          (await service.list(consultant)).some((item) => item.id === p.id),
          true,
        );
        assert.equal(p.client.name, clientUser.name);
        assert.equal(p.consultant.name, consultantUser.name);
        console.log(
          "PostgreSQL: creación, ausencia de candidatos, asignación, permisos, rechazo, edición/orden, reenvío y aprobación correctos.",
        );
        throw rollback;
      },
      { timeout: 20000 },
    );
  } catch (error) {
    if (error !== rollback) throw error;
  }
  assert.equal(await prisma.user.count({ where: { email: { startsWith: tag } } }), 0);
  console.log(
    "Transacción revertida: ninguna cuenta ni proyecto de prueba permanece guardado.",
  );
})()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
