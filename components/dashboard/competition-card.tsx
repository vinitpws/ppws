"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Award,
  CheckCircle2,
  ChevronDown,
  Download,
  Loader2,
  Search,
  Target,
  TrendingUp,
  Trophy,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  calculateBajajCompetitionStats,
  useBajajCompetitionQuery,
  type BajajCompetitionApiRow,
} from "@/queries/policy/bajaj-competition.queries";
import {
  exportCompetitionToPdf,
  type CompetitionData,
  type CompetitionEmployee,
} from "@/components/dashboard/competition-pdf";
import { getInitials } from "@/lib/formatters/string";
import { cn } from "@/lib/utils";

type SortColumn =
  | "rank"
  | "name"
  | "eligible"
  | "achieved"
  | "progress"
  | "tickets"
  | "status";

function formatTenureDate(raw: string): string {
  const d = new Date(raw);
  if (isNaN(d.getTime())) return raw;
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getProgressPercent(
  achieved: number,
  eligible: number,
  fallbackTarget: number
): number {
  const denom = eligible || fallbackTarget || 1;
  return Math.min(100, (achieved / denom) * 100);
}

function getProgressFillStyle(pct: number): React.CSSProperties {
  if (pct >= 100) {
    return { background: "linear-gradient(90deg, #10B981 0%, #059669 100%)" };
  }
  if (pct >= 75) {
    return { background: "linear-gradient(90deg, #14B8A6 0%, #06B6D4 100%)" };
  }
  if (pct >= 50) {
    return { background: "linear-gradient(90deg, #F59E0B 0%, #EA580C 100%)" };
  }
  return { background: "linear-gradient(90deg, #F43F5E 0%, #E11D48 100%)" };
}

function getRankBadgeStyle(rank: number): React.CSSProperties | undefined {
  if (rank === 1) {
    return {
      background: "linear-gradient(135deg, #FBBF24 0%, #D97706 100%)",
      color: "#FFFFFF",
    };
  }
  if (rank === 2) {
    return {
      background: "linear-gradient(135deg, #94A3B8 0%, #475569 100%)",
      color: "#FFFFFF",
    };
  }
  if (rank === 3) {
    return {
      background: "linear-gradient(135deg, #FB923C 0%, #C2410C 100%)",
      color: "#FFFFFF",
    };
  }
  return undefined;
}

export function CompetitionTable({
  competition,
}: {
  competition: CompetitionData;
}) {
  const [expanded, setExpanded] = useState(
    competition.defaultExpanded ?? true
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortColumn>("rank");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [isExporting, setIsExporting] = useState(false);

  const isBlue = competition.theme === "blue";

  const { qualifiedCount, avgProgress, totalPremium } = useMemo(() => {
    const list = competition.employees;
    if (list.length === 0) {
      return { qualifiedCount: 0, avgProgress: 0, totalPremium: 0 };
    }
    let qualified = 0;
    let progressSum = 0;
    let premiumSum = 0;

    for (const emp of list) {
      if (emp.status === "qualified") qualified += 1;
      progressSum += getProgressPercent(
        emp.achieved,
        emp.eligible,
        competition.targetPremium
      );
      premiumSum += emp.achieved;
    }

    return {
      qualifiedCount: qualified,
      avgProgress: Math.round(progressSum / list.length),
      totalPremium: premiumSum,
    };
  }, [competition.employees, competition.targetPremium]);

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base = q
      ? competition.employees.filter((emp) =>
          emp.name.toLowerCase().includes(q)
        )
      : [...competition.employees];

    base.sort((a, b) => {
      let cmp = 0;
      switch (sortBy) {
        case "rank":
          cmp = a.rank - b.rank;
          break;
        case "name":
          cmp = a.name.localeCompare(b.name);
          break;
        case "eligible":
          cmp = a.eligible - b.eligible;
          break;
        case "achieved":
          cmp = a.achieved - b.achieved;
          break;
        case "progress": {
          const pa = getProgressPercent(
            a.achieved,
            a.eligible,
            competition.targetPremium
          );
          const pb = getProgressPercent(
            b.achieved,
            b.eligible,
            competition.targetPremium
          );
          cmp = pa - pb;
          break;
        }
        case "tickets":
          cmp = a.tickets - b.tickets;
          break;
        case "status":
          cmp = a.status.localeCompare(b.status);
          break;
      }
      return sortOrder === "asc" ? cmp : -cmp;
    });

    return base;
  }, [
    competition.employees,
    competition.targetPremium,
    searchQuery,
    sortBy,
    sortOrder,
  ]);

  const handleSort = (col: SortColumn) => {
    if (sortBy === col) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortOrder(col === "rank" || col === "name" ? "asc" : "desc");
    }
  };

  const handleExportPdf = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isExporting) return;
    try {
      setIsExporting(true);
      await exportCompetitionToPdf(competition, filteredEmployees);
    } finally {
      setIsExporting(false);
    }
  };

  const totalTickets = useMemo(
    () =>
      competition.employees.reduce((sum, emp) => sum + (emp.tickets || 0), 0),
    [competition.employees]
  );

  const avgAchievement =
    competition.employees.length > 0
      ? totalPremium / competition.employees.length
      : 0;

  const topPerformer = filteredEmployees[0] ?? competition.employees[0];
  const topFirstName = topPerformer?.name?.split(/\s+/)[0] || "—";

  const renderSortIcon = (col: SortColumn) => {
    if (sortBy !== col) return null;
    return sortOrder === "asc" ? (
      <ArrowUp className="h-3.5 w-3.5 shrink-0 text-[var(--primary)]" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 shrink-0 text-[var(--primary)]" />
    );
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm font-[family-name:var(--font-poppins)]">
      {/* Collapsible Prime Wealthcare Header */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => setExpanded((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setExpanded((v) => !v);
          }
        }}
        className={cn(
          "flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 px-3.5 py-3.5 sm:px-6 sm:py-4 cursor-pointer select-none border-b border-[var(--border)] transition-colors",
          isBlue ? "bg-[var(--section-blue)]" : "bg-[var(--section-teal)]"
        )}
      >
        {/* Left: Logos + Title + Period */}
        <div className="flex flex-col gap-2.5 min-w-0">
          <div className="flex items-center justify-between gap-2.5 min-w-0">
            <div className="flex items-center gap-3 min-w-0">
              {competition.logos[0] && (
                <div className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 shadow-2xs ring-1 ring-[var(--border)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={competition.logos[0]}
                    alt="Prime Wealth Care"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              )}

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary-light)] border border-[var(--primary)]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--primary)] whitespace-nowrap">
                    <Trophy className="h-3 w-3 text-amber-500 shrink-0" />
                    Bajaj Competition
                  </span>
                  {competition.code && (
                    <span className="rounded-full bg-[var(--surface)] border border-[var(--border)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
                      {competition.code}
                    </span>
                  )}
                </div>
                <h2 className="hidden sm:block mt-1 text-base sm:text-lg font-bold tracking-wide uppercase text-[var(--text-primary)]">
                  {competition.name}
                </h2>
                <p className="hidden sm:block text-xs font-medium text-[var(--text-body)]">
                  {competition.period}
                </p>
              </div>
            </div>

            {/* Mobile Insurer Logo + Chevron */}
            <div className="flex lg:hidden items-center gap-2 shrink-0">
              {competition.logos[1] && (
                <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-white p-0.5 shadow-2xs ring-1 ring-[var(--border)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={competition.logos[1]}
                    alt="Bajaj"
                    className="h-full w-full rounded-lg object-cover"
                  />
                </div>
              )}
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] shadow-2xs">
                <ChevronDown
                  className={cn(
                    "h-4 w-4 transition-transform duration-300",
                    expanded && "rotate-180"
                  )}
                />
              </span>
            </div>
          </div>

          {/* Mobile Full-Width Competition Name & Tenure (Never Truncated) */}
          <div className="sm:hidden space-y-0.5">
            <h2 className="text-base font-bold tracking-wide uppercase text-[var(--text-primary)] leading-snug">
              {competition.name}
            </h2>
            <p className="text-xs font-medium text-[var(--text-body)]">
              {competition.period}
            </p>
          </div>
        </div>

        {/* Right: KPI Summary + Export PDF + Desktop Insurer Logo + Chevron */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between lg:justify-end gap-2.5 sm:gap-3.5 w-full lg:w-auto">
          <div className="grid grid-cols-3 gap-2 w-full sm:w-auto">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 sm:px-3 sm:py-1.5 shadow-2xs text-center sm:text-left">
              <p className="text-[10px] uppercase tracking-wider font-semibold text-[var(--text-secondary)] whitespace-nowrap">
                Qualified
              </p>
              <p className="mt-0.5 text-sm font-bold tabular-nums text-[var(--teal-dark)] whitespace-nowrap">
                {qualifiedCount}/{competition.employees.length}
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 sm:px-3 sm:py-1.5 shadow-2xs text-center sm:text-left">
              <p className="text-[10px] uppercase tracking-wider font-semibold text-[var(--text-secondary)] whitespace-nowrap">
                Progress
              </p>
              <p className="mt-0.5 text-sm font-bold tabular-nums text-[var(--primary)] whitespace-nowrap">
                {avgProgress}%
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 sm:px-3 sm:py-1.5 shadow-2xs text-center sm:text-left">
              <p className="text-[10px] uppercase tracking-wider font-semibold text-[var(--text-secondary)] whitespace-nowrap">
                Premium
              </p>
              <p className="mt-0.5 text-sm font-bold tabular-nums text-[var(--text-primary)] whitespace-nowrap">
                ₹{(totalPremium / 10000000).toFixed(2)}Cr
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              disabled={isExporting || competition.isLoading}
              onClick={(e) => void handleExportPdf(e)}
              className="w-full sm:w-auto inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[var(--teal-dark)] hover:bg-[var(--teal-hover)] px-4 text-xs font-semibold text-white shadow-2xs transition-colors disabled:opacity-60 cursor-pointer"
            >
              {isExporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-white" />
              ) : (
                <Download className="h-3.5 w-3.5 text-white" />
              )}
              <span className="text-white">Export PDF</span>
            </button>

            {competition.logos[1] && (
              <div className="hidden lg:flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl bg-white p-0.5 shadow-2xs ring-1 ring-[var(--border)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={competition.logos[1]}
                  alt="Bajaj"
                  className="h-full w-full rounded-lg object-cover"
                />
              </div>
            )}

            <button
              type="button"
              aria-label={expanded ? "Collapse leaderboard" : "Expand leaderboard"}
              onClick={(e) => {
                e.stopPropagation();
                setExpanded((v) => !v);
              }}
              className="hidden lg:flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors shadow-2xs cursor-pointer"
            >
              <ChevronDown
                className={cn(
                  "h-4.5 w-4.5 transition-transform duration-300",
                  expanded && "rotate-180"
                )}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Smooth CSS Grid-Row Accordion Body */}
      <div
        className={cn(
          "grid transition-[grid-template-rows] duration-300 ease-out",
          expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        )}
      >
        <div className="overflow-hidden">
          <div className="p-4 sm:p-5 space-y-4">
            {/* Search & Summary Strip */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="w-full sm:max-w-sm">
                <Input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search risk manager name..."
                  leftIcon={
                    <Search className="h-4 w-4 text-[var(--text-muted)]" />
                  }
                  rightIcon={
                    searchQuery ? (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        aria-label="Clear search"
                        className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    ) : null
                  }
                  className="h-10 bg-[var(--background)]/60 focus:bg-[var(--surface)]"
                />
              </div>

              <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--background)] px-3 py-1">
                  Showing{" "}
                  <span className="font-bold text-[var(--text-primary)]">
                    {filteredEmployees.length}
                  </span>{" "}
                  of{" "}
                  <span className="font-bold text-[var(--text-primary)]">
                    {competition.employees.length}
                  </span>{" "}
                  risk managers
                </span>
              </div>
            </div>

            {/* Mobile Leaderboard Cards (< md) */}
            <div className="block md:hidden space-y-2.5">
              {competition.isLoading ? (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-10 text-xs font-medium text-[var(--text-secondary)]">
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--primary)]" />
                  <span>Loading competition data...</span>
                </div>
              ) : filteredEmployees.length === 0 ? (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-10 text-center text-xs font-medium text-[var(--text-secondary)]">
                  No matching risk managers found.
                </div>
              ) : (
                filteredEmployees.map((emp) => {
                  const pct = getProgressPercent(
                    emp.achieved,
                    emp.eligible,
                    competition.targetPremium
                  );
                  const pctDisplay = Math.round(pct);
                  const rankStyle = getRankBadgeStyle(emp.rank);

                  return (
                    <div
                      key={`mob-${emp.uuid}`}
                      className={cn(
                        "rounded-xl border p-3.5 space-y-3 shadow-2xs",
                        emp.status === "qualified"
                          ? "border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/15"
                          : "border-[var(--border)] bg-[var(--surface)]"
                      )}
                    >
                      {/* Top row: Rank + Avatar + Name + Status */}
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {emp.rank <= 3 ? (
                            <span
                              style={rankStyle}
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold shadow-xs"
                            >
                              {emp.rank === 1 ? (
                                <Trophy className="h-3.5 w-3.5 text-white" />
                              ) : (
                                emp.rank
                              )}
                            </span>
                          ) : (
                            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 text-xs font-bold">
                              {emp.rank}
                            </span>
                          )}

                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[var(--text-primary)] leading-snug break-words">
                              {emp.name}
                            </p>
                            <p className="text-[11px] text-[var(--text-secondary)]">
                              {emp.policies}{" "}
                              {emp.policies === 1 ? "Policy" : "Policies"}
                            </p>
                          </div>
                        </div>

                        {emp.status === "qualified" ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" />
                            Qualified
                          </span>
                        ) : (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300">
                            <Target className="h-3 w-3" />
                            In Progress
                          </span>
                        )}
                      </div>

                      {/* 3-Column Metrics Box */}
                      <div className="grid grid-cols-3 gap-2 rounded-lg border border-[var(--border-light)] bg-[var(--background)] px-2.5 py-2 text-center">
                        <div>
                          <p className="text-[9.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                            Target
                          </p>
                          <p className="mt-0.5 text-xs font-bold text-[var(--text-primary)] tabular-nums">
                            ₹{(emp.eligible / 100000).toFixed(1)}L
                          </p>
                        </div>
                        <div>
                          <p className="text-[9.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                            Achieved
                          </p>
                          <p className="mt-0.5 text-xs font-bold text-[var(--primary)] tabular-nums">
                            ₹{Math.round(emp.achieved).toLocaleString("en-IN")}
                          </p>
                        </div>
                        <div>
                          <p className="text-[9.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                            Tickets
                          </p>
                          <p className="mt-0.5 text-xs font-bold text-purple-700 dark:text-purple-300 tabular-nums">
                            {emp.tickets}
                          </p>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="flex items-center gap-2.5">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200/85 dark:bg-slate-700/70">
                          <div
                            style={{
                              ...getProgressFillStyle(pct),
                              width:
                                emp.achieved > 0
                                  ? `${Math.max(4, pct)}%`
                                  : "0%",
                            }}
                            className="h-full rounded-full transition-all duration-300"
                          />
                        </div>
                        <span className="text-xs font-bold text-[var(--text-primary)] tabular-nums w-9 text-right">
                          {pctDisplay}%
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop Leaderboard Table (md+) */}
            <div className="hidden md:block overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border)] bg-[var(--surface-secondary)] text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[var(--text-primary)]">
                  <tr>
                    <th className="px-4 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => handleSort("rank")}
                        className="inline-flex items-center justify-center gap-1 font-semibold hover:text-[#00338D] dark:hover:text-sky-300 cursor-pointer"
                      >
                        <span>Rank</span>
                        {renderSortIcon("rank")}
                      </button>
                    </th>
                    <th className="px-4 py-3.5 text-left">
                      <button
                        type="button"
                        onClick={() => handleSort("name")}
                        className="inline-flex items-center gap-1 font-semibold hover:text-[#00338D] dark:hover:text-sky-300 cursor-pointer"
                      >
                        <span>Risk Manager Name</span>
                        {renderSortIcon("name")}
                      </button>
                    </th>
                    <th className="px-4 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => handleSort("eligible")}
                        className="inline-flex items-center justify-center gap-1 font-semibold hover:text-[#00338D] dark:hover:text-sky-300 cursor-pointer"
                      >
                        <span>Target</span>
                        {renderSortIcon("eligible")}
                      </button>
                    </th>
                    <th className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleSort("achieved")}
                        className="inline-flex items-center justify-end gap-1 font-semibold hover:text-[#00338D] dark:hover:text-sky-300 cursor-pointer"
                      >
                        <span>Achieved</span>
                        {renderSortIcon("achieved")}
                      </button>
                    </th>
                    <th className="px-4 py-3.5 text-center min-w-[180px]">
                      <button
                        type="button"
                        onClick={() => handleSort("progress")}
                        className="inline-flex items-center justify-center gap-1 font-semibold hover:text-[#00338D] dark:hover:text-sky-300 cursor-pointer"
                      >
                        <span>Progress</span>
                        {renderSortIcon("progress")}
                      </button>
                    </th>
                    <th className="px-4 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => handleSort("tickets")}
                        className="inline-flex items-center justify-center gap-1 font-semibold hover:text-[#00338D] dark:hover:text-sky-300 cursor-pointer"
                      >
                        <span>Tickets</span>
                        {renderSortIcon("tickets")}
                      </button>
                    </th>
                    <th className="px-4 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => handleSort("status")}
                        className="inline-flex items-center justify-center gap-1 font-semibold hover:text-[#00338D] dark:hover:text-sky-300 cursor-pointer"
                      >
                        <span>Status</span>
                        {renderSortIcon("status")}
                      </button>
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[var(--border-light)]">
                  {competition.isLoading ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-12 text-center text-xs font-medium text-[var(--text-secondary)]"
                      >
                        <div className="flex items-center justify-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin text-[#00338D] dark:text-sky-400" />
                          <span>Loading competition data...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredEmployees.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-12 text-center text-xs font-medium text-[var(--text-secondary)]"
                      >
                        No matching risk managers found.
                      </td>
                    </tr>
                  ) : (
                    filteredEmployees.map((emp) => {
                      const pct = getProgressPercent(
                        emp.achieved,
                        emp.eligible,
                        competition.targetPremium
                      );
                      const pctDisplay = Math.round(pct);
                      const rankStyle = getRankBadgeStyle(emp.rank);

                      return (
                        <tr
                          key={emp.uuid}
                          className={cn(
                            "transition-colors hover:bg-[var(--table-row-hover)]",
                            emp.status === "qualified" &&
                              "bg-emerald-50/45 dark:bg-emerald-950/15"
                          )}
                        >
                          {/* Rank */}
                          <td className="px-4 py-4 text-center">
                            {emp.rank <= 3 ? (
                              <span
                                style={rankStyle}
                                className={cn(
                                  "mx-auto inline-flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold shadow-xs",
                                  emp.rank === 1 && "ring-2 ring-amber-200/80"
                                )}
                              >
                                {emp.rank === 1 ? (
                                  <Trophy className="h-4 w-4 text-white" />
                                ) : (
                                  emp.rank
                                )}
                              </span>
                            ) : (
                              <span className="mx-auto inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 text-xs font-bold">
                                {emp.rank}
                              </span>
                            )}
                          </td>

                          {/* Risk Manager Name */}
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--section-blue)] text-[11px] font-bold text-[#00338D] dark:text-sky-300">
                                {getInitials(emp.name, "RM")}
                              </div>
                              <div className="min-w-0">
                                <p className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                                  {emp.name}
                                </p>
                                <p className="text-[11px] text-[var(--text-secondary)]">
                                  {emp.policies}{" "}
                                  {emp.policies === 1 ? "Policy" : "Policies"}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Target */}
                          <td className="px-4 py-4 text-center">
                            <span className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--background)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                              ₹{(emp.eligible / 100000).toFixed(1)}L
                            </span>
                          </td>

                          {/* Achieved */}
                          <td className="px-4 py-4 text-right text-[13px] font-bold text-[var(--text-primary)] tabular-nums">
                            ₹{Math.round(emp.achieved).toLocaleString("en-IN")}
                          </td>

                          {/* Progress */}
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-2.5">
                              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200/85 dark:bg-slate-700/70">
                                <div
                                  style={{
                                    ...getProgressFillStyle(pct),
                                    width:
                                      emp.achieved > 0
                                        ? `${Math.max(4, pct)}%`
                                        : "0%",
                                  }}
                                  className="h-full rounded-full transition-all duration-300"
                                />
                              </div>
                              <span className="w-10 text-right text-xs font-bold text-[var(--text-primary)] tabular-nums">
                                {pctDisplay}%
                              </span>
                            </div>
                          </td>

                          {/* Tickets */}
                          <td className="px-4 py-4 text-center">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold tabular-nums",
                                emp.tickets > 0
                                  ? "border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-800/60 dark:bg-purple-950/50 dark:text-purple-300"
                                  : "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                              )}
                            >
                              <Award className="h-3.5 w-3.5" />
                              {emp.tickets}
                            </span>
                          </td>

                          {/* Status */}
                          <td className="px-4 py-4 text-center">
                            {emp.status === "qualified" ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Qualified
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300">
                                <Target className="h-3.5 w-3.5" />
                                In Progress
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Quick Stats Footer (4-column executive cards) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--background)]/75 px-4 py-3.5">
                <div className="min-w-0">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Top Performer
                  </p>
                  <p className="mt-1 text-sm font-bold text-[var(--text-primary)] truncate">
                    {topFirstName}
                  </p>
                  <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    ₹{Math.round(topPerformer?.achieved || 0).toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 border border-amber-200/70 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/50">
                  <Trophy className="h-5 w-5" />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--background)]/75 px-4 py-3.5">
                <div className="min-w-0">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Avg. Achievement
                  </p>
                  <p className="mt-1 text-sm font-bold text-[var(--text-primary)] tabular-nums">
                    ₹{Math.round(avgAchievement).toLocaleString("en-IN")}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Per risk manager
                  </p>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--section-blue)] text-[var(--primary)] border border-[#C7E0F3] dark:border-sky-800/50">
                  <TrendingUp className="h-5 w-5" />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--background)]/75 px-4 py-3.5">
                <div className="min-w-0">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Total Tickets
                  </p>
                  <p className="mt-1 text-sm font-bold text-purple-700 dark:text-purple-300 tabular-nums">
                    {totalTickets}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Earned across team
                  </p>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-700 border border-purple-200/70 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800/50">
                  <Award className="h-5 w-5" />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--background)]/75 px-4 py-3.5">
                <div className="min-w-0">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Completion Rate
                  </p>
                  <p className="mt-1 text-sm font-bold text-[var(--text-primary)] tabular-nums">
                    {avgProgress}%
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Average milestone progress
                  </p>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--section-teal)] text-[var(--teal-dark)] border border-[#BBE5DC] dark:border-teal-800/50">
                  <Target className="h-5 w-5" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Dashboard Bajaj Competition Card & Leaderboard container ("MISSION HONGKONG").
 */
export function BajajCompetitionSection() {
  const { data, isLoading, isFetching } = useBajajCompetitionQuery(
    "2026-12-01",
    "2027-03-31"
  );

  const competition: CompetitionData = useMemo(() => {
    const rawList: BajajCompetitionApiRow[] = Array.isArray(data)
      ? data
      : Array.isArray(data?.results)
        ? data.results
        : [];

    const sorted = [...rawList].sort(
      (a, b) =>
        (Number(b?.total_basic_premium) || 0) -
        (Number(a?.total_basic_premium) || 0)
    );

    const employees: CompetitionEmployee[] = sorted.map((item, idx) => {
      const achieved = Number(item?.total_basic_premium) || 0;
      const stats = calculateBajajCompetitionStats(achieved);
      return {
        uuid: item?.risk_manager_uuid || String(idx),
        rank: idx + 1,
        name: item?.risk_manager || "—",
        policies: Number(item?.total_policies) || 0,
        achieved,
        eligible: stats.target,
        tickets: stats.tickets,
        status: stats.status,
      };
    });

    const tenureObj = !Array.isArray(data) ? data?.tenure : undefined;
    const tenureStart = tenureObj?.start_date || "2026-12-01";
    const tenureEnd = tenureObj?.end_date || "2027-03-31";
    const period = `${formatTenureDate(tenureStart)} to ${formatTenureDate(tenureEnd)}`;

    const pwsLogo = "/icons/prime_logo.png";
    const bajajLogo = "/icons/BAJAJ.jpeg";

    return {
      id: 1,
      name: "MISSION HONGKONG",
      code: "",
      period,
      logos: [pwsLogo, bajajLogo],
      theme: "blue",
      defaultExpanded: true,
      targetPremium: 1250000,
      qualifyThreshold: 1250000,
      isLoading: isLoading || isFetching,
      employees,
    };
  }, [data, isLoading, isFetching]);

  return <CompetitionTable competition={competition} />;
}
