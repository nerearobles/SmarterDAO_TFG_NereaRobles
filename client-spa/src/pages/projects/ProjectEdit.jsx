import ClientLayout from "../../components/ClientLayout";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../../api/client";
import { BUDGET, DELIVERY } from "./proposalLabels";

function ListEditor({ title, items, onChange }) {
  function move(index, offset) {
    const next = [...items];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    onChange(next);
  }
  return (
    <section className="project-show-card">
      <h3>{title}</h3>
      {items.map((text, index) => (
        <div
          key={index}
          className="row gap"
          style={{ marginBottom: 10, flexWrap: "wrap" }}
        >
          <input
            className="input"
            style={{ flex: 1, minWidth: 180 }}
            aria-label={`${title} ${index + 1}`}
            value={text}
            onChange={(event) =>
              onChange(
                items.map((value, i) => (i === index ? event.target.value : value)),
              )
            }
          />
          <button
            className="btn pill"
            type="button"
            aria-label={`Move ${title} ${index + 1} up`}
            disabled={!index}
            onClick={() => move(index, -1)}
          >
            ↑
          </button>
          <button
            className="btn pill"
            type="button"
            aria-label={`Move ${title} ${index + 1} down`}
            disabled={index === items.length - 1}
            onClick={() => move(index, 1)}
          >
            ↓
          </button>
          <button
            className="btn pill"
            type="button"
            onClick={() => onChange(items.filter((_, i) => i !== index))}
          >
            Remove
          </button>
        </div>
      ))}
      <button className="btn pill" type="button" onClick={() => onChange([...items, ""])}>
        Add {title.toLowerCase()}
      </button>
    </section>
  );
}
export default function ProjectEdit() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  useEffect(() => {
    let active = true;
    api
      .get(`/api/projects/${projectId}`)
      .then(({ data }) => {
        if (!active) return;
        if (!["Draft", "ProposalRejected"].includes(data.project.status)) {
          setError("This proposal cannot be edited in its current phase.");
          return;
        }
        const p = data.project;
        const date = p.deliveryDate ? new Date(p.deliveryDate) : null;
        const localDate = date
          ? new Date(date.getTime() - date.getTimezoneOffset() * 60000)
              .toISOString()
              .slice(0, 16)
          : "";
        setForm({
          ...p,
          deliveryDate: localDate,
          objectives: p.objectives.map((item) => item.text),
          constraints: p.constraints.map((item) => item.text),
        });
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, [projectId]);
  const update = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));
  async function save(event) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...form,
        deliveryDate:
          form.deliveryTime === "specific" && form.deliveryDate
            ? new Date(form.deliveryDate).toISOString()
            : null,
      };
      await api.put(`/api/projects/${projectId}`, payload);
      navigate(`/projects/${projectId}`, {
        state: { notice: "Proposal changes saved." },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }
  return (
    <ClientLayout>
      <div className="projects-page">
        <div className="projects-topbar">
          <h1>Edit proposal</h1>
          <Link className="btn pill" to={`/projects/${projectId}`}>
            Cancel
          </Link>
        </div>
        {error && (
          <p className="feedback feedback-error" role="alert">
            {error}
          </p>
        )}
        {!form && !error && <p>Loading proposal...</p>}
        {form && (
          <form onSubmit={save}>
            <fieldset disabled={saving} style={{ border: 0, padding: 0, minWidth: 0 }}>
              <section className="project-show-card">
                {[
                  ["Title", "title"],
                  ["Summary", "summary"],
                  ["Description", "description"],
                  ...(form.url != null ? [["URL", "url"]] : []),
                ].map(([label, key]) => (
                  <label className="field" key={key}>
                    <span>{label}</span>
                    <textarea
                      className="input"
                      rows={key === "description" ? 4 : 2}
                      required={["title", "summary"].includes(key)}
                      value={form[key] || ""}
                      onChange={(event) => update(key, event.target.value)}
                    />
                  </label>
                ))}
                <label className="field">
                  <span>Project type</span>
                  <input
                    className="input"
                    value={form.projectType || ""}
                    onChange={(event) => update("projectType", event.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Budget</span>
                  <select
                    className="input"
                    value={form.budget || ""}
                    onChange={(event) => update("budget", event.target.value)}
                  >
                    <option value="">Select budget</option>
                    {Object.entries(BUDGET).map(([value, label]) => (
                      <option value={value} key={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Delivery time</span>
                  <select
                    className="input"
                    value={form.deliveryTime || ""}
                    onChange={(event) => update("deliveryTime", event.target.value)}
                  >
                    <option value="">Select delivery time</option>
                    {Object.entries(DELIVERY).map(([value, label]) => (
                      <option value={value} key={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                {form.deliveryTime === "specific" && (
                  <label className="field">
                    <span>Delivery date</span>
                    <input
                      className="input"
                      type="datetime-local"
                      required
                      value={form.deliveryDate}
                      onChange={(event) => update("deliveryDate", event.target.value)}
                    />
                  </label>
                )}
              </section>
              <ListEditor
                title="Objectives"
                items={form.objectives}
                onChange={(items) => update("objectives", items)}
              />
              <ListEditor
                title="Constraints"
                items={form.constraints}
                onChange={(items) => update("constraints", items)}
              />
              <p className="muted">
                Saving changes does not send the proposal. Use Submit or Resubmit on the
                project page when it is ready.
              </p>
              <button className="btn green pill" disabled={saving}>
                {saving ? "Saving..." : "Save changes"}
              </button>
            </fieldset>
          </form>
        )}
      </div>
    </ClientLayout>
  );
}
