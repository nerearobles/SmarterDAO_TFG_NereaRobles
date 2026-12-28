import ConfirmButton from "../../components/ConfirmButton";
import LoadingState from "../../components/LoadingState";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../../api/client";
import DeveloperLayout from "../../components/DeveloperLayout";
import { scopeMoney, scopeTotal } from "../../utils/projectFormat";

const blank = () => ({
  key: crypto.randomUUID(),
  title: "",
  description: "",
  amount: "",
  dueDate: "",
});
export default function MilestonesEdit() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const pending = useRef(false);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setProject(null);
    api
      .get(`/api/projects/${projectId}`)
      .then(({ data }) => {
        if (!active) return;
        setProject(data.project);
        setItems(
          (data.project.milestones || []).map((m) => ({
            ...m,
            key: String(m.id),
            dueDate: m.dueDate.slice(0, 10),
            amount: String(m.amount),
          })),
        );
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
  }, [projectId, attempt]);
  const editable = project?.status === "ScopingInProgress";
  function change(index, field, value) {
    setItems((current) =>
      current.map((item, i) =>
        i === index ? { ...item, [field]: value } : item,
      ),
    );
  }
  function move(index, offset) {
    setItems((current) => {
      const next = [...current],
        target = index + offset;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }
  async function save(event) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setSaving(true);
    setError("");
    try {
      await api.put(`/api/projects/${projectId}/scope`, {
        version: project.version,
        milestones: items.map(
          ({ id, title, description, amount, dueDate }) => ({
            id,
            title,
            description,
            amount,
            dueDate,
          }),
        ),
      });
      navigate(`/dev/projects/${projectId}`, {
        state: {
          notice: "Milestone plan saved. You can now submit it to the client.",
        },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }
  return (
    <DeveloperLayout>
      <div className="projects-page">
        <div className="projects-topbar">
          <h1 className="projects-title">Edit milestones</h1>
          <Link className="btn pill" to={`/dev/projects/${projectId}`}>
            Back to project
          </Link>
        </div>
        {loading && <LoadingState label="Loading milestone plan…" />}
        {error && (
          <div role="alert">
            <p className="feedback feedback-error" role="alert">{error}</p>
            <ConfirmButton
              className="btn"
              disabled={saving}
              title="Reload the saved plan?"
              description="Unsaved changes will be lost."
              onConfirm={() => setAttempt((v) => v + 1)}
            >
              Reload saved plan
            </ConfirmButton>
          </div>
        )}
        {!loading && project && !editable && (
          <p>
            This plan cannot be edited in its current state. Return to the
            project to review its status.
          </p>
        )}
        {!loading && editable && (
          <form onSubmit={save} className="project-show-wrap">
            <section className="project-show-card">
              <h2>{project.title}</h2>
              <p>
                Define each deliverable, its cost in USD and its delivery date.
                Saving does not submit the plan to the client.
              </p>
              <p>
                Total planned cost:{" "}
                <strong>{scopeMoney(scopeTotal(items))}</strong>
              </p>
            </section>
            {!items.length && (
              <section className="project-show-card">
                <p>No milestones yet. Add your first milestone below.</p>
              </section>
            )}
            {items.map((item, index) => (
              <fieldset
                className="milestone-card milestone-editor"
                key={item.key}
                disabled={saving}
                style={{ minWidth: 0 }}
              >
                <legend>Milestone {index + 1}</legend>
                <label className="field">
                  <span>Title</span>
                  <input
                    className="input"
                    required
                    maxLength={200}
                    value={item.title}
                    onChange={(event) =>
                      change(index, "title", event.target.value)
                    }
                  />
                </label>
                <label className="field">
                  <span>Description / deliverable</span>
                  <textarea
                    className="input"
                    required
                    maxLength={10000}
                    rows={4}
                    value={item.description}
                    onChange={(event) =>
                      change(index, "description", event.target.value)
                    }
                  />
                </label>
                <div className="project-show-meta">
                  <label className="field">
                    <span>Cost (USD)</span>
                    <input
                      className="input"
                      type="number"
                      min="0.01"
                      max="9999999999.99"
                      step="0.01"
                      required
                      value={item.amount}
                      onChange={(event) =>
                        change(index, "amount", event.target.value)
                      }
                    />
                  </label>
                  <label className="field">
                    <span>Delivery date</span>
                    <input
                      className="input"
                      type="date"
                      required
                      value={item.dueDate}
                      onChange={(event) =>
                        change(index, "dueDate", event.target.value)
                      }
                    />
                  </label>
                </div>
                <div className="row gap" style={{ flexWrap: "wrap" }}>
                  <button
                    className="btn pill"
                    type="button"
                    aria-label={`Move milestone ${index + 1} up`}
                    disabled={!index}
                    onClick={() => move(index, -1)}
                  >
                    Move up
                  </button>
                  <button
                    className="btn pill"
                    type="button"
                    aria-label={`Move milestone ${index + 1} down`}
                    disabled={index === items.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    Move down
                  </button>
                  <ConfirmButton
                    className="btn danger-subtle"
                    title={`Delete milestone ${index + 1}?`}
                    description="This removes the milestone from your plan."
                    onConfirm={() => setItems((current) => current.filter((_, i) => i !== index))}
                  >
                    Delete milestone
                  </ConfirmButton>
                </div>
              </fieldset>
            ))}
            <div className="row gap" style={{ flexWrap: "wrap" }}>
              <button
                className="btn pill"
                type="button"
                disabled={saving || items.length >= 100}
                onClick={() => setItems((current) => [...current, blank()])}
              >
                + Add milestone
              </button>
              <button className="btn green pill" disabled={saving}>
                {saving ? "Saving..." : "Save milestone plan"}
              </button>
            </div>
          </form>
        )}
      </div>
    </DeveloperLayout>
  );
}
