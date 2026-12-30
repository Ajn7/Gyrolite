const whole = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const withPaise = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Format an amount in paise (INR minor units) for display with Indian digit
 * grouping, e.g. 50000 -> "₹500", 1250 -> "₹12.50", 10000000 -> "₹1,00,000".
 */
export function formatINR(paise: number): string {
  const format = paise % 100 === 0 ? whole : withPaise;
  return `₹${format.format(paise / 100)}`;
}
