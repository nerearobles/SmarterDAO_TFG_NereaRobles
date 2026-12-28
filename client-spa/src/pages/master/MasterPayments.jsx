import { useState } from "react";
import { ArrowUpRight, ChevronDown, Search } from "lucide-react";
import { scopeMoney } from "../../utils/projectFormat";

function amounts(rows) {
  let paid = 0,
    pending = 0;
  for (const { payment } of rows) {
    const cents = Math.round(Number(payment.amount) * 100);
    if (payment.status === "SimulatedPaid") paid += cents;
    else pending += cents;
  }
  return { paid, pending, total: paid + pending };
}

const dollars = (cents) => scopeMoney(cents / 100);

export function PaymentCharts({ rows, onExplore }) {
  const { paid, pending, total } = amounts(rows);
  const fraction = total ? paid / total : 0;
  const groups = new Map();
  for (const row of rows) {
    if (!groups.has(row.project.id)) groups.set(row.project.id, []);
    groups.get(row.project.id).push(row);
  }
  const projects = [...groups.values()]
    .map((group) => ({
      ...amounts(group),
      project: group[0].project,
    }))
    .sort((a, b) => b.total - a.total);
  const max = projects[0]?.total || 1;
  return (
    <section className="mx-charts" aria-label="Simulated payments">
      <article className="mx-card mx-split">
        <div className="mx-heading">
          <h2>{onExplore ? "Payments" : "Selection total"}</h2>
          {onExplore ? (
            <button className="mx-link" onClick={onExplore}>
              Explore <ArrowUpRight size={15} />
            </button>
          ) : (
            <span className="mx-muted">{rows.length} selected</span>
          )}
        </div>
        <div className="mx-amount" aria-live="polite">
          {dollars(total)}
        </div>
        <div className="mx-donut-area">
          <div
            className="mx-ring"
            style={{ "--portion": fraction * 360 + "deg" }}
            data-empty={!total}
          >
            <div>
              <strong>{Math.round(fraction * 100)}%</strong>
              <span>Paid</span>
            </div>
          </div>
          <dl>
            {[
              ["Paid", paid],
              ["Pending", pending],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>
                  <i className={label === "Paid" ? "mx-green" : "mx-yellow"} />
                  {label}
                </dt>
                <dd>{dollars(value)}</dd>
              </div>
            ))}
          </dl>
        </div>
      </article>
      <article className="mx-card mx-comparison">
        <div className="mx-heading">
          <h2>Payments by project</h2>
          <div className="mx-legend">
            <span>
              <i className="mx-green" />
              Paid
            </span>
            <span>
              <i className="mx-yellow" />
              Pending
            </span>
          </div>
        </div>
        <div className="mx-bars">
          {!projects.length && (
            <p className="mx-empty">
              Select a project or a milestone to compare payments.
            </p>
          )}
          {projects.map(({ project, paid, pending, total }) => (
            <div
              key={project.id}
              className="mx-chart-row"
              title={
                project.title +
                " · Paid " +
                dollars(paid) +
                " · Pending " +
                dollars(pending)
              }
            >
              <span>{project.title}</span>
              <b>{dollars(total)}</b>
              <div
                className="mx-track"
                role="img"
                aria-label={
                  "Paid " + dollars(paid) + ", pending " + dollars(pending)
                }
              >
                <div
                  className="mx-green"
                  style={{ width: (paid / max) * 100 + "%" }}
                />
                <div
                  className="mx-yellow"
                  style={{ width: (pending / max) * 100 + "%" }}
                />
              </div>
            </div>
          ))}
        </div>
      </article>
    </section>
  );
}

export default function MasterPayments({ rows, selection, setSelection }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const search = query.trim().toLowerCase();
  const selected = rows.filter(
    (m) => selection === null || selection.has(m.id),
  );
  const summary = amounts(selected);
  const visible = rows.filter(
    (m) =>
      (status === "all" || m.payment.status === status) &&
      [m.title, m.project.title, m.developer?.name, m.project.client.name].some(
        (v) => v?.toLowerCase().includes(search),
      ),
  );
  const groups = new Map();
  for (const row of visible) {
    if (!groups.has(row.project.id)) groups.set(row.project.id, []);
    groups.get(row.project.id).push(row);
  }
  const checked = (m) => selection === null || selection.has(m.id);
  function toggle(items, include) {
    const next = new Set(selected.map((m) => m.id));
    for (const item of items) {
      if (include) next.add(item.id);
      else next.delete(item.id);
    }
    setSelection(next);
  }
  return (
    <>
      <PaymentCharts rows={selected} />
      <div className="mx-tally" role="status">
        <span>{selected.length} selected</span>
        <span className="mx-ok">
          Paid <b>{dollars(summary.paid)}</b>
        </span>
        <span className="mx-wait">
          Pending <b>{dollars(summary.pending)}</b>
        </span>
        <span>
          Total <b>{dollars(summary.total)}</b>
        </span>
      </div>
      <section className="mx-card mx-panel">
        <div className="mx-heading">
          <h2>
            Choose payments{" "}
            <small>
              {selected.length} of {rows.length}
            </small>
          </h2>
          <div className="mx-actions">
            <button className="mx-link" onClick={() => setSelection(null)}>
              Select all
            </button>
            <button className="mx-link" onClick={() => setSelection(new Set())}>
              Clear all
            </button>
          </div>
        </div>
        <p className="mx-muted">
          Select a project or individual milestones. Filters only change the
          list. Payments start once the project plan is approved.
        </p>
        <div className="mx-tools">
          <label>
            <Search size={16} />
            <input
              className="input"
              type="search"
              aria-label="Search payments"
              placeholder="Search projects, people or milestones"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select
            className="input"
            aria-label="Payment status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">All payments</option>
            <option value="SimulatedPaid">Paid</option>
            <option value="Pending">Pending</option>
          </select>
          <button
            className="btn"
            disabled={!visible.length}
            onClick={() => toggle(visible, true)}
          >
            Add visible ({visible.length})
          </button>
        </div>
        {!visible.length && (
          <p className="mx-empty">No payments match this view.</p>
        )}
        <div className="mx-payment-list">
          {[...groups.values()].map((items) => {
            const project = items[0].project;
            const count = items.filter(checked).length;
            return (
              <div key={project.id} className="mx-payment-group">
                <div className="mx-group-head">
                  <label>
                    <input
                      type="checkbox"
                      checked={count === items.length}
                      ref={(el) => {
                        if (el)
                          el.indeterminate = count > 0 && count < items.length;
                      }}
                      onChange={(e) => toggle(items, e.target.checked)}
                    />
                    {project.title}
                  </label>
                  <span>
                    {count} / {items.length}
                  </span>
                  <b>{dollars(amounts(items.filter(checked)).total)}</b>
                </div>
                <details
                  open={Boolean(search || status !== "all") || undefined}
                >
                  <summary>
                    <ChevronDown size={16} /> {items.length}{" "}
                    {items.length === 1 ? "milestone" : "milestones"}
                    {search || status !== "all" ? " shown" : ""}
                  </summary>
                  {items.map((m) => (
                    <label key={m.id} className="mx-pay-item">
                      <input
                        type="checkbox"
                        checked={checked(m)}
                        onChange={(e) => toggle([m], e.target.checked)}
                      />
                      <span>
                        {m.title}
                        <small>{m.developer?.name || "Unassigned"}</small>
                      </span>
                      <span
                        className={
                          m.payment.status === "SimulatedPaid"
                            ? "mx-ok"
                            : "mx-wait"
                        }
                      >
                        {m.payment.status === "SimulatedPaid"
                          ? "Paid"
                          : "Pending"}
                      </span>
                      <b>{scopeMoney(m.payment.amount)}</b>
                    </label>
                  ))}
                </details>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
