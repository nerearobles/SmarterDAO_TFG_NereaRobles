import { useId, useState } from "react";

import ConfirmButton from "../../components/ConfirmButton";
import StatusBadge from "../../components/StatusBadge";
function Delivery({ delivery, number }) {
  let href = null;
  try {
    const parsed = new URL(delivery.url);
    if (
      ["http:", "https:"].includes(parsed.protocol) &&
      !parsed.username &&
      !parsed.password
    )
      href = parsed.href;
  } catch {
    /* Earlier deliveries may have no link. */
  }
  return (
    <section className="delivery-card" aria-label={`Delivery ${number}`}>
      <div className="delivery-heading">
        <h4>Delivery {number}</h4>
        <StatusBadge status={delivery.status} />
      </div>
      <div className="delivery-timestamps">
        <span>
          Submitted{" "}
          <time dateTime={delivery.submittedAt}>
            {new Date(delivery.submittedAt).toLocaleString("en-GB")}
          </time>
        </span>
        {delivery.reviewedAt && (
          <span>
            Reviewed{" "}
            <time dateTime={delivery.reviewedAt}>
              {new Date(delivery.reviewedAt).toLocaleString("en-GB")}
            </time>
          </span>
        )}
      </div>
      <p className="preserve-lines">{delivery.description}</p>
      {href && (
        <a
          className="delivery-link"
          href={href}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open delivery link <span aria-hidden="true">↗</span>
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
      {delivery.reviewReason && (
        <div className="correction-callout">
          <strong>Corrections requested by the client</strong>
          <p className="preserve-lines">{delivery.reviewReason}</p>
        </div>
      )}
    </section>
  );
}
export default function DeliveryPanel({ project, milestone, user, saving, act }) {
  const formId = useId();
  const [errors, setErrors] = useState({});
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [reason, setReason] = useState("");
  const [correcting, setCorrecting] = useState(false);
  const deliveries = milestone.deliveries || [];
  const latest = deliveries[0];
  const canSubmit =
    project.status === "ProjectInProgress" &&
    user.role === "dev" &&
    project.consultantId === user.id &&
    ["MilestoneInProgress", "SubmissionRejectedByClient"].includes(milestone.status);
  const canReview =
    project.status === "ProjectInProgress" &&
    user.role === "client" &&
    project.clientId === user.id &&
    milestone.status === "WaitingClientAcceptSubmission" &&
    latest?.status === "Submitted";
  const base = `milestones/${milestone.id}/delivery`;
  function submit(event, review = false) {
    event.preventDefault();
    const next = {};
    if (review) {
      if (!reason.trim()) next.reason = "Describe the corrections needed.";
    } else {
      if (!description.trim()) next.description = "Describe the work you are delivering.";
      if (!url.trim()) next.url = "Enter the link to the work you are delivering.";
      else {
        try {
          const parsed = new URL(url.trim());
          if (!/^https?:\/\//i.test(url.trim()) || parsed.username || parsed.password)
            next.url = "Use an http or https link without login details.";
        } catch {
          next.url =
            "Enter a complete link, for example https://github.com/your-project.";
        }
      }
    }
    setErrors(next);
    if (Object.keys(next).length) {
      document.getElementById(`${formId}-${Object.keys(next)[0]}`)?.focus();
      return;
    }
    act(
      review ? `${base}/review` : base,
      review
        ? { deliveryId: latest.id, decision: "reject", reason }
        : { description, url: url.trim() },
    );
  }
  if (!latest && !canSubmit && !canReview) return null;
  return (
    <div className="delivery-panel">
      {latest && <Delivery delivery={latest} number={deliveries.length} />}
      {deliveries.length > 1 && (
        <details className="delivery-history">
          <summary>Previous deliveries ({deliveries.length - 1})</summary>
          {deliveries.slice(1).map((delivery, index) => (
            <Delivery
              key={delivery.id}
              delivery={delivery}
              number={deliveries.length - index - 1}
            />
          ))}
        </details>
      )}
      {canSubmit && (
        <form noValidate onSubmit={(event) => submit(event)}>
          <h4>
            {milestone.status === "SubmissionRejectedByClient"
              ? "Submit corrected delivery"
              : "Submit milestone delivery"}
          </h4>
          <label className="field">
            <span>Delivery description</span>
            <textarea
              id={`${formId}-description`}
              aria-invalid={!!errors.description}
              aria-describedby={
                errors.description ? `${formId}-description-error` : undefined
              }
              className="input"
              required
              rows={3}
              maxLength={10000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe the work completed and how the client can review it."
            />
            {errors.description && (
              <span id={`${formId}-description-error`} className="field-error">
                {errors.description}
              </span>
            )}
          </label>
          <label className="field">
            <span>Delivery link (required)</span>
            <input
              id={`${formId}-url`}
              aria-invalid={!!errors.url}
              aria-describedby={`${formId}-url-help${errors.url ? ` ${formId}-url-error` : ""}`}
              className="input"
              type="url"
              required
              maxLength={2048}
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://github.com/..."
            />
            <span id={`${formId}-url-help`} className="field-help">
              Link to a repository, demo or shared document the client can access.
            </span>
            {errors.url && (
              <span id={`${formId}-url-error`} className="field-error">
                {errors.url}
              </span>
            )}
          </label>
          <button className="btn green pill" disabled={saving}>
            {saving
              ? "Submitting…"
              : milestone.status === "SubmissionRejectedByClient"
                ? "Resubmit delivery"
                : "Submit delivery"}
          </button>
        </form>
      )}
      {canReview && (
        <div>
          <p>Review this delivery before accepting it or requesting corrections.</p>
          <div className="row gap" style={{ flexWrap: "wrap" }}>
            <ConfirmButton
              disabled={saving}
              title="Accept this delivery?"
              description="This completes the milestone and marks it as paid. Review the work before confirming."
              onConfirm={() =>
                act(`${base}/review`, { deliveryId: latest.id, decision: "accept" })
              }
            >
              {saving ? "Saving…" : "Accept delivery"}
            </ConfirmButton>
            <button
              className="btn pill"
              disabled={saving}
              onClick={() => setCorrecting((v) => !v)}
            >
              Request corrections
            </button>
          </div>
          {correcting && (
            <form noValidate onSubmit={(event) => submit(event, true)}>
              <label className="field">
                <span>Corrections needed</span>
                <textarea
                  id={`${formId}-reason`}
                  aria-invalid={!!errors.reason}
                  aria-describedby={errors.reason ? `${formId}-reason-error` : undefined}
                  className="input"
                  required
                  rows={3}
                  maxLength={10000}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                />
                {errors.reason && (
                  <span id={`${formId}-reason-error`} className="field-error">
                    {errors.reason}
                  </span>
                )}
              </label>
              <button className="btn pill" disabled={saving}>
                Send correction request
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
