import { Check, Clock, RefreshCw } from "lucide-react";
import LoadingState from "../../components/LoadingState";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import { useAuth } from "../../auth/AuthContext";
import ClientLayout from "../../components/ClientLayout";
import DeveloperLayout from "../../components/DeveloperLayout";
import PaymentBadge from "../../components/PaymentBadge";
import { scopeDate, scopeMoney } from "../../utils/projectFormat";

export default function PaymentsIndex() {
  const { user } = useAuth();
  const developer = user.role === "dev";
  const Layout = developer ? DeveloperLayout : ClientLayout;
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api
      .get("/api/projects")
      .then(({ data }) => {
        if (active) setProjects(data.projects);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const rows = projects.flatMap((project) =>
    project.milestones
      .filter(
        (milestone) =>
          milestone.payment &&
          (!developer || milestone.developerId === user.id),
      )
      .map((milestone) => ({ project, milestone })),
  );
  const sum = (paid) =>
    rows
      .filter(
        ({ milestone }) =>
          (milestone.payment.status === "SimulatedPaid") === paid,
      )
      .reduce(
        (total, { milestone }) =>
          total + Math.round(Number(milestone.payment.amount) * 100),
        0,
      ) / 100;
  const paidCount = rows.filter(
    ({ milestone }) => milestone.payment.status === "SimulatedPaid",
  ).length;
  const paidTotal = sum(true);
  const pendingTotal = sum(false);
  const total = paidTotal + pendingTotal;
  const paidPercent = total ? Math.round((paidTotal / total) * 100) : 0;
  const visible = rows.filter(({ project, milestone }) => {
    const paid = milestone.payment.status === "SimulatedPaid";
    return (
      (filter === "all" || (filter === "paid" ? paid : !paid)) &&
      `${project.title} ${milestone.title} ${milestone.developer?.name || ""}`
        .toLowerCase()
        .includes(search.trim().toLowerCase())
    );
  });

  return (
    <Layout>
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">Payments</h1>
          <p className="muted">
            {developer
              ? "Simulated payments for your assigned milestones."
              : "Simulated payments for your project milestones."}
          </p>
        </div>
        <button
          className="btn pill"
          disabled={loading}
          onClick={() => setAttempt((value) => value + 1)}
        >
          <RefreshCw aria-hidden="true" size={15} /> Refresh
        </button>
      </div>
      {loading ? (
        <LoadingState label="Loading payments…" />
      ) : error ? (
        <p className="feedback feedback-error" role="alert">
          {error}
        </p>
      ) : (
        <>
          <dl className="payment-totals payment-overview">
            <div className="payment-stat-paid">
              <dt>{developer ? "Paid earnings" : "Total paid"}</dt>
              <dd>{scopeMoney(paidTotal)}</dd>
              <span>
                {paidCount} {paidCount === 1 ? "milestone" : "milestones"}{" "}
                completed
              </span>
            </div>
            <div className="payment-stat-pending">
              <dt>Pending payments</dt>
              <dd>{scopeMoney(pendingTotal)}</dd>
              <span>Awaiting delivery approval</span>
            </div>
            <div>
              <dt>Total planned</dt>
              <dd>{scopeMoney(total)}</dd>
              <span>
                {rows.length} {rows.length === 1 ? "milestone" : "milestones"}{" "}
                across your projects
              </span>
            </div>
          </dl>
          {rows.length > 0 && (
            <section className="payment-progress" aria-label="Payment progress">
              <div>
                <span>Payment progress</span>
                <strong>{paidPercent}% of the planned amount paid</strong>
              </div>
              <progress
                value={total ? paidTotal : 0}
                max={total || 1}
                aria-label="Amount paid"
              />
              <p>
                Payments are marked as paid when the client accepts a milestone
                delivery.
              </p>
            </section>
          )}
          {!rows.length ? (
            <div className="empty-state">
              <p>No milestone payments yet.</p>
              <p className="muted">
                {developer
                  ? "Payments appear for milestones assigned to you after scope approval."
                  : "Payments appear once a project scope has been approved."}
              </p>
            </div>
          ) : (
            <section className="project-show-card payment-register">
              <div className="profile-section-heading">
                <div>
                  <span className="card-kicker">PAYMENT OVERVIEW</span>
                  <h2>Milestone payments</h2>
                </div>
                <span className="profile-count" role="status">
                  {visible.length} of {rows.length}
                </span>
              </div>
              <div className="payment-tools">
                <div
                  className="payment-filters"
                  role="group"
                  aria-label="Filter payments"
                >
                  {[
                    ["all", "All"],
                    ["paid", "Paid"],
                    ["pending", "Pending"],
                  ].map(([value, label]) => (
                    <button
                      key={value}
                      className={`btn pill${filter === value ? " selected" : ""}`}
                      aria-pressed={filter === value}
                      onClick={() => setFilter(value)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <label className="payment-search">
                  <span className="sr-only">Search payments</span>
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search project or milestone…"
                  />
                </label>
              </div>
              <div className="payment-list">
                {visible.map(({ project, milestone }) => (
                  <article className="payment-row" key={milestone.id}>
                    <div
                      className={`payment-row-icon${milestone.payment.status === "SimulatedPaid" ? " paid" : ""}`}
                      aria-hidden="true"
                    >
                      {milestone.payment.status === "SimulatedPaid" ? <Check size={18} /> : <Clock size={18} />}
                    </div>
                    <div className="payment-row-main">
                      <span className="card-kicker">{project.title}</span>
                      <h3>{milestone.title}</h3>
                      <p className="muted">
                        {milestone.developer?.name || "Not assigned yet"} ·{" "}
                        {milestone.payment.paidAt
                          ? `Accepted ${scopeDate(milestone.payment.paidAt)}`
                          : `Due ${scopeDate(milestone.dueDate)}`}
                      </p>
                      <Link
                        className="delivery-link"
                        to={`${developer ? "/dev" : ""}/projects/${project.id}`}
                      >
                        View project →
                      </Link>
                    </div>
                    <div className="payment-row-amount">
                      <strong>{scopeMoney(milestone.payment.amount)}</strong>
                      <PaymentBadge payment={milestone.payment} />
                    </div>
                  </article>
                ))}
                {!visible.length && (
                  <div className="empty-state">
                    <p>No matching payments.</p>
                    <p className="muted">
                      Try another search or payment status.
                    </p>
                  </div>
                )}
              </div>
            </section>
          )}
        </>
      )}
    </Layout>
  );
}
