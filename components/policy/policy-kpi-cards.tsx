"use client";

import React, { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatCompactCurrency,
  formatCompactNumber,
  formatExactCurrency,
} from "@/helpers/policy.helper";
import type {
  CompanyStatItem,
  PolicyCompanyFilter,
  PolicyStatusFilter,
} from "@/types/policy";
import {
  Ban,
  CheckCircle2,
  Clock,
  Layers,
  PauseCircle,
  type LucideIcon,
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

export interface StatCardProps {
  title: string;
  count: number;
  premium?: number;
  companyLabel: string;
  icon: LucideIcon;
  isActive: boolean;
  isLoading: boolean;
  onSelect: () => void;
  companyFilter: PolicyCompanyFilter;
  onSelectCompanyFilter: (next: PolicyCompanyFilter) => void;
  gcCount?: number;
  gcPremium?: number;
  bajajCount?: number;
  bajajPremium?: number;
  showPremium?: boolean;
  spanTwoOnMobile?: boolean;
  accent: {
    iconBoxClass: string;
    activeBorderClass: string;
    beaconClass: string;
    accentTextClass: string;
  };
}

export function StatCard({
  title,
  count,
  premium,
  companyLabel,
  icon: Icon,
  isActive,
  isLoading,
  onSelect,
  companyFilter,
  onSelectCompanyFilter,
  gcCount = 0,
  gcPremium = 0,
  bajajCount = 0,
  bajajPremium = 0,
  showPremium = true,
  spanTwoOnMobile = false,
  accent,
}: StatCardProps) {
  const isParallel = companyFilter === "PARALLEL" || companyFilter === "ALL";
  const isBajaj = companyFilter === "BAJAJ";
  const isGc = companyFilter === "GENERALI_CENTRAL";
  const showBreakdown = isParallel || isBajaj || isGc;

  return (
    <div
      data-kpi-card=""
      role="button"
      tabIndex={0}
      aria-pressed={isActive}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className={cn(
        "group relative flex flex-col justify-between gap-2 rounded-xl border p-2.5 sm:p-3 2xl:p-3.5 text-left transition-all duration-150 cursor-pointer shadow-2xs select-none min-w-0",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--teal)]/40",
        spanTwoOnMobile &&
          "col-span-2 lg:col-span-1 flex-row items-center lg:flex-col lg:items-stretch",
        isActive
          ? accent.activeBorderClass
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
              accent.beaconClass
            )}
          />
          <span
            className={cn(
              "relative inline-flex h-2 w-2 rounded-full",
              accent.beaconClass
            )}
          />
        </span>
      )}

      {/* Top/Main Section: Icon + Title + Animated Count + Company Label + REV */}
      <div className="flex flex-col justify-between min-w-0 flex-1 space-y-1.5">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 pr-3">
          <div
            data-kpi-icon=""
            className={cn(
              "flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-lg",
              accent.iconBoxClass
            )}
          >
            <Icon className="h-3.5 w-3.5" />
          </div>
          <span className="text-[10px] sm:text-[10.5px] 2xl:text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] truncate">
            {title}
          </span>
        </div>

        {isLoading ? (
          <div className="space-y-1.5 pt-0.5">
            <Skeleton className="h-6 sm:h-7 w-14 sm:w-16 rounded-md" />
            {showPremium && <Skeleton className="h-3 w-20 rounded" />}
          </div>
        ) : (
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
            <div className="flex items-baseline gap-1.5 min-w-0">
              <span
                title={`Exact count: ${count.toLocaleString("en-IN")}`}
                className={cn(
                  "text-xl sm:text-[22px] 2xl:text-2xl font-bold tracking-tight tabular-nums leading-none",
                  isActive ? accent.accentTextClass : "text-[var(--text-primary)]"
                )}
              >
                <CountUp value={count} />
              </span>
              <span className="text-[9.5px] sm:text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)] truncate">
                {companyLabel}
              </span>
            </div>

            {showPremium && premium !== undefined && (
              <p
                title={`Exact revenue: ${formatExactCurrency(premium)}`}
                className="text-[10.5px] sm:text-[11px] font-semibold text-[var(--teal-dark)] dark:text-teal-300 tabular-nums truncate"
              >
                REV: {formatCompactCurrency(premium)}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Bottom Breakdown Strip: Company Pills (Generali / Bajaj) */}
      {showBreakdown && (
        <div
          className={cn(
            "grid gap-1.5 pt-1.5 border-t border-[var(--border-light)]/80",
            isParallel ? "grid-cols-2" : "grid-cols-1",
            spanTwoOnMobile &&
              "border-t-0 pt-0 w-[156px] sm:w-[210px] shrink-0 lg:w-full lg:border-t lg:pt-1.5"
          )}
        >
          {(isParallel || isGc) && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectCompanyFilter(isGc ? "PARALLEL" : "GENERALI_CENTRAL");
              }}
              title={
                isGc
                  ? "Click to show all companies (PARALLEL)"
                  : `Filter Generali Central (${gcCount.toLocaleString("en-IN")}${showPremium ? ` • ${formatExactCurrency(gcPremium)}` : ""})`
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
              {showPremium && (
                <span className="text-[9px] font-medium text-[var(--text-secondary)] tabular-nums truncate">
                  {isLoading ? "—" : formatCompactCurrency(gcPremium)}
                </span>
              )}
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
                  : `Filter Bajaj General (${bajajCount.toLocaleString("en-IN")}${showPremium ? ` • ${formatExactCurrency(bajajPremium)}` : ""})`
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
              {showPremium && (
                <span className="text-[9px] font-medium text-[var(--text-secondary)] tabular-nums truncate">
                  {isLoading ? "—" : formatCompactCurrency(bajajPremium)}
                </span>
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

interface PolicyKpiCardsProps {
  activeCardStat?: CompanyStatItem;
  selectedCompanyStat: CompanyStatItem | null;
  gcCompanyCard: CompanyStatItem | null;
  bajajCompanyCard: CompanyStatItem | null;
  isLoading: boolean;
  activeStatus: PolicyStatusFilter;
  companyFilter: PolicyCompanyFilter;
  onSelectStatus: (status: PolicyStatusFilter) => void;
  onSelectCompanyFilter: (next: PolicyCompanyFilter) => void;
}

export function PolicyKpiCards({
  activeCardStat,
  selectedCompanyStat,
  gcCompanyCard,
  bajajCompanyCard,
  isLoading,
  activeStatus,
  companyFilter,
  onSelectStatus,
  onSelectCompanyFilter,
}: PolicyKpiCardsProps) {
  const companyLabel = selectedCompanyStat
    ? selectedCompanyStat.short_name || selectedCompanyStat.company_name
    : companyFilter === "BAJAJ"
      ? "BAJAJ"
      : companyFilter === "GENERALI_CENTRAL"
        ? "GENERALI"
        : "TOTAL";

  const cards: Array<{
    key: PolicyStatusFilter;
    title: string;
    count: number;
    premium?: number;
    showPremium: boolean;
    gcCount: number;
    gcPremium: number;
    bajajCount: number;
    bajajPremium: number;
    icon: LucideIcon;
    accent: StatCardProps["accent"];
  }> = [
    {
      key: "PENDING",
      title: "PROPOSAL",
      count: activeCardStat?.pending.count ?? 0,
      premium: activeCardStat?.pending.premium ?? 0,
      showPremium: true,
      gcCount: gcCompanyCard?.pending.count ?? 0,
      gcPremium: gcCompanyCard?.pending.premium ?? 0,
      bajajCount: bajajCompanyCard?.pending.count ?? 0,
      bajajPremium: bajajCompanyCard?.pending.premium ?? 0,
      icon: Clock,
      accent: {
        iconBoxClass:
          "bg-amber-50 text-[#B76E12] dark:bg-amber-950/45 dark:text-amber-300",
        activeBorderClass:
          "border-[#B76E12] bg-amber-50/75 ring-1 ring-[#B76E12]/25 dark:border-amber-500/70 dark:bg-amber-950/25",
        beaconClass: "bg-[#B76E12] dark:bg-amber-400",
        accentTextClass: "text-[#B76E12] dark:text-amber-300",
      },
    },
    {
      key: "ACTIVE",
      title: "ACTIVE",
      count: activeCardStat?.active.count ?? 0,
      premium: activeCardStat?.active.premium ?? 0,
      showPremium: true,
      gcCount: gcCompanyCard?.active.count ?? 0,
      gcPremium: gcCompanyCard?.active.premium ?? 0,
      bajajCount: bajajCompanyCard?.active.count ?? 0,
      bajajPremium: bajajCompanyCard?.active.premium ?? 0,
      icon: CheckCircle2,
      accent: {
        iconBoxClass:
          "bg-emerald-50 text-[#16845B] dark:bg-emerald-950/45 dark:text-emerald-300",
        activeBorderClass:
          "border-[#16845B] bg-emerald-50/75 ring-1 ring-[#16845B]/25 dark:border-emerald-500/70 dark:bg-emerald-950/25",
        beaconClass: "bg-[#16845B] dark:bg-emerald-400",
        accentTextClass: "text-[#16845B] dark:text-emerald-300",
      },
    },
    {
      key: "DEACTIVE",
      title: "DEACTIVE",
      count: activeCardStat?.deactive.count ?? 0,
      premium: activeCardStat?.deactive.premium ?? 0,
      showPremium: true,
      gcCount: gcCompanyCard?.deactive.count ?? 0,
      gcPremium: gcCompanyCard?.deactive.premium ?? 0,
      bajajCount: bajajCompanyCard?.deactive.count ?? 0,
      bajajPremium: bajajCompanyCard?.deactive.premium ?? 0,
      icon: PauseCircle,
      accent: {
        iconBoxClass:
          "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
        activeBorderClass:
          "border-slate-500 bg-slate-100/80 ring-1 ring-slate-500/25 dark:border-slate-400 dark:bg-slate-800/60",
        beaconClass: "bg-slate-500 dark:bg-slate-300",
        accentTextClass: "text-slate-700 dark:text-slate-200",
      },
    },
    {
      key: "CANCELLED",
      title: "CANCELLED POLICY",
      count: activeCardStat?.cancel.count ?? 0,
      premium: activeCardStat?.cancel.premium ?? 0,
      showPremium: true,
      gcCount: gcCompanyCard?.cancel.count ?? 0,
      gcPremium: gcCompanyCard?.cancel.premium ?? 0,
      bajajCount: bajajCompanyCard?.cancel.count ?? 0,
      bajajPremium: bajajCompanyCard?.cancel.premium ?? 0,
      icon: Ban,
      accent: {
        iconBoxClass:
          "bg-rose-50 text-[#C83E4D] dark:bg-rose-950/45 dark:text-rose-300",
        activeBorderClass:
          "border-[#C83E4D] bg-rose-50/75 ring-1 ring-[#C83E4D]/25 dark:border-rose-500/70 dark:bg-rose-950/25",
        beaconClass: "bg-[#C83E4D] dark:bg-rose-400",
        accentTextClass: "text-[#C83E4D] dark:text-rose-300",
      },
    },
    {
      key: "ALL",
      title: "ALL POLICIES",
      count: activeCardStat?.total_policy ?? 0,
      premium: undefined,
      showPremium: false,
      gcCount: gcCompanyCard?.total_policy ?? 0,
      gcPremium: 0,
      bajajCount: bajajCompanyCard?.total_policy ?? 0,
      bajajPremium: 0,
      icon: Layers,
      accent: {
        iconBoxClass:
          "bg-[var(--section-teal)] text-[var(--teal-dark)] dark:bg-teal-950/50 dark:text-teal-300",
        activeBorderClass:
          "border-[var(--teal)] bg-[var(--section-teal)]/80 ring-1 ring-[var(--teal)]/30 dark:bg-teal-950/35",
        beaconClass: "bg-[var(--teal)]",
        accentTextClass: "text-[var(--teal-dark)] dark:text-teal-300",
      },
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2 sm:gap-2.5 2xl:gap-3.5">
      {cards.map((card) => (
        <StatCard
          key={card.key}
          title={card.title}
          count={card.count}
          premium={card.premium}
          showPremium={card.showPremium}
          spanTwoOnMobile={card.key === "ALL"}
          companyLabel={companyLabel}
          icon={card.icon}
          isActive={activeStatus === card.key}
          isLoading={isLoading}
          onSelect={() => onSelectStatus(card.key)}
          companyFilter={companyFilter}
          onSelectCompanyFilter={onSelectCompanyFilter}
          gcCount={card.gcCount}
          gcPremium={card.gcPremium}
          bajajCount={card.bajajCount}
          bajajPremium={card.bajajPremium}
          accent={card.accent}
        />
      ))}
    </div>
  );
}
