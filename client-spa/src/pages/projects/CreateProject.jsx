import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import CancelTopbar from "../../components/CancelTopbar";
import BasicHeader from "../../components/headers/BasicHeader";
import ProgressSidebar from "../../components/ProgressSidebar";
import Button from "../../components/Button";
import { useAuth } from "../../auth/AuthContext";
import { projectDraftKeys, readDraftDetails } from "../../utils/projectDraft";

const PROJECT_TYPES = [
  "None",
  "Website",
  "Mobile App",
  "Backend API",
  "E-commerce",
  "Landing Page",
];

export default function CreateProject() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const keys = projectDraftKeys(user);
  const [form, setForm] = useState(() =>
    readDraftDetails(keys.details, {
      title: "",
      projectType: "None",
      summary: "",
      description: "",
      budget: "",
      deliveryTime: "specific",
      deliveryDate: new Date().toISOString().slice(0, 16),
    }),
  );

  useEffect(() => {
    sessionStorage.setItem(keys.details, JSON.stringify(form));
  }, [form, keys.details]);

  const [error, setError] = useState("");
  const onChange = (field) => (input) => {
    const value = typeof input === "string" ? input : input.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const submitStep1 = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setError("Title is required.");
    if (!form.summary.trim()) return setError("Summary is required.");
    if (!form.budget) return setError("Please select a budget.");

    navigate("/projects/new/objectives");
  };

  return (
    <div className="ct-page">
      <div className="ct-header-wrap">
        <CancelTopbar draftKeys={keys} backTo="/projects" />
      </div>

      <div className="ct-body">
        <ProgressSidebar current={1} />

        <section className="ct-main-card">
          <div className="ct-subheader">
            <BasicHeader title="Project basics" />
          </div>

          <form onSubmit={submitStep1}>
            {error && (
              <p className="feedback feedback-error" role="alert">
                {error}
              </p>
            )}
            <div className="ct-grid">
              <div className="ct-field col-span-2">
                <label htmlFor="project-title">Title:</label>
                <input
                  id="project-title"
                  className="ct-input"
                  required
                  placeholder="Title"
                  value={form.title}
                  onChange={onChange("title")}
                />
              </div>

              <div className="ct-field">
                <label htmlFor="project-type">Project type:</label>
                <select
                  id="project-type"
                  className={`ct-select ${form.projectType === "None" ? "is-placeholder" : ""}`}
                  value={form.projectType}
                  onChange={onChange("projectType")}
                >
                  {PROJECT_TYPES.map((pt) => (
                    <option key={pt} value={pt}>
                      {pt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="ct-field col-span-3">
                <label htmlFor="project-summary">Summary:</label>
                <textarea
                  className="ct-textarea"
                  id="project-summary"
                  placeholder="Summary"
                  value={form.summary}
                  onChange={onChange("summary")}
                />
              </div>

              <div className="ct-field col-span-3">
                <label htmlFor="project-description">Description:</label>
                <textarea
                  className="ct-textarea"
                  id="project-description"
                  placeholder="Description"
                  value={form.description}
                  onChange={onChange("description")}
                />
              </div>
            </div>

            <div className="ct-two-col">
              <div className="ct-col">
                <div className="ct-block">
                  <label className="ct-section-title">Budget (USD):</label>
                  <section className="ct-section">
                    <label className="ct-radio">
                      <input
                        type="radio"
                        name="budget"
                        value="below_10k"
                        checked={form.budget === "below_10k"}
                        onChange={onChange("budget")}
                      />
                      Below $10,000
                    </label>
                    <label className="ct-radio">
                      <input
                        type="radio"
                        name="budget"
                        value="10k_50k"
                        checked={form.budget === "10k_50k"}
                        onChange={onChange("budget")}
                      />
                      $10,000 - $50,000
                    </label>
                    <label className="ct-radio">
                      <input
                        type="radio"
                        name="budget"
                        value="50k_100k"
                        checked={form.budget === "50k_100k"}
                        onChange={onChange("budget")}
                      />
                      $50,000 - $100,000
                    </label>
                    <label className="ct-radio">
                      <input
                        type="radio"
                        name="budget"
                        value="above_100k"
                        checked={form.budget === "above_100k"}
                        onChange={onChange("budget")}
                      />
                      Above $100,000
                    </label>
                  </section>
                </div>

                <div className="ct-block">
                  <label className="ct-section-title">Delivery Date:</label>
                  <section className="ct-section ct-section-compact ct-flat">
                    <input
                      aria-label="Specific delivery date and time"
                      type="datetime-local"
                      className="ct-input"
                      value={form.deliveryDate}
                      onChange={onChange("deliveryDate")}
                    />
                  </section>
                </div>
              </div>

              <div className="ct-col">
                <div className="ct-block">
                  <label className="ct-section-title">Delivery time:</label>
                  <section className="ct-section">
                    <label className="ct-radio">
                      <input
                        type="radio"
                        name="deliveryTime"
                        value="within_1m"
                        checked={form.deliveryTime === "within_1m"}
                        onChange={onChange("deliveryTime")}
                      />
                      Within 1 month
                    </label>
                    <label className="ct-radio">
                      <input
                        type="radio"
                        name="deliveryTime"
                        value="1_3m"
                        checked={form.deliveryTime === "1_3m"}
                        onChange={onChange("deliveryTime")}
                      />
                      1-3 months from start
                    </label>
                    <label className="ct-radio">
                      <input
                        type="radio"
                        name="deliveryTime"
                        value="3_6m"
                        checked={form.deliveryTime === "3_6m"}
                        onChange={onChange("deliveryTime")}
                      />
                      3-6 months from start
                    </label>
                    <label className="ct-radio">
                      <input
                        type="radio"
                        name="deliveryTime"
                        value="specific"
                        checked={form.deliveryTime === "specific"}
                        onChange={onChange("deliveryTime")}
                      />
                      Specific date
                    </label>
                  </section>
                </div>
              </div>
            </div>

            <div className="ct-actions">
              <Button type="submit" className="btn green">
                Next: Define Objectives
              </Button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
