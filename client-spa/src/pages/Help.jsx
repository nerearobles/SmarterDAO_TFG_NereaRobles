import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import ClientLayout from "../components/ClientLayout";
import DeveloperLayout from "../components/DeveloperLayout";

const questions = [
  [
    "Who does what?",
    "The client creates proposals, approves the milestone plan and reviews deliveries. The consultant reviews proposals, plans milestones, coordinates the team and submits deliveries. Developers accept or reject assignments and coordinate their work with the consultant.",
  ],
  [
    "Does saving a plan send it to the client?",
    "No. Save milestone plan stores your changes. Submit scope sends the saved plan to the client for review. While the client reviews it, the consultant can withdraw it to edit and submit it again.",
  ],
  [
    "What happens when changes are requested?",
    "Proposal changes go to the client. Plan changes go to the consultant. Delivery corrections also go to the consultant, who coordinates the work and resubmits a new delivery. Previous deliveries remain in the history.",
  ],
  [
    "What happens if a developer rejects an assignment?",
    "The system looks for another eligible developer. If none is available, the consultant can retry pending assignments later. A developer who rejected that milestone will not receive it again.",
  ],
  [
    "When does a milestone count as paid?",
    "A milestone is marked as paid when the client accepts its delivery. Payments shows paid and pending amounts. Each developer sees payments for their own milestones.",
  ],
  [
    "When can I give a rating?",
    "Once the whole project is completed, the client can rate the consultant, and the consultant can rate each participating developer. Scores range from one to five stars and can be updated. Received ratings also appear in Profile.",
  ],
  [
    "Why does another session show old information?",
    "After an action in another browser or account, use Refresh to load the latest information. If the project has changed while you were editing it, refresh before trying the action again.",
  ],
];

export default function Help() {
  const { user } = useAuth();
  const developer = user.role === "dev";
  const Layout = developer ? DeveloperLayout : ClientLayout;
  return (
    <Layout>
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">Help & workflow</h1>
          <p className="muted">Understand the roles, stages and next steps.</p>
        </div>
        <Link className="btn pill" to={developer ? "/dev/projects" : "/projects"}>
          Back to dashboard
        </Link>
      </div>
      <section className="help-intro">
        <span className="card-kicker">YOUR WORKSPACE</span>
        <h2>
          {developer
            ? "Develop, coordinate and deliver"
            : "Plan, review and follow your projects"}
        </h2>
        <p>
          {developer
            ? "Your dashboard separates your own milestone assignments from the projects you coordinate as a consultant. Delivery forms belong to the assigned consultant."
            : "Your dashboard highlights plans and deliveries waiting for your approval. Review the agreed work before accepting a plan or delivery."}
        </p>
      </section>
      <div className="help-grid">
        <section className="project-show-card">
          <h2>Frequently asked questions</h2>
          {questions.map(([question, answer]) => (
            <details className="help-question" key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </section>
        <section className="project-show-card">
          <h2>Reading project statuses</h2>
          <dl className="help-statuses">
            {[
              [
                "Draft / Proposal changes requested",
                "The client prepares or updates the proposal.",
              ],
              [
                "Awaiting consultant review",
                "The assigned consultant reviews the proposal.",
              ],
              ["Preparing scope", "The consultant prepares the milestone plan."],
              [
                "Awaiting client scope review",
                "The client reviews the saved and submitted plan.",
              ],
              ["Awaiting team confirmation", "Developers respond to their assignments."],
              [
                "In progress",
                "The team works; the consultant delivers and the client reviews.",
              ],
              [
                "Corrections requested",
                "The consultant addresses the feedback and resubmits.",
              ],
              ["Completed", "Every delivery has been accepted. Ratings are available."],
            ].map(([term, description]) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd>{description}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </Layout>
  );
}
