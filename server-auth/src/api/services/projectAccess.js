import { projectDTO } from "../dto/project.js";
import { ratingTargets } from "./ratingAccess.js";

export function canViewProject(user, project) {
  return (
    (user.role === "client" && project.clientId === user.id) ||
    (user.role === "dev" &&
      (project.consultantId === user.id ||
        project.milestones?.some((m) => m.developerId === user.id)))
  );
}

export function publicProject(user, project) {
  if (!canViewProject(user, project)) return null;
  const coordinator = user.role === "dev" && project.consultantId === user.id;
  const milestones = (project.milestones || []).filter(
    (m) => user.role === "client" || coordinator || m.developerId === user.id,
  );
  const ratings = (project.ratings || []).filter(
    (rating) => rating.evaluatorId === user.id || rating.evaluateeId === user.id,
  );
  return projectDTO(project, {
    milestones,
    ratings,
    ratingTargets: ratingTargets(user, project),
  });
}
