import { useState } from "react";
import { ChevronRight, Search } from "lucide-react";
import { STATUS, MILESTONE_STATUS } from "../../constants/projectLabels";
import { scopeDate, scopeMoney } from "../../utils/projectFormat";

function State({ value }) {
  const color = ["Completed", "MilestoneCompleted"].includes(value)
    ? "mx-ok"
    : ["ProjectInProgress", "MilestoneInProgress"].includes(value)
      ? "mx-working"
      : value === "Draft" || value === "CreatingMilestone"
        ? "mx-draft"
        : "mx-wait";
  return (
    <span className={"mx-tag " + color}>
      {STATUS[value] || MILESTONE_STATUS[value] || value}
    </span>
  );
}

function Milestone({ item, detailed }) {
  const { project, title, developer, dueDate, amount, status } = item;
  return (
    <div className={"mx-milestone" + (detailed ? " mx-detailed" : "")}>
      <b>
        {title}
        {detailed && <small>{project.title}</small>}
      </b>
      <div>
        {developer?.name || "Unassigned"}
        {detailed && (
          <small>Consultant · {project.consultant?.name || "Unassigned"}</small>
        )}
      </div>
      <span>{scopeDate(dueDate)}</span>
      <strong>{scopeMoney(amount)}</strong>
      <State value={status} />
    </div>
  );
}

function Project({ project }) {
  const done = project.milestones.filter(
    (m) => m.status === "MilestoneCompleted",
  ).length;
  const total = project.milestones.length;
  return (
    <details className="mx-project">
      <summary className="mx-line">
        <b>
          <ChevronRight size={16} />
          {project.title}
        </b>
        <span>{project.client.name}</span>
        <span>{project.consultant?.name || "Unassigned"}</span>
        <span className="mx-progress">
          {done} / {total}
          <span className="mx-track">
            <i
              className="mx-green"
              style={{ width: (total ? (done / total) * 100 : 0) + "%" }}
            />
          </span>
        </span>
        <State value={project.status} />
      </summary>
      <div className="mx-expanded">
        <p>{project.summary}</p>
        {total ? (
          <>
            <div className="mx-milestone mx-labels">
              <span>Milestone</span>
              <span>Developer</span>
              <span>Due date</span>
              <span>Amount</span>
              <span>Status</span>
            </div>
            {project.milestones.map((m) => (
              <Milestone item={m} key={m.id} />
            ))}
          </>
        ) : (
          <p>No milestones planned yet.</p>
        )}
      </div>
    </details>
  );
}

function Developer({ person, projects, milestones }) {
  const coordinated = projects.filter((p) => p.consultant?.id === person.id);
  const assigned = milestones.filter((m) => m.developer?.id === person.id);
  return (
    <details className="mx-person">
      <summary>
        <span className="mx-avatar">
          {person.name
            .split(/\s+/)
            .slice(0, 2)
            .map((s) => s[0])
            .join("")}
        </span>
        <b>
          {person.name}
          <small>{person.developerRole || "Developer"}</small>
        </b>
        <span>
          {person.canConsult ? "Developer & consultant" : "Developer"}
        </span>
        <span>{assigned.length} milestones</span>
        <span>{coordinated.length} projects led</span>
        <ChevronRight size={16} />
      </summary>
      <div className="mx-expanded">
        <p>
          {person.email}
          {person.availability && " · " + person.availability}
        </p>
        {person.skills && <p>{person.skills}</p>}
        <h3>Projects as consultant</h3>
        {coordinated.length ? (
          coordinated.map((p) => (
            <p key={p.id}>
              {p.title} · {STATUS[p.status]}
            </p>
          ))
        ) : (
          <p>None</p>
        )}
        <h3>Assigned milestones</h3>
        {assigned.length ? (
          assigned.map((m) => (
            <p key={m.id}>
              {m.title} · {m.project.title} · {MILESTONE_STATUS[m.status]}
            </p>
          ))
        ) : (
          <p>None</p>
        )}
      </div>
    </details>
  );
}

export default function MasterDirectory({
  view,
  projects,
  milestones,
  developers,
  consultantsOnly,
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState(
    consultantsOnly && view === "Developers" ? "consultant" : "",
  );
  const people = view === "Developers";
  const tasks = view === "Milestones";
  const source = people ? developers : tasks ? milestones : projects;
  const options = people
    ? { consultant: "Can consult", developer: "Developer only" }
    : tasks
      ? MILESTONE_STATUS
      : STATUS;
  const term = query.trim().toLowerCase();
  const results = source.filter((item) => {
    if (
      filter &&
      (people
        ? (filter === "consultant") !== item.canConsult
        : item.status !== filter)
    )
      return false;
    const project = tasks ? item.project : item;
    const fields = people
      ? [item.name, item.email, item.skills, item.developerRole]
      : [
          project.title,
          project.client.name,
          project.consultant?.name,
          ...(tasks
            ? [item.title, item.developer?.name]
            : project.milestones.flatMap((m) => [m.title, m.developer?.name])),
        ];
    return fields.some((field) => field?.toLowerCase().includes(term));
  });
  return (
    <section className="mx-card mx-panel">
      <div className="mx-heading">
        <h2>
          {view === "Overview" ? "All projects" : view}{" "}
          <small>{results.length}</small>
        </h2>
        <div className="mx-tools">
          <label>
            <Search size={16} />
            <input
              className="input"
              type="search"
              aria-label="Search directory"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                people
                  ? "Search people or skills"
                  : "Search projects, people or milestones"
              }
            />
          </label>
          <select
            className="input"
            aria-label="Filter directory"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">{people ? "All roles" : "All statuses"}</option>
            {Object.entries(options).map(([key, title]) => (
              <option key={key} value={key}>
                {title}
              </option>
            ))}
          </select>
        </div>
      </div>
      {!people && (
        <div
          className={
            "mx-labels " + (tasks ? "mx-milestone mx-detailed" : "mx-line")
          }
        >
          {(tasks
            ? [
                "Milestone / Project",
                "Developer / Consultant",
                "Due date",
                "Amount",
                "Status",
              ]
            : ["Project", "Client", "Consultant", "Milestones", "Status"]
          ).map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>
      )}
      {!results.length && <p className="mx-empty">No matches found.</p>}
      {results.map((item) =>
        people ? (
          <Developer
            key={item.id}
            person={item}
            projects={projects}
            milestones={milestones}
          />
        ) : tasks ? (
          <Milestone key={item.id} item={item} detailed />
        ) : (
          <Project key={item.id} project={item} />
        ),
      )}
    </section>
  );
}
