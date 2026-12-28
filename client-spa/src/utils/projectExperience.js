export function projectStage(status) {
  if (status === "Completed") return 4;
  if (status === "ProjectInProgress") return 3;
  if (status === "WaitingForTeamAssignment") return 2;
  if (["ScopingInProgress", "ScopeValidationNeeded"].includes(status)) return 1;
  return 0;
}

export function projectActions(project, user) {
  const tasks = [];
  const base = `${user.role === "dev" ? "/dev" : ""}/projects/${project.id}`;
  const add = (label, anchor = "", detail = project.title) =>
    tasks.push({ label, detail, to: base + anchor });
  const client = user.role === "client" && project.clientId === user.id;
  const consultant = user.role === "dev" && project.consultantId === user.id;

  if (client && ["Draft", "ProposalRejected", "ProposalPending"].includes(project.status))
    add(
      project.status === "ProposalPending"
        ? "Retry consultant assignment"
        : project.status === "Draft"
          ? "Finish and send your proposal"
          : "Update your proposal",
      "#proposal-review",
    );

  if (consultant && project.status === "WaitingForProposalApproval")
    add("Review the project proposal", "#proposal-review");

  if (consultant && project.status === "ScopingInProgress")
    add(
      project.scopeRejectionReason
        ? "Revise and resend the milestone plan"
        : "Prepare and send the milestone plan",
      "#milestone-plan",
    );

  if (client && project.status === "ScopeValidationNeeded")
    add("Review the milestone plan", "#milestone-plan");

  for (const milestone of project.milestones || []) {
    const detail = `${project.title} · ${milestone.title}`;
    const anchor = `#milestone-${milestone.id}`;

    if (
      user.role === "dev" &&
      milestone.developerId === user.id &&
      milestone.status === "WaitingDeveloperAcceptAssignation"
    )
      add("Respond to your assignment", anchor, detail);

    if (
      consultant &&
      project.status === "WaitingForTeamAssignment" &&
      milestone.status === "WaitingDeveloperAssignation"
    )
      add("Retry developer assignment", anchor, detail);

    if (project.status !== "ProjectInProgress") continue;

    if (client && milestone.status === "WaitingClientAcceptSubmission")
      add("Review the milestone delivery", anchor, detail);

    if (
      consultant &&
      ["MilestoneInProgress", "SubmissionRejectedByClient"].includes(milestone.status)
    )
      add(
        milestone.status === "SubmissionRejectedByClient"
          ? "Address corrections and resend"
          : "Prepare the milestone delivery",
        anchor,
        detail,
      );
  }

  if (project.status === "Completed") {
    for (const target of project.ratingTargets || [])
      if (!target.score) add(`Rate ${target.name}`, "#project-ratings");
  }

  return tasks;
}

export function isActiveMilestone(milestone) {
  return [
    "MilestoneInProgress",
    "WaitingClientAcceptSubmission",
    "SubmissionRejectedByClient",
  ].includes(milestone.status);
}

export function isCompletedMilestone(milestone) {
  return milestone.status === "MilestoneCompleted";
}

export function matchesProject(project, filter, search, user) {
  const pending = projectActions(project, user).length > 0;
  const match =
    filter === "all" ||
    (filter === "completed"
      ? project.status === "Completed"
      : filter === "action"
        ? pending
        : project.status !== "Completed");

  return (
    match &&
    `${project.title} ${project.summary || ""} ${(project.milestones || [])
      .map((m) => m.title)
      .join(" ")}`
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );
}

export function projectSummary(project) {
  const money = (amount) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  const milestones = project.milestones || [];
  const total =
    milestones.reduce((sum, m) => sum + Math.round(Number(m.amount) * 100), 0) / 100;

  return [
    "SMARTER DAO — PROJECT SUMMARY",
    project.title,
    "",
    `Status: ${project.status === "Completed" ? "Completed" : "In progress"}`,
    `Client: ${project.client?.name || "—"}`,
    `Consultant: ${project.consultant?.name || "—"}`,
    "",
    project.summary || "",
    project.description || "",
    "",
    `Visible milestones: ${milestones.length}`,
    `Total for these milestones: ${money(total)}`,
    ...milestones.flatMap((m, i) => [
      "",
      `${i + 1}. ${m.title}`,
      `Developer: ${m.developer?.name || "Not assigned"}`,
      `Amount: ${money(m.amount)}`,
      `Due: ${m.dueDate?.slice(0, 10) || "—"}`,
      `Delivery: ${m.status === "MilestoneCompleted" ? "Accepted" : "Pending"}`,
      m.description || "",
    ]),
    "",
    "Generated from the information available to your account.",
  ].join("\n");
}
