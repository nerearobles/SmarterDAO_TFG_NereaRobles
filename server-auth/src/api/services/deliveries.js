import { transaction } from "../repositories/projects.js";
import { ProposalError } from "./proposals.js";
import { publicProject } from "./projectAccess.js";

const fail = (status, message) => {
  throw new ProposalError(status, message);
};

async function current(repo, user, projectId, milestoneId, body, role) {
  if (!user?.id) fail(401, "Usuario no autenticado");
  if (user.role !== role) fail(403, "No tienes permiso para realizar esta acción");

  const project = await repo.find(projectId);
  if (!project) fail(404, "Proyecto no encontrado");

  const milestone = project.milestones.find((m) => m.id === milestoneId);
  if (!milestone) fail(404, "Hito no encontrado en este proyecto");

  if ((role === "client" ? project.clientId : project.consultantId) !== user.id)
    fail(403, "No tienes permiso sobre este hito");

  if (!Number.isSafeInteger(body?.version) || body.version < 0)
    fail(400, "Versión inválida");
  if (project.version !== body.version)
    fail(409, "El proyecto ha cambiado. Recarga antes de continuar");
  if (project.status !== "ProjectInProgress")
    fail(409, "Esta acción requiere un proyecto en progreso");

  return { project, milestone };
}

async function lock(repo, project, data = {}) {
  const result = await repo.update(project.id, project.version, data);
  if (result.count !== 1)
    fail(409, "El proyecto ha cambiado. Recarga antes de continuar");
}

export function validateDelivery(body) {
  if (
    typeof body?.description !== "string" ||
    !body.description.trim() ||
    body.description.length > 10000
  )
    fail(400, "Describe la entrega (hasta 10000 caracteres)");

  if (body.url != null && typeof body.url !== "string")
    fail(400, "El enlace debe ser texto");

  const url = body.url?.trim();
  if (!url) fail(400, "El enlace de la entrega es obligatorio");
  if (url.length > 2048) fail(400, "El enlace no puede superar 2048 caracteres");

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    fail(400, "Indica un enlace completo que empiece por https:// o http://");
  }

  if (!/^https?:\/\//i.test(url) || parsed.username || parsed.password)
    fail(400, "Indica un enlace web http:// o https:// sin credenciales");

  return { description: body.description.trim(), url };
}

export async function submit(user, projectId, milestoneId, body) {
  return transaction(async (repo) => {
    const { project, milestone } = await current(
      repo,
      user,
      projectId,
      milestoneId,
      body,
      "dev",
    );

    if (!["MilestoneInProgress", "SubmissionRejectedByClient"].includes(milestone.status))
      fail(409, "El hito no admite una nueva entrega en su estado actual");

    const data = validateDelivery(body);

    await lock(repo, project);
    await repo.createDelivery({ ...data, milestoneId });
    await repo.updateMilestone(milestoneId, {
      status: "WaitingClientAcceptSubmission",
    });

    return publicProject(user, await repo.find(projectId));
  });
}

export async function review(user, projectId, milestoneId, body) {
  return transaction(async (repo) => {
    const { project, milestone } = await current(
      repo,
      user,
      projectId,
      milestoneId,
      body,
      "client",
    );

    if (milestone.status !== "WaitingClientAcceptSubmission")
      fail(409, "Este hito no tiene una entrega pendiente de revisión");

    const delivery = milestone.deliveries[0];
    if (!delivery || delivery.status !== "Submitted")
      fail(409, "No hay una entrega pendiente de revisión");

    if (!Number.isSafeInteger(body.deliveryId) || body.deliveryId !== delivery.id)
      fail(409, "La entrega ha cambiado. Recarga antes de continuar");
    if (!["accept", "reject"].includes(body.decision)) fail(400, "Decisión inválida");

    const accepted = body.decision === "accept";
    if (
      !accepted &&
      (typeof body.reason !== "string" ||
        !body.reason.trim() ||
        body.reason.length > 10000)
    )
      fail(400, "Describe las correcciones solicitadas (hasta 10000 caracteres)");

    const completed =
      accepted &&
      project.milestones.every(
        (m) => m.id === milestoneId || m.status === "MilestoneCompleted",
      );

    await lock(repo, project, completed ? { status: "Completed" } : {});

    const result = await repo.reviewDelivery(
      delivery.id,
      accepted ? "Accepted" : "ChangesRequested",
      accepted ? null : body.reason.trim(),
    );
    if (result.count !== 1) fail(409, "La entrega ya ha sido revisada");

    await repo.updateMilestone(milestoneId, {
      status: accepted ? "MilestoneCompleted" : "SubmissionRejectedByClient",
    });

    return publicProject(user, await repo.find(projectId));
  });
}
