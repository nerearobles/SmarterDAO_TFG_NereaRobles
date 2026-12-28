import { transaction } from "../repositories/projects.js";
import { ProposalError, hasCompleteDeveloperProfile } from "./proposals.js";
import { publicProject } from "./projectAccess.js";

const fail = (status, message) => {
  throw new ProposalError(status, message);
};

async function current(repo, user, id, version) {
  if (!user?.id) fail(401, "Usuario no autenticado");
  if (user.role !== "dev")
    fail(403, "Solo los desarrolladores pueden realizar esta acción");

  const project = await repo.find(id);
  if (!project) fail(404, "Proyecto no encontrado");

  if (!Number.isSafeInteger(version) || version < 0) fail(400, "Versión inválida");
  if (project.version !== version)
    fail(409, "El proyecto ha cambiado. Recarga antes de continuar");
  if (!["WaitingForTeamAssignment", "ProjectInProgress"].includes(project.status))
    fail(409, "El proyecto aún no admite asignaciones");

  return project;
}

async function lock(repo, project) {
  const result = await repo.update(project.id, project.version, {});
  if (result.count !== 1)
    fail(409, "El proyecto ha cambiado. Recarga antes de continuar");
}

// The caller owns the project transaction and has already advanced its version.
// This hook is also called when the client accepts the scope.
export async function assignPending(repo, project) {
  const pending = project.milestones.filter(
    (m) =>
      m.status === "WaitingDeveloperAssignation" ||
      (m.status === "WaitingDeveloperAcceptAssignation" && !m.developerId),
  );
  if (!pending.length) return repo.find(project.id);

  const candidates = (await repo.developers()).filter(hasCompleteDeveloperProfile);

  for (const milestone of pending) {
    const rejected = new Set(
      milestone.assignmentAttempts
        .filter((a) => a.status === "Rejected")
        .map((a) => a.developerId),
    );

    const eligible = candidates.filter((d) => !rejected.has(d.id));

    const chosen = eligible.length
      ? eligible[Math.floor(Math.random() * eligible.length)]
      : null;

    if (chosen) {
      await repo.offerMilestone(milestone.id, chosen.id);
    } else {
      await repo.updateMilestone(milestone.id, {
        developerId: null,
        status: "WaitingDeveloperAssignation",
      });
    }
  }

  return repo.find(project.id);
}

async function refreshState(repo, id) {
  let project = await repo.find(id);
  const ready =
    project.milestones.length > 0 &&
    project.milestones.every((m) =>
      [
        "MilestoneInProgress",
        "WaitingClientAcceptSubmission",
        "SubmissionRejectedByClient",
        "MilestoneCompleted",
      ].includes(m.status),
    );
  const status = ready ? "ProjectInProgress" : "WaitingForTeamAssignment";

  if (project.status !== status) {
    const result = await repo.update(id, project.version, { status });
    if (result.count !== 1)
      fail(409, "El proyecto ha cambiado. Recarga antes de continuar");

    project = await repo.find(id);
  }

  return project;
}

export async function retry(user, id, body) {
  return transaction(async (repo) => {
    const project = await current(repo, user, id, body?.version);
    if (project.consultantId !== user.id)
      fail(403, "Solo el consultor asignado puede reintentar las asignaciones");

    await lock(repo, project);
    await assignPending(repo, project);

    return publicProject(user, await refreshState(repo, id));
  });
}

export async function respond(user, id, milestoneId, body) {
  return transaction(async (repo) => {
    const project = await current(repo, user, id, body?.version);
    const milestone = project.milestones.find((m) => m.id === milestoneId);

    if (!milestone) fail(404, "Hito no encontrado en este proyecto");
    if (milestone.developerId !== user.id)
      fail(403, "Este hito no está asignado a tu cuenta");
    if (milestone.status !== "WaitingDeveloperAcceptAssignation")
      fail(409, "Esta asignación ya no está pendiente de respuesta");
    if (!["accept", "reject"].includes(body?.decision)) fail(400, "Decisión inválida");
    if (
      body.reason != null &&
      (typeof body.reason !== "string" || body.reason.length > 2000)
    )
      fail(400, "El motivo debe ser un texto de hasta 2000 caracteres");

    await lock(repo, project);

    const accepted = body.decision === "accept";
    const result = await repo.respondAssignment(
      milestoneId,
      user.id,
      accepted ? "Accepted" : "Rejected",
      accepted ? null : body.reason?.trim() || null,
    );
    if (result.count !== 1)
      fail(409, "La asignación ha cambiado. Recarga antes de continuar");

    await repo.updateMilestone(milestoneId, {
      status: accepted ? "MilestoneInProgress" : "WaitingDeveloperAssignation",
      developerId: accepted ? user.id : null,
    });
    if (!accepted) await assignPending(repo, await repo.find(id));

    const updated = await refreshState(repo, id);

    return {
      project: publicProject(user, updated),
      message: accepted
        ? "Assignment accepted"
        : "Assignment rejected. Another eligible developer will be selected when available.",
    };
  });
}
