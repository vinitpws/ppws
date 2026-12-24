"use client";

import React from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { motion } from "motion/react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle, ArrowLeft, RefreshCw } from "lucide-react";

export interface PolicyCreationFailedViewProps {
  error: string;
  onRetry?: () => void;
  isRetrying?: boolean;
  isCoolingDown?: boolean;
  remainingSeconds?: number;
  dashboardHref?: string;
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/**
 * Single animated dotted-ring loader circling the Generali Central brand mark.
 */
function GcDottedRingLoader() {
  return (
    <div className="relative mx-auto flex h-24 w-24 items-center justify-center select-none">
      {/* Subtle crimson halo pulse */}
      <motion.span
        aria-hidden="true"
        animate={{ scale: [0.94, 1.12, 0.94], opacity: [0.28, 0.1, 0.28] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
        className="absolute inset-1 rounded-full bg-[#C83E4D]/25"
      />

      {/* Single rotating dotted ring */}
      <motion.svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        animate={{ rotate: 360 }}
        transition={{ duration: 4.5, repeat: Infinity, ease: "linear" }}
        className="absolute inset-0 h-full w-full"
      >
        <circle
          cx="50"
          cy="50"
          r="44"
          fill="none"
          stroke="#C83E4D"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="2 9.5"
        />
      </motion.svg>

      {/* Center crisp Generali Central logo badge */}
      <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full border border-rose-200 bg-white p-2 shadow-sm dark:border-rose-900/50 dark:bg-slate-950">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/icons/gc_logo.png"
          alt="Generali Central"
          className="h-11 w-11 rounded-full object-contain"
        />
      </div>
    </div>
  );
}

export function PolicyCreationFailedView({
  error,
  onRetry,
  isRetrying = false,
  isCoolingDown = false,
  remainingSeconds = 0,
  dashboardHref = "/admin/policy",
}: PolicyCreationFailedViewProps) {
  const canRenderPortal = typeof document !== "undefined";
  const retryDisabled = isRetrying || isCoolingDown || !onRetry;

  return (
    <>
      <Card className="border-red-200/90 bg-white shadow-sm dark:border-red-900/40 dark:bg-card">
        <CardContent className="flex flex-col items-center justify-center gap-4 px-6 py-10 text-center sm:py-12">
          {/* Proper Generali Central logo emblem with corner alert indicator */}
          <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-200 bg-white p-2 shadow-xs dark:border-rose-900/50 dark:bg-slate-950">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/gc_logo.png"
              alt="Generali Central"
              className="h-11 w-11 object-contain"
            />
            <span className="absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#C83E4D] text-white shadow-xs dark:border-slate-950">
              <AlertTriangle className="h-3.5 w-3.5" />
            </span>
          </div>

          <div className="max-w-lg space-y-1.5">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Policy Issuance Requires Attention
            </h3>
            <p className="text-xs leading-relaxed text-red-700 dark:text-red-400">
              {error}
            </p>
            {isCoolingDown && (
              <p className="pt-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
                Please wait {formatCountdown(remainingSeconds)} before retrying
                again
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-center sm:gap-3">
            {dashboardHref && (
              <Link href={dashboardHref} className="w-full sm:w-auto">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full gap-1.5 sm:w-auto"
                  disabled={isCoolingDown}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Policy Dashboard
                </Button>
              </Link>
            )}
            {onRetry && (
              <Button
                type="button"
                variant="crimson"
                onClick={onRetry}
                disabled={retryDisabled}
                className="w-full sm:w-auto"
              >
                {!isCoolingDown && <RefreshCw className="mr-2 h-4 w-4" />}
                {isCoolingDown
                  ? `Retry in ${remainingSeconds}s`
                  : isRetrying
                    ? "Retrying..."
                    : "Retry Policy Creation"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {isCoolingDown &&
        canRenderPortal &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="gc-retry-cooldown-title"
            className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          >
            <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-2xl dark:border-rose-900/50 dark:bg-slate-900">
              {/* Single dotted-ring loader circling the Generali Central logo */}
              <div className="mb-4">
                <GcDottedRingLoader />
              </div>

              <h2
                id="gc-retry-cooldown-title"
                className="text-base font-bold text-slate-900 dark:text-slate-100"
              >
                Synchronizing Insurer Policy Status
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {error}
              </p>
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 dark:border-amber-900/40 dark:bg-amber-950/30">
                <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                  Please wait {formatCountdown(remainingSeconds)} before retrying
                  again
                </p>
              </div>
              <div className="mt-5">
                <Button
                  type="button"
                  variant="crimson"
                  className="w-full"
                  disabled
                >
                  Retry in {remainingSeconds}s
                </Button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
