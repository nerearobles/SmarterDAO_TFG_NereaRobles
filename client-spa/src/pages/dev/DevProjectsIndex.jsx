import { useEffect, useState } from "react";
import { api } from "../../api/client";
import { useAuth } from "../../auth/AuthContext";
import DeveloperLayout from "../../components/DeveloperLayout";
import ProjectCard from "../../components/ProjectCard";
import DashboardOverview, {
  DashboardActions,
  ProjectFilters,
} from "../../components/DashboardOverview";
import LoadingState from "../../components/LoadingState";
import {
  isActiveMilestone,
  isCompletedMilestone,
  matchesProject,
} from "../../utils/projectExperience";
import { scopeDate, scopeMoney } from "../../utils/projectFormat";

const milestoneFilters = [
  { value: "my-active", label: "My active milestones", matches: isActiveMilestone },
  { value: "my-completed", label: "My completed milestones", matches: isCompletedMilestone },
];

export default function DevProjectsIndex() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api
      .get("/api/projects")
      .then(({ data }) => {
        if (active) setProjects(data.projects || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [attempt]);
  const [filter, setFilter] = useState("all"),
    [search, setSearch] = useState("");
  const milestoneFilter = milestoneFilters.find((option) => option.value === filter);
  const visible = milestoneFilter
    ? projects
    : projects.filter((p) => matchesProject(p, filter, search, user));
  const coordinated = visible.filter((p) => p.consultantId === user.id);
  const query = search.trim().toLowerCase();
  const assigned = visible.flatMap((project) =>
    (project.milestones || [])
      .filter((milestone) => {
        if (milestone.developerId !== user.id) return false;
        if (!milestoneFilter) return true;
        const text = [project.title, project.summary, milestone.title].join(" ");
        return milestoneFilter.matches(milestone) && text.toLowerCase().includes(query);
      })
      .map((milestone) => ({ project, milestone })),
  );

  return (
    <DeveloperLayout>
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">Dashboard</h1>
          <p className="muted">
            Your assignments and the projects you coordinate.
          </p>
        </div>
        <DashboardActions
          loading={loading}
          unavailable={Boolean(error)}
          onRefresh={() => setAttempt((v) => v + 1)}
        />
      </div>
      <div className="dashboard-content">
        {loading ? (
          <LoadingState label="Loading projects…" />
        ) : error ? (
          <div role="alert" className="feedback feedback-error">
            <p>{error}</p>
            <button
              className="btn pill"
              onClick={() => setAttempt((v) => v + 1)}
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            <DashboardOverview projects={projects} user={user} />
            <ProjectFilters
              filter={filter}
              search={search}
              onFilter={setFilter}
              onSearch={setSearch}
              milestoneFilters={milestoneFilters}
              count={milestoneFilter ? assigned.length : visible.length}
            />
            <div className="section-heading">
              <h2>{milestoneFilter?.label || "Your assigned milestones"}</h2>
              <span className="muted">{assigned.length} total</span>
            </div>
            {!assigned.length ? (
              <div className="empty-state">
                {milestoneFilter || query ? (
                  <p>No milestones match your filters.</p>
                ) : (
                  <>
                    <p>No assigned milestones yet.</p>
                    <p className="muted">
                      Try another filter or complete your professional profile to be
                      eligible for assignments.
                    </p>
                  </>
                )}
              </div>
            ) : (
              <div className="projects-grid">
                {assigned.map(({ project: p, milestone: m }) => (
                  <ProjectCard
                    key={m.id}
                    personal
                    title={m.title}
                    subtitle={p.title}
                    status={m.status}
                    summary={m.description}
                    metadata={[
                      ["Cost", scopeMoney(m.amount)],
                      ["Delivery", scopeDate(m.dueDate)],
                    ]}
                    to={`/dev/projects/${p.id}#milestone-${m.id}`}
                    action={
                      m.status === "WaitingDeveloperAcceptAssignation"
                        ? "Review assignment"
                        : "View milestone"
                    }
                  />
                ))}
              </div>
            )}
            {!milestoneFilter && (
              <>
                <div className="section-heading next-section">
                  <h2>Projects you coordinate</h2>
                  <span className="muted">{coordinated.length} total</span>
                </div>
                {!coordinated.length ? (
                  <div className="empty-state">
                    <p>No coordinated projects yet.</p>
                    <p className="muted">
                      Try another filter or enable consultant assignments in your
                      profile.
                    </p>
                  </div>
                ) : (
                  <div className="projects-grid">
                    {coordinated.map((p) => (
                      <ProjectCard
                        key={p.id}
                        title={p.title}
                        summary={p.summary}
                        status={p.status}
                        metadata={[
                          ["Client", p.client?.name],
                          ["Milestones", String((p.milestones || []).length)],
                        ]}
                        milestones={p.milestones}
                        to={`/dev/projects/${p.id}`}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </DeveloperLayout>
  );
}
