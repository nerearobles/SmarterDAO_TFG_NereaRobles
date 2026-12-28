import { Link } from "react-router-dom";
import StatusBadge from "./StatusBadge";
import ProgressSummary from "./ProgressSummary";
export default function ProjectCard({
  title,
  summary,
  subtitle,
  status,
  metadata = [],
  milestones,
  personal,
  to,
  action = "View project",
}) {
  return (
    <article className="project-card dashboard-project-card">
      <div className="project-card-body">
        <span className="card-kicker">{personal ? "Assigned milestone" : "Project"}</span>
        <h3 className="project-card-title">{title || "Untitled project"}</h3>
        <StatusBadge status={status} />
        {subtitle && <p className="card-subtitle">{subtitle}</p>}
        {summary && <p className="muted project-card-summary">{summary}</p>}
        <dl className="project-card-meta">
          {metadata.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value || "—"}</dd>
            </div>
          ))}
        </dl>
        <ProgressSummary milestones={milestones} personal={personal} compact />
      </div>
      <div className="project-card-actions">
        <Link className="btn green pill" to={to} aria-label={`${action}: ${title}`}>
          {action} <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}
