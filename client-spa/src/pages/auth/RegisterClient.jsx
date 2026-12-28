import { useState } from "react";
import { useNavigate } from "react-router-dom";
import TextInput from "../../components/TextInput";
import Button from "../../components/Button";
import { useAuth } from "../../auth/AuthContext";

export default function RegisterClient() {
  const [f, setF] = useState({ email: "", password: "", repeat: "" });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const navigate = useNavigate();
  const { register } = useAuth();

  const submit = async (e) => {
    e.preventDefault();
    setErr("");

    if (f.password.length < 8) {
      return setErr("Password must be at least 8 characters.");
    }
    if (f.password !== f.repeat) {
      return setErr("Passwords do not match.");
    }

    try {
      setSaving(true);
      await register({
        name: f.email,
        email: f.email,
        password: f.password,
      });
      navigate("/signup/client/profile");
    } catch (e) {
      console.error(e);
      setErr(e.message || "Could not register. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="auth-card">
      <h2>Client account</h2>
      <p className="muted" style={{ marginTop: 4, marginBottom: 18 }}>
        Step 1 of 2. Create your account, then add your company details.
      </p>

      <form className="vstack gap" onSubmit={submit}>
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
          <a href="/signup" className="btn pill">
            {" "}
            ← Back{" "}
          </a>
          <Button type="submit" className="btn green pill" disabled={saving}>
            {saving ? "Creating account..." : "Continue"}
          </Button>
        </div>
      </form>
    </section>
  );
}
