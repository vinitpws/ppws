export const COOKIE_KEYS = {
  ACCESS_TOKEN: "tiding_token",
  REFRESH_TOKEN: "tiding_refresh_token",
  ROLE: "tiding_role",
  USER: "tiding_user",
} as const;

/**
 * Sets a client-accessible cookie
 */
export function setClientCookie(
  name: string,
  value: string,
  days = 7
): void {
  if (typeof document === "undefined") return;
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(
    value
  )}; expires=${expires}; path=/; SameSite=Lax`;
}

/**
 * Gets a client-accessible cookie by name
 */
export function getClientCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const cookies = document.cookie.split("; ");
  for (const cookie of cookies) {
    const [key, val] = cookie.split("=");
    if (key === name) {
      return decodeURIComponent(val || "");
    }
  }
  return null;
}

/**
 * Removes a client-accessible cookie
 */
export function removeClientCookie(name: string): void {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`;
}

/**
 * Clears all tiding auth cookies
 */
export function clearAllAuthCookies(): void {
  removeClientCookie(COOKIE_KEYS.ACCESS_TOKEN);
  removeClientCookie(COOKIE_KEYS.REFRESH_TOKEN);
  removeClientCookie(COOKIE_KEYS.ROLE);
  removeClientCookie(COOKIE_KEYS.USER);
}
