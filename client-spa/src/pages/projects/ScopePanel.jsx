import { useRef, useState } from "react";
import ConfirmButton from "../../components/ConfirmButton";
import { Link } from "react-router-dom";

import { scopeMoney, scopeDate, scopeTotal } from "../../utils/projectFormat";

export default function ScopePanel({ project, developer, saving, act }) {
  const [reason, setReason] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const formLock = useRef(false);
  if (!["ScopingInProgress", "ScopeValidationNeeded"].includes(project.status))
    return null;
  const milestones = project.milestones || [];
  const dates = milestones.map((m) => m.dueDate).sort();
  async function reject(event) {
    event.preventDefault();
    if (formLock.current || !reason.trim()) return;
    formLock.current = true;
    try {
      await act("scope/review", { decision: "reject", reason });
    } finally {
      formLock.current = false;
    }
  }
  return (
    <section className="project-show-card" id="milestone-plan" tabIndex={-1}>
      <h3>Milestone plan</h3>
      {project.scopeRejectionReason && (
        <div className="correction-callout" role="status">
          <p>
            <strong>The client has requested changes:</strong>
          </p>
          <p style={{ whiteSpace: "pre-wrap" }}>
            {project.scopeRejectionReason}
          </p>
        </div>
      )}
      {!milestones.length ? (
        <p className="muted">No milestones defined yet.</p>
      ) : (
        <>
          <div className="project-show-meta">
            <div>
              <span className="muted">Total planned cost</span>
              <div>{scopeMoney(scopeTotal(milestones))}</div>
            </div>
            <div>
              <span className="muted">Final planned delivery</span>
              <div>{scopeDate(dates[dates.length - 1])}</div>
            </div>
          </div>
          <ol className="milestone-list">
            {milestones.map((m) => (
              <li className="milestone-card scope-milestone" key={m.id}>
                <h4 className="milestone-title">{m.title}</h4>
                <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                  {m.description}
                </p>
                <dl className="milestone-meta">
                  <div>
                    <dt>Cost</dt>
                    <dd>{scopeMoney(m.amount)}</dd>
                  </div>
                  <div>
                    <dt>Delivery date</dt>
                    <dd>{scopeDate(m.dueDate)}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ol>
        </>
      )}
      {project.status === "ScopingInProgress" &&
        (developer ? (
          <>
            <p>
              Define the work, cost and delivery date for each milestone. Save
              your changes before submitting the plan to the client.
            </p>
            <div className="row gap" style={{ flexWrap: "wrap" }}>
              <Link
                className="btn pill"
                to={`/dev/projects/${project.id}/milestones/edit`}
              >
                Edit milestones
              </Link>
              <button
                className="btn green pill"
                disabled={saving || !milestones.length}
                onClick={() => act("scope/submit")}
              >
                {saving ? "Sending…" : "Submit scope"}
              </button>
            </div>
          </>
        ) : (
          <p>
            Your consultant is preparing the milestone plan. Refresh this page
            to check for updates.
          </p>
        ))}
      {project.status === "ScopeValidationNeeded" &&
        (developer ? (
          <>
            <p>
              The client is reviewing this plan. You can withdraw it to make
              changes before they accept it.
            </p>
            <button
              className="btn pill"
              disabled={saving}
              onClick={() => act("scope/withdraw")}
            >
              Withdraw scope submission
            </button>
          </>
        ) : (
          <>
            <p>
              Review the milestones, total cost and delivery dates before
              accepting the plan.
            </p>
            <div className="row gap" style={{ flexWrap: "wrap" }}>
              <ConfirmButton
                disabled={saving}
                title="Approve this milestone plan?"
                description={`You are agreeing to ${milestones.length} milestones for a total of ${scopeMoney(scopeTotal(milestones))}. The team will then receive their assignments.`}
                onConfirm={() => act("scope/review", { decision: "accept" })}
              >
                Accept scope
              </ConfirmButton>
              <button
                className="btn pill"
                disabled={saving}
                onClick={() => setRejecting((v) => !v)}
              >
                Request scope changes
              </button>
            </div>
            {rejecting && (
              <form onSubmit={reject}>
                <label className="field">
                  <span>Changes requested</span>
                  <textarea
                    className="input"
                    required
                    maxLength={10000}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                  />
                </label>
                <button
                  className="btn pill"
                  disabled={saving || !reason.trim()}
                >
                  Send scope change request
                </button>
              </form>
            )}
          </>
        ))}
    </section>
  );
}
