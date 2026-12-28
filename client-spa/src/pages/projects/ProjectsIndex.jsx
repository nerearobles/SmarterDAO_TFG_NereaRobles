import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import ClientLayout from "../../components/ClientLayout";
import ProjectCard from "../../components/ProjectCard";
import { useAuth } from "../../auth/AuthContext";
import DashboardOverview, {
  DashboardActions,
  ProjectFilters,
} from "../../components/DashboardOverview";
import LoadingState from "../../components/LoadingState";
import { matchesProject } from "../../utils/projectExperience";
import { BUDGET, DELIVERY } from "./proposalLabels";
export default function ProjectsIndex() {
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
  const { user } = useAuth();
  const [filter, setFilter] = useState("all"),
    [search, setSearch] = useState("");
  const visible = projects.filter((p) => matchesProject(p, filter, search, user));
  return (
    <ClientLayout>
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">Dashboard</h1>
          <p className="muted">Your projects, plans and deliveries.</p>
        </div>
        <DashboardActions
          loading={loading}
          unavailable={Boolean(error)}
          onRefresh={() => setAttempt((v) => v + 1)}
        >
          <Link className="btn green" to="/projects/new">
            <Plus size={17} aria-hidden="true" /> New Project
          </Link>
        </DashboardActions>
      </div>
      <div className="dashboard-content">
        {loading ? (
          <LoadingState label="Loading projects…" />
        ) : error ? (
          <div role="alert" className="feedback feedback-error">
            <p>{error}</p>
            <button className="btn pill" onClick={() => setAttempt((v) => v + 1)}>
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
              count={visible.length}
            />
            <div className="section-heading">
              <h2>Your projects</h2>
              <span className="muted">{projects.length} total</span>
            </div>
            {!projects.length ? (
              <div className="empty-state">
                <h3>Your next project starts here</h3>
                <p className="muted">
                  Create a proposal to get started with a consultant.
                </p>
                <Link className="btn green pill" to="/projects/new">
                  Create your first project
                </Link>
              </div>
            ) : (
              <div className="projects-grid">
                {visible.map((p) => (
                  <ProjectCard
                    key={p.id}
                    title={p.title}
                    summary={p.summary}
                    status={p.status}
                    milestones={p.milestones}
                    to={`/projects/${p.id}`}
                    metadata={[
                      ["Type", p.projectType],
                      ["Budget", BUDGET[p.budget] || p.budget],
                      [
                        "Delivery",
                        p.deliveryTime === "specific" && p.deliveryDate
                          ? new Date(p.deliveryDate).toLocaleDateString("en-GB")
                          : DELIVERY[p.deliveryTime],
                      ],
                    ]}
                  />
                ))}
              </div>
            )}
            {projects.length > 0 && !visible.length && (
              <div className="empty-state">
                <h3>No matching projects</h3>
                <p className="muted">Try a different search or status.</p>
                <button
                  className="btn pill"
                  onClick={() => {
                    setSearch("");
                    setFilter("all");
                  }}
                >
                  Clear filters
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </ClientLayout>
  );
}
