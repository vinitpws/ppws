"use client";

import React, { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCompactNumber } from "@/helpers/policy.helper";
import type {
  QuotationCardsCount,
  QuotationCompanyFilter,
  QuotationStatusFilter,
} from "@/types/quotation";
import {
  CheckCircle2,
  Clock,
  FileText,
  type LucideIcon,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

function CountUp({ value }: { value: number }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const start = displayValue;
    const end = value;
    if (start === end) return;

    const duration = 350;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(start + (end - start) * eased));
      if (progress < 1) frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return <span>{formatCompactNumber(displayValue)}</span>;
}

type QuotationCountKey = "total_quotation" | "in_process" | "submitted" | "lost";

interface StatCardDef {
  key: QuotationStatusFilter;
  label: string;
  countKey: QuotationCountKey;
  icon: LucideIcon;
  iconBoxClass: string;
  activeBorderClass: string;
  beaconClass: string;
  accentTextClass: string;
}

const STAT_CARDS: StatCardDef[] = [
  {
    key: "ALL",
    label: "ALL QUOTATIONS",
    countKey: "total_quotation",
    icon: FileText,
    iconBoxClass:
      "bg-[var(--section-teal)] text-[var(--teal-dark)] dark:bg-teal-950/50 dark:text-teal-300",
    activeBorderClass:
      "border-[var(--teal)] bg-[var(--section-teal)]/80 ring-1 ring-[var(--teal)]/30 dark:bg-teal-950/35",
    beaconClass: "bg-[var(--teal)]",
    accentTextClass: "text-[var(--teal-dark)] dark:text-teal-300",
  },
  {
    key: "IN_PROCESS",
    label: "IN PROGRESS",
    countKey: "in_process",
    icon: Clock,
    iconBoxClass:
      "bg-amber-50 text-[#B76E12] dark:bg-amber-950/45 dark:text-amber-300",
    activeBorderClass:
      "border-[#B76E12] bg-amber-50/75 ring-1 ring-[#B76E12]/25 dark:border-amber-500/70 dark:bg-amber-950/25",
    beaconClass: "bg-[#B76E12] dark:bg-amber-400",
    accentTextClass: "text-[#B76E12] dark:text-amber-300",
  },
  {
    key: "SUBMITTED",
    label: "SUBMITTED",
    countKey: "submitted",
    icon: CheckCircle2,
    iconBoxClass:
      "bg-emerald-50 text-[#16845B] dark:bg-emerald-950/45 dark:text-emerald-300",
    activeBorderClass:
      "border-[#16845B] bg-emerald-50/75 ring-1 ring-[#16845B]/25 dark:border-emerald-500/70 dark:bg-emerald-950/25",
    beaconClass: "bg-[#16845B] dark:bg-emerald-400",
    accentTextClass: "text-[#16845B] dark:text-emerald-300",
  },
  {
    key: "LOST",
    label: "LOST",
    countKey: "lost",
    icon: TrendingUp,
    iconBoxClass:
      "bg-rose-50 text-[#C83E4D] dark:bg-rose-950/45 dark:text-rose-300",
    activeBorderClass:
      "border-[#C83E4D] bg-rose-50/75 ring-1 ring-[#C83E4D]/25 dark:border-rose-500/70 dark:bg-rose-950/25",
    beaconClass: "bg-[#C83E4D] dark:bg-rose-400",
    accentTextClass: "text-[#C83E4D] dark:text-rose-300",
  },
];

export function QuotationKpiCards({
  counts,
  isLoading,
  activeStatus,
  companyFilter,
  onSelectStatus,
  onSelectCompanyFilter,
}: {
  counts?: QuotationCardsCount;
  isLoading: boolean;
  activeStatus: QuotationStatusFilter;
  companyFilter: QuotationCompanyFilter;
  onSelectStatus: (status: QuotationStatusFilter) => void;
  onSelectCompanyFilter: (next: QuotationCompanyFilter) => void;
}) {
  const isParallel = companyFilter === "PARALLEL" || companyFilter === "ALL";
  const isBajaj = companyFilter === "BAJAJ";
  const isGc = companyFilter === "GENERALI_CENTRAL";
  const showBreakdown = isParallel || isBajaj || isGc;

  const companyLabel = isBajaj
    ? "BAJAJ"
    : isGc
      ? "GENERALI"
      : "TOTAL";

  const gcStats = counts?.gcCompanyCard;
  const bajajStats = counts?.bajajCompanyCard;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5 2xl:gap-3.5">
      {STAT_CARDS.map((card) => {
        const isActive = activeStatus === card.key;
        const Icon = card.icon;

        const gcCount = gcStats?.[card.countKey] ?? 0;
        const bajajCount = bajajStats?.[card.countKey] ?? 0;
        const count = isGc
          ? gcCount
          : isBajaj
            ? bajajCount
            : (counts?.[card.countKey] ?? 0);

        return (
          <div
            key={card.key}
            data-kpi-card=""
            role="button"
            tabIndex={0}
            aria-pressed={isActive}
            onClick={() => onSelectStatus(card.key)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelectStatus(card.key);
              }
            }}
            className={cn(
              "group relative flex flex-col justify-between gap-2 rounded-xl border p-2.5 sm:p-3 2xl:p-3.5 text-left transition-all duration-150 cursor-pointer shadow-2xs select-none min-w-0",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--teal)]/40",
              isActive
                ? card.activeBorderClass
                : "border-[var(--border)] bg-[var(--surface)] hover:-translate-y-0.5 hover:border-[var(--teal)]/45 hover:bg-[var(--surface-secondary)]/45 hover:shadow-xs dark:hover:bg-[var(--surface-secondary)]/60"
            )}
          >
            {isActive && (
              <span
                className="absolute right-2.5 top-2.5 flex h-2 w-2"
                aria-hidden="true"
              >
                <span
                  className={cn(
                    "absolute inline-flex h-full w-full animate-ping rounded-full opacity-75",
                    card.beaconClass
                  )}
                />
                <span
                  className={cn(
                    "relative inline-flex h-2 w-2 rounded-full",
                    card.beaconClass
                  )}
                />
              </span>
            )}

            {/* Top/Main Section: Icon + Title + Animated Count + Company Label */}
            <div className="flex flex-col justify-between min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 pr-3">
                <div
                  data-kpi-icon=""
                  className={cn(
                    "flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-lg",
                    card.iconBoxClass
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <span className="text-[10px] sm:text-[10.5px] 2xl:text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] truncate">
                  {card.label}
                </span>
              </div>

              {isLoading ? (
                <div className="space-y-1.5 pt-0.5">
                  <Skeleton className="h-6 sm:h-7 w-14 sm:w-16 rounded-md" />
                </div>
              ) : (
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                  <div className="flex items-baseline gap-1.5 min-w-0">
                    <span
                      title={`Exact count: ${count.toLocaleString("en-IN")}`}
                      className={cn(
                        "text-xl sm:text-[22px] 2xl:text-2xl font-bold tracking-tight tabular-nums leading-none",
                        isActive
                          ? card.accentTextClass
                          : "text-[var(--text-primary)]"
                      )}
                    >
                      <CountUp value={count} />
                    </span>
                    <span className="text-[9.5px] sm:text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)] truncate">
                      {companyLabel}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Breakdown Strip: Only GC & Bajaj Company Pills */}
            {showBreakdown && (
              <div
                className={cn(
                  "grid gap-1.5 pt-1.5 border-t border-[var(--border-light)]/80",
                  isParallel ? "grid-cols-2" : "grid-cols-1"
                )}
              >
                {(isParallel || isGc) && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectCompanyFilter(
                        isGc ? "PARALLEL" : "GENERALI_CENTRAL"
                      );
                    }}
                    title={
                      isGc
                        ? "Click to show all companies (PARALLEL)"
                        : `Filter Generali Central (${gcCount.toLocaleString("en-IN")})`
                    }
                    className={cn(
                      "flex flex-col rounded-lg border px-1.5 py-1 text-left transition-colors cursor-pointer min-w-0",
                      isGc
                        ? "border-rose-400 bg-rose-50 text-[#C83E4D] dark:border-rose-500/60 dark:bg-rose-950/40 dark:text-rose-300"
                        : "border-[var(--border)] bg-[var(--background)]/75 text-[var(--text-primary)] hover:border-rose-300 hover:bg-rose-50/60 dark:hover:bg-rose-950/25"
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-[#C83E4D] dark:text-rose-300">
                        GC
                      </span>
                      <span className="text-[10.5px] sm:text-[11px] font-bold tabular-nums">
                        {isLoading ? "—" : formatCompactNumber(gcCount)}
                      </span>
                    </div>
                  </button>
                )}

                {(isParallel || isBajaj) && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectCompanyFilter(isBajaj ? "PARALLEL" : "BAJAJ");
                    }}
                    title={
                      isBajaj
                        ? "Click to show all companies (PARALLEL)"
                        : `Filter Bajaj General (${bajajCount.toLocaleString("en-IN")})`
                    }
                    className={cn(
                      "flex flex-col rounded-lg border px-1.5 py-1 text-left transition-colors cursor-pointer min-w-0",
                      isBajaj
                        ? "border-sky-400 bg-sky-50 text-[#205F99] dark:border-sky-500/60 dark:bg-sky-950/40 dark:text-sky-300"
                        : "border-[var(--border)] bg-[var(--background)]/75 text-[var(--text-primary)] hover:border-sky-300 hover:bg-sky-50/60 dark:hover:bg-sky-950/25"
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-[#205F99] dark:text-sky-300">
                        BAJAJ
                      </span>
                      <span className="text-[10.5px] sm:text-[11px] font-bold tabular-nums">
                        {isLoading ? "—" : formatCompactNumber(bajajCount)}
                      </span>
                    </div>
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
