import { test } from "node:test";
import assert from "node:assert/strict";
import { loadCurrentService } from "./load-current-service.mjs";

let record, candidates, creates, replacements;
const client = { id: 1, role: "client" },
  consultant = { id: 2, role: "dev" };
const full = {
  id: 2,
  name: "Consultant",
  skills: "React",
  background: "Experience",
  developerRole: "Full-stack",
  languages: "es",
  availability: "Full-time",
};
const repo = {
  list: async (user) =>
    record &&
    (user.role === "client"
      ? user.id === record.clientId
      : user.id === record.consultantId)
      ? [record]
      : [],
  find: async () => structuredClone(record),
  create: async (data) => {
    creates++;
    return data;
  },
  consultants: async () => candidates,
  update: async (id, version, data) => {
    if (record.version !== version) return { count: 0 };
    Object.assign(record, data, { version: version + 1 });
    return { count: 1 };
  },
  replaceLists: async (id, objectives, constraints) => {
    replacements++;
    record.objectives = objectives.map((text, position) => ({ text, position }));
    record.constraints = constraints.map((text, position) => ({ text, position }));
  },
};
globalThis.proposalRepository = repo;
const service = await loadCurrentService("proposals.js", "proposalRepository");
function reset(status = "Draft") {
  record = {
    id: 10,
    clientId: 1,
    consultantId: null,
    version: 0,
    status,
    title: "App",
    summary: "Summary",
    budget: "10k_50k",
    deliveryTime: "1_3m",
    objectives: [{ text: "Objective" }],
    constraints: [],
  };
  candidates = [];
  creates = 0;
  replacements = 0;
}
const rejects = (work, code) => assert.rejects(work, (error) => error.status === code);
test("sin candidatos conserva propuesta pendiente, luego reintenta asignación", async () => {
  reset();
  let p = await service.submit(client, 10, 0);
  assert.equal(p.status, "ProposalPending");
  assert.equal(p.consultantId, null);
  candidates = [{ ...full, skills: "" }, full];
  p = await service.submit(client, 10, 1);
  assert.equal(p.status, "WaitingForProposalApproval");
  assert.equal(p.consultantId, 2);
});
test("rechazo, edición ordenada, reenvío al mismo consultor y aprobación", async () => {
  reset();
  candidates = [full];
  await service.submit(client, 10, 0);
  await service.review(consultant, 10, {
    version: 1,
    decision: "reject",
    reason: "More detail",
  });
  assert.equal(record.rejectionReason, "More detail");
  await service.edit(client, 10, {
    ...record,
    objectives: ["Second", "First"],
    constraints: ["Restriction"],
    version: 2,
  });
  assert.equal(record.status, "ProposalRejected");
  assert.deepEqual(
    record.objectives.map((o) => o.text),
    ["Second", "First"],
  );
  candidates = [];
  await service.submit(client, 10, 3);
  assert.equal(record.consultantId, 2);
  await service.review(consultant, 10, { version: 4, decision: "approve" });
  assert.equal(record.status, "ScopingInProgress");
  assert.equal(record.rejectionReason, null);
  assert.ok(record.reviewedAt);
});
test("rechaza roles, propietarios y consultores ajenos en todas las acciones", async () => {
  reset();
  await rejects(() => service.create(consultant, {}), 403);
  await rejects(() => service.edit({ id: 8, role: "client" }, 10, { version: 0 }), 403);
  await rejects(() => service.submit({ id: 8, role: "client" }, 10, 0), 403);
  record.consultantId = 2;
  record.status = "WaitingForProposalApproval";
  await rejects(
    () => service.review({ id: 9, role: "dev" }, 10, { version: 0, decision: "approve" }),
    403,
  );
  await rejects(() => service.show({ id: 8, role: "client" }, 10), 403);
  await rejects(() => service.show({ id: 9, role: "dev" }, 10), 403);
});
test("fase y versión impiden ediciones o revisiones repetidas", async () => {
  reset();
  candidates = [full];
  await service.submit(client, 10, 0);
  await rejects(() => service.submit(client, 10, 0), 409);
  await rejects(() => service.edit(client, 10, { version: 1 }), 409);
  await service.review(consultant, 10, { version: 1, decision: "approve" });
  await rejects(
    () =>
      service.review(consultant, 10, { version: 1, decision: "reject", reason: "late" }),
    409,
  );
  assert.equal(replacements, 0);
});
test("validación exige motivo, objetivos, presupuesto y fecha futura cuando procede", async () => {
  reset();
  record.consultantId = 2;
  record.status = "WaitingForProposalApproval";
  await rejects(
    () => service.review(consultant, 10, { version: 0, decision: "reject", reason: " " }),
    400,
  );
  await rejects(
    () => service.review(consultant, 10, { version: 0, decision: "other" }),
    400,
  );
  for (const extra of [
    { objectives: [] },
    { budget: "" },
    { deliveryTime: "specific", deliveryDate: "2000-01-01" },
    { title: 5 },
  ]) {
    reset();
    Object.assign(record, extra);
    await rejects(() => service.submit(client, 10, 0), 400);
    assert.equal(record.version, 0);
  }
});
test("lista de desarrollador solo incluye proyectos coordinados por él", async () => {
  reset();
  record.consultantId = 2;
  assert.equal((await service.list(consultant)).length, 1);
  assert.equal((await service.list({ id: 9, role: "dev" })).length, 0);
});
