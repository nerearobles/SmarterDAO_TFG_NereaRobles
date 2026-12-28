import { test } from "node:test";
import assert from "node:assert/strict";
import { loadCurrentService } from "./load-current-service.mjs";

let record, candidates;
const repo = {
  find: async (id) => (record?.id === id ? structuredClone(record) : null),
  developers: async () => candidates,
  list: async (user) =>
    record &&
    (user.role === "client"
      ? record.clientId === user.id
      : record.consultantId === user.id ||
        record.milestones.some((m) => m.developerId === user.id))
      ? [structuredClone(record)]
      : [],
  update: async (id, version, data) => {
    if (record.version !== version) return { count: 0 };
    Object.assign(record, data, { version: version + 1 });
    return { count: 1 };
  },
  updateMilestone: async (id, data) =>
    Object.assign(
      record.milestones.find((m) => m.id === id),
      data,
    ),
  offerMilestone: async (id, developerId) => {
    const m = record.milestones.find((m) => m.id === id);
    assert.ok(!m.assignmentAttempts.some((a) => a.developerId === developerId));
    m.assignmentAttempts.push({ developerId, status: "Offered" });
    Object.assign(m, { developerId, status: "WaitingDeveloperAcceptAssignation" });
  },
  respondAssignment: async (id, developerId, status, reason) => {
    const attempt = record.milestones
      .find((m) => m.id === id)
      .assignmentAttempts.find(
        (a) => a.developerId === developerId && a.status === "Offered",
      );
    if (!attempt) return { count: 0 };
    Object.assign(attempt, { status, reason });
    return { count: 1 };
  },
  approveMilestones: async () =>
    record.milestones.forEach((m) => {
      m.status = "WaitingDeveloperAssignation";
    }),
};
globalThis.teamRepo = repo;
const proposals = await loadCurrentService("proposals.js", "teamRepo");
const team = await loadCurrentService("team.js", "teamRepo");
const scope = await loadCurrentService("scope.js", "teamRepo");
const client = { id: 1, role: "client" },
  consultant = { id: 2, role: "dev" },
  dev = { id: 3, role: "dev" };
const eligible = (id) => ({
  id,
  name: `Dev ${id}`,
  skills: "React",
  background: "Experience",
  developerRole: "Frontend",
  languages: "es",
  availability: "5-10h",
});
function reset(count = 2) {
  candidates = [];
  record = {
    id: 10,
    version: 0,
    status: "WaitingForTeamAssignment",
    clientId: 1,
    consultantId: 2,
    milestones: Array.from({ length: count }, (_, i) => ({
      id: i + 1,
      status: "WaitingDeveloperAssignation",
      developerId: null,
      assignmentAttempts: [],
    })),
  };
}
const rejects = (fn, code) => assert.rejects(fn, (e) => e.status === code);
test("scope aceptado asigna automáticamente y descarta perfiles incompletos", async () => {
  reset();
  record.status = "ScopeValidationNeeded";
  candidates = [{ ...eligible(9), skills: "" }, eligible(3)];
  const result = await scope.review(client, 10, { version: 0, decision: "accept" });
  assert.ok(
    result.milestones.every(
      (m) => m.developerId === 3 && m.status === "WaitingDeveloperAcceptAssignation",
    ),
  );
  assert.equal(result.status, "WaitingForTeamAssignment");
});
test("sin candidatos queda pendiente y un perfil nuevo permite reintentar", async () => {
  reset();
  await team.retry(consultant, 10, { version: 0 });
  assert.ok(record.milestones.every((m) => !m.developerId));
  candidates = [eligible(3)];
  await team.retry(consultant, 10, { version: 1 });
  assert.ok(record.milestones.every((m) => m.developerId === 3));
});
test("rechazo reasigna sin repetir candidato; agotados quedan pendientes", async () => {
  reset(1);
  candidates = [eligible(3)];
  await team.retry(consultant, 10, { version: 0 });
  candidates = [eligible(3), eligible(4)];
  let result = await team.respond(dev, 10, 1, {
    version: 1,
    decision: "reject",
    reason: "No time",
  });
  assert.equal(result.project, null);
  assert.equal(record.milestones[0].developerId, 4);
  assert.equal(record.milestones[0].assignmentAttempts[0].reason, "No time");
  await team.respond({ id: 4, role: "dev" }, 10, 1, {
    version: record.version,
    decision: "reject",
  });
  assert.equal(record.milestones[0].developerId, null);
  await team.retry(consultant, 10, { version: record.version });
  assert.equal(record.milestones[0].developerId, null);
  candidates.push(eligible(5));
  await team.retry(consultant, 10, { version: record.version });
  assert.equal(record.milestones[0].developerId, 5);
});
test("aceptar cada hito conserva los anteriores y solo el último inicia el proyecto", async () => {
  reset();
  candidates = [eligible(3)];
  await team.retry(consultant, 10, { version: 0 });
  let result = await team.respond(dev, 10, 1, { version: 1, decision: "accept" });
  assert.equal(result.project.status, "WaitingForTeamAssignment");
  assert.equal(record.milestones[0].status, "MilestoneInProgress");
  await team.retry(consultant, 10, { version: record.version });
  assert.equal(record.milestones[0].assignmentAttempts.length, 1);
  result = await team.respond(dev, 10, 2, {
    version: record.version,
    decision: "accept",
  });
  assert.equal(result.project.status, "ProjectInProgress");
});
test("permisos, fase y versión impiden responder por otro usuario o repetir acciones", async () => {
  reset();
  candidates = [eligible(3)];
  await rejects(() => team.retry(client, 10, { version: 0 }), 403);
  await rejects(() => team.retry(dev, 10, { version: 0 }), 403);
  await team.retry(consultant, 10, { version: 0 });
  await rejects(
    () => team.respond(consultant, 10, 1, { version: 1, decision: "accept" }),
    403,
  );
  await rejects(() => team.respond(dev, 10, 99, { version: 1, decision: "accept" }), 404);
  await rejects(() => team.respond(dev, 10, 1, { version: 1, decision: "invalid" }), 400);
  const results = await Promise.allSettled([
    team.respond(dev, 10, 1, { version: 1, decision: "accept" }),
    team.respond(dev, 10, 1, { version: 1, decision: "reject" }),
  ]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(results.find((r) => r.status === "rejected").reason.status, 409);
  await rejects(
    () => team.respond(dev, 10, 1, { version: record.version, decision: "accept" }),
    409,
  );
  record.status = "ScopingInProgress";
  await rejects(() => team.retry(consultant, 10, { version: record.version }), 409);
});
test("desarrollador solo ve sus hitos y no obtiene permisos de consultor", async () => {
  reset();
  candidates = [eligible(3)];
  await team.retry(consultant, 10, { version: 0 });
  record.milestones[1].developerId = 4;
  let result = await proposals.show(dev, 10);
  assert.equal(result.milestones.length, 1);
  assert.ok(!("assignmentAttempts" in result.milestones[0]));
  assert.equal((await proposals.show(client, 10)).milestones.length, 2);
  assert.equal((await proposals.show(consultant, 10)).milestones.length, 2);
  assert.equal((await proposals.list(dev)).length, 1);
  await rejects(() => proposals.show({ id: 9, role: "dev" }, 10), 403);
  record.status = "WaitingForProposalApproval";
  await rejects(
    () => proposals.review(dev, 10, { version: record.version, decision: "approve" }),
    403,
  );
  record.status = "ScopingInProgress";
  await rejects(
    () => scope.save(dev, 10, { version: record.version, milestones: [] }),
    403,
  );
});
