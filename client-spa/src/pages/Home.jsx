import { BriefcaseBusiness, CodeXml, FilePenLine, Flag, CircleCheckBig } from "lucide-react";
import Brand from "../components/Brand";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

function SignupOptions() {
  return (
    <>
      <div className="landing-roles">
        <article>
          <div className="landing-role-label">
            <BriefcaseBusiness aria-hidden="true" />
            For clients
          </div>
          <h2>I need software built</h2>
          <p>
            Submit a proposal, agree on costs and deadlines with your consultant, and
            review each delivery.
          </p>
          <Link className="btn pill" to="/signup/client">
            Sign up as a client <span aria-hidden="true">→</span>
          </Link>
        </article>
        <article className="landing-developer">
          <div className="landing-role-label">
            <CodeXml aria-hidden="true" />
            For developers &amp; consultants
          </div>
          <h2>I work on software projects</h2>
          <p>
            Take on development milestones or coordinate a project as a consultant and
            submit work for review.
          </p>
          <Link className="btn pill" to="/signup/dev">
            Sign up as a developer <span aria-hidden="true">→</span>
          </Link>
        </article>
      </div>
      <p className="landing-login">
        Already have an account? <Link to="/login">Log in →</Link>
      </p>
    </>
  );
}

export default function Home() {
  const { user } = useAuth();
  const isDeveloper = user?.role === "dev";

  return (
    <div className="landing-page">
      <section className="landing-hero">
        <span className="card-kicker">SMARTER DAO · PROJECT WORKSPACE</span>
        <h1>
          Manage <span>software projects</span> together.
        </h1>
        <p className="landing-lead">
          Clients, consultants and freelance developers share a project plan,<br /> track
          milestones and review deliveries in one place.
        </p>
        {user ? (
          <>
            <div className="landing-actions">
              <Link className="btn green pill" to={isDeveloper ? "/dev/projects" : "/projects"}>
                Go to your dashboard →
              </Link>
              <Link className="btn pill" to={isDeveloper ? "/dev/profile" : "/profile"}>
                View your profile
              </Link>
            </div>
            <p className="muted">Welcome back, {user.name || user.email}.</p>
          </>
        ) : (
          <SignupOptions />
        )}
      </section>
      <section className="landing-section" id="how-it-works">
        <span className="card-kicker">HOW IT WORKS</span>
        <h2>From proposal to final delivery</h2>
        <div className="landing-steps">
          {[
            [
              "01",
              <FilePenLine aria-hidden="true" />,
              "Create a proposal",
              "Describe your goals and what your project needs.",
            ],
            [
              "02",
              <Flag aria-hidden="true" />,
              "Agree on milestones",
              "Your consultant proposes the work, costs and delivery dates for approval.",
            ],
            [
              "03",
              <CodeXml aria-hidden="true" />,
              "Develop and deliver",
              "Developers accept their assignments; the consultant coordinates and submits the work.",
            ],
            [
              "04",
              <CircleCheckBig aria-hidden="true" />,
              "Review and complete",
              "Request corrections or accept deliveries, then rate the collaboration.",
            ],
          ].map(([number, icon, title, description]) => (
            <article key={number}>
              <span>{number}{icon}</span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="landing-preview" aria-labelledby="team-heading">
        <div className="landing-preview-heading">
          <span className="card-kicker">PROJECT TEAM</span>
          <span className="status-badge status-active">Three roles</span>
        </div>
        <h2 id="team-heading">Who does what?</h2>
        <ol>
          {[
            ["Clients", "Describe the project, approve the plan and review deliveries."],
            ["Consultants", "Define milestones, costs and deadlines, then coordinate the team."],
            ["Developers", "Accept assignments and build the software."],
          ].map(([role, description], i) => (
            <li key={role}>
              <span aria-hidden="true">0{i + 1}</span>
              <div>
                <strong>{role}</strong>
                <p>{description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <footer className="landing-footer">
        <Brand />
        <span>Projects with clear steps, from proposal to completion.</span>
      </footer>
    </div>
  );
}
