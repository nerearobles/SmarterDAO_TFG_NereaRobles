import ProfilePhotoInput from "../../../components/ProfilePhotoInput";
import LoadingState from "../../../components/LoadingState";
import ClientLayout from "../../../components/ClientLayout";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../../../components/Button";
import TextInput from "../../../components/TextInput";
import { api } from "../../../api/client";

import { useAuth } from "../../../auth/AuthContext";

export default function ClientProfileEdit() {
  const navigate = useNavigate();
  const { setUserFromProfile } = useAuth();

  const [form, setForm] = useState({
    avatarUrl: null,
    companyName: "",
    yourName: "",
    department: "",
    website: "",
    description: "",
    location: "",
  });

  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [photoStatus, setPhotoStatus] = useState({ reading: false, error: "" });

  useEffect(() => {
    async function loadProfile() {
      try {
        setLoading(true);
        setErr("");

        const res = await api.get("/api/profile");
        const p = res.data.profile;

        if (p) {
          setForm({
            avatarUrl: p.avatarUrl || null,
            companyName: p.companyName || "",
            yourName: p.name || "",
            department: p.department || "",
            website: p.website || "",
            description: p.description || "",
            location: p.location || "",
          });
        }
      } catch (e) {
        console.error("Load profile for edit error:", e);
        setErr("Could not load profile.");
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (photoStatus.reading || photoStatus.error) return;
    setErr("");

    try {
      setSaving(true);

      const res = await api.put("/api/profile", {
        avatarUrl: form.avatarUrl,
        name: form.yourName?.trim() || undefined,
        companyName: form.companyName?.trim() || "",
        department: form.department?.trim() || "",
        website: form.website?.trim() || "",
        description: form.description?.trim() || "",
        location: form.location?.trim() || "",
      });

      setUserFromProfile(res.data.profile);
      navigate("/profile");
    } catch (error) {
      console.error("Save profile error:", error);
      setErr(error.message || "Could not save profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ClientLayout>
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">Edit Profile</h1>
          <p className="muted" style={{ marginTop: 6 }}>
            Update your client information.
          </p>
        </div>

        <div className="dashboard-header-actions">
          <Button className="btn pill" onClick={() => navigate("/profile")}>
            Cancel
          </Button>
        </div>
      </div>

      <div className="dashboard-content">
        {loading && <LoadingState label="Loading profile…" />}

        {!loading && (
          <form className="vstack gap" onSubmit={submit}>
            <div className="profile-grid">
              <div className="profile-left">
                <ProfilePhotoInput
                  value={form.avatarUrl}
                  onChange={(avatarUrl) =>
                    setForm((current) => ({ ...current, avatarUrl }))
                  }
                  onStatusChange={setPhotoStatus}
                  disabled={saving}
                />

                <TextInput
                  label="Company/Org Name"
                  placeholder="Your company name"
                  value={form.companyName}
                  onChange={(v) => setForm({ ...form, companyName: v })}
                />

                <TextInput
                  label="Your Name"
                  placeholder="Jane Doe"
                  value={form.yourName}
                  onChange={(v) => setForm({ ...form, yourName: v })}
                />

                <TextInput
                  label="Your Department"
                  placeholder="ex. Marketing"
                  value={form.department}
                  onChange={(v) => setForm({ ...form, department: v })}
                />

                <TextInput
                  label="Company/Org website"
                  placeholder="www.companywebsite.com"
                  value={form.website}
                  onChange={(v) => setForm({ ...form, website: v })}
                />
              </div>

              <div className="profile-right">
                <h3 className="section-title">
                  Tell us about your Company/Organization
                </h3>
                <p className="helper" style={{ marginTop: 0 }}>
                  Help us keep your profile updated
                </p>

                <label className="field">
                  <span>Description</span>
                  <textarea
                    className="input"
                    rows={6}
                    placeholder="Type here…"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                  <small className="helper" style={{ marginTop: 6 }}>
                    Share a short overview of your company/organization — your mission,
                    industry focus, and any relevant projects or goals.
                  </small>
                </label>

                <TextInput
                  label="Location"
                  placeholder="Where are you based? (City, Country)"
                  value={form.location}
                  onChange={(v) => setForm({ ...form, location: v })}
                />
              </div>
            </div>

            {err && <p className="feedback feedback-error" role="alert">{err}</p>}

            <div className="row space" style={{ marginTop: 8 }}>
              <button
                type="button"
                className="btn pill"
                onClick={() => navigate("/profile")}
              >
                ← Back
              </button>

              <Button
                type="submit"
                className="btn green pill"
                disabled={saving || photoStatus.reading || !!photoStatus.error}
              >
                {saving ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </ClientLayout>
  );
}
