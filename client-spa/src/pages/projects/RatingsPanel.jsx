import { useId, useState } from "react";

function RatingForm({ target, saving, act }) {
  const name = useId();
  const [score, setScore] = useState(target.score || 0);
  return (
    <form
      className="rating-card"
      onSubmit={(event) => {
        event.preventDefault();
        if (score) act("ratings", { evaluateeId: target.userId, score });
      }}
    >
      <fieldset disabled={saving}>
        <legend>{target.name}</legend>
        <div className="rating-stars">
          {[1, 2, 3, 4, 5].map((value) => (
            <label
              key={value}
              className={`star-option${value <= score ? " selected" : ""}`}
            >
              <input
                className="sr-only"
                type="radio"
                name={name}
                value={value}
                checked={score === value}
                onChange={() => setScore(value)}
              />
              <span aria-hidden="true">★</span>
              <span className="sr-only">
                {value} {value === 1 ? "star" : "stars"}
              </span>
            </label>
          ))}
        </div>
        <p className="muted">
          {score ? `${score} / 5 stars` : "Choose a score from 1 to 5."}
          {target.score ? ` Saved: ${target.score} / 5.` : ""}
        </p>
        <button
          className="btn green pill"
          disabled={saving || !score || score === target.score}
        >
          {saving ? "Saving…" : target.score ? "Update rating" : "Save rating"}
        </button>
      </fieldset>
    </form>
  );
}

export default function RatingsPanel({ project, user, saving, act }) {
  if (project.status !== "Completed") return null;
  const targets = project.ratingTargets || [];
  const received = (project.ratings || []).filter(
    (rating) => rating.evaluateeId === user.id,
  );
  return (
    <section className="project-show-card" id="project-ratings" tabIndex={-1}>
      <h3>Project ratings</h3>
      {targets.length > 0 && (
        <>
          <p className="muted">
            {user.role === "client"
              ? "Rate the consultant who coordinated this project."
              : "Rate the developers who worked on this project."}{" "}
            You can update your saved scores.
          </p>
          <div className="ratings-grid">
            {targets.map((target) => (
              <RatingForm key={target.userId} target={target} saving={saving} act={act} />
            ))}
          </div>
        </>
      )}
      {received.length > 0 && (
        <div className="received-ratings">
          <h4>Ratings received</h4>
          {received.map((rating) => (
            <p key={rating.id}>
              <span className="rating-score" aria-hidden="true">
                {"★".repeat(rating.score)}
                {"☆".repeat(5 - rating.score)}
              </span>{" "}
              <strong>{rating.score} / 5</strong> ·{" "}
              {rating.evaluator?.name || "Project participant"}
            </p>
          ))}
        </div>
      )}
      {!targets.length && !received.length && (
        <p className="muted">No ratings received for this project yet.</p>
      )}
    </section>
  );
}
