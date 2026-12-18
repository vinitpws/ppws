"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { APP_ENV } from "@/lib/config/env";

export * from "./auto-fill";

export interface AutoFillRegistration {
  id: string;
  label: string;
  onFill: () => void | Promise<void>;
}

/**
 * Returns true only when NEXT_PUBLIC_ENVIRONMENT is explicitly set to "local".
 */
export function isAutoFillEnabled(): boolean {
  return APP_ENV.isLocal;
}

type Listener = () => void;

let currentRegistration: AutoFillRegistration | null = null;
const listeners = new Set<Listener>();

function emitChange() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): AutoFillRegistration | null {
  if (!isAutoFillEnabled()) return null;
  return currentRegistration;
}

function getServerSnapshot(): AutoFillRegistration | null {
  return null;
}

/**
 * Subscribes to the currently active page's Auto Fill handler (used by Header button).
 */
export function useActiveAutoFill(): AutoFillRegistration | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/**
 * Registers a form page's Auto Fill handler while mounted.
 * Automatically no-ops outside local environments and cleans up on unmount.
 */
export function useRegisterAutoFill(
  config: AutoFillRegistration | null
): void {
  const onFillRef = useRef<(() => void | Promise<void>) | null>(
    config?.onFill ?? null
  );
  onFillRef.current = config?.onFill ?? null;

  const enabled = isAutoFillEnabled();
  const id = config?.id ?? "";
  const label = config?.label ?? "";

  useEffect(() => {
    if (!enabled || !id) return;

    const entry: AutoFillRegistration = {
      id,
      label,
      onFill: () => onFillRef.current?.(),
    };

    currentRegistration = entry;
    emitChange();

    return () => {
      if (currentRegistration?.id === id) {
        currentRegistration = null;
        emitChange();
      }
    };
  }, [enabled, id, label]);
}
