import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import TextInput from "../../components/TextInput";
import Button from "../../components/Button";
import { useAuth } from "../../auth/AuthContext";

export default function RegisterDev() {
  const {
    user,
    loading: sessionLoading,
    devRegistration,
    setDevRegistration,
    devProfileDraft,
  } = useAuth();
  const [f, setF] = useState(() => ({
    name: "",
    email: "",
    password: "",
    repeat: "",
    ...devRegistration,
    ...(devProfileDraft?.name ? { name: devProfileDraft.name } : {}),
  }));
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setErr("");

    if (!f.name.trim()) {
      return setErr("Name is required.");
    }

    if (f.password.length < 8) {
      return setErr("Password must be at least 8 characters.");
    }

    if (f.password !== f.repeat) {
      return setErr("Passwords do not match.");
    }

    try {
      setLoading(true);

      setDevRegistration({ ...f, name: f.name.trim(), email: f.email.trim() });

      navigate("/signup/dev/profile", {
        state: { email: f.email },
      });
    } catch (e) {
      setErr(e.message || "Could not register. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (sessionLoading) return <p className="muted">Checking session...</p>;
  if (user)
    return <Navigate to={user.role === "dev" ? "/dev/profile" : "/projects"} replace />;

  return (
    <section className="auth-card">
      <h2>Developer account</h2>
      <p className="muted" style={{ marginTop: 4, marginBottom: 18 }}>
        Step 1 of 2. Your account will be created after you complete your profile.
      </p>

      <form className="vstack gap" onSubmit={submit}>
        <TextInput
          label="Name:"
          type="text"
          placeholder="Your name"
          value={f.name}
          onChange={(v) => setF({ ...f, name: v })}
          required
        />

        <TextInput
          label="Email address"
          type="email"
          placeholder="you@example.com"
          value={f.email}
          onChange={(v) => setF({ ...f, email: v })}
          required
        />


        <TextInput
          label="Password"
          type="password"
          placeholder="••••••••"
          value={f.password}
          onChange={(v) => setF({ ...f, password: v })}
          required
        />
        <div className="helper">At least 8 characters</div>

        <TextInput
          label="Confirm password"
          type="password"
          placeholder="••••••••"
          value={f.repeat}
          onChange={(v) => setF({ ...f, repeat: v })}
          required
        />

        {err && <p className="feedback feedback-error" role="alert">{err}</p>}

        <div className="row space" style={{ marginTop: 12 }}>
          <Link to="/signup" className="btn pill">
            {" "}
            ← Back{" "}
          </Link>
          <Button type="submit" className="btn green pill" disabled={loading}>
            {loading ? "Continuing..." : "Continue"}
          </Button>
        </div>
      </form>
    </section>
  );
}
