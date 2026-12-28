import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import StatusBadge from "./StatusBadge";
import { scopeDate, scopeMoney } from "../utils/projectFormat";

export default function MilestoneDetails({
  milestone,
  index,
  needsAction,
  children,
}) {
  const { hash, key } = useLocation();
  const target = `milestone-${milestone.id}`;
  const [open, setOpen] = useState(needsAction || hash === `#${target}`);
  const summary = useRef(null);
  useEffect(() => {
    if (hash !== `#${target}`) return;
    setOpen(true);
    const timer = setTimeout(() => {
      summary.current?.focus();
      summary.current?.scrollIntoView({ block: "start" });
    }, 50);
    return () => clearTimeout(timer);
  }, [hash, key, target]);
  return (
    <details
      className="milestone-disclosure"
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary ref={summary}>
        <div className="milestone-heading">
          <div className="milestone-heading-title">
            <span className="milestone-number" aria-hidden="true">
              {index + 1}
            </span>
            <h4 className="milestone-title">{milestone.title}</h4>
          </div>
          <StatusBadge status={milestone.status} />
        </div>
        <span className="milestone-quick-meta">
          <span>{milestone.developer?.name || "Developer not assigned"}</span>
          <span>{scopeMoney(milestone.amount)}</span>
          <span>Due {scopeDate(milestone.dueDate)}</span>
        </span>
        <span className="disclosure-label">
          {open ? "Hide details" : "View work, deliveries & history"}{" "}
          <span aria-hidden="true">{open ? "−" : "+"}</span>
        </span>
      </summary>
      <div className="milestone-expanded">{children}</div>
    </details>
  );
}
