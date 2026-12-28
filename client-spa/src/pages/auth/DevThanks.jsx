import { CircleCheckBig } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Button from "../../components/Button";

export default function DevThanks() {
  const navigate = useNavigate();

  return (
    <section className="auth-card small-card">
      <CircleCheckBig className="auth-icon" aria-hidden="true" />
      <h2>Your profile is ready</h2>

      <p className="muted" style={{ marginBottom: 24 }}>
        You can now access your dashboard. Assigned projects and milestones will appear
        there.
      </p>

      <Button className="btn green pill" onClick={() => navigate("/dev/projects")}>
        Go to dashboard
      </Button>
    </section>
  );
}
