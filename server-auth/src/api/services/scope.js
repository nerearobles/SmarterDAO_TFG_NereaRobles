import { transaction } from "../repositories/projects.js";
import { assignPending } from "./team.js";
import { ProposalError } from "./proposals.js";

const fail = (status, message) => {
  throw new ProposalError(status, message);
};

async function current(repo, user, id, version, role, state) {
  if (!user?.id) fail(401, "Usuario no autenticado");
  if (user.role !== role) fail(403, "No tienes permiso para realizar esta acción");

  const project = await repo.find(id);
  if (!project) fail(404, "Proyecto no encontrado");

  if ((role === "client" ? project.clientId : project.consultantId) !== user.id)
    fail(403, "No tienes acceso a este proyecto");

  if (!Number.isSafeInteger(version) || version < 0) fail(400, "Versión inválida");
  if (project.version !== version)
    fail(409, "El proyecto ha cambiado. Recarga antes de continuar");
  if (project.status !== state)
    fail(409, "Esta acción no está disponible en el estado actual");

  return project;
}

async function update(repo, project, data) {
  const result = await repo.update(project.id, project.version, data);
  if (result.count !== 1)
    fail(409, "El proyecto ha cambiado. Recarga antes de continuar");

  return repo.find(project.id);
}

export function validateMilestones(items, existing = [], submission = false) {
  if (!Array.isArray(items) || items.length > 100)
    fail(400, "La planificación debe contener una lista de hasta 100 hitos");
  if (submission && !items.length)
    fail(400, "Añade al menos un hito antes de enviar la planificación");

  const used = new Set();

  return items.map((item, position) => {
    if (!item || typeof item !== "object") fail(400, "Hito inválido");

    if (item.id != null) {
      if (
        !Number.isSafeInteger(item.id) ||
        used.has(item.id) ||
        !existing.some((m) => m.id === item.id)
      )
        fail(400, "Identificador de hito inválido");

      used.add(item.id);
    }

    if (typeof item.title !== "string" || !item.title.trim() || item.title.length > 200)
      fail(400, "Cada hito necesita un título de hasta 200 caracteres");

    if (
      typeof item.description !== "string" ||
      !item.description.trim() ||
      item.description.length > 10000
    )
      fail(400, "Cada hito necesita una descripción de hasta 10000 caracteres");

    const amount = String(item.amount ?? "");
    if (!/^\d{1,10}(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0)
      fail(
        400,
        "El coste de cada hito debe ser positivo y tener como máximo dos decimales",
      );

    // Store calendar dates at UTC midnight, without shifts from the browser timezone.
    const day =
      item.dueDate instanceof Date
        ? item.dueDate.toISOString().slice(0, 10)
        : item.dueDate;

    if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day))
      fail(400, "Cada hito necesita una fecha de entrega válida");

    const dueDate = new Date(`${day}T00:00:00.000Z`);
    if (!Number.isFinite(dueDate.getTime()) || dueDate.toISOString().slice(0, 10) !== day)
      fail(400, "Fecha de entrega inválida");

    if (submission && day <= new Date().toISOString().slice(0, 10))
      fail(400, "Las fechas de entrega deben ser posteriores a hoy");

    return {
      ...(item.id != null ? { id: item.id } : {}),
      title: item.title.trim(),
      description: item.description.trim(),
      amount,
      dueDate,
      position,
    };
  });
}

export async function save(user, id, body) {
  return transaction(async (repo) => {
    const project = await current(
      repo,
      user,
      id,
      body?.version,
      "dev",
      "ScopingInProgress",
    );
    const milestones = validateMilestones(body?.milestones, project.milestones);

    await update(repo, project, {});
    await repo.saveMilestones(id, milestones);

    return repo.find(id);
  });
}

export async function submit(user, id, body) {
  return transaction(async (repo) => {
    const project = await current(
      repo,
      user,
      id,
      body?.version,
      "dev",
      "ScopingInProgress",
    );

    validateMilestones(project.milestones, project.milestones, true);

    return update(repo, project, {
      status: "ScopeValidationNeeded",
      scopeRejectionReason: null,
      scopeSubmittedAt: new Date(),
      scopeReviewedAt: null,
    });
  });
}

export async function withdraw(user, id, body) {
  return transaction(async (repo) => {
    const project = await current(
      repo,
      user,
      id,
      body?.version,
      "dev",
      "ScopeValidationNeeded",
    );

    return update(repo, project, {
      status: "ScopingInProgress",
      scopeSubmittedAt: null,
    });
  });
}

export async function review(user, id, body) {
  return transaction(async (repo) => {
    const project = await current(
      repo,
      user,
      id,
      body?.version,
      "client",
      "ScopeValidationNeeded",
    );

    if (!["accept", "reject"].includes(body?.decision)) fail(400, "Decisión inválida");

    if (
      body.decision === "reject" &&
      (typeof body.reason !== "string" ||
        !body.reason.trim() ||
        body.reason.length > 10000)
    )
      fail(400, "Indica el motivo de los cambios solicitados (hasta 10000 caracteres)");

    // Payments are deferred. Offer the approved milestones to eligible developers.
    await update(repo, project, {
      status:
        body.decision === "accept" ? "WaitingForTeamAssignment" : "ScopingInProgress",
      scopeRejectionReason: body.decision === "reject" ? body.reason.trim() : null,
      scopeReviewedAt: new Date(),
    });

    if (body.decision === "accept") {
      await repo.approveMilestones(id);
      await assignPending(repo, await repo.find(id));
    }

    return repo.find(id);
  });
}
