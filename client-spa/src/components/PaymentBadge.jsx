export default function PaymentBadge({ payment }) {
  if (!payment) return null;
  const paid = payment.status === "SimulatedPaid";
  return (
    <span className={`status-badge ${paid ? "status-success" : "status-neutral"}`}>
      <span className="status-dot" aria-hidden="true" />
      {paid ? "Paid" : "Payment pending"}
    </span>
  );
}
