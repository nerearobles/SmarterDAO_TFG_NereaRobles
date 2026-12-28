import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import CancelTopbar from "../../components/CancelTopbar";
import BasicHeader from "../../components/headers/BasicHeader";
import ProgressSidebar from "../../components/ProgressSidebar";
import Button from "../../components/Button";
import { useAuth } from "../../auth/AuthContext";
import { projectDraftKeys, readDraftItems } from "../../utils/projectDraft";

export default function DefineObjectives() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const { user } = useAuth();

  const keys = projectDraftKeys(user);
  const [objectives, setObjectives] = useState(() => {
    const saved = readDraftItems(keys.objectives, "title");
    return saved.length ? saved : [{ title: "" }];
  });
  const [constraints, setConstraints] = useState(() => {
    const saved = readDraftItems(keys.constraints, "text");
    return saved.length ? saved : [{ text: "" }];
  });

  useEffect(() => {
    sessionStorage.setItem(keys.objectives, JSON.stringify(objectives));
  }, [objectives, keys.objectives]);

  useEffect(() => {
    sessionStorage.setItem(keys.constraints, JSON.stringify(constraints));
  }, [constraints, keys.constraints]);

  const updateObjective = (i, title) =>
    setObjectives((prev) => prev.map((o, idx) => (idx === i ? { title } : o)));

  const addObjective = () => setObjectives((prev) => [...prev, { title: "" }]);
  const removeObjective = (i) =>
    setObjectives((prev) =>
      prev.length > 1 ? prev.filter((_, idx) => idx !== i) : prev,
    );

  const updateConstraint = (i, val) =>
    setConstraints((prev) => prev.map((c, idx) => (idx === i ? { text: val } : c)));

  const addConstraint = () => setConstraints((prev) => [...prev, { text: "" }]);
  const removeConstraint = (i) =>
    setConstraints((prev) =>
      prev.length > 1 ? prev.filter((_, idx) => idx !== i) : prev,
    );

  const move = (setter, index, offset) =>
    setter((items) => {
      const target = index + offset;
      if (target < 0 || target >= items.length) return items;
      const next = [...items];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  const goBack = () => navigate("/projects/new");

  const goNext = (e) => {
    e.preventDefault();

    const hasTitle = objectives.some((o) => o.title.trim().length > 0);
    if (!hasTitle) {
      setError("Please add at least one objective.");
      e.currentTarget.querySelector("input")?.focus();
      return;
    }
    navigate("/projects/new/review");
  };

  return (
    <div className="ct-page">
      <div className="ct-header-wrap">
        <CancelTopbar draftKeys={keys} backTo="/projects/new" />
      </div>

      <div className="ct-body">
        <ProgressSidebar current={2} />

        <section className="ct-main-card">
          <div className="ct-subheader">
            <BasicHeader title="Objectives and constraints" />
          </div>

          <form onSubmit={goNext}>
            {error && (
              <p className="feedback feedback-error" role="alert">
                {error}
              </p>
            )}
            <div className="ct-field col-span-3" style={{ marginBottom: 8 }}>
              <label>Key Objectives</label>
              <div className="helper">
                Write these in terms of user value or outcomes. For example: “Build a
                simple front-end to interact with my contract”.
              </div>
            </div>

            <section className="ct-section" style={{ marginBottom: 18 }}>
              <div className="ct-list">
                {objectives.map((o, i) => (
                  <div className="ct-item" key={`obj-${i}`}>
                    <input
                      className="ct-input"
                      aria-label={`Objective ${i + 1} description`}
                      placeholder="Description of the objective"
                      value={o.title}
                      onChange={(e) => updateObjective(i, e.target.value)}
                    />
                    <div className="ct-row-end">
                      <button
                        type="button"
                        className="icon-btn"
                        disabled={i === 0}
                        onClick={() => move(setObjectives, i, -1)}
                        aria-label="Move objective up"
                      >
                        <ArrowUp size={16} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        disabled={i === objectives.length - 1}
                        onClick={() => move(setObjectives, i, 1)}
                        aria-label="Move objective down"
                      >
                        <ArrowDown size={16} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => removeObjective(i)}
                        aria-label={`Remove objective ${i + 1}`}
                        title="Remove"
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="ct-actions-left">
                <Button type="button" className="btn pill" onClick={addObjective}>
                  Add New Objective
                </Button>
              </div>
            </section>

            <div className="ct-field col-span-3" style={{ marginBottom: 8 }}>
              <label>Technical or functional constraints (optional)</label>
            </div>

            <section className="ct-section" style={{ marginBottom: 18 }}>
              <div className="ct-list">
                {constraints.map((c, i) => (
                  <div className="ct-item" key={`con-${i}`}>
                    <input
                      className="ct-input"
                      aria-label={`Constraint ${i + 1}`}
                      placeholder="Description of the constraint"
                      value={c.text}
                      onChange={(e) => updateConstraint(i, e.target.value)}
                    />
                    <div className="ct-row-end">
                      <button
                        type="button"
                        className="icon-btn"
                        disabled={i === 0}
                        onClick={() => move(setConstraints, i, -1)}
                        aria-label="Move constraint up"
                      >
                        <ArrowUp size={16} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        disabled={i === constraints.length - 1}
                        onClick={() => move(setConstraints, i, 1)}
                        aria-label="Move constraint down"
                      >
                        <ArrowDown size={16} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => removeConstraint(i)}
                        aria-label={`Remove constraint ${i + 1}`}
                        title="Remove"
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="ct-actions-left">
                <Button type="button" className="btn pill" onClick={addConstraint}>
                  Add Technical/Functional Constraint
                </Button>
              </div>
            </section>

            <div className="ct-actions space-between">
              <Button type="button" className="btn pill" onClick={goBack}>
                Back
              </Button>
              <Button type="submit" className="btn green">
                Review draft →
              </Button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
