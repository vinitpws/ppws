const DEFAULT_SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

interface StoredWithExpiry<T> {
  value: T;
  expiry: number;
}

/**
 * Persists a value in browser sessionStorage with a time-to-live expiry timestamp.
 */
export function setSessionWithExpiry<T>(
  key: string,
  value: T,
  ttlMs = DEFAULT_SESSION_TTL_MS
): void {
  if (typeof window === "undefined") return;
  try {
    const record: StoredWithExpiry<T> = {
      value,
      expiry: Date.now() + ttlMs,
    };
    sessionStorage.setItem(key, JSON.stringify(record));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Retrieves a value saved with `setSessionWithExpiry`, evicting and returning null if expired.
 */
export function getSessionWithExpiry<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredWithExpiry<T> | T;
    if (
      parsed &&
      typeof parsed === "object" &&
      "expiry" in parsed &&
      "value" in parsed
    ) {
      const wrapped = parsed as StoredWithExpiry<T>;
      if (Date.now() > wrapped.expiry) {
        sessionStorage.removeItem(key);
        return null;
      }
      return wrapped.value;
    }
    return parsed as T;
  } catch {
    return null;
  }
}

/**
 * Safely removes a key from browser sessionStorage.
 */
export function removeSessionKey(key: string): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(key);
  } catch {
    // Ignore storage cleanup errors
  }
}
