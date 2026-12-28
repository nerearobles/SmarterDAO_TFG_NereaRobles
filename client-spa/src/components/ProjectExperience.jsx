import { Link } from "react-router-dom";
import {
  projectActions,
  projectStage,
  projectSummary,
} from "../utils/projectExperience";
import { scopeMoney, scopeTotal } from "../utils/projectFormat";

export function ProjectJourney({ project }) {
  const stage = projectStage(project.status);
  return (
    <nav className="project-journey" aria-label="Project phases">
      <ol>
        {[
          "Proposal",
          "Milestone plan",
          "Team assignment",
          "Development & review",
          "Completed",
        ].map((label, index) => (
          <li
            key={label}
            className={
              index < stage ? "done" : index === stage ? "current" : ""
            }
            aria-current={index === stage ? "step" : undefined}
          >
            <span aria-hidden="true">{index < stage ? "✓" : index + 1}</span>
            <strong>{label}</strong>
            <small>
              {index < stage
                ? "Done"
                : index === stage
                  ? "Current phase"
                  : "Upcoming"}
            </small>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function NextAction({ project, user }) {
  const actions = projectActions(project, user);
  return (
    <aside className="next-action">
      <strong>{actions.length ? "Your next step" : "Current situation"}</strong>
      <p>
        {actions[0]?.label ||
          project.nextAction?.label ||
          "No action is required from you right now."}
      </p>
      {actions[0] && (
        <Link className="delivery-link" to={actions[0].to}>
          {actions[0].detail} →
        </Link>
      )}
    </aside>
  );
}

export function ProjectTeam({ project, user }) {
  const people = new Map();
  for (const milestone of project.milestones || [])
    if (milestone.developerId) {
      const person = people.get(milestone.developerId) || {
        name: milestone.developer?.name || "Assigned developer",
        count: 0,
      };
      person.count++;
      people.set(milestone.developerId, person);
    }
  const personal = user.role === "dev" && project.consultantId !== user.id;
  const initials = (name) =>
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase();
  return (
    <section className="project-show-card">
      <span className="card-kicker">PEOPLE</span>
      <h3>{personal ? "Your project contacts" : "Project team"}</h3>
      <div className="project-team">
        <article className="team-person">
          <span className="person-avatar" aria-hidden="true">
            {initials(project.consultant?.name || "?")}
          </span>
          <div>
            <strong>{project.consultant?.name || "Not assigned yet"}</strong>
            <p>Consultant · Coordination & deliveries</p>
          </div>
        </article>
        {[...people].map(([id, person]) => (
          <article className="team-person" key={id}>
            <span className="person-avatar" aria-hidden="true">
              {initials(person.name)}
            </span>
            <div>
              <strong>{person.name}</strong>
              <p>
                Developer · {person.count}{" "}
                {person.count === 1 ? "milestone" : "milestones"}
                {id === user.id ? " · You" : ""}
              </p>
            </div>
          </article>
        ))}
      </div>
      {personal && (
        <p className="muted">
          Showing the consultant and your own assignments.
        </p>
      )}
    </section>
  );
}

export function ProjectCompletion({ project, user }) {
  if (project.status !== "Completed") return null;
  const milestones = project.milestones || [];
  const remaining = (project.ratingTargets || []).filter(
    (target) => !target.score,
  ).length;
  const personal = user.role === "dev" && project.consultantId !== user.id;
  function download() {
    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + projectSummary(project)], {
        type: "text/plain;charset=utf-8",
      }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `smarter-dao-project-${project.id}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <section className="completion-panel" aria-labelledby="completion-title">
      <span className="completion-check" aria-hidden="true">
        ✓
      </span>
      <div>
        <span className="card-kicker">PROJECT COMPLETED</span>
        <h2 id="completion-title">Every milestone has been accepted</h2>
        <p>
          The client has approved the final deliveries. Your project history
          remains available below.
        </p>
        <dl className="completion-stats">
          <div>
            <dt>
              {personal ? "Your accepted milestones" : "Accepted milestones"}
            </dt>
            <dd>{milestones.length}</dd>
          </div>
          <div>
            <dt>{personal ? "Your total amount" : "Total amount"}</dt>
            <dd>{scopeMoney(scopeTotal(milestones))}</dd>
          </div>
          <div>
            <dt>Ratings to give</dt>
            <dd>{remaining}</dd>
          </div>
        </dl>
        <div className="row gap">
          <button className="btn pill" onClick={download}>
            Download project summary
          </button>
          {remaining > 0 && (
            <a className="btn green pill" href="#project-ratings">
              Give your ratings
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
