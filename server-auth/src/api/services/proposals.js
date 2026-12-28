import { projects, transaction } from "../repositories/projects.js";
import { canViewProject, publicProject } from "./projectAccess.js";

export class ProposalError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const fail = (status, message) => {
  throw new ProposalError(status, message);
};
export const EDITABLE = ["Draft", "ProposalRejected"];

export function hasCompleteDeveloperProfile(user) {
  return [
    "name",
    "skills",
    "background",
    "developerRole",
    "languages",
    "availability",
  ].every((field) => typeof user[field] === "string" && user[field].trim().length > 0);
}
export function validateProposal(body, forSubmission = false) {
  if (!body || typeof body !== "object" || Array.isArray(body))
    fail(400, "Datos de propuesta inválidos");
  for (const field of ["title", "summary"]) {
    if (typeof body[field] !== "string" || !body[field].trim())
      fail(400, `El campo ${field} es obligatorio`);
  }
  const data = { title: body.title.trim(), summary: body.summary.trim() };
  for (const field of ["description", "url", "projectType", "budget", "deliveryTime"]) {
    if (body[field] != null && typeof body[field] !== "string")
      fail(400, `Valor inválido para ${field}`);
    data[field] = body[field]?.trim() || null;
  }
  if (
    body.deliveryDate != null &&
    typeof body.deliveryDate !== "string" &&
    !(body.deliveryDate instanceof Date)
  )
    fail(400, "Fecha inválida");
  data.deliveryDate = body.deliveryDate ? new Date(body.deliveryDate) : null;
  if (data.deliveryDate && Number.isNaN(data.deliveryDate.getTime()))
    fail(400, "Fecha inválida");
  const lists = {};
  for (const field of ["objectives", "constraints"]) {
    const values = body[field] ?? [];
    if (!Array.isArray(values) || !values.every((value) => typeof value === "string"))
      fail(400, `${field} debe ser una lista de texto`);
    lists[field] = values.map((value) => value.trim()).filter(Boolean);
  }
  if (forSubmission) {
    if (!lists.objectives.length) fail(400, "Añade al menos un objetivo antes de enviar");
    if (!["below_10k", "10k_50k", "50k_100k", "above_100k"].includes(data.budget))
      fail(400, "Selecciona un presupuesto válido");
    if (!["within_1m", "1_3m", "3_6m", "specific"].includes(data.deliveryTime))
      fail(400, "Selecciona un plazo válido");
    if (
      data.deliveryTime === "specific" &&
      (!data.deliveryDate || data.deliveryDate <= new Date())
    )
      fail(400, "Selecciona una fecha de entrega futura");
  }
  if (data.deliveryTime !== "specific") data.deliveryDate = null;
  return { data, ...lists };
}
function actor(user, role) {
  if (!user?.id) fail(401, "Usuario no autenticado");
  if (user.role !== role) fail(403, "No tienes permiso para realizar esta acción");
}
function visible(user, project) {
  return canViewProject(user, project);
}
function checkVersion(project, version) {
  if (!Number.isSafeInteger(version) || version < 0)
    fail(400, "Versión de propuesta inválida");
  if (version !== project.version)
    fail(409, "La propuesta ha cambiado. Recarga antes de continuar");
}
async function owned(repo, user, id, role) {
  actor(user, role);
  const project = await repo.find(id);
  if (!project) fail(404, "Proyecto no encontrado");
  if ((role === "client" ? project.clientId : project.consultantId) !== user.id)
    fail(403, "No tienes acceso a este proyecto");
  return project;
}
async function write(repo, project, data) {
  const result = await repo.update(project.id, project.version, data);
  if (result.count !== 1)
    fail(409, "La propuesta ha cambiado. Recarga antes de continuar");
  return repo.find(project.id);
}
export async function list(user) {
  if (!user?.id) fail(401, "Usuario no autenticado");
  if (!["client", "dev"].includes(user.role)) fail(403, "Tipo de cuenta inválido");
  return (await projects.list(user)).map((project) => publicProject(user, project));
}
export async function show(user, id) {
  if (!user?.id) fail(401, "Usuario no autenticado");
  const project = await projects.find(id);
  if (!project) fail(404, "Proyecto no encontrado");
  if (!visible(user, project)) fail(403, "No tienes acceso a este proyecto");
  return publicProject(user, project);
}
export async function create(user, body) {
  actor(user, "client");
  const { data, objectives, constraints } = validateProposal(body);
  return projects.create({
    ...data,
    clientId: user.id,
    status: "Draft",
    objectives: { create: objectives.map((text, position) => ({ text, position })) },
    constraints: { create: constraints.map((text, position) => ({ text, position })) },
  });
}
export async function edit(user, id, body) {
  return transaction(async (repo) => {
    const project = await owned(repo, user, id, "client");
    checkVersion(project, body?.version);
    if (!EDITABLE.includes(project.status))
      fail(409, "Solo puedes editar borradores o propuestas con cambios solicitados");
    const { data, objectives, constraints } = validateProposal(body);
    await write(repo, project, data);
    await repo.replaceLists(id, objectives, constraints);
    return repo.find(id);
  });
}
export async function submit(user, id, version) {
  return transaction(async (repo) => {
    const project = await owned(repo, user, id, "client");
    checkVersion(project, version);
    if (![...EDITABLE, "ProposalPending"].includes(project.status))
      fail(409, "La propuesta ya se ha enviado o no admite envío en esta fase");
    validateProposal(
      {
        ...project,
        objectives: project.objectives.map((o) => o.text),
        constraints: project.constraints.map((c) => c.text),
      },
      true,
    );
    // Keep the assigned consultant through the correction cycle, even if they opt out of new work.
    let consultantId = project.consultantId;
    if (!consultantId) {
      const eligible = (await repo.consultants()).filter(hasCompleteDeveloperProfile);
      consultantId = eligible.length
        ? eligible[Math.floor(Math.random() * eligible.length)].id
        : null;
    }
    return write(repo, project, {
      consultantId,
      status: consultantId ? "WaitingForProposalApproval" : "ProposalPending",
      submittedAt: new Date(),
      reviewedAt: null,
    });
  });
}
export async function review(user, id, body) {
  return transaction(async (repo) => {
    const project = await owned(repo, user, id, "dev");
    checkVersion(project, body?.version);
    if (project.status !== "WaitingForProposalApproval")
      fail(409, "Esta propuesta no está pendiente de tu revisión");
    if (!["approve", "reject"].includes(body?.decision)) fail(400, "Decisión inválida");
    if (
      body.decision === "reject" &&
      (typeof body.reason !== "string" || !body.reason.trim())
    )
      fail(400, "Indica el motivo del rechazo");
    return write(repo, project, {
      status: body.decision === "approve" ? "ScopingInProgress" : "ProposalRejected",
      rejectionReason: body.decision === "reject" ? body.reason.trim() : null,
      reviewedAt: new Date(),
    });
  });
}
