import { ArrowDown, RefreshCw } from "lucide-react";
import {
  ProjectJourney,
  NextAction,
  ProjectTeam,
  ProjectCompletion,
} from "../../components/ProjectExperience";
import LoadingState from "../../components/LoadingState";
import RatingsPanel from "./RatingsPanel";
import ClientLayout from "../../components/ClientLayout";
import StatusBadge from "../../components/StatusBadge";
import { useEffect, useRef, useState } from "react";
import { Link, useParams, useLocation } from "react-router-dom";
import { api } from "../../api/client";
import { useAuth } from "../../auth/AuthContext";
import DeveloperLayout from "../../components/DeveloperLayout";
import { STATUS, BUDGET, DELIVERY } from "./proposalLabels";
import ScopePanel from "./ScopePanel";
import TeamPanel from "./TeamPanel";

export default function ProjectShow() {
  const { projectId } = useParams();
  const location = useLocation();
  const { user } = useAuth();
  const developer = user.role === "dev";
  const Wrapper = developer ? DeveloperLayout : ClientLayout;
  const [project, setProject] = useState(null);
  const [notice, setNotice] = useState("");
  const coordinator = project?.consultantId === user.id && developer;
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reason, setReason] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const pending = useRef(false);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setNotice(attempt === 0 ? location.state?.notice || "" : "");
    setProject(null);
    setRejecting(false);
    setReason("");
    api
      .get(`/api/projects/${projectId}`)
      .then(({ data }) => {
        if (active) setProject(data.project);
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
  }, [projectId, attempt, location.state]);

  useEffect(() => {
    if (!project || !location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    if (target) {
      target.scrollIntoView({ block: "start" });
      if (target.hasAttribute("tabindex")) target.focus({ preventScroll: true });
    }
  }, [project, location.hash]);

  async function act(action, extra = {}) {
    if (pending.current) return;
    pending.current = true;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const { data } = await api.post(`/api/projects/${project.id}/${action}`, {
        version: project.version,
        ...extra,
      });
      setProject(data.project);
      setNotice(
        data.message ||
          {
            submit: "Proposal submitted successfully.",
            review: "Proposal review saved.",
            "scope/submit": "Milestone plan sent to the client.",
            "scope/withdraw": "Milestone plan withdrawn for editing.",
            "scope/review": "Scope review saved.",
            "team/assign": "Pending assignments updated.",
            ratings: "Rating saved successfully.",
          }[action] ||
          (action.endsWith("/assignment")
            ? "Assignment response saved."
            : action.endsWith("/review")
              ? "Delivery review saved successfully."
              : "Delivery submitted successfully."),
      );
      setRejecting(false);
      setReason("");
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }
  const editable =
    project && !developer && ["Draft", "ProposalRejected"].includes(project.status);
  return (
    <Wrapper>
      <div className="projects-page">
        <div className="projects-topbar">
          <h1 className="projects-title">Project details</h1>
          <div className="row gap">
            <Link className="btn pill" to={developer ? "/dev/projects" : "/projects"}>
              Back to dashboard
            </Link>
            <button
              className="btn pill"
              disabled={saving || loading}
              onClick={() => setAttempt((v) => v + 1)}
            >
              <RefreshCw aria-hidden="true" size={15} /> Refresh
            </button>
            {project?.milestones?.length > 0 && (
              <a className="btn" href="#milestone-plan">
                Milestones <ArrowDown size={15} aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
        {notice && (
          <p className="feedback feedback-success" role="status">
            {notice}
            {!project && " Return to the dashboard to see your remaining assignments."}
          </p>
        )}
        {loading && <LoadingState label="Loading project…" />}
        {error && (
          <div className="feedback feedback-error" role="alert">
            <p>{error}</p>
            {!project && !loading && (
              <button className="btn pill" onClick={() => setAttempt((v) => v + 1)}>
                Try again
              </button>
            )}
          </div>
        )}
        {saving && (
          <p role="status" className="saving-notice">
            Saving your changes…
          </p>
        )}
        {!loading && project && (
          <div className="project-show-wrap">
            <ProjectJourney project={project} />
            <ProjectCompletion project={project} user={user} />
            <section className="project-show-card project-overview">
              <div className="project-show-header">
                <h2 className="project-show-title">{project.title}</h2>
                <StatusBadge
                  status={project.status}
                  label={STATUS[project.status] || project.status}
                />
              </div>
              <p className="project-show-summary muted">{project.summary}</p>
              <NextAction project={project} user={user} />
              <div className="project-show-meta">
                <div>
                  <span className="muted">Client</span>
                  <div>{project.client?.name}</div>
                </div>
                <div>
                  <span className="muted">Consultant</span>
                  <div>{project.consultant?.name || "Not assigned yet"}</div>
                </div>
                <div style={{ gridColumn: project.url ? "auto" : "1 / -1" }}>
                  <span className="muted">Project type</span>
                  <div>{project.projectType || "—"}</div>
                </div>
                {project.url && (
                  <div>
                    <span className="muted">URL</span>
                    <div style={{ overflowWrap: "anywhere" }}>{project.url}</div>
                  </div>
                )}
                <div>
                  <span className="muted">Budget</span>
                  <div>{BUDGET[project.budget] || project.budget || "—"}</div>
                </div>
                <div>
                  <span className="muted">Delivery</span>
                  <div>
                    {project.deliveryTime === "specific" && project.deliveryDate
                      ? new Date(project.deliveryDate).toLocaleString("en-GB")
                      : DELIVERY[project.deliveryTime] || "—"}
                  </div>
                </div>
              </div>
            </section>
            <details className="project-show-card project-brief">
              <summary>Project brief and objectives</summary>
              <section>
                <h3>Project description</h3>
                <p style={{ whiteSpace: "pre-wrap" }}>{project.description || "—"}</p>
              </section>
              <section>
                <h3>Key objectives</h3>
                <ol>
                  {project.objectives.map((item) => (
                    <li key={item.id}>{item.text}</li>
                  ))}
                </ol>
                {!project.objectives.length && (
                  <p className="muted">No objectives defined.</p>
                )}
              </section>
              <section>
                <h3>Technical or functional constraints</h3>
                <ul>
                  {project.constraints.map((item) => (
                    <li key={item.id}>{item.text}</li>
                  ))}
                </ul>
                {!project.constraints.length && (
                  <p className="muted">No constraints defined.</p>
                )}
              </section>
            </details>
            <ProjectTeam project={project} user={user} />
            {[
              "Draft",
              "ProposalPending",
              "ProposalRejected",
              "WaitingForProposalApproval",
              "ScopingInProgress",
            ].includes(project.status) && (
              <section className="project-show-card" id="proposal-review" tabIndex={-1}>
                <h3>Proposal review</h3>
                {project.status === "ProposalRejected" && (
                  <div className="correction-callout" role="status">
                    <p>
                      <strong>The consultant has requested changes:</strong>
                    </p>
                    <p style={{ whiteSpace: "pre-wrap" }}>{project.rejectionReason}</p>
                  </div>
                )}
                {project.status === "Draft" && (
                  <p>Review your proposal, then send it to a consultant.</p>
                )}
                {project.status === "ProposalPending" && (
                  <p>
                    No eligible consultant is available. Your proposal is saved; try
                    assigning again once a consultant has completed their profile and
                    enabled the option.
                  </p>
                )}
                {project.status === "WaitingForProposalApproval" && (
                  <p>
                    {developer
                      ? "Review the proposal and approve it, or explain which changes are needed."
                      : "Your consultant is reviewing this proposal. You can refresh this page to check the result."}
                  </p>
                )}
                {project.status === "ScopingInProgress" && (
                  <p>
                    The proposal has been approved. The next stage is planning milestones.
                  </p>
                )}
                {!developer && (
                  <div className="row gap" style={{ flexWrap: "wrap" }}>
                    {editable && (
                      <Link className="btn pill" to={`/projects/${project.id}/edit`}>
                        Edit proposal
                      </Link>
                    )}
                    {(editable || project.status === "ProposalPending") && (
                      <button
                        className="btn green pill"
                        disabled={saving}
                        onClick={() => act("submit")}
                      >
                        {saving
                          ? "Sending..."
                          : project.status === "ProposalPending"
                            ? "Retry assignment"
                            : project.status === "ProposalRejected"
                              ? "Resubmit proposal"
                              : "Submit proposal"}
                      </button>
                    )}
                  </div>
                )}
                {coordinator && project.status === "WaitingForProposalApproval" && (
                  <>
                    <div className="row gap">
                      <button
                        className="btn green pill"
                        disabled={saving}
                        onClick={() => act("review", { decision: "approve" })}
                      >
                        Approve proposal
                      </button>
                      <button
                        className="btn pill"
                        disabled={saving}
                        onClick={() => setRejecting((v) => !v)}
                      >
                        Request changes
                      </button>
                    </div>
                    {rejecting && (
                      <form
                        onSubmit={(event) => {
                          event.preventDefault();
                          if (reason.trim())
                            act("review", { decision: "reject", reason });
                        }}
                      >
                        <label className="field">
                          <span>Changes needed</span>
                          <textarea
                            className="input"
                            required
                            maxLength={10000}
                            rows={3}
                            value={reason}
                            onChange={(event) => setReason(event.target.value)}
                          />
                        </label>
                        <button className="btn pill" disabled={saving || !reason.trim()}>
                          Send change request
                        </button>
                      </form>
                    )}
                  </>
                )}
              </section>
            )}
            {(!developer || coordinator) && (
              <ScopePanel
                key={`${project.id}:${project.version}`}
                project={project}
                developer={developer}
                saving={saving}
                act={act}
              />
            )}
            <TeamPanel
              key={`team:${project.id}:${project.version}`}
              project={project}
              user={user}
              saving={saving}
              act={act}
            />
            <RatingsPanel
              key={`ratings:${project.id}:${project.version}`}
              project={project}
              user={user}
              saving={saving}
              act={act}
            />
          </div>
        )}
      </div>
    </Wrapper>
  );
}
