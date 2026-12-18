"use client";

import React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import type { PolicyCardsCount, PolicyStatusFilter } from "@/types/policy";
import {
  BadgeCheck,
  Clock,
  FileCheck2,
  ShieldCheck,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface PolicyStatCardDef {
  key: PolicyStatusFilter;
  label: string;
  subtitle: string;
  countKey: keyof PolicyCardsCount;
  icon: LucideIcon;
  iconBoxClass: string;
  activeBorderClass: string;
  beaconClass: string;
  accentTextClass: string;
}

const POLICY_STAT_CARDS: PolicyStatCardDef[] = [
  {
    key: "ALL",
    label: "All Policies",
    subtitle: "Total portfolio",
    countKey: "total_policy",
    icon: ShieldCheck,
    iconBoxClass:
      "bg-[var(--section-teal)] text-[var(--teal-dark)] dark:bg-teal-950/50 dark:text-teal-300",
    activeBorderClass:
      "border-[var(--teal)] bg-[var(--section-teal)]/75 ring-1 ring-[var(--teal)]/30 dark:bg-teal-950/35",
    beaconClass: "bg-[var(--teal)]",
    accentTextClass: "text-[var(--teal-dark)] dark:text-teal-300",
  },
  {
    key: "IN_PROCESS",
    label: "In Process",
    subtitle: "Proposal draft",
    countKey: "in_process",
    icon: Clock,
    iconBoxClass:
      "bg-amber-50 text-[#B76E12] dark:bg-amber-950/45 dark:text-amber-300",
    activeBorderClass:
      "border-[#B76E12] bg-amber-50/80 ring-1 ring-[#B76E12]/25 dark:border-amber-500/70 dark:bg-amber-950/25",
    beaconClass: "bg-[#B76E12] dark:bg-amber-400",
    accentTextClass: "text-[#B76E12] dark:text-amber-300",
  },
  {
    key: "SUBMITTED",
    label: "Submitted",
    subtitle: "Underwriting / Pay",
    countKey: "submitted",
    icon: FileCheck2,
    iconBoxClass:
      "bg-[var(--section-blue)] text-[var(--primary)] dark:bg-sky-950/50 dark:text-sky-300",
    activeBorderClass:
      "border-[var(--primary)] bg-[var(--section-blue)]/80 ring-1 ring-[var(--primary)]/25 dark:border-sky-500/70 dark:bg-sky-950/30",
    beaconClass: "bg-[var(--primary)] dark:bg-sky-400",
    accentTextClass: "text-[var(--primary)] dark:text-sky-300",
  },
  {
    key: "ISSUED",
    label: "Issued",
    subtitle: "Active policies",
    countKey: "issued",
    icon: BadgeCheck,
    iconBoxClass:
      "bg-emerald-50 text-[#16845B] dark:bg-emerald-950/45 dark:text-emerald-300",
    activeBorderClass:
      "border-[#16845B] bg-emerald-50/75 ring-1 ring-[#16845B]/25 dark:border-emerald-500/70 dark:bg-emerald-950/25",
    beaconClass: "bg-[#16845B] dark:bg-emerald-400",
    accentTextClass: "text-[#16845B] dark:text-emerald-300",
  },
  {
    key: "LOST",
    label: "Lost / Cancelled",
    subtitle: "Declined or void",
    countKey: "lost",
    icon: XCircle,
    iconBoxClass:
      "bg-rose-50 text-[#C83E4D] dark:bg-rose-950/45 dark:text-rose-300",
    activeBorderClass:
      "border-[#C83E4D] bg-rose-50/75 ring-1 ring-[#C83E4D]/25 dark:border-rose-500/70 dark:bg-rose-950/25",
    beaconClass: "bg-[#C83E4D] dark:bg-rose-400",
    accentTextClass: "text-[#C83E4D] dark:text-rose-300",
  },
];

interface PolicyKpiCardsProps {
  counts?: PolicyCardsCount;
  isLoading: boolean;
  activeStatus: PolicyStatusFilter;
  onSelectStatus: (status: PolicyStatusFilter) => void;
}

export function PolicyKpiCards({
  counts,
  isLoading,
  activeStatus,
  onSelectStatus,
}: PolicyKpiCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
      {POLICY_STAT_CARDS.map((card) => {
        const isActive = activeStatus === card.key;
        const Icon = card.icon;
        const value = counts?.[card.countKey] ?? 0;

        return (
          <button
            key={card.key}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelectStatus(card.key)}
            className={cn(
              "group relative flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition-all duration-150 cursor-pointer shadow-2xs",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--teal)]/40",
              isActive
                ? card.activeBorderClass
                : "border-[var(--border)] bg-[var(--surface)] hover:-translate-y-0.5 hover:border-[var(--teal)]/45 hover:bg-[var(--surface-secondary)]/45 hover:shadow-xs dark:hover:bg-[var(--surface-secondary)]/60"
            )}
          >
            {isActive && (
              <span
                className="absolute right-3 top-3 flex h-2.5 w-2.5"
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

            <div className="space-y-1 min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {card.label}
              </p>
              {isLoading ? (
                <Skeleton className="h-7 w-16 rounded-md" />
              ) : (
                <p
                  className={cn(
                    "text-2xl font-bold tracking-tight tabular-nums",
                    isActive
                      ? card.accentTextClass
                      : "text-[var(--text-primary)]"
                  )}
                >
                  {value.toLocaleString("en-IN")}
                </p>
              )}
              <p className="text-[11px] text-[var(--text-muted)] truncate">
                {card.subtitle}
              </p>
            </div>

            <div
              className={cn(
                "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-150 group-hover:scale-105",
                card.iconBoxClass
              )}
            >
              <Icon className="h-5 w-5" />
            </div>
          </button>
        );
      })}
    </div>
  );
}
