import { test } from "node:test";
import assert from "node:assert/strict";
import { loadCurrentService } from "./load-current-service.mjs";
let record;
let nextId = 1;
const client = { id: 1, role: "client" },
  dev = { id: 2, role: "dev" };
const repo = {
  developers: async () => [],
  updateMilestone: async (id, data) =>
    Object.assign(
      record.milestones.find((m) => m.id === id),
      data,
    ),
  approveMilestones: async () => {
    record.milestones.forEach((m) => {
      m.status = "WaitingDeveloperAssignation";
    });
  },
  find: async () => structuredClone(record),
  update: async (id, version, data) => {
    if (record.version !== version) return { count: 0 };
    Object.assign(record, data, { version: version + 1 });
    return { count: 1 };
  },
  saveMilestones: async (id, items) => {
    record.milestones = items.map((item) => ({
      ...item,
      id: item.id ?? nextId++,
      assignmentAttempts: [],
    }));
  },
};
globalThis.scopeRepo = repo;
const service = await loadCurrentService("scope.js", "scopeRepo");
const future = new Date(Date.now() + 86400000 * 30).toISOString().slice(0, 10);
const milestone = (extra = {}) => ({
  title: "Frontend",
  description: "Registration and dashboard",
  amount: "100.25",
  dueDate: future,
  ...extra,
});
function reset() {
  nextId = 1;
  record = {
    id: 10,
    clientId: 1,
    consultantId: 2,
    status: "ScopingInProgress",
    version: 0,
    milestones: [],
  };
}
const rejects = (fn, status) => assert.rejects(fn, (e) => e.status === status);

test("guardar, añadir, editar, ordenar y eliminar conservando identificadores", async () => {
  reset();
  let p = await service.save(dev, 10, {
    version: 0,
    milestones: [milestone(), milestone({ title: "Backend" })],
  });
  const ids = p.milestones.map((m) => m.id);
  assert.equal(p.status, "ScopingInProgress");
  p = await service.save(dev, 10, {
    version: 1,
    milestones: [
      p.milestones[1],
      { ...p.milestones[0], title: "React frontend" },
      milestone({ title: "Docs" }),
    ],
  });
  assert.deepEqual(
    p.milestones.map((m) => m.position),
    [0, 1, 2],
  );
  assert.deepEqual(
    p.milestones.slice(0, 2).map((m) => m.id),
    ids.toReversed(),
  );
  p = await service.save(dev, 10, { version: 2, milestones: [p.milestones[1]] });
  assert.equal(p.milestones[0].id, ids[0]);
  assert.equal(p.milestones[0].title, "React frontend");
});
test("envío, rechazo con motivo, corrección, reenvío y aceptación", async () => {
  reset();
  let p = await service.save(dev, 10, { version: 0, milestones: [milestone()] });
  p = await service.submit(dev, 10, { version: p.version });
  assert.equal(p.status, "ScopeValidationNeeded");
  await rejects(() => service.save(dev, 10, { version: p.version, milestones: [] }), 409);
  await rejects(
    () =>
      service.review(client, 10, { version: p.version, decision: "reject", reason: " " }),
    400,
  );
  p = await service.review(client, 10, {
    version: p.version,
    decision: "reject",
    reason: "Add documentation",
  });
  assert.equal(p.status, "ScopingInProgress");
  assert.equal(p.scopeRejectionReason, "Add documentation");
  p = await service.save(dev, 10, {
    version: p.version,
    milestones: [...p.milestones, milestone({ title: "Documentation" })],
  });
  p = await service.submit(dev, 10, { version: p.version });
  assert.equal(p.scopeRejectionReason, null);
  p = await service.review(client, 10, { version: p.version, decision: "accept" });
  assert.equal(p.status, "WaitingForTeamAssignment");
  assert.ok(p.milestones.every((m) => m.status === "WaitingDeveloperAssignation"));
  assert.ok(p.scopeReviewedAt);
  await rejects(() => service.withdraw(dev, 10, { version: p.version }), 409);
  await rejects(() => service.save(dev, 10, { version: p.version, milestones: [] }), 409);
});
test("retirar envío permite corregir y bloquea la revisión de una pantalla antigua", async () => {
  reset();
  let p = await service.save(dev, 10, { version: 0, milestones: [milestone()] });
  p = await service.submit(dev, 10, { version: p.version });
  const old = p.version;
  p = await service.withdraw(dev, 10, { version: old });
  assert.equal(p.status, "ScopingInProgress");
  await rejects(
    () => service.review(client, 10, { version: old, decision: "accept" }),
    409,
  );
});
test("permisos del cliente, del consultor asignado y protección contra versiones antiguas", async () => {
  reset();
  await rejects(() => service.save(client, 10, { version: 0, milestones: [] }), 403);
  await rejects(
    () => service.save({ id: 99, role: "dev" }, 10, { version: 0, milestones: [] }),
    403,
  );
  await rejects(() => service.submit({ id: 99, role: "dev" }, 10, { version: 0 }), 403);
  await service.save(dev, 10, { version: 0, milestones: [milestone()] });
  await rejects(() => service.save(dev, 10, { version: 0, milestones: [] }), 409);
  await service.submit(dev, 10, { version: 1 });
  await rejects(() => service.withdraw(client, 10, { version: 2 }), 403);
  await rejects(() => service.review(dev, 10, { version: 2, decision: "accept" }), 403);
  await rejects(
    () =>
      service.review({ id: 99, role: "client" }, 10, { version: 2, decision: "accept" }),
    403,
  );
});
test("validaciones de importes exactos, fechas, listas vacías e identificadores ajenos", async () => {
  reset();
  for (const extra of [
    { amount: "0" },
    { amount: "-1" },
    { amount: "1.234" },
    { amount: "1e3" },
    { title: " " },
    { description: "" },
    { dueDate: "2027-02-30" },
    { id: 99 },
  ]) {
    await rejects(
      () => service.save(dev, 10, { version: 0, milestones: [milestone(extra)] }),
      400,
    );
    assert.equal(record.version, 0);
  }
  await rejects(() => service.submit(dev, 10, { version: 0 }), 400);
  let p = await service.save(dev, 10, {
    version: 0,
    milestones: [milestone({ dueDate: "2000-01-01" })],
  });
  await rejects(() => service.submit(dev, 10, { version: p.version }), 400);
  assert.equal(p.milestones[0].dueDate.toISOString(), "2000-01-01T00:00:00.000Z");
  await rejects(
    () =>
      service.save(dev, 10, {
        version: p.version,
        milestones: [p.milestones[0], p.milestones[0]],
      }),
    400,
  );
});
