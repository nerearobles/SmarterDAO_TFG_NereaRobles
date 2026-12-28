export const scopeMoney = (value) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    value,
  );
export const scopeDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-GB", { timeZone: "UTC" })
    : "—";
export function scopeTotal(items) {
  return (
    items.reduce(
      (sum, item) => sum + Math.round(Number(item.amount || 0) * 100),
      0,
    ) / 100
  );
}
