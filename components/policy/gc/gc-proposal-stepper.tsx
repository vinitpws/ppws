"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { GC_PROPOSAL_STEPS } from "@/components/policy/gc/gc-proposal.utils";
import type { ProposalProgressMetrics } from "@/components/policy/proposal-progress.utils";
import type { GcProposalViewStep } from "@/types/gc-proposal";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface StepItemDef {
  step: GcProposalViewStep;
  badge: string;
  label: string;
  shortLabel: string;
}

const NON_STP_STEPS: ReadonlyArray<StepItemDef> = [
  { step: 1, badge: "1", label: "Proposer Detail", shortLabel: "Proposer" },
  { step: 2, badge: "2", label: "Home Address", shortLabel: "Address" },
  { step: 3, badge: "3", label: "Plan Detail", shortLabel: "Plan" },
  { step: 4, badge: "4", label: "Family Detail", shortLabel: "Family" },
  { step: "4.1", badge: "4.1", label: "Non-STP Payment", shortLabel: "Payment" },
  { step: 9, badge: "5", label: "Policy Details", shortLabel: "Policy Details" },
];

const STP_STEP_ITEMS: ReadonlyArray<StepItemDef> = GC_PROPOSAL_STEPS.map(
  (s) => ({
    step: s.step,
    badge: String(s.step),
    label: s.label,
    shortLabel: s.shortLabel,
  })
);

export function getViewStepRank(step: GcProposalViewStep): number {
  if (step === "4.1") return 4.1;
  return step;
}

interface GcProposalStepperProps {
  currentStep: GcProposalViewStep;
  maxReachedStep: GcProposalViewStep;
  isNonStp?: boolean;
  isPolicyCompleted?: boolean;
  progress?: ProposalProgressMetrics;
}

const RING_RADIUS = 26;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * Responsive stepper:
 * - Mobile (< md): Animated circular progress stepper with "1 of 9" count,
 *   compact segment rail, and expandable step checklist.
 * - Tablet / MacBook / Desktop (>= md): Classic horizontal pill stepper
 *   with connecting lines and progress bar.
 */
export function GcProposalStepper({
  currentStep,
  maxReachedStep,
  isNonStp = false,
  isPolicyCompleted = false,
  progress,
}: GcProposalStepperProps) {
  const stepRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [mobileStepsOpen, setMobileStepsOpen] = useState(false);

  useEffect(() => {
    const activeEl = stepRefs.current[String(currentStep)];
    if (activeEl && activeEl.offsetParent !== null) {
      activeEl.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }, [currentStep]);

  const items = isNonStp ? NON_STP_STEPS : STP_STEP_ITEMS;
  const activeIdx = Math.max(
    0,
    items.findIndex((s) => s.step === currentStep)
  );
  const activeStepMeta = items[activeIdx] ?? items[0];
  const nextStepMeta = items[activeIdx + 1] ?? null;

  const currentRank = getViewStepRank(currentStep);
  const maxRank = getViewStepRank(maxReachedStep);
  const totalCount = isNonStp ? 5 : items.length;
  const fallbackPercent = Math.round(((activeIdx + 1) / items.length) * 100);
  const isFinalStepSuccess = Boolean(currentStep === 9 && isPolicyCompleted);
  const progressPercent = isFinalStepSuccess
    ? 100
    : progress
      ? progress.percentage
      : fallbackPercent;
  const dashOffset =
    RING_CIRCUMFERENCE - (RING_CIRCUMFERENCE * progressPercent) / 100;

  return (
    <>
      {/* Mobile View (< md): Circular Animated Stepper with "1 of 9" Count */}
      <div className="md:hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-2xs space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {/* Circular Animated Progress Ring */}
            <div
              className="relative flex h-14 w-14 shrink-0 items-center justify-center select-none"
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Step ${activeStepMeta.badge} of ${totalCount}: ${activeStepMeta.label}`}
            >
              <svg
                viewBox="0 0 64 64"
                className="h-full w-full -rotate-90 overflow-visible"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient
                    id="gc-stepper-ring-crimson"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="#A32937" />
                    <stop offset="100%" stopColor="#E14B5A" />
                  </linearGradient>
                  <linearGradient
                    id="gc-stepper-ring-success"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="#16845B" />
                    <stop offset="100%" stopColor="#10B981" />
                  </linearGradient>
                </defs>

                <circle
                  cx="32"
                  cy="32"
                  r={RING_RADIUS}
                  fill="none"
                  strokeWidth="5.5"
                  className="stroke-[var(--border-light)]"
                />

                <motion.circle
                  cx="32"
                  cy="32"
                  r={RING_RADIUS}
                  fill="none"
                  strokeWidth="5.5"
                  strokeLinecap="round"
                  stroke={
                    isFinalStepSuccess
                      ? "url(#gc-stepper-ring-success)"
                      : "url(#gc-stepper-ring-crimson)"
                  }
                  strokeDasharray={RING_CIRCUMFERENCE}
                  initial={{ strokeDashoffset: RING_CIRCUMFERENCE }}
                  animate={{ strokeDashoffset: dashOffset }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                {isFinalStepSuccess ? (
                  <motion.span
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 280, damping: 18 }}
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50 text-[#16845B] dark:bg-emerald-950/50 dark:text-emerald-300"
                  >
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  </motion.span>
                ) : (
                  <div className="flex items-baseline gap-0.5 tabular-nums">
                    <span className="text-sm font-extrabold text-[#C83E4D] dark:text-rose-300">
                      {activeStepMeta.badge}
                    </span>
                    <span className="text-[10px] font-bold text-[var(--text-muted)]">
                      /{totalCount}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums",
                    isFinalStepSuccess
                      ? "border border-emerald-200 bg-emerald-50 text-[#16845B] dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-emerald-300"
                      : "border border-[#C83E4D]/25 bg-[#FDF2F4] text-[#C83E4D] dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300"
                  )}
                >
                  {isFinalStepSuccess && (
                    <Check className="h-3 w-3 stroke-[2.5]" />
                  )}
                  {activeStepMeta.badge} of {totalCount}
                  {isFinalStepSuccess ? " • Completed" : ""}
                </span>

                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-semibold tabular-nums",
                    isFinalStepSuccess
                      ? "bg-emerald-50 text-[#16845B] dark:bg-emerald-950/35 dark:text-emerald-300"
                      : "bg-[var(--background)] text-[var(--text-secondary)] border border-[var(--border-light)]"
                  )}
                >
                  {progressPercent}%
                  {progress ? ` (${progress.completedFields}/${progress.totalFields})` : ""}
                </span>
              </div>

              <h2 className="truncate text-sm font-bold text-[var(--text-primary)] leading-tight">
                {activeStepMeta.label}
              </h2>

              <p className="truncate text-[11px] text-[var(--text-secondary)]">
                {isFinalStepSuccess
                  ? "Policy issued and recorded successfully"
                  : progress
                    ? `${progress.completedFields} of ${progress.totalFields} mandatory fields completed`
                    : nextStepMeta
                      ? `Next: ${nextStepMeta.label}`
                      : "Final step before policy issuance"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileStepsOpen((o) => !o)}
            aria-expanded={mobileStepsOpen}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] hover:border-[#C83E4D]/40 cursor-pointer"
          >
            <span>Steps</span>
            {mobileStepsOpen ? (
              <ChevronUp className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
            )}
          </button>
        </div>

        {/* Mobile Compact Step Segment Rail */}
        <div className="space-y-2.5 pt-1 border-t border-[var(--border-light)]">
          <div
            className={cn(
              "grid gap-1.5 pt-1",
              items.length === 6 ? "grid-cols-6" : "grid-cols-9"
            )}
          >
            {items.map((item) => {
              const itemRank = getViewStepRank(item.step);
              const isFinalItemSuccess = Boolean(
                item.step === 9 && isPolicyCompleted && currentStep === 9
              );
              const isActive = item.step === currentStep && !isFinalItemSuccess;
              const isCompleted =
                isFinalItemSuccess ||
                itemRank < currentRank ||
                itemRank < maxRank;

              return (
                <div
                  key={String(item.step)}
                  title={`${item.badge}. ${item.label}`}
                  className="flex flex-col items-center gap-1"
                >
                  <div
                    className={cn(
                      "h-1.5 w-full rounded-full transition-all duration-300",
                      isActive
                        ? "bg-[#C83E4D]"
                        : isCompleted
                          ? "bg-[#16845B]"
                          : "bg-[var(--border)]"
                    )}
                  />
                  <span
                    className={cn(
                      "text-[9.5px] font-bold tabular-nums leading-none",
                      isActive
                        ? "text-[#C83E4D] dark:text-rose-300"
                        : isCompleted
                          ? "text-[#16845B] dark:text-emerald-300"
                          : "text-[var(--text-muted)]"
                    )}
                  >
                    {item.badge}
                  </span>
                </div>
              );
            })}
          </div>

          {mobileStepsOpen && (
            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-1.5 pt-1">
              {items.map((item) => {
                const itemRank = getViewStepRank(item.step);
                const isFinalItemSuccess = Boolean(
                  item.step === 9 && isPolicyCompleted && currentStep === 9
                );
                const isActive =
                  item.step === currentStep && !isFinalItemSuccess;
                const isCompleted =
                  isFinalItemSuccess ||
                  itemRank < currentRank ||
                  itemRank < maxRank;

                return (
                  <div
                    key={String(item.step)}
                    className={cn(
                      "flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs",
                      isActive
                        ? "border-[#C83E4D] bg-[#FDF2F4] text-[#C83E4D] font-bold dark:border-rose-500/70 dark:bg-rose-950/35 dark:text-rose-300"
                        : isCompleted
                          ? "border-emerald-200 bg-emerald-50/70 text-[#16845B] font-semibold dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-300"
                          : "border-[var(--border-light)] bg-[var(--background)] text-[var(--text-muted)]"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                        isActive
                          ? "bg-[#C83E4D] text-white"
                          : isCompleted
                            ? "bg-[#16845B] text-white"
                            : "bg-[var(--border)] text-[var(--text-secondary)]"
                      )}
                    >
                      {isCompleted && !isActive ? (
                        <Check className="h-3 w-3 stroke-[2.5]" />
                      ) : (
                        item.badge
                      )}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Big Screen View (>= md): Original Horizontal Stepper UI */}
      <div className="hidden md:block rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 sm:p-4 shadow-2xs space-y-3">
        {/* Progress Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold",
                isFinalStepSuccess
                  ? "border border-emerald-200 bg-emerald-50 text-[#16845B] dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-emerald-300"
                  : "bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300"
              )}
            >
              {isFinalStepSuccess && (
                <Check className="h-3 w-3 stroke-[2.5]" />
              )}
              Step {activeStepMeta.badge} of {totalCount}
              {isFinalStepSuccess ? " • Success" : ""}
            </span>
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              {activeStepMeta.label}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {progress && (
              <span
                className={cn(
                  "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                  isFinalStepSuccess
                    ? "border-emerald-200 bg-emerald-50 text-[#16845B] dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-emerald-300"
                    : "border-[var(--border)] bg-[var(--background)] text-[var(--text-secondary)]"
                )}
              >
                {progress.completedFields}/{progress.totalFields} Fields
              </span>
            )}
            <span
              className={cn(
                "text-[11px] tabular-nums",
                isFinalStepSuccess
                  ? "font-bold text-[#16845B] dark:text-emerald-300"
                  : "font-semibold text-[var(--text-secondary)]"
              )}
            >
              {progressPercent}% Progress
            </span>
            <div className="h-1.5 w-24 sm:w-32 overflow-hidden rounded-full bg-[var(--border-light)]">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-300",
                  isFinalStepSuccess
                    ? "bg-gradient-to-r from-[#16845B] to-emerald-500"
                    : "bg-gradient-to-r from-[#A32937] to-[#C83E4D]"
                )}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Responsive Stepper Track with connecting lines between steps */}
        <div className="flex items-center gap-0 overflow-x-auto px-0.5 py-1 scrollbar-thin xl:overflow-visible xl:p-0">
          {items.map((item, idx) => {
            const itemRank = getViewStepRank(item.step);
            const isFinalItemSuccess = Boolean(
              item.step === 9 && isPolicyCompleted && currentStep === 9
            );
            const isActive = item.step === currentStep && !isFinalItemSuccess;
            const isCompleted =
              isFinalItemSuccess ||
              itemRank < currentRank ||
              itemRank < maxRank;
            const isConnectorCompleted =
              itemRank < currentRank || itemRank < maxRank;

            return (
              <React.Fragment key={String(item.step)}>
                <div
                  ref={(el) => {
                    stepRefs.current[String(item.step)] = el;
                  }}
                  aria-current={isActive ? "step" : undefined}
                  title={item.label}
                  className={cn(
                    "group relative flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2 text-left select-none cursor-default transition-all xl:flex-1 xl:min-w-0 xl:px-2.5",
                    isActive
                      ? "border-[#C83E4D] bg-[#FDF2F4] text-[#C83E4D] shadow-2xs dark:border-rose-500/70 dark:bg-rose-950/35 dark:text-rose-300"
                      : isCompleted
                        ? "border-emerald-200 bg-emerald-50/70 text-[#16845B] dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-300"
                        : "border-[var(--border-light)] bg-[var(--background)] text-[var(--text-muted)] opacity-75"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-6 min-w-[24px] shrink-0 items-center justify-center rounded-full px-1 text-[11px] font-bold transition-colors",
                      isActive
                        ? "bg-[#C83E4D] text-white"
                        : isCompleted
                          ? "bg-[#16845B] text-white"
                          : "bg-[var(--border)] text-[var(--text-secondary)]"
                    )}
                  >
                    {isCompleted && !isActive ? (
                      <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    ) : (
                      item.badge
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-bold leading-tight xl:hidden">
                      {item.label}
                    </p>
                    <p className="hidden truncate text-[11px] font-bold leading-tight xl:block">
                      {item.shortLabel}
                    </p>
                  </div>
                </div>

                {idx < items.length - 1 && (
                  <div
                    aria-hidden="true"
                    className={cn(
                      "h-[2px] w-4 shrink-0 rounded-full transition-colors xl:w-3",
                      isConnectorCompleted
                        ? "bg-[#16845B]"
                        : "bg-[var(--border)]"
                    )}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </>
  );
}
