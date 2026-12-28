import ProfilePhotoInput from "../../components/ProfilePhotoInput";
import LoadingState from "../../components/LoadingState";
import { Navigate, useNavigate } from "react-router-dom";
import { Fragment, useState, useEffect, useRef } from "react";
import DeveloperLayout from "../../components/DeveloperLayout";
import Button from "../../components/Button";
import TextInput from "../../components/TextInput";
import { api } from "../../api/client";
import { useAuth } from "../../auth/AuthContext";

const roles = ["Frontend", "Backend", "Full-stack", "Smart Contracts", "DevOps", "Product/PM"];
const languages = {
  en: "English", es: "Spanish", fr: "French", de: "German", it: "Italian",
  pt: "Portuguese", zh: "Chinese", ja: "Japanese", ru: "Russian",
};

export default function DevProfile({ editing = false }) {
  const navigate = useNavigate();
  const {
    user,
    loading: sessionLoading,
    register,
    setUserFromProfile,
    devRegistration,
    setDevRegistration,
    devProfileDraft,
    setDevProfileDraft,
  } = useAuth();
  const submitting = useRef(false);
  const emailFromSignup = editing ? user?.email : devRegistration?.email;

  const [form, setForm] = useState(() => ({
    avatarUrl: null,
    name: "",
    github: "",
    portfolio: "",
    bio: "",
    background: "",
    role: "",
    skills: "",
    languages: [],
    location: "",
    availability: "",
    canConsult: false,
    ...(!editing ? devProfileDraft : {}),
    ...(!editing && devRegistration ? { name: devRegistration.name } : {}),
  }));

  const [profileLoaded, setProfileLoaded] = useState(!editing);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [photoStatus, setPhotoStatus] = useState({ reading: false, error: "" });

  useEffect(() => {
    if (!editing) return;
    let active = true;
    api
      .get("/api/profile")
      .then(({ data }) => {
        if (!active) return;
        const p = data.profile;
        setProfileLoaded(true);
        setForm({
          avatarUrl: p.avatarUrl || null,
          name: p.name || "",
          github: p.githubUsername || "",
          portfolio: p.portfolioUrl || "",
          bio: p.bio || "",
          background: p.background || "",
          role: p.developerRole || "",
          skills: p.skills || "",
          languages: p.languages ? p.languages.split(",") : [],
          location: p.location || "",
          availability: p.availability || "",
          canConsult: p.canConsult === true,
        });
      })
      .catch((error) => {
        if (active) setErr(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [editing]);

  useEffect(() => {
    if (!editing) setDevProfileDraft(form);
  }, [form, editing, setDevProfileDraft]);

  function toggleLanguage(code) {
    setForm((current) => ({
      ...current,
      languages: current.languages.includes(code)
        ? current.languages.filter((item) => item !== code)
        : [...current.languages, code],
    }));
  }

  const submit = async (e) => {
    e.preventDefault();
    if (photoStatus.reading || photoStatus.error) return;
    if (submitting.current) return;
    if (!form.name.trim()) {
      setErr("Name is required.");
      return;
    }
    submitting.current = true;
    setErr("");

    try {
      setSaving(true);

      const payload = {
        avatarUrl: form.avatarUrl,
        name: form.name?.trim() || undefined,
        githubUsername: form.github?.trim() || "",
        portfolioUrl: form.portfolio?.trim() || "",
        bio: form.bio?.trim() || "",
        background: form.background?.trim() || "",
        developerRole: form.role?.trim() || "",
        skills: form.skills?.trim() || "",
        languages: form.languages,
        location: form.location?.trim() || "",
        availability: form.availability?.trim() || "",
        canConsult: form.canConsult,
      };
      if (editing) {
        const res = await api.put("/api/profile", payload);
        setUserFromProfile(res.data.profile);
      } else {
        await register({
          ...devRegistration,
          name: form.name.trim(),
          role: "dev",
          profile: payload,
        });
        setDevRegistration(null);
        setDevProfileDraft(null);
      }

      navigate(editing ? "/dev/profile" : "/signup/dev/thanks");
    } catch (error) {
      setErr(error.message || "Could not save profile.");
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  };

  if (!editing && sessionLoading) return <p className="muted">Checking session...</p>;
  if (!editing && user) return <Navigate to="/dev/profile" replace />;
  if (!editing && !devRegistration) return <Navigate to="/signup/dev" replace />;
  const Wrapper = editing ? DeveloperLayout : Fragment;
  if (loading)
    return (
      <Wrapper>
        <LoadingState label="Loading profile…" />
      </Wrapper>
    );

  return (
    <Wrapper>
      <section className="auth-card dev-profile-card">
        {!editing && <span className="card-kicker">Step 2 of 2 · Developer profile</span>}
        <form onSubmit={submit}>
          <div className="dev-grid">
            <div className="dev-left">
              <h2 className="dev-title">Personal Information</h2>

              {emailFromSignup && (
                <p className="muted" style={{ marginTop: -6, marginBottom: 16 }}>
                  <b>Email:</b> {emailFromSignup}
                </p>
              )}

              <TextInput
                label="Name"
                placeholder="Jasper Din"
                value={form.name}
                onChange={(v) => setForm({ ...form, name: v })}
              />

              <TextInput
                label="Github username"
                placeholder="jasper123"
                value={form.github}
                onChange={(v) => setForm({ ...form, github: v })}
              />

              <TextInput
                label="Portfolio link (optional)"
                required={false}
                placeholder="www.yourportfolio.com"
                value={form.portfolio}
                onChange={(v) => setForm({ ...form, portfolio: v })}
              />

              <h3 className="section-title" style={{ marginTop: 16 }}>
                Tell us about yourself
              </h3>
              <p className="helper" style={{ marginTop: 0 }}>
                Help us get to know you better.
              </p>

              <label className="field">
                <span>Bio</span>
                <textarea
                  className="input"
                  rows={3}
                  placeholder="Type here"
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                />
                <small className="helper" style={{ marginTop: 6 }}>
                  Short intro (who you are, what you do).
                </small>
              </label>

              <label className="field">
                <span>Background</span>
                <textarea
                  className="input"
                  rows={3}
                  placeholder="Type here"
                  value={form.background}
                  onChange={(e) => setForm({ ...form, background: e.target.value })}
                />
                <small className="helper" style={{ marginTop: 6 }}>
                  Your experience, education, journey into Web3, etc.
                </small>
              </label>

              <label className="field">
                <span>Role</span>
                <select
                  className="input select"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  <option value="">Select a role</option>
                  {form.role && !roles.includes(form.role) && <option>{form.role}</option>}
                  {roles.map((role) => <option key={role}>{role}</option>)}
                </select>

                <small className="helper" style={{ marginTop: 6 }}>
                  Select the role that best describes your work.
                </small>
              </label>

              <label className="field">
                <span>Skills</span>
                <input
                  className="input"
                  placeholder="Ej: Rust, JavaScript, HTML5, ..."
                  value={form.skills}
                  onChange={(e) => setForm({ ...form, skills: e.target.value })}
                />
                <small className="helper" style={{ marginTop: 6 }}>
                  Include programming languages, frameworks, tools, or soft skills
                  relevant to Web3
                </small>
              </label>
            </div>

            <div className="dev-right">
              <h3 className="section-title">Profile Picture</h3>

              <ProfilePhotoInput
                value={form.avatarUrl}
                onChange={(avatarUrl) =>
                  setForm((current) => ({ ...current, avatarUrl }))
                }
                onStatusChange={setPhotoStatus}
                disabled={saving}
                square
              />

              <h2 className="dev-title" style={{ marginTop: 24 }}>
                Languages and availability
              </h2>

              <fieldset className="language-picker">
                <legend>Spoken languages</legend>
                {Object.entries(languages).map(([code, name]) => (
                  <button
                    key={code}
                    type="button"
                    className="btn"
                    aria-pressed={form.languages.includes(code)}
                    onClick={() => toggleLanguage(code)}
                  >
                    {name}
                  </button>
                ))}
              </fieldset>

              <TextInput
                label="Location"
                placeholder="Where are you based?"
                value={form.location}
                onChange={(v) => setForm({ ...form, location: v })}
              />

              <small className="helper" style={{ marginTop: 6, marginBottom: 12 }}>
                City, Country
              </small>

              <label className="field" style={{ marginTop: 12, marginBottom: 18 }}>
                <span>Availability</span>
                <select
                  className="input select"
                  value={form.availability}
                  onChange={(e) => setForm({ ...form, availability: e.target.value })}
                >
                  <option value="">Part-time / Full-time / Hours per week</option>
                  <option>Part-time</option>
                  <option>Full-time</option>
                  <option>5–10 h/week</option>
                  <option>10–20 h/week</option>
                  <option>20–30 h/week</option>
                </select>
              </label>

              <label className="field">
                <span>
                  <input
                    type="checkbox"
                    checked={form.canConsult}
                    onChange={(e) => setForm({ ...form, canConsult: e.target.checked })}
                  />{" "}
                  Can act as a consultant
                </span>
                <small className="helper">
                  Consultants review proposals and plan milestones. Complete your name,
                  role, skills, background, languages and availability to receive
                  assignments. Disabling this option stops new assignments; existing
                  projects remain yours.
                </small>
              </label>
              {err && (
                <p className="feedback feedback-error" role="alert">
                  {err}
                </p>
              )}

              <div className="row space" style={{ marginTop: 20 }}>
                <button
                  type="button"
                  className="btn pill"
                  onClick={() => navigate(editing ? "/dev/profile" : "/signup/dev")}
                >
                  ← Back
                </button>

                <Button
                  type="submit"
                  className="btn green pill"
                  disabled={
                    saving ||
                    !profileLoaded ||
                    photoStatus.reading ||
                    !!photoStatus.error
                  }
                >
                  {saving ? "Saving..." : editing ? "Save changes" : "Create account"}
                </Button>
              </div>
            </div>
          </div>
        </form>
      </section>
    </Wrapper>
  );
}
