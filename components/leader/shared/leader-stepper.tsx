"use client";

import React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export const LEADER_WIZARD_STEPS = [
  { step: 1, label: "1. Professional Information", shortLabel: "Professional" },
  { step: 2, label: "2. Employee Information", shortLabel: "Employee" },
  { step: 3, label: "3. Documents", shortLabel: "Documents" },
  { step: 4, label: "4. Bank Details", shortLabel: "Bank Details" },
] as const;

interface StepProgressBarProps {
  currentStep: number;
  maxReachedStep?: number;
  allowJump?: boolean;
  onStepSelect?: (step: number) => void;
}

/**
 * 4-step responsive StepProgressBar with continuous connecting lines between
 * step counts for Leaders, Risk Managers, and Sales Managers.
 */
export function StepProgressBar({
  currentStep,
  maxReachedStep = currentStep,
  allowJump = false,
  onStepSelect,
}: StepProgressBarProps) {
  const activeMeta =
    LEADER_WIZARD_STEPS.find((s) => s.step === currentStep) ||
    LEADER_WIZARD_STEPS[0];
  const progressPercent = Math.round(
    (currentStep / LEADER_WIZARD_STEPS.length) * 100
  );

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 sm:p-4 shadow-2xs space-y-3.5 font-[family-name:var(--font-poppins)]">
      {/* Top Progress Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-md border border-[#BBE5DC] bg-[#E8F5F2] px-2.5 py-0.5 text-[11px] font-bold text-[#176B64] dark:border-teal-800/60 dark:bg-teal-950/40 dark:text-teal-300">
            Step {currentStep} of 4
          </span>
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            {activeMeta.label}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
            {progressPercent}% Complete
          </span>
          <div className="h-1.5 w-24 sm:w-32 overflow-hidden rounded-full bg-[var(--border-light)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[var(--teal)] to-[var(--teal-dark)] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Mobile View (< md): Numbered Circles Connected by Horizontal Lines */}
      <div className="md:hidden pt-1">
        <div className="flex items-start justify-between">
          {LEADER_WIZARD_STEPS.map((item, idx) => {
            const isActive = item.step === currentStep;
            const isCompleted =
              item.step < currentStep ||
              (item.step <= maxReachedStep && item.step !== currentStep);
            const isConnectorCompleted =
              item.step < currentStep || item.step < maxReachedStep;
            const clickable = allowJump && Boolean(onStepSelect);

            return (
              <React.Fragment key={item.step}>
                <button
                  type="button"
                  disabled={!clickable}
                  onClick={() => clickable && onStepSelect?.(item.step)}
                  className={cn(
                    "flex flex-col items-center gap-1.5 min-w-[56px] max-w-[78px] text-center",
                    clickable ? "cursor-pointer" : "cursor-default"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-all",
                      isActive
                        ? "border-[var(--teal-dark)] bg-[var(--teal-dark)] text-white shadow-xs ring-4 ring-[var(--section-teal)]"
                        : isCompleted
                          ? "border-[#16845B] bg-[#16845B] text-white"
                          : "border-[var(--border)] bg-[var(--background)] text-[var(--text-secondary)]"
                    )}
                  >
                    {isCompleted ? (
                      <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    ) : (
                      item.step
                    )}
                  </span>
                  <span
                    className={cn(
                      "text-[10px] leading-tight truncate w-full",
                      isActive
                        ? "font-bold text-[var(--teal-dark)]"
                        : isCompleted
                          ? "font-semibold text-[#16845B] dark:text-emerald-300"
                          : "font-medium text-[var(--text-muted)]"
                    )}
                  >
                    {item.shortLabel}
                  </span>
                </button>

                {idx < LEADER_WIZARD_STEPS.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="flex-1 flex items-center pt-4 px-1"
                  >
                    <div
                      className={cn(
                        "h-[2.5px] w-full rounded-full transition-colors duration-300",
                        isConnectorCompleted
                          ? "bg-[#16845B]"
                          : "bg-[var(--border)]"
                      )}
                    />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Desktop View (>= md): Step Cards Joined by Connecting Lines */}
      <div className="hidden md:flex items-center w-full">
        {LEADER_WIZARD_STEPS.map((item, idx) => {
          const isActive = item.step === currentStep;
          const isCompleted =
            item.step < currentStep ||
            (item.step <= maxReachedStep && item.step !== currentStep);
          const isConnectorCompleted =
            item.step < currentStep || item.step < maxReachedStep;
          const clickable = allowJump && Boolean(onStepSelect);

          return (
            <React.Fragment key={item.step}>
              <button
                type="button"
                disabled={!clickable}
                onClick={() => clickable && onStepSelect?.(item.step)}
                className={cn(
                  "flex flex-1 min-w-0 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all",
                  clickable ? "cursor-pointer" : "cursor-default",
                  isActive
                    ? "border-[var(--teal)] bg-[var(--section-teal)] text-[var(--teal-dark)] shadow-2xs"
                    : isCompleted
                      ? "border-emerald-200 bg-emerald-50/70 text-[#16845B] dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-300"
                      : "border-[var(--border-light)] bg-[var(--background)] text-[var(--text-muted)]"
                )}
              >
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-colors",
                    isActive
                      ? "bg-[var(--teal-dark)] text-white"
                      : isCompleted
                        ? "bg-[#16845B] text-white"
                        : "bg-[var(--border)] text-[var(--text-secondary)]"
                  )}
                >
                  {isCompleted ? (
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                  ) : (
                    item.step
                  )}
                </span>
                <span className="min-w-0 truncate text-xs font-bold">
                  {item.label}
                </span>
              </button>

              {idx < LEADER_WIZARD_STEPS.length - 1 && (
                <div
                  aria-hidden="true"
                  className="flex items-center px-1.5 lg:px-2 shrink-0"
                >
                  <div
                    className={cn(
                      "h-[2.5px] w-4 lg:w-8 rounded-full transition-colors duration-300",
                      isConnectorCompleted
                        ? "bg-[#16845B]"
                        : "bg-[var(--border)]"
                    )}
                  />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
