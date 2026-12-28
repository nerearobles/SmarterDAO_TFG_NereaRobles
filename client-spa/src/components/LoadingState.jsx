export default function LoadingState({ label = "Loading…" }) {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      <div className="skeleton skeleton-title" aria-hidden="true" />
      <div className="skeleton-grid" aria-hidden="true">
        {[1, 2, 3].map((item) => (
          <div key={item} className="skeleton skeleton-card" />
        ))}
      </div>
    </div>
  );
}
