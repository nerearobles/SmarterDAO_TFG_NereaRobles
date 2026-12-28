import { CircleCheckBig } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Button from "../../components/Button";

export default function ClientThanks() {
  const navigate = useNavigate();

  return (
    <section className="auth-card thanks-card">
      <CircleCheckBig className="auth-icon" aria-hidden="true" />
      <h2>Thanks for signing up!</h2>
      <p className="muted" style={{ marginTop: 8, marginBottom: 24 }}>
        You're all set to submit your first project and start working with your
        project team.
      </p>

      <Button
        className="btn green pill"
        onClick={() => navigate("/projects/new")}
      >
        Create a Project
      </Button>
    </section>
  );
}
