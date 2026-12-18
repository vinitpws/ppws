/**
 * Capitalizes the first letter of each word
 */
export function capitalize(str: string | null | undefined, fallback = ""): string {
  if (!str) return fallback;
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

/**
 * Generates 1-2 character initials for avatars
 */
export function getInitials(name: string | null | undefined, fallback = "U"): string {
  if (!name) return fallback;
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].substring(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Truncates text with ellipsis safely
 */
export function truncate(text: string | null | undefined, length = 40, fallback = ""): string {
  if (!text) return fallback;
  if (text.length <= length) return text;
  return `${text.slice(0, length)}...`;
}
