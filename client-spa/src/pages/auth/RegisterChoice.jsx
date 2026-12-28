import { BriefcaseBusiness, CodeXml } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";

function ChoiceCard({ selected, title, desc, onClick }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`choice-card ${selected ? "selected" : ""}`}
      onClick={onClick}
    >
      {title === "Developer" ? <CodeXml aria-hidden="true" /> : <BriefcaseBusiness aria-hidden="true" />}
      <div className="choice-content">
        <div className="choice-title">{title}</div>
        <div className="choice-desc">{desc}</div>
      </div>
      <span className="choice-radio" aria-hidden="true" />
    </button>
  );
}

export default function RegisterChoice() {
  const [role, setRole] = useState("dev");
  const navigate = useNavigate();
  const goNext = () => navigate(role === "dev" ? "/signup/dev" : "/signup/client");

  return (
    <section className="auth-card">
      <h2>Create an account</h2>
      <p className="muted">How will you use Smarter DAO?</p>

      <div className="choice-wrap">
        <ChoiceCard
          selected={role === "dev"}
          title="Developer"
          desc="I want to develop projects or coordinate a team"
          onClick={() => setRole("dev")}
        />
        <ChoiceCard
          selected={role === "client"}
          title="Company/Organization"
          desc={
            <>
              {" "}
              I’m looking for development talent
              <br /> I want to plan and review projects with consultants and developers
            </>
          }
          onClick={() => setRole("client")}
        />
      </div>

      <div className="row space" style={{ marginTop: 18 }}>
        <Link className="btn pill" to="/">
          ← Back
        </Link>
        <button className="btn green pill" onClick={goNext}>
          Continue
        </button>
      </div>
    </section>
  );
}
