import PaymentBadge from "../../components/PaymentBadge";
import MilestoneDetails from "../../components/MilestoneDetails";
import { projectActions } from "../../utils/projectExperience";
import ProgressSummary from "../../components/ProgressSummary";
import { useState } from "react";
import DeliveryPanel from "./DeliveryPanel";
import { scopeDate, scopeMoney, scopeTotal } from "../../utils/projectFormat";

export default function TeamPanel({ project, user, saving, act }) {
  const [rejectId, setRejectId] = useState(null);
  const [reason, setReason] = useState("");
  if (
    !["WaitingForTeamAssignment", "ProjectInProgress", "Completed"].includes(
      project.status,
    )
  )
    return null;
  const consultant = user.role === "dev" && project.consultantId === user.id;
  const milestones = project.milestones || [];
  const actions = projectActions(project, user);
  const dates = milestones.map((m) => m.dueDate).sort();
  const pending = milestones.some(
    (m) =>
      m.status === "WaitingDeveloperAssignation" ||
      (!m.developerId && m.status === "WaitingDeveloperAcceptAssignation"),
  );
  return (
    <section className="project-show-card" id="milestone-plan" tabIndex={-1}>
      <h3>
        {consultant || user.role === "client"
          ? project.status === "WaitingForTeamAssignment"
            ? "Team assignments"
            : "Milestone deliveries"
          : "Your assigned milestones"}
      </h3>
      <div className="project-show-meta">
        <div>
          <span className="muted">
            {consultant || user.role === "client"
              ? "Total planned cost"
              : "Total cost of your milestones"}
          </span>
          <div>{scopeMoney(scopeTotal(milestones))}</div>
        </div>
        <div>
          <span className="muted">
            {consultant || user.role === "client"
              ? "Final planned delivery"
              : "Last delivery for your milestones"}
          </span>
          <div>{scopeDate(dates[dates.length - 1])}</div>
        </div>
      </div>
      <p>
        {project.status === "Completed"
          ? "The client has accepted every milestone delivery. The project is completed."
          : project.status === "ProjectInProgress"
            ? "All milestone assignments have been accepted. The project is in progress."
            : "The approved plan is being assigned. Each developer must accept their milestones."}
      </p>
      {pending && (
        <p role="status">
          Some milestones are waiting for eligible developers. Developers who
          rejected a milestone will not receive that milestone again.
        </p>
      )}
      {consultant && pending && (
        <button
          className="btn pill"
          disabled={saving}
          onClick={() => act("team/assign")}
        >
          Retry pending assignments
        </button>
      )}
      <ProgressSummary
        milestones={milestones}
        personal={!consultant && user.role !== "client"}
      />
      <ol className="milestone-list">
        {milestones.map((m, index) => (
          <li key={m.id} className="milestone-card" id={`milestone-${m.id}`}>
            <MilestoneDetails
              milestone={m}
              index={index}
              needsAction={actions.some((action) =>
                action.to.endsWith(`#milestone-${m.id}`),
              )}
            >
              <section className="plan-block">
                <h5>Agreed work</h5>
                <p className="preserve-lines">{m.description}</p>
              </section>
              <dl className="milestone-meta">
                <div>
                  <dt>Developer</dt>
                  <dd>{m.developer?.name || "Not assigned yet"}</dd>
                </div>
                <div>
                  <dt>Cost</dt>
                  <dd>{scopeMoney(m.amount)}</dd>
                </div>
                <div>
                  <dt>Delivery date</dt>
                  <dd>{scopeDate(m.dueDate)}</dd>
                </div>
              </dl>
              {m.developerId === user.id &&
                user.role === "dev" &&
                m.status === "WaitingDeveloperAcceptAssignation" && (
                  <>
                    <div className="row gap" style={{ flexWrap: "wrap" }}>
                      <button
                        className="btn green pill"
                        disabled={saving}
                        onClick={() =>
                          act(`milestones/${m.id}/assignment`, {
                            decision: "accept",
                          })
                        }
                      >
                        Accept assignment
                      </button>
                      <button
                        className="btn pill"
                        disabled={saving}
                        onClick={() => {
                          setRejectId(m.id);
                          setReason("");
                        }}
                      >
                        Reject assignment
                      </button>
                    </div>
                    {rejectId === m.id && (
                      <form
                        onSubmit={(event) => {
                          event.preventDefault();
                          act(`milestones/${m.id}/assignment`, {
                            decision: "reject",
                            reason,
                          });
                        }}
                      >
                        <label className="field">
                          <span>Reason (optional)</span>
                          <textarea
                            className="input"
                            maxLength={2000}
                            value={reason}
                            onChange={(event) => setReason(event.target.value)}
                          />
                        </label>
                        <div className="row gap">
                          <button
                            className="btn pill danger-subtle"
                            disabled={saving}
                          >
                            Confirm rejection
                          </button>
                          <button
                            className="btn pill"
                            type="button"
                            disabled={saving}
                            onClick={() => setRejectId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </>
                )}
              {m.developerId === user.id &&
                m.status === "MilestoneInProgress" && (
                  <p className="muted">
                    You have accepted this milestone. Coordinate the work with
                    your consultant, who submits it to the client.
                  </p>
                )}
              <PaymentBadge payment={m.payment} />
              <DeliveryPanel
                project={project}
                milestone={m}
                user={user}
                saving={saving}
                act={act}
              />
            </MilestoneDetails>
          </li>
        ))}
      </ol>
    </section>
  );
}
