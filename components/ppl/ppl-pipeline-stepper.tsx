"use client";

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import { StarRating } from "@/components/ppl/ppl-detail-sections";
import { formatDate } from "@/lib/formatters/date";
import type { PplProspect, PplStage, PplStageDetail } from "@/types/ppl";
import { cn } from "@/lib/utils";
import { Check, ChevronDown, ChevronUp, GitCommitHorizontal } from "lucide-react";

interface PplPipelineStepperProps {
  prospect: PplProspect;
  selectedStage: PplStage;
  onSelectStage: (stage: PplStage) => void;
}

const RING_RADIUS = 24;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function getStageDate(prospect: PplProspect, stage: PplStage): string | undefined {
  switch (stage) {
    case "Suspect":
      return prospect.suspect_date || prospect.created_at;
    case "Prospect":
      return prospect.prospect_date;
    case "Approach":
      return prospect.approach_date;
    case "Meeting":
      return prospect.meeting_date;
    case "Closing":
      return prospect.closing_date;
    case "Sell":
      return prospect.sell_date;
    default:
      return undefined;
  }
}

function getStageStatusMeta(stageItem: PplStageDetail) {
  if (stageItem.isCurrent) {
    return {
      label: "Active Stage",
      tone: "teal" as const,
    };
  }
  if (stageItem.completed) {
    return {
      label: "Completed",
      tone: "success" as const,
    };
  }
  return {
    label: "Pending",
    tone: "neutral" as const,
  };
}

/**
 * Responsive PPL pipeline stepper matching the proposal wizard stepper style:
 * - Mobile (< md): circular progress ring with compact 6-segment rail & expandable checklist.
 * - Tablet / Desktop (>= md): connected horizontal step pills with connector lines and stage inspector.
 */
export function PplPipelineStepper({
  prospect,
  selectedStage,
  onSelectStage,
}: PplPipelineStepperProps) {
  const [mobileStepsOpen, setMobileStepsOpen] = useState(false);

  const stages = prospect.stages;
  const totalCount = stages.length || prospect.total_steps || 6;
  const currentIdx = Math.max(
    0,
    stages.findIndex((s) => s.isCurrent)
  );
  const activeStageMeta = stages[currentIdx] ?? stages[0];
  const activeStepNumber = activeStageMeta
    ? stages.indexOf(activeStageMeta) + 1
    : Math.max(1, prospect.current_step);
  const progressPercent = Math.min(
    100,
    Math.round((Math.max(1, prospect.current_step) / Math.max(1, totalCount)) * 100)
  );
  const dashOffset =
    RING_CIRCUMFERENCE - (RING_CIRCUMFERENCE * progressPercent) / 100;

  const selectedStageDetail =
    stages.find((s) => s.stage === selectedStage) || activeStageMeta;
  const selectedStageDate = selectedStageDetail
    ? getStageDate(prospect, selectedStageDetail.stage)
    : undefined;
  const selectedStatusMeta = selectedStageDetail
    ? getStageStatusMeta(selectedStageDetail)
    : null;

  return (
    <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
      <CardHeader className="border-b border-[var(--border-light)] px-4 py-3 sm:px-5 sm:py-3.5 flex flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--teal)]/25 bg-[var(--section-teal)] text-[var(--teal-dark)]">
            <GitCommitHorizontal className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <CardTitle className="text-sm font-bold text-[var(--text-primary)] truncate">
              Pipeline Stages (Suspect → Sell)
            </CardTitle>
            <p className="text-[11px] text-[var(--text-secondary)] truncate">
              Click any stage to inspect stage remarks, timeline, and rating
            </p>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <TagBadge tone="teal">
            Step {activeStepNumber} of {totalCount}
          </TagBadge>
          <span className="text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums">
            {progressPercent}% Progress
          </span>
          <div className="h-1.5 w-24 sm:w-28 overflow-hidden rounded-full bg-[var(--border-light)]">
            <div
              className="h-full rounded-full bg-[var(--teal-dark)] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-3.5 sm:p-5 space-y-3.5">
        {/* Mobile View (< md): Circular Progress Ring + Compact Rail */}
        <div className="md:hidden space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="relative flex h-13 w-13 shrink-0 items-center justify-center select-none"
                role="progressbar"
                aria-valuenow={progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <svg
                  viewBox="0 0 60 60"
                  className="h-full w-full -rotate-90"
                  aria-hidden="true"
                >
                  <circle
                    cx="30"
                    cy="30"
                    r={RING_RADIUS}
                    fill="none"
                    stroke="var(--border-light)"
                    strokeWidth="5"
                  />
                  <circle
                    cx="30"
                    cy="30"
                    r={RING_RADIUS}
                    fill="none"
                    stroke="var(--teal-dark)"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={RING_CIRCUMFERENCE}
                    strokeDashoffset={dashOffset}
                  />
                </svg>
                <span className="absolute text-xs font-extrabold text-[var(--teal-dark)] tabular-nums">
                  {activeStepNumber}/{totalCount}
                </span>
              </div>

              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center rounded-full border border-[var(--teal)]/25 bg-[var(--section-teal)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--teal-dark)]">
                    Current: {prospect.current_stage}
                  </span>
                  <span className="text-[10.5px] font-semibold text-[var(--text-secondary)] tabular-nums">
                    {progressPercent}%
                  </span>
                </div>
                <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                  Inspecting: {selectedStage}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMobileStepsOpen((o) => !o)}
              aria-expanded={mobileStepsOpen}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              <span>Stages</span>
              {mobileStepsOpen ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          <div className="grid grid-cols-6 gap-1.5 pt-1 border-t border-[var(--border-light)]">
            {stages.map((stageItem, idx) => {
              const isSelected = selectedStage === stageItem.stage;
              return (
                <button
                  key={stageItem.stage}
                  type="button"
                  onClick={() => onSelectStage(stageItem.stage)}
                  className="flex flex-col items-center gap-1 pt-1 cursor-pointer"
                >
                  <div
                    className={cn(
                      "h-1.5 w-full rounded-full transition-colors",
                      isSelected
                        ? "bg-[var(--teal-dark)]"
                        : stageItem.completed
                          ? "bg-[#16845B]"
                          : stageItem.isCurrent
                            ? "bg-[var(--teal)]"
                            : "bg-[var(--border)]"
                    )}
                  />
                  <span
                    className={cn(
                      "text-[9.5px] font-bold tabular-nums leading-none truncate max-w-full",
                      isSelected
                        ? "text-[var(--teal-dark)]"
                        : stageItem.completed
                          ? "text-[#16845B]"
                          : "text-[var(--text-muted)]"
                    )}
                  >
                    {idx + 1}
                  </span>
                </button>
              );
            })}
          </div>

          {mobileStepsOpen && (
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              {stages.map((stageItem, idx) => {
                const isSelected = selectedStage === stageItem.stage;
                const isCompleted = stageItem.completed && !stageItem.isCurrent;
                return (
                  <button
                    key={stageItem.stage}
                    type="button"
                    onClick={() => onSelectStage(stageItem.stage)}
                    className={cn(
                      "flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors cursor-pointer",
                      isSelected
                        ? "border-[var(--teal-dark)] bg-[var(--section-teal)] text-[var(--teal-dark)] font-bold"
                        : isCompleted
                          ? "border-emerald-200 bg-emerald-50/70 text-[#16845B] font-semibold dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-300"
                          : "border-[var(--border-light)] bg-[var(--background)] text-[var(--text-secondary)]"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                        isSelected
                          ? "bg-[var(--teal-dark)] text-white"
                          : isCompleted
                            ? "bg-[#16845B] text-white"
                            : "bg-[var(--border)] text-[var(--text-secondary)]"
                      )}
                    >
                      {isCompleted ? (
                        <Check className="h-3 w-3 stroke-[2.5]" />
                      ) : (
                        idx + 1
                      )}
                    </span>
                    <span className="truncate">{stageItem.stage}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Desktop View (>= md): Horizontal Connected Stepper Track */}
        <div className="hidden md:flex items-center gap-0 overflow-x-auto py-0.5 xl:overflow-visible">
          {stages.map((stageItem, idx) => {
            const isSelected = selectedStage === stageItem.stage;
            const isCurrent = stageItem.isCurrent;
            const isCompleted = stageItem.completed && !isCurrent;
            const isConnectorDone = stageItem.completed || idx < currentIdx;

            return (
              <React.Fragment key={stageItem.stage}>
                <button
                  type="button"
                  onClick={() => onSelectStage(stageItem.stage)}
                  aria-current={isCurrent ? "step" : undefined}
                  aria-pressed={isSelected}
                  className={cn(
                    "group relative flex shrink-0 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer xl:flex-1 xl:min-w-0",
                    isSelected
                      ? "border-[var(--teal-dark)] bg-[var(--teal-dark)] text-white shadow-xs ring-2 ring-[var(--teal)]/20"
                      : isCurrent
                        ? "border-[var(--teal)] bg-[var(--teal-light)] text-[var(--teal-dark)]"
                        : isCompleted
                          ? "border-emerald-200 bg-emerald-50/75 text-[#16845B] hover:border-emerald-300 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-300"
                          : "border-[var(--border-light)] bg-[var(--background)] text-[var(--text-muted)] hover:border-[var(--border)] hover:text-[var(--text-primary)]"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-6 min-w-[24px] shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-colors",
                      isSelected
                        ? "bg-white text-[var(--teal-dark)]"
                        : isCurrent
                          ? "bg-[var(--teal-dark)] text-white"
                          : isCompleted
                            ? "bg-[#16845B] text-white"
                            : "bg-[var(--border)] text-[var(--text-secondary)]"
                    )}
                  >
                    {isCompleted ? (
                      <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    ) : (
                      idx + 1
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold leading-tight">
                      {stageItem.stage}
                    </p>
                    <p
                      className={cn(
                        "mt-0.5 truncate text-[10px] font-medium leading-none",
                        isSelected
                          ? "text-white/85"
                          : isCurrent
                            ? "text-[var(--teal-dark)]/85"
                            : isCompleted
                              ? "text-[#16845B]/80 dark:text-emerald-300/80"
                              : "text-[var(--text-muted)]"
                      )}
                    >
                      {isCurrent
                        ? "Active Now"
                        : isCompleted
                          ? "Completed"
                          : "Pending"}
                    </p>
                  </div>
                </button>

                {idx < stages.length - 1 && (
                  <div
                    aria-hidden="true"
                    className={cn(
                      "h-[2px] w-4 shrink-0 rounded-full transition-colors xl:w-3",
                      isConnectorDone ? "bg-[#16845B]" : "bg-[var(--border)]"
                    )}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Selected Stage Inspector Bar */}
        {selectedStageDetail && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-3 sm:px-4 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[var(--text-primary)]">
                  Selected Stage: {selectedStageDetail.stage}
                </span>
                {selectedStatusMeta && (
                  <TagBadge tone={selectedStatusMeta.tone} dot>
                    {selectedStatusMeta.label}
                  </TagBadge>
                )}
                {selectedStageDate && (
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    {formatDate(selectedStageDate, "medium")}
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {selectedStageDetail.remarks ||
                  (selectedStageDetail.isCurrent
                    ? "Prospect is currently active in this stage."
                    : selectedStageDetail.completed
                      ? "Stage completed in pipeline."
                      : "Prospect has not reached this stage yet.")}
              </p>
            </div>

            {selectedStageDetail.rating ? (
              <div className="flex items-center gap-2 shrink-0 rounded-lg border border-[var(--border-light)] bg-[var(--surface)] px-2.5 py-1.5">
                <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Stage Rating:
                </span>
                <StarRating rating={selectedStageDetail.rating} />
              </div>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
