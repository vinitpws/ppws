"use client";

import React, { useEffect, useState } from "react";
import { usePplCount } from "@/queries/ppl/ppl.queries";
import {
  ProspectStatus,
  STATUS_TABS,
  type PplDashboardCounts,
} from "@/types/ppl";
import { cn } from "@/lib/utils";

interface StatusConfig {
  icon: string;
  bgClass: string;
  textClass: string;
}

export function getStatusConfig(status: string): StatusConfig {
  const upper = status.trim().toUpperCase();
  switch (upper) {
    case "":
    case "ALL":
      return {
        icon: "📊",
        bgClass: "bg-teal-50 dark:bg-teal-900/20",
        textClass: "text-teal-600",
      };
    case ProspectStatus.SUSPECT:
      return {
        icon: "🔍",
        bgClass: "bg-purple-50 dark:bg-purple-900/20",
        textClass: "text-purple-600",
      };
    case ProspectStatus.PROSPECT:
      return {
        icon: "👤",
        bgClass: "bg-blue-50 dark:bg-blue-900/20",
        textClass: "text-blue-600",
      };
    case ProspectStatus.MEETING:
      return {
        icon: "🤝",
        bgClass: "bg-emerald-50 dark:bg-emerald-900/20",
        textClass: "text-emerald-600",
      };
    case ProspectStatus.APPROACH:
      return {
        icon: "📞",
        bgClass: "bg-amber-50 dark:bg-amber-900/20",
        textClass: "text-amber-600",
      };
    case ProspectStatus.CLOSING:
      return {
        icon: "🔒",
        bgClass: "bg-rose-50 dark:bg-rose-900/20",
        textClass: "text-rose-600",
      };
    case "SELL":
      return {
        icon: "💰",
        bgClass: "bg-green-50 dark:bg-green-900/20",
        textClass: "text-green-600",
      };
    default:
      return {
        icon: "📊",
        bgClass: "bg-teal-50 dark:bg-teal-900/20",
        textClass: "text-teal-600",
      };
  }
}

interface CountUpProps {
  start?: number;
  end: number;
  duration?: number;
  separator?: string;
  decimals?: number;
}

function CountUp({
  start = 0,
  end,
  duration = 1.2,
  separator = ",",
  decimals = 0,
}: CountUpProps) {
  const [displayValue, setDisplayValue] = useState(start);

  useEffect(() => {
    const durationMs = Math.max(200, duration * 1000);
    const startTime = performance.now();
    let frameId = 0;

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = start + (end - start) * eased;
      setDisplayValue(next);
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [start, end, duration]);

  const rounded =
    decimals > 0
      ? displayValue.toFixed(decimals)
      : Math.round(displayValue).toString();
  const [intPart, decPart] = rounded.split(".");
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, separator);

  return (
    <span className="tabular-nums">
      {decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt}
    </span>
  );
}

interface PplRmStatusFilterProps {
  value: ProspectStatus;
  onChange: (nextStatus: ProspectStatus) => void;
  userUuid?: string;
  fromDate?: string;
  toDate?: string;
  enabled?: boolean;
  onCountsLoaded?: (counts: PplDashboardCounts) => void;
}

/**
 * Interactive KPI status cards synced with GET /prospect2/dashboard counts.
 */
export function PplRmStatusFilter({
  value,
  onChange,
  userUuid,
  fromDate,
  toDate,
  enabled = true,
  onCountsLoaded,
}: PplRmStatusFilterProps) {
  const { data: counts, isLoading } = usePplCount(
    userUuid,
    fromDate,
    toDate,
    enabled
  );

  useEffect(() => {
    if (counts && onCountsLoaded) {
      onCountsLoaded(counts);
    }
  }, [counts, onCountsLoaded]);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
      {STATUS_TABS.map((tab) => {
        const isActive = value === tab.value;
        const config = getStatusConfig(tab.value);
        const count = counts ? counts[tab.key] : 0;

        return (
          <button
            key={tab.key}
            data-kpi-card=""
            type="button"
            onClick={() => onChange(tab.value)}
            aria-pressed={isActive}
            className={cn(
              "group relative flex flex-col justify-between rounded-xl bg-[var(--surface)] p-4 text-left transition-all duration-200 cursor-pointer",
              isActive
                ? "border-4 border-teal-500 shadow-md shadow-teal-100 dark:shadow-teal-900/20"
                : "border border-[var(--border)] hover:border-teal-300 shadow-2xs"
            )}
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] truncate">
                {tab.label}
              </span>
              <span
                data-kpi-icon=""
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-base",
                  config.bgClass,
                  config.textClass
                )}
                aria-hidden="true"
              >
                {config.icon}
              </span>
            </div>

            <div className="mt-3 flex items-baseline justify-between gap-2">
              {isLoading ? (
                <div className="h-7 w-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
              ) : (
                <span
                  className={cn(
                    "text-2xl font-bold tracking-tight",
                    isActive
                      ? "text-teal-700 dark:text-teal-300"
                      : "text-[var(--text-primary)]"
                  )}
                >
                  <CountUp
                    key={count}
                    start={0}
                    end={count}
                    duration={1.2}
                    separator=","
                    decimals={0}
                  />
                </span>
              )}
              {isActive && (
                <span className="h-2 w-2 rounded-full bg-teal-500 shrink-0" />
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
