"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import type { GcRenewViewStep } from "@/types/gc-renew";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface StepItemDef {
  step: GcRenewViewStep;
  badge: string;
  label: string;
  shortLabel: string;
}

const STANDARD_RENEW_STEPS: ReadonlyArray<StepItemDef> = [
  { step: 1, badge: "1", label: "Policy Search", shortLabel: "Search" },
  { step: 2, badge: "2", label: "CKYC Verification", shortLabel: "CKYC" },
  { step: 3, badge: "3", label: "Payment", shortLabel: "Payment" },
  { step: 4, badge: "4", label: "Policy Summary", shortLabel: "Summary" },
];

const MANUAL_RENEW_STEPS: ReadonlyArray<StepItemDef> = [
  { step: 1, badge: "1", label: "Basic Info", shortLabel: "Basic Info" },
  { step: 2, badge: "2", label: "Address Details", shortLabel: "Address" },
  { step: 3, badge: "3", label: "Plan & Agency", shortLabel: "Plan" },
  { step: 4, badge: "4", label: "Members & KYC", shortLabel: "Members" },
  { step: "4.1", badge: "4.1", label: "Existing Policy", shortLabel: "Payment" },
  { step: 5, badge: "5", label: "Policy Summary", shortLabel: "Summary" },
];

export function getGcRenewStepRank(step: GcRenewViewStep): number {
  if (step === "4.1") return 4.1;
  return step;
}

interface GcRenewStepperProps {
  currentStep: GcRenewViewStep;
  maxReachedStep: GcRenewViewStep;
  isManual: boolean;
  isCompleted?: boolean;
  onSelectStep?: (step: GcRenewViewStep) => void;
}

const RING_RADIUS = 26;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * Dual-mode Generali Central Policy Renewal stepper matching GcProposalStepper.
 */
export function GcRenewStepper({
  currentStep,
  maxReachedStep,
  isManual,
  isCompleted = false,
  onSelectStep,
}: GcRenewStepperProps) {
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

  const items = isManual ? MANUAL_RENEW_STEPS : STANDARD_RENEW_STEPS;
  const activeIdx = Math.max(
    0,
    items.findIndex((s) => s.step === currentStep)
  );
  const activeMeta = items[activeIdx] ?? items[0];
  const nextMeta = items[activeIdx + 1] ?? null;

  const currentRank = getGcRenewStepRank(currentStep);
  const maxRank = getGcRenewStepRank(maxReachedStep);
  const totalCount = isManual ? 5 : items.length;
  const progressPercent = Math.round(((activeIdx + 1) / items.length) * 100);
  const dashOffset =
    RING_CIRCUMFERENCE - (RING_CIRCUMFERENCE * progressPercent) / 100;
  const isFinalDone =
    Boolean(isCompleted) &&
    ((isManual && currentStep === 5) || (!isManual && currentStep === 4));

  return (
    <>
      {/* Mobile View (< md) */}
      <div className="md:hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-2xs space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="relative flex h-14 w-14 shrink-0 items-center justify-center select-none"
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <svg
                viewBox="0 0 64 64"
                className="h-full w-full -rotate-90 overflow-visible"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient
                    id="gc-renew-ring-crimson"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="#C83E4D" />
                    <stop offset="100%" stopColor="#A32937" />
                  </linearGradient>
                </defs>
                <circle
                  cx="32"
                  cy="32"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  className="text-slate-100 dark:text-slate-800"
                />
                <motion.circle
                  cx="32"
                  cy="32"
                  r={RING_RADIUS}
                  fill="none"
                  stroke={
                    isFinalDone ? "#10b981" : "url(#gc-renew-ring-crimson)"
                  }
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  initial={false}
                  animate={{ strokeDashoffset: dashOffset }}
                  transition={{ duration: 0.45, ease: "easeOut" }}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                {isFinalDone ? (
                  <Check className="h-5 w-5 text-emerald-600 stroke-[2.75]" />
                ) : (
                  <span className="text-[11px] font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
                    {activeMeta.badge}{" "}
                    <span className="text-[10px] font-medium text-[var(--text-muted)]">
                      of {totalCount}
                    </span>
                  </span>
                )}
              </div>
            </div>

            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#C83E4D] dark:text-rose-400">
                {isManual ? "Manual Renewal Step" : "Standard Renewal Step"}{" "}
                {activeMeta.badge} of {totalCount}
              </p>
              <h2 className="text-sm font-bold text-[var(--text-primary)] truncate">
                {activeMeta.label}
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                {isFinalDone
                  ? "Renewal completed"
                  : nextMeta
                    ? `Next: ${nextMeta.label}`
                    : "Final review & summary"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileStepsOpen((v) => !v)}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <span>Steps</span>
            {mobileStepsOpen ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        <div className="flex items-center gap-1">
          {items.map((item, idx) => {
            const done = idx < activeIdx || isFinalDone;
            const active = idx === activeIdx && !isFinalDone;
            return (
              <span
                key={String(item.step)}
                className={cn(
                  "h-1.5 flex-1 rounded-full transition-all duration-300",
                  done
                    ? "bg-emerald-500"
                    : active
                      ? "bg-[#C83E4D]"
                      : "bg-slate-200 dark:bg-slate-700"
                )}
              />
            );
          })}
        </div>

        {mobileStepsOpen && (
          <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-[var(--border)]">
            {items.map((item, idx) => {
              const rank = getGcRenewStepRank(item.step);
              const done = rank < currentRank || isFinalDone;
              const active = item.step === currentStep && !isFinalDone;
              const clickable = Boolean(onSelectStep && (done || rank <= maxRank));
              return (
                <button
                  type="button"
                  key={String(item.step)}
                  disabled={!clickable}
                  onClick={() => clickable && onSelectStep?.(item.step)}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-2 py-1.5 text-[11px] text-left transition-colors",
                    clickable ? "cursor-pointer" : "cursor-default",
                    active
                      ? "border-[#C83E4D] bg-[#FDF2F4] text-[#A32937] font-bold dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-200"
                      : done
                        ? "border-emerald-200 bg-emerald-50/70 text-emerald-700 font-semibold dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-300"
                        : "border-[var(--border)] bg-[var(--background)] text-[var(--text-muted)] opacity-75"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full text-[9px] font-bold",
                      active
                        ? "bg-[#C83E4D] text-white"
                        : done
                          ? "bg-emerald-500 text-white"
                          : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                    )}
                  >
                    {done ? <Check className="h-2.5 w-2.5" /> : item.badge}
                  </span>
                  <span className="truncate">
                    {idx + 1}. {item.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Desktop View (>= md) */}
      <div className="hidden md:block rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 shadow-2xs overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex items-center justify-between gap-2 min-w-[640px]">
          {items.map((item, idx) => {
            const rank = getGcRenewStepRank(item.step);
            const done = rank < currentRank || isFinalDone;
            const active = item.step === currentStep && !isFinalDone;
            const clickable = Boolean(
              onSelectStep && (done || rank <= maxRank) && item.step !== currentStep
            );
            const isLast = idx === items.length - 1;

            return (
              <React.Fragment key={String(item.step)}>
                <div
                  ref={(el) => {
                    stepRefs.current[String(item.step)] = el;
                  }}
                  className="flex items-center gap-2.5 shrink-0"
                >
                  <button
                    type="button"
                    disabled={!clickable}
                    onClick={() => clickable && onSelectStep?.(item.step)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 transition-all",
                      clickable
                        ? "cursor-pointer hover:bg-[#FDF2F4]/70 dark:hover:bg-rose-950/25"
                        : "cursor-default",
                      active &&
                        "bg-[#FDF2F4] ring-1 ring-[#C83E4D]/30 dark:bg-rose-950/35 dark:ring-rose-800/50"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors",
                        done
                          ? "bg-emerald-500 text-white"
                          : active
                            ? "bg-[#C83E4D] text-white shadow-xs"
                            : rank <= maxRank
                              ? "border border-[#C83E4D]/40 bg-[#FDF2F4] text-[#A32937] dark:bg-rose-950/30 dark:text-rose-300"
                              : "border border-[var(--border)] bg-[var(--background)] text-[var(--text-muted)]"
                      )}
                    >
                      {done ? <Check className="h-3.5 w-3.5 stroke-[2.5]" /> : item.badge}
                    </span>
                    <span
                      className={cn(
                        "text-xs font-semibold whitespace-nowrap",
                        active
                          ? "text-[#A32937] dark:text-rose-200 font-bold"
                          : done
                            ? "text-emerald-700 dark:text-emerald-300"
                            : "text-[var(--text-secondary)]"
                      )}
                    >
                      {item.label}
                    </span>
                  </button>
                </div>

                {!isLast && (
                  <div
                    className={cn(
                      "h-0.5 flex-1 min-w-[24px] rounded-full transition-colors",
                      done
                        ? "bg-emerald-400 dark:bg-emerald-700"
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
