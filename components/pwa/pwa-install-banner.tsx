"use client";

import React from "react";
import { Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePwaInstall } from "@/hooks/use-pwa-install";

export function PwaInstallBanner() {
  const { showBanner, installApp, dismissBanner } = usePwaInstall();

  if (!showBanner) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:w-96 z-50 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xl flex items-center justify-between gap-3 animate-in slide-in-from-bottom-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--section-teal)] text-[var(--teal-dark)]">
          <Download className="h-5 w-5" />
        </div>
        <div>
          <h4 className="text-sm font-semibold text-[var(--text-primary)]">
            Install Prime Wealth Care
          </h4>
          <p className="text-xs text-[var(--text-secondary)]">
            Download app directly to your phone
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={() => void installApp()}>
          Install
        </Button>
        <button
          type="button"
          onClick={dismissBanner}
          className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 cursor-pointer"
          aria-label="Dismiss"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
