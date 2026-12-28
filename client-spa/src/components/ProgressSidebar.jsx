import { Check } from "lucide-react";
export default function ProgressSidebar({ current = 1 }) {
  const steps = [
    { id: 1, label: "Project basics" },
    { id: 2, label: "Objectives" },
    { id: 3, label: "Review draft" },
  ];
  return (
    <aside className="ct-sidebar">
      {steps.map((s) => (
        <div
          key={s.id}
          aria-current={current === s.id ? "step" : undefined}
          className={`ct-step ${current === s.id ? "active" : current > s.id ? "done" : ""}`}
        >
          <div className="ct-step-index">{current > s.id ? <Check size={15} aria-label="Done" /> : s.id}</div>
          <div className="ct-step-label">{s.label}</div>
        </div>
      ))}
    </aside>
  );
}
