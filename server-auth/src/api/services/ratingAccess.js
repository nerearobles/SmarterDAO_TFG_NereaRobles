// Only these two relationships are part of this version. No self-ratings.
export function ratingTargets(user, project) {
  if (project.status !== "Completed") return [];
  let targets = [];
  if (user.role === "client" && project.clientId === user.id && project.consultantId) {
    targets = [
      {
        userId: project.consultantId,
        name: project.consultant?.name || "Consultant",
        kind: "ClientToConsultant",
      },
    ];
  } else if (user.role === "dev" && project.consultantId === user.id) {
    const unique = new Map();
    for (const milestone of project.milestones || []) {
      if (
        milestone.developerId &&
        milestone.status === "MilestoneCompleted" &&
        milestone.developerId !== user.id
      ) {
        unique.set(milestone.developerId, {
          userId: milestone.developerId,
          name: milestone.developer?.name || "Developer",
          kind: "ConsultantToDeveloper",
        });
      }
    }
    targets = [...unique.values()];
  }
  return targets
    .filter((target) => target.userId !== user.id)
    .map((target) => {
      const saved = (project.ratings || []).find(
        (rating) =>
          rating.evaluatorId === user.id && rating.evaluateeId === target.userId,
      );
      return { ...target, score: saved?.score ?? null };
    });
}
