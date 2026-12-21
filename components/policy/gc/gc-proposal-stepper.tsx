"use client";

import React, { useEffect, useRef } from "react";
import { GC_PROPOSAL_STEPS } from "@/components/policy/gc/gc-proposal.utils";
import type {
  GcProposalStepNumber,
  GcProposalViewStep,
} from "@/types/gc-proposal";
import { Check } from "lucide-react";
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
}

/**
 * Responsive horizontal progress indicator with connecting lines between steps,
 * supporting both the 9-step STP workflow and the 6-step Non-STP workflow
 * (1 -> 2 -> 3 -> 4 -> 4.1 -> 5 Policy Details).
 */
export function GcProposalStepper({
  currentStep,
  maxReachedStep,
  isNonStp = false,
  isPolicyCompleted = false,
}: GcProposalStepperProps) {
  const stepRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    const activeEl = stepRefs.current[String(currentStep)];
    if (activeEl) {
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
  const currentRank = getViewStepRank(currentStep);
  const maxRank = getViewStepRank(maxReachedStep);
  const progressPercent = Math.round(((activeIdx + 1) / items.length) * 100);
  const isFinalStepSuccess = Boolean(currentStep === 9 && isPolicyCompleted);

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 sm:p-4 shadow-2xs space-y-3">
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
            {isFinalStepSuccess && <Check className="h-3 w-3 stroke-[2.5]" />}
            Step {activeStepMeta.badge} of {isNonStp ? 5 : items.length}
            {isFinalStepSuccess ? " • Success" : ""}
          </span>
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            {activeStepMeta.label}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className={cn(
              "text-[11px] tabular-nums",
              isFinalStepSuccess
                ? "font-bold text-[#16845B] dark:text-emerald-300"
                : "font-medium text-[var(--text-secondary)]"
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
  );
}
