/**
 * Safely formats currency with currency code and locale options
 */
export function formatCurrency(
  amount: number | string | null | undefined,
  currency = "INR",
  locale = "en-IN",
  fallback = "₹0.00"
): string {
  if (amount === null || amount === undefined || amount === "") {
    return fallback;
  }

  const numeric = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(numeric)) {
    return fallback;
  }

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numeric);
  } catch {
    return `${currency} ${numeric.toFixed(2)}`;
  }
}
