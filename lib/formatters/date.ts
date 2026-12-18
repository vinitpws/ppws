/**
 * Formats a date string, timestamp, or Date instance safely.
 * Returns fallback string if invalid, avoiding runtime UI breaks.
 */
export function formatDate(
  input: string | number | Date | null | undefined,
  style: "short" | "medium" | "long" | "time" = "medium",
  fallback = "—"
): string {
  if (!input) return fallback;

  try {
    const date = new Date(input);
    if (isNaN(date.getTime())) return fallback;

    switch (style) {
      case "short":
        return new Intl.DateTimeFormat("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }).format(date);
      case "long":
        return new Intl.DateTimeFormat("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
        }).format(date);
      case "time":
        return new Intl.DateTimeFormat("en-US", {
          hour: "numeric",
          minute: "2-digit",
          second: "2-digit",
        }).format(date);
      case "medium":
      default:
        return new Intl.DateTimeFormat("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }).format(date);
    }
  } catch {
    return fallback;
  }
}

/**
 * Returns human-friendly relative time (e.g. "5 minutes ago")
 */
export function formatRelativeTime(
  input: string | number | Date | null | undefined,
  fallback = "—"
): string {
  if (!input) return fallback;

  try {
    const date = new Date(input);
    if (isNaN(date.getTime())) return fallback;

    const diffMs = Date.now() - date.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHours = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffSec < 60) return "just now";
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;

    return formatDate(date, "short", fallback);
  } catch {
    return fallback;
  }
}
