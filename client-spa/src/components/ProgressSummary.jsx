export default function ProgressSummary({
  milestones = [],
  personal = false,
  compact = false,
}) {
  if (!milestones.length) return null;
  const completed = milestones.filter((m) => m.status === "MilestoneCompleted").length;
  return (
    <div className={`progress-summary${compact ? " compact" : ""}`}>
      <div className="progress-caption">
        <span>{personal ? "Your progress" : "Project progress"}</span>
        <strong>
          {completed} / {milestones.length} completed
        </strong>
      </div>
      <progress
        value={completed}
        max={milestones.length}
        aria-label={`${personal ? "Your" : "Project"} milestones completed`}
      />
    </div>
  );
}
