"use client";

import { useCallback, useEffect, useState } from "react";

export const DEFAULT_RETRY_COOLDOWN_SECONDS = 30;
export const COOLDOWN_LOCK_OVERFLOW_STYLE = "hidden";

export const BLOCKED_COOLDOWN_KEYS = new Set(["Tab", "Enter", " ", "Escape"]);

export function shouldBlockCooldownKey(key: string): boolean {
  return BLOCKED_COOLDOWN_KEYS.has(key);
}

function getStoredCooldownExpiry(storageKey: string): number | null {
  if (typeof window === "undefined" || !storageKey) return null;
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return null;
    const expiry = Number(raw);
    if (!Number.isFinite(expiry) || expiry <= Date.now()) {
      window.sessionStorage.removeItem(storageKey);
      return null;
    }
    return expiry;
  } catch {
    return null;
  }
}

export function getRemainingCooldownSeconds(storageKey: string): number {
  const expiry = getStoredCooldownExpiry(storageKey);
  if (!expiry) return 0;
  return Math.max(0, Math.ceil((expiry - Date.now()) / 1000));
}

/**
 * Checks whether a persisted 30-second retry cooldown is currently active in sessionStorage.
 */
export function hasActiveRetryCooldown(storageKey: string): boolean {
  return getRemainingCooldownSeconds(storageKey) > 0;
}

export interface UseRetryCooldownResult {
  remainingSeconds: number;
  isCoolingDown: boolean;
  startCooldown: (seconds?: number) => void;
  clearCooldown: () => void;
}

/**
 * Manages a sessionStorage-persisted retry cooldown with global body scroll lock
 * and keyboard interaction blocking while active.
 */
export function useRetryCooldown(
  storageKey: string,
  durationSeconds: number = DEFAULT_RETRY_COOLDOWN_SECONDS
): UseRetryCooldownResult {
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
    getRemainingCooldownSeconds(storageKey)
  );

  // Sync remaining time when storageKey changes
  useEffect(() => {
    setRemainingSeconds(getRemainingCooldownSeconds(storageKey));
  }, [storageKey]);

  const clearCooldown = useCallback(() => {
    if (typeof window !== "undefined" && storageKey) {
      try {
        window.sessionStorage.removeItem(storageKey);
      } catch {
        // Ignore storage restrictions
      }
    }
    setRemainingSeconds(0);
  }, [storageKey]);

  const startCooldown = useCallback(
    (seconds: number = durationSeconds) => {
      const safeSeconds = Math.max(1, Math.floor(seconds));
      const expiry = Date.now() + safeSeconds * 1000;
      if (typeof window !== "undefined" && storageKey) {
        try {
          window.sessionStorage.setItem(storageKey, String(expiry));
        } catch {
          // Ignore storage restrictions
        }
      }
      setRemainingSeconds(safeSeconds);
    },
    [durationSeconds, storageKey]
  );

  const isCoolingDown = remainingSeconds > 0;

  // Countdown tick timer
  useEffect(() => {
    if (!isCoolingDown) return;

    const timer = window.setInterval(() => {
      const next = getRemainingCooldownSeconds(storageKey);
      setRemainingSeconds(next);
      if (next <= 0) {
        clearCooldown();
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, [clearCooldown, isCoolingDown, storageKey]);

  // Body scroll lock & keyboard event interception while frozen
  useEffect(() => {
    if (!isCoolingDown || typeof document === "undefined") return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = COOLDOWN_LOCK_OVERFLOW_STYLE;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (shouldBlockCooldownKey(event.key)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [isCoolingDown]);

  return {
    remainingSeconds,
    isCoolingDown,
    startCooldown,
    clearCooldown,
  };
}
