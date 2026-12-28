// Public API contract. Prisma entities and future backends map to this shape.
const iso = (value) => (value == null ? null : new Date(value).toISOString());
const person = (value, id = null) =>
  value ? { id: value.id ?? id, name: value.name } : null;
const money = (value) => Number(value ?? 0).toFixed(2);
const executionStates = ["WaitingForTeamAssignment", "ProjectInProgress", "Completed"];

export function paymentDTO(milestone, projectStatus) {
  if (!executionStates.includes(projectStatus)) return null;
  const accepted = milestone.status === "MilestoneCompleted";
  const delivery = (milestone.deliveries || []).find(
    (item) => item.status === "Accepted",
  );
  return {
    status: accepted ? "SimulatedPaid" : "Pending",
    simulated: true,
    amount: money(milestone.amount),
    currency: "USD",
    paidAt: accepted ? iso(delivery?.reviewedAt) : null,
  };
}

function deliveryDTO(delivery) {
  return {
    id: delivery.id,
    milestoneId: delivery.milestoneId,
    description: delivery.description,
    url: delivery.url ?? null,
    status: delivery.status,
    submittedAt: iso(delivery.submittedAt),
    reviewedAt: iso(delivery.reviewedAt),
    reviewReason: delivery.reviewReason ?? null,
  };
}

function milestoneDTO(milestone, projectStatus) {
  return {
    id: milestone.id,
    projectId: milestone.projectId,
    title: milestone.title,
    description: milestone.description,
    amount: money(milestone.amount),
    dueDate: iso(milestone.dueDate),
    position: milestone.position,
    status: milestone.status,
    developerId: milestone.developerId ?? null,
    developer: person(milestone.developer, milestone.developerId),
    createdAt: iso(milestone.createdAt),
    updatedAt: iso(milestone.updatedAt),
    deliveries: (milestone.deliveries || []).map(deliveryDTO),
    payment: paymentDTO(milestone, projectStatus),
  };
}

function nextAction(project) {
  const labels = {
    Draft: "Client: review and submit the proposal.",
    ProposalPending: "Client: retry assignment when an eligible consultant is available.",
    ProposalRejected: "Client: revise the proposal and resubmit it to the consultant.",
    WaitingForProposalApproval: "Consultant: review the proposal.",
    ScopingInProgress:
      "Consultant: prepare or revise the milestones, save, then submit the scope.",
    ScopeValidationNeeded: "Client: accept the scope or request changes.",
    WaitingForTeamAssignment:
      "Developers: respond to assignments. The consultant can retry unassigned milestones.",
    ProjectInProgress:
      "Consultant: submit completed work. Client: review pending deliveries.",
    Completed: "All milestone deliveries have been accepted. The project is completed.",
  };
  return {
    label: labels[project.status] || "Refresh to check the current project status.",
  };
}

function ratingDTO(rating) {
  return {
    id: rating.id,
    projectId: rating.projectId,
    evaluatorId: rating.evaluatorId,
    evaluateeId: rating.evaluateeId,
    kind: rating.kind,
    score: rating.score,
    evaluator: person(rating.evaluator, rating.evaluatorId),
    evaluatee: person(rating.evaluatee, rating.evaluateeId),
    createdAt: iso(rating.createdAt),
    updatedAt: iso(rating.updatedAt),
  };
}

export function projectDTO(project, { milestones, ratings = [], ratingTargets = [] }) {
  const listItem = (item) => ({
    id: item.id,
    projectId: item.projectId,
    text: item.text,
    position: item.position,
  });
  return {
    contractVersion: 1,
    id: project.id,
    version: project.version,
    title: project.title,
    summary: project.summary,
    description: project.description ?? null,
    url: project.url ?? null,
    projectType: project.projectType ?? null,
    budget: project.budget ?? null,
    deliveryTime: project.deliveryTime ?? null,
    deliveryDate: iso(project.deliveryDate),
    status: project.status,
    clientId: project.clientId,
    consultantId: project.consultantId ?? null,
    client: person(project.client, project.clientId),
    consultant: person(project.consultant, project.consultantId),
    rejectionReason: project.rejectionReason ?? null,
    scopeRejectionReason: project.scopeRejectionReason ?? null,
    submittedAt: iso(project.submittedAt),
    reviewedAt: iso(project.reviewedAt),
    scopeSubmittedAt: iso(project.scopeSubmittedAt),
    scopeReviewedAt: iso(project.scopeReviewedAt),
    createdAt: iso(project.createdAt),
    updatedAt: iso(project.updatedAt),
    objectives: (project.objectives || []).map(listItem),
    constraints: (project.constraints || []).map(listItem),
    milestones: milestones.map((item) => milestoneDTO(item, project.status)),
    ratings: ratings.map(ratingDTO),
    ratingTargets,
    nextAction: nextAction(project),
  };
}
