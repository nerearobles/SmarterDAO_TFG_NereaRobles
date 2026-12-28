import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import CancelTopbar from "../../components/CancelTopbar";
import BasicHeader from "../../components/headers/BasicHeader";
import ProgressSidebar from "../../components/ProgressSidebar";
import Button from "../../components/Button";
import { useAuth } from "../../auth/AuthContext";
import {
  clearProjectDraft,
  projectDraftKeys,
  readDraftDetails,
  readDraftItems,
} from "../../utils/projectDraft";
import { api } from "../../api/client";

function formatDate(iso) {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    return d.toLocaleString("en-GB");
  } catch {
    return iso;
  }
}

const BUDGET_LABEL = {
  below_10k: "Below $10,000",
  "10k_50k": "$10,000 - $50,000",
  "50k_100k": "$50,000 - $100,000",
  above_100k: "Above $100,000",
};

const DELIVERY_LABEL = {
  within_1m: "Within 1 month",
  "1_3m": "1–3 months from start",
  "3_6m": "3–6 months from start",
  specific: "Specific date",
};

export default function ReviewSubmit() {
  const navigate = useNavigate();
  const submitting = useRef(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { user } = useAuth();

  const keys = projectDraftKeys(user);
  const details = readDraftDetails(keys.details);
  const objectives = readDraftItems(keys.objectives, "title")
    .map((item) => item.title.trim())
    .filter(Boolean);
  const constraints = readDraftItems(keys.constraints, "text")
    .map((item) => item.text.trim())
    .filter(Boolean);

  const budgetText = BUDGET_LABEL[details.budget] || "—";
  const deliveryText =
    details.deliveryTime === "specific"
      ? `${DELIVERY_LABEL.specific}: ${formatDate(details.deliveryDate)}`
      : DELIVERY_LABEL[details.deliveryTime] || "—";

  function goBackToBasics() {
    navigate("/projects/new");
  }

  async function submitProject() {
    if (submitting.current) return;
    if (!details.title || !details.summary) {
      setError(
        "Project data is missing. Return to the first step and complete the title and summary.",
      );
      return;
    }

    submitting.current = true;
    setSaving(true);
    setError("");
    try {
      const payload = {
        title: details.title,
        summary: details.summary,
        description: details.description,
        projectType: details.projectType,
        budget: details.budget,
        deliveryTime: details.deliveryTime,
        deliveryDate: details.deliveryDate,
        objectives,
        constraints,
      };

      const res = await api.post("/api/projects", payload);

      clearProjectDraft(keys);

      navigate(`/projects/${res.data.project.id}`, {
        state: {
          notice:
            "Project draft saved. Review it below, then submit your proposal.",
        },
      });
    } catch (error) {
      console.error("Submit project error:", error);
      setError(
        error.message || "Could not save the project. Please try again.",
      );
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="ct-page">
      <div className="ct-header-wrap">
        <CancelTopbar draftKeys={keys} backTo="/projects/new/objectives" />
      </div>

      <div className="ct-body">
        <ProgressSidebar current={3} />

        <section className="ct-main-card">
          {error && (
            <p className="feedback feedback-error" role="alert">
              {error}
            </p>
          )}
          <div className="ct-subheader">
            <BasicHeader title="Review your draft" />
            <div className="muted" style={{ marginTop: 6 }}>
              Save your project draft to your dashboard.
            </div>
          </div>

          <div className="rvw-stack" style={{ display: "grid", gap: 16 }}>
            <section className="ct-section">
              <div style={{ display: "grid", gap: 8 }}>
                <div style={{ fontSize: 20, fontWeight: 700 }}>
                  {details.title || "Untitled project"}
                </div>

                {details.summary && <div className="muted">{details.summary}</div>}

                <div style={{ marginTop: 10 }}>
                  <div className="muted" style={{ fontSize: 12 }}>
                    Project Type
                  </div>
                  <div>{details.projectType || "—"}</div>
                </div>
              </div>
            </section>

            <section className="ct-section">
              <div style={{ display: "grid", gap: 18 }}>
                <div>
                  <div className="muted" style={{ fontSize: 12 }}>
                    Project Description
                  </div>
                  <div style={{ whiteSpace: "pre-wrap" }}>
                    {details.description || "—"}
                  </div>
                </div>

                {objectives.length > 0 && (
                  <div>
                    <div className="muted" style={{ fontSize: 12 }}>
                      Key Objectives
                    </div>
                    <ol style={{ marginTop: 6, paddingLeft: 18 }}>
                      {objectives.map((o, i) => (
                        <li key={i} style={{ margin: "4px 0" }}>
                          {o || "—"}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {constraints.length > 0 && (
                  <div>
                    <div className="muted" style={{ fontSize: 12 }}>
                      Technical or functional constraints
                    </div>
                    <ul style={{ marginTop: 6, paddingLeft: 18 }}>
                      {constraints.map((c, i) => (
                        <li key={i} style={{ margin: "4px 0" }}>
                          {c || "—"}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 12,
                  }}
                >
                  <div>
                    <div className="muted" style={{ fontSize: 12 }}>
                      Total available budget
                    </div>
                    <div>{budgetText}</div>
                  </div>

                  <div>
                    <div className="muted" style={{ fontSize: 12 }}>
                      Delivery time
                    </div>
                    <div>{deliveryText}</div>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <div
            className="ct-actions"
            style={{ justifyContent: "space-between" }}
          >
            <Button className="btn pill" onClick={goBackToBasics}>
              Edit project basics
            </Button>
            <Button
              className="btn green pill"
              onClick={submitProject}
              disabled={saving}
            >
              {saving ? "Saving..." : "Save project draft"}
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
