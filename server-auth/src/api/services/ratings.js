import { transaction } from "../repositories/projects.js";
import { ProposalError } from "./proposals.js";
import { canViewProject, publicProject } from "./projectAccess.js";
import { ratingTargets } from "./ratingAccess.js";

const fail = (status, message) => {
  throw new ProposalError(status, message);
};

export async function save(user, projectId, body) {
  if (!user?.id) fail(401, "Usuario no autenticado");
  if (!Number.isSafeInteger(body?.score) || body.score < 1 || body.score > 5)
    fail(400, "Selecciona una valoración de 1 a 5 estrellas");
  if (!Number.isSafeInteger(body?.evaluateeId) || body.evaluateeId <= 0)
    fail(400, "Persona evaluada inválida");
  if (!Number.isSafeInteger(body?.version) || body.version < 0)
    fail(400, "Versión inválida");

  return transaction(async (repo) => {
    const project = await repo.find(projectId);
    if (!project) fail(404, "Proyecto no encontrado");
    if (!canViewProject(user, project)) fail(403, "No tienes acceso a este proyecto");
    if (project.status !== "Completed")
      fail(409, "Solo se puede valorar un proyecto completado");
    const target = ratingTargets(user, project).find(
      (item) => item.userId === body.evaluateeId,
    );
    if (!target) fail(403, "No puedes valorar a esa persona en este proyecto");
    if (project.version !== body.version)
      fail(409, "El proyecto ha cambiado. Recarga antes de continuar");
    const result = await repo.update(project.id, project.version, {});
    if (result.count !== 1)
      fail(409, "El proyecto ha cambiado. Recarga antes de continuar");
    await repo.saveRating({
      projectId,
      evaluatorId: user.id,
      evaluateeId: target.userId,
      kind: target.kind,
      score: body.score,
    });
    return publicProject(user, await repo.find(projectId));
  });
}
