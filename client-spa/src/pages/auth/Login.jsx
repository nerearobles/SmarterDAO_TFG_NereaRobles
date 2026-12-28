import { ArrowRight, LogIn } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import TextInput from "../../components/TextInput";
import Button from "../../components/Button";

const accountTitles = { client: "Client Account", dev: "Developer Account" };

export default function Login({ role }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      const { data } = await login({ ...form, role });
      if (data.user.role === "master") {
        navigate("/master", { replace: true });
        return;
      }
      const dashboard = data.user.role === "dev" ? "/dev/projects" : "/projects";
      navigate(location.state?.from?.pathname || dashboard, { replace: true });
    } catch (e) {
      setErr(e.message || "Could not sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-card login-card">
      <LogIn className="auth-icon" aria-hidden="true" />
      <h2>{accountTitles[role] || "Welcome back"}</h2>

      <form className="vstack gap" onSubmit={submit}>
        {!role && (
          <span className="muted">Log in to your Smarter DAO workspace.</span>
        )}
        <TextInput
          label="Email address"
          type="email"
          autoComplete="username"
          placeholder="you@example.com"
          value={form.email}
          onChange={(v) => setForm({ ...form, email: v })}
        />
        <TextInput
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={form.password}
          onChange={(v) => setForm({ ...form, password: v })}
        />

        {err && (
          <p className="feedback feedback-error" role="alert">
            {err}
          </p>
        )}

        <div className="login-actions">
          <Button type="submit" className="btn green pill" disabled={loading}>
            {loading ? "Logging in…" : "Log in"} <ArrowRight size={16} aria-hidden="true" />
          </Button>
        </div>
      </form>
      <div className="auth-links">
        <Link to="/">← Back</Link>
        <span>New to Smarter DAO? <Link to="/signup">Sign up</Link></span>
      </div>
    </section>
  );
}
