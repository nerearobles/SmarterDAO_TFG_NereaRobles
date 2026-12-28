import {
  CircleCheckBig,
  FolderCheck,
  FolderKanban,
  ListChecks,
  Milestone,
  RefreshCw,
  Search,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  isActiveMilestone,
  isCompletedMilestone,
  projectActions,
} from "../utils/projectExperience";

export function DashboardActions({ loading, unavailable, onRefresh, children }) {
  return (
    <div className="dashboard-header-actions">
      <button
        type="button"
        className="btn search-shortcut"
        aria-label="Search projects or milestones"
        disabled={loading || unavailable}
        onClick={() => document.getElementById("project-search")?.focus()}
      >
        <Search size={17} aria-hidden="true" />
      </button>
      <button type="button" className="btn" disabled={loading} onClick={onRefresh}>
        <RefreshCw size={15} aria-hidden="true" /> {loading ? "Loading…" : "Refresh"}
      </button>
      {children}
    </div>
  );
}

export default function DashboardOverview({ projects, user }) {
  const [expanded, setExpanded] = useState(false);
  const actions = projects.flatMap((project) => projectActions(project, user));
  const developer = user.role === "dev";
  const consultant = developer && user.canConsult === true;
  const coordinated = consultant
    ? projects.filter((project) => project.consultantId === user.id)
    : [];
  const completedProjects = coordinated.filter((p) => p.status === "Completed").length;

  const milestones = projects.flatMap((project) => project.milestones || []);
  const own = developer
    ? milestones.filter((m) => m.developerId === user.id)
    : milestones;
  const completed = own.filter(isCompletedMilestone).length;
  const active = developer
    ? own.filter(isActiveMilestone).length
    : projects.filter((p) => p.status !== "Completed").length;

  return (
    <>
      <dl className={consultant ? "workspace-stats consultant-stats" : "workspace-stats"}>
        <div>
          <dt>
            {consultant ? <Milestone aria-hidden="true" /> : <FolderKanban aria-hidden="true" />}
            {developer ? "Active milestones" : "Active projects"}
          </dt>
          <dd>{active}</dd>
        </div>
        <div className="stat-attention">
          <dt><ListChecks aria-hidden="true" />Your next actions</dt>
          <dd>{actions.length}</dd>
        </div>
        <div className="stat-completed">
          <dt><CircleCheckBig aria-hidden="true" />Completed milestones</dt>
          <dd>
            {completed}
            <small> / {own.length}</small>
          </dd>
        </div>
        {consultant && (
          <>
            <div className="stat-projects">
              <dt><FolderKanban aria-hidden="true" />Active projects</dt>
              <dd>{coordinated.length - completedProjects}</dd>
            </div>
            <div className="stat-completed">
              <dt><FolderCheck aria-hidden="true" />Completed projects</dt>
              <dd>{completedProjects}</dd>
            </div>
          </>
        )}
      </dl>
      <section className="attention-panel" aria-labelledby="attention-title">
        <div className="section-heading">
          <h2 id="attention-title">Your next actions</h2>
          <span className="profile-count">{actions.length} pending</span>
        </div>
        {actions.length ? (
          <ul className="attention-list">
            {(expanded ? actions : actions.slice(0, 2)).map((action, index) => (
              <li key={`${action.to}:${index}`}>
                <div>
                  <strong>{action.label}</strong>
                  <p className="muted">{action.detail}</p>
                </div>
                <Link
                  className="btn"
                  to={action.to}
                  aria-label={`${action.label}: ${action.detail}`}
                >
                  Open <span aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">You are up to date. No actions are waiting for you.</p>
        )}
        {actions.length > 2 && (
          <button
            className="show-actions"
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? "Show fewer actions" : "Show all " + actions.length + " actions"}
          </button>
        )}
      </section>
    </>
  );
}

export function ProjectFilters({
  filter,
  search,
  onFilter,
  onSearch,
  count,
  milestoneFilters = [],
}) {
  const byMilestone = milestoneFilters.some((option) => option.value === filter);
  const unit = byMilestone ? "milestone" : "project";

  return (
    <div className="project-toolbar">
      <label className="field">
        <span>Search projects or milestones</span>
        <input
          className="input"
          id="project-search"
          type="search"
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Project or milestone name…"
        />
      </label>
      <label className="field">
        <span>Project status</span>
        <select
          className="input"
          value={filter}
          onChange={(event) => onFilter(event.target.value)}
        >
          <option value="all">All projects</option>
          <option value="active">Active projects</option>
          <option value="action">Needs your action</option>
          <option value="completed">Completed projects</option>
          {milestoneFilters.length > 0 && (
            <optgroup label="My milestones">
              {milestoneFilters.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </optgroup>
          )}
        </select>
      </label>
      <p className="muted" role="status">
        {count} {unit}{count === 1 ? "" : "s"} found
      </p>
    </div>
  );
}
