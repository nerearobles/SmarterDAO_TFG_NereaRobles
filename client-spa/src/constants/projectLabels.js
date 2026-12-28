export const STATUS = {
  Draft: "Draft",
  ProposalPending: "Awaiting consultant assignment",
  ProposalRejected: "Proposal changes requested",
  WaitingForProposalApproval: "Awaiting consultant review",
  ScopingInProgress: "Preparing scope",
  ScopeValidationNeeded: "Awaiting client scope review",
  WaitingForTeamAssignment: "Scope approved · Awaiting team confirmation",
  ProjectInProgress: "In progress",
  Completed: "Completed",
};

export const MILESTONE_STATUS = {
  CreatingMilestone: "Planning",
  WaitingDeveloperAssignation: "Awaiting developer assignment",
  WaitingDeveloperAcceptAssignation: "Awaiting developer response",
  MilestoneInProgress: "In progress",
  WaitingClientAcceptSubmission: "Awaiting client delivery review",
  SubmissionRejectedByClient: "Corrections requested",
  MilestoneCompleted: "Completed",
};

export const DELIVERY_STATUS = {
  Submitted: "Awaiting client review",
  ChangesRequested: "Corrections requested",
  Accepted: "Accepted by the client",
};

export const BUDGET = {
  below_10k: "Below $10,000",
  "10k_50k": "$10,000–$50,000",
  "50k_100k": "$50,000–$100,000",
  above_100k: "Above $100,000",
};

export const DELIVERY = {
  within_1m: "Within 1 month",
  "1_3m": "1–3 months",
  "3_6m": "3–6 months",
  specific: "Specific date",
};
