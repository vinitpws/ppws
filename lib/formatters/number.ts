/**
 * Formats a regular number with thousands separators
 */
export function formatNumber(
  value: number | string | null | undefined,
  fallback = "0"
): string {
  if (value === null || value === undefined || value === "") return fallback;
  const num = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(num)) return fallback;
  return new Intl.NumberFormat("en-US").format(num);
}

/**
 * Formats large numbers compactly (e.g. 1.2K, 3.4M)
 */
export function formatCompactNumber(
  value: number | string | null | undefined,
  fallback = "0"
): string {
  if (value === null || value === undefined || value === "") return fallback;
  const num = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(num)) return fallback;

  try {
    return new Intl.NumberFormat("en-US", {
      notation: "compact",
      compactDisplay: "short",
    }).format(num);
  } catch {
    return String(num);
  }
}

/**
 * Formats percentage with sign
 */
export function formatPercentage(
  value: number | string | null | undefined,
  decimals = 1,
  fallback = "0%"
): string {
  if (value === null || value === undefined || value === "") return fallback;
  const num = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(num)) return fallback;
  return `${num >= 0 ? "+" : ""}${num.toFixed(decimals)}%`;
}
