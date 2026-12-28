import * as proposals from "../services/proposals.js";
import * as scope from "../services/scope.js";
import * as team from "../services/team.js";
import * as deliveries from "../services/deliveries.js";
import { publicProject } from "../services/projectAccess.js";
import * as ratings from "../services/ratings.js";

function endpoint(work, created = false) {
  return async (req, res) => {
    try {
      const result = await work(req);
      // All project endpoints, including creation and scope edits, use the public DTO.
      if (result.project) result.project = publicProject(req.user, result.project);
      return res.status(created ? 201 : 200).json(result);
    } catch (error) {
      if (error instanceof proposals.ProposalError)
        return res.status(error.status).json({ message: error.message });
      if (error.code === "P2034")
        return res
          .status(409)
          .json({
            message:
              "Otra operación ha cambiado la propuesta. Recarga e inténtalo de nuevo",
          });
      console.error("PROJECT ERROR:", error);
      return res
        .status(500)
        .json({ message: "No se pudo completar la operación del proyecto" });
    }
  };
}
function id(req) {
  const value = Number(req.params.projectId);
  if (!Number.isSafeInteger(value) || value <= 0)
    throw new proposals.ProposalError(400, "ID de proyecto inválido");
  return value;
}
function milestoneId(req) {
  const value = Number(req.params.milestoneId);
  if (!Number.isSafeInteger(value) || value <= 0)
    throw new proposals.ProposalError(400, "ID de hito inválido");
  return value;
}
export default {
  saveRating: endpoint(async (req) => ({
    project: await ratings.save(req.user, id(req), req.body),
  })),
  submitDelivery: endpoint(async (req) => ({
    project: await deliveries.submit(req.user, id(req), milestoneId(req), req.body),
  })),
  reviewDelivery: endpoint(async (req) => ({
    project: await deliveries.review(req.user, id(req), milestoneId(req), req.body),
  })),
  assignTeam: endpoint(async (req) => ({
    project: await team.retry(req.user, id(req), req.body),
  })),
  respondAssignment: endpoint((req) =>
    team.respond(req.user, id(req), milestoneId(req), req.body),
  ),
  saveScope: endpoint(async (req) => ({
    project: await scope.save(req.user, id(req), req.body),
  })),
  submitScope: endpoint(async (req) => ({
    project: await scope.submit(req.user, id(req), req.body),
  })),
  withdrawScope: endpoint(async (req) => ({
    project: await scope.withdraw(req.user, id(req), req.body),
  })),
  reviewScope: endpoint(async (req) => ({
    project: await scope.review(req.user, id(req), req.body),
  })),
  index: endpoint(async (req) => ({ projects: await proposals.list(req.user) })),
  show: endpoint(async (req) => ({ project: await proposals.show(req.user, id(req)) })),
  create: endpoint(
    async (req) => ({ project: await proposals.create(req.user, req.body) }),
    true,
  ),
  update: endpoint(async (req) => ({
    project: await proposals.edit(req.user, id(req), req.body),
  })),
  submit: endpoint(async (req) => ({
    project: await proposals.submit(req.user, id(req), req.body?.version),
  })),
  review: endpoint(async (req) => ({
    project: await proposals.review(req.user, id(req), req.body),
  })),
};
