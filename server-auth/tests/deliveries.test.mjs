import { test } from "node:test";
import assert from "node:assert/strict";
import { loadCurrentService } from "./load-current-service.mjs";
let record,
  serial,
  queue = Promise.resolve();
const repo = {
  find: async () => structuredClone(record),
  update: async (id, version, data) => {
    if (version !== record.version) return { count: 0 };
    Object.assign(record, data, { version: version + 1 });
    return { count: 1 };
  },
  updateMilestone: async (id, data) =>
    Object.assign(
      record.milestones.find((m) => m.id === id),
      data,
    ),
  createDelivery: async (data) =>
    record.milestones
      .find((m) => m.id === data.milestoneId)
      .deliveries.unshift({
        ...data,
        id: ++serial,
        status: "Submitted",
        submittedAt: new Date(),
      }),
  reviewDelivery: async (id, status, reviewReason) => {
    const delivery = record.milestones
      .flatMap((m) => m.deliveries)
      .find((d) => d.id === id);
    if (delivery.status !== "Submitted") return { count: 0 };
    Object.assign(delivery, { status, reviewReason, reviewedAt: new Date() });
    return { count: 1 };
  },
  developers: async () => [],
};
globalThis.deliveryTest = {
  repo,
  transaction(work) {
    const run = queue.then(async () => {
      const saved = structuredClone(record);
      try {
        return await work(repo);
      } catch (e) {
        record = saved;
        throw e;
      }
    });
    queue = run.catch(() => {});
    return run;
  },
};
const delivery = await loadCurrentService("deliveries.js", "deliveryTest");
const team = await loadCurrentService("team.js", "deliveryTest");
const client = { id: 1, role: "client" },
  consultant = { id: 2, role: "dev" },
  dev = { id: 3, role: "dev" },
  other = { id: 4, role: "dev" };
function reset() {
  serial = 0;
  record = {
    id: 10,
    version: 0,
    clientId: 1,
    consultantId: 2,
    status: "ProjectInProgress",
    milestones: [1, 2].map((id) => ({
      id,
      developerId: id === 1 ? 3 : 4,
      status: "MilestoneInProgress",
      deliveries: [],
      assignmentAttempts: [],
    })),
  };
}
const body = (extra) => ({ version: record.version, ...extra });
const submit = (user = consultant, id = 1, extra = {}) =>
  delivery.submit(
    user,
    10,
    id,
    body({
      description: "Working deliverable",
      url: "https://example.com/demo",
      ...extra,
    }),
  );
const review = (decision, extra = {}, id = 1) =>
  delivery.review(
    client,
    10,
    id,
    body({
      deliveryId: record.milestones[id - 1].deliveries[0]?.id,
      decision,
      ...extra,
    }),
  );
const rejects = (fn, status) => assert.rejects(fn, (e) => e.status === status);
test("consultor entrega y reenvia correcciones; el ultimo hito completa el proyecto", async () => {
  reset();
  let p = await submit(consultant, 1, { url: "https://example.com/demo" });
  assert.equal(p.milestones.length, 2);
  assert.equal(record.milestones[0].status, "WaitingClientAcceptSubmission");
  await rejects(() => submit(), 409);
  await review("reject", { reason: "Fix mobile layout" });
  assert.equal(record.milestones[0].status, "SubmissionRejectedByClient");
  await submit(consultant, 1, { description: "Mobile layout corrected" });
  assert.equal(record.milestones[0].deliveries.length, 2);
  assert.equal(record.milestones[0].deliveries[1].reviewReason, "Fix mobile layout");
  await review("accept");
  assert.equal(record.milestones[0].developerId, dev.id);
  assert.equal(record.status, "ProjectInProgress");
  await submit(consultant, 2);
  await review("accept", {}, 2);
  assert.equal(record.status, "Completed");
  assert.ok(record.milestones.every((m) => m.status === "MilestoneCompleted"));
  await rejects(() => submit(consultant, 2), 409);
});
test("permisos y fase impiden entregar o revisar hitos de otras cuentas", async () => {
  reset();
  await rejects(() => submit(client), 403);
  await rejects(() => submit(dev), 403);
  await rejects(() => submit(other), 403);
  await rejects(() => submit(consultant, 99), 404);
  await submit();
  await rejects(
    () => delivery.review(consultant, 10, 1, body({ decision: "accept", deliveryId: 1 })),
    403,
  );
  await rejects(
    () =>
      delivery.review(
        { id: 99, role: "client" },
        10,
        1,
        body({ decision: "accept", deliveryId: 1 }),
      ),
    403,
  );
  record.status = "WaitingForTeamAssignment";
  await rejects(() => review("accept"), 409);
});
test("texto, enlace y motivo se validan antes de escribir", async () => {
  reset();
  for (const extra of [
    { description: "" },
    { description: " ".repeat(5) },
    { description: "x".repeat(10001) },
    { url: "javascript:alert(1)" },
    { url: "ftp://example.com/a" },
    { url: "https://user:password@example.com" },
    { url: "www.example.com" },
    { url: 123 },
  ])
    await rejects(() => submit(consultant, 1, extra), 400);
  assert.equal(record.version, 0);
  for (const url of [undefined, null, "", "  "])
    await rejects(() => submit(consultant, 1, { url }), 400);
  assert.equal(record.version, 0);
  await submit();
  await rejects(() => review("reject", { reason: " " }), 400);
  await rejects(() => review("reject", { reason: "x".repeat(10001) }), 400);
  await rejects(() => review("invalid"), 400);
  await rejects(() => review("accept", { deliveryId: 99 }), 409);
});
test("versiones y solicitudes simultáneas impiden duplicar entregas y revisiones", async () => {
  reset();
  const first = { version: 0, description: "Ready", url: "https://example.com/demo" };
  const results = await Promise.allSettled([
    delivery.submit(consultant, 10, 1, first),
    delivery.submit(consultant, 10, 1, first),
  ]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(results.find((r) => r.status === "rejected").reason.status, 409);
  const response = body({ decision: "accept", deliveryId: 1 });
  const reviews = await Promise.allSettled([
    delivery.review(client, 10, 1, response),
    delivery.review(client, 10, 1, {
      ...response,
      decision: "reject",
      reason: "Change",
    }),
  ]);
  assert.equal(reviews.filter((r) => r.status === "fulfilled").length, 1);
  await rejects(() => review("accept"), 409);
});
test("reintentar asignaciones no retrocede el proyecto durante entregas o correcciones", async () => {
  reset();
  await submit();
  await team.retry(consultant, 10, body());
  assert.equal(record.status, "ProjectInProgress");
  await review("reject", { reason: "Fix it" });
  await team.retry(consultant, 10, body());
  assert.equal(record.status, "ProjectInProgress");
});
