"use client";

import React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import type {
  QuotationCardsCount,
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

interface StatCardDef {
  key: QuotationStatusFilter;
  label: string;
  countKey: keyof QuotationCardsCount;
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
    iconBoxClass: "bg-[var(--section-teal)] text-[var(--teal-dark)]",
    activeBorderClass:
      "border-[var(--teal)] bg-[var(--section-teal)]/50 ring-1 ring-[var(--teal)]/25",
    beaconClass: "bg-[var(--teal)]",
    accentTextClass: "text-[var(--teal-dark)]",
  },
  {
    key: "IN_PROCESS",
    label: "IN PROGRESS",
    countKey: "in_process",
    icon: Clock,
    iconBoxClass: "bg-amber-50 text-[#B76E12] dark:bg-amber-950/40",
    activeBorderClass:
      "border-[#B76E12] bg-amber-50/60 ring-1 ring-[#B76E12]/25 dark:bg-amber-950/20",
    beaconClass: "bg-[#B76E12]",
    accentTextClass: "text-[#B76E12]",
  },
  {
    key: "SUBMITTED",
    label: "SUBMITTED",
    countKey: "submitted",
    icon: CheckCircle2,
    iconBoxClass: "bg-emerald-50 text-[#16845B] dark:bg-emerald-950/40",
    activeBorderClass:
      "border-[#16845B] bg-emerald-50/60 ring-1 ring-[#16845B]/25 dark:bg-emerald-950/20",
    beaconClass: "bg-[#16845B]",
    accentTextClass: "text-[#16845B]",
  },
  {
    key: "LOST",
    label: "LOST",
    countKey: "lost",
    icon: TrendingUp,
    iconBoxClass: "bg-rose-50 text-[#C83E4D] dark:bg-rose-950/40",
    activeBorderClass:
      "border-[#C83E4D] bg-rose-50/60 ring-1 ring-[#C83E4D]/25 dark:bg-rose-950/20",
    beaconClass: "bg-[#C83E4D]",
    accentTextClass: "text-[#C83E4D]",
  },
];

export function QuotationKpiCards({
  counts,
  isLoading,
  activeStatus,
  onSelectStatus,
}: {
  counts?: QuotationCardsCount;
  isLoading: boolean;
  activeStatus: QuotationStatusFilter;
  onSelectStatus: (status: QuotationStatusFilter) => void;
}) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5 2xl:gap-4">
      {STAT_CARDS.map((card) => {
        const isActive = activeStatus === card.key;
        const Icon = card.icon;
        const value = counts?.[card.countKey] ?? 0;

        return (
          <button
            key={card.key}
            data-kpi-card=""
            type="button"
            onClick={() => onSelectStatus(card.key)}
            className={cn(
              "relative flex items-center justify-between gap-2 rounded-xl border p-3.5 sm:p-4 text-left transition-all cursor-pointer shadow-2xs",
              isActive
                ? card.activeBorderClass
                : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--teal)]/45 hover:bg-[var(--surface-secondary)]/40"
            )}
          >
            {/* Pulsing active beacon indicator */}
            {isActive && (
              <span
                className="absolute right-2.5 top-2.5 sm:right-3 sm:top-3 flex h-2.5 w-2.5"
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
                    "relative inline-flex h-2.5 w-2.5 rounded-full",
                    card.beaconClass
                  )}
                />
              </span>
            )}

            <div className="space-y-1 sm:space-y-1.5 min-w-0">
              <p className="text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] truncate">
                {card.label}
              </p>
              {isLoading ? (
                <Skeleton className="h-6 sm:h-7 w-14 sm:w-16 rounded-md" />
              ) : (
                <p
                  className={cn(
                    "text-xl sm:text-2xl font-bold tracking-tight tabular-nums",
                    isActive ? card.accentTextClass : "text-[var(--text-primary)]"
                  )}
                >
                  {value.toLocaleString("en-IN")}
                </p>
              )}
            </div>

            <div
              data-kpi-icon=""
              className={cn(
                "flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl",
                card.iconBoxClass
              )}
            >
              <Icon className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
            </div>
          </button>
        );
      })}
    </div>
  );
}
