import { STATUS, MILESTONE_STATUS, DELIVERY_STATUS } from "../constants/projectLabels";

const labels = { ...STATUS, ...MILESTONE_STATUS, ...DELIVERY_STATUS };

export default function StatusBadge({ status, label }) {
  const tone = ["Completed", "MilestoneCompleted", "Accepted"].includes(status)
    ? "success"
    : ["ProposalRejected", "SubmissionRejectedByClient", "ChangesRequested"].includes(
          status,
        )
      ? "warning"
      : ["ProjectInProgress", "MilestoneInProgress", "ScopingInProgress"].includes(status)
        ? "active"
        : status === "Draft"
          ? "neutral"
          : "waiting";
  return (
    <span className={`status-badge status-${tone}`}>
      <span aria-hidden="true" className="status-dot" />
      {label || labels[status] || status || "Unknown status"}
    </span>
  );
}
