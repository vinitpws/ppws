"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useTable } from "@tanstack/react-table";
import { usePersistedPagination } from "@/hooks/use-persisted-pagination";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { features } from "@/components/ui/data-table/data-table-features";
import { ManagementTableCard } from "@/components/ui/data-table/management-table-card";
import { MobileRecordCard } from "@/components/ui/data-table/mobile-record-card";
import {
  ColumnVisibilityPopover,
  TableActionButtons,
  TagBadge,
} from "@/components/ui/data-table/table-primitives";
import {
  getPplColumns,
  PPL_TOGGLEABLE_COLUMNS,
} from "@/components/ppl/ppl-columns";
import { PplPreviewModal } from "@/components/ppl/ppl-preview-modal";
import {
  PplFilterDrawer,
  type PplDrawerFilters,
} from "@/components/ppl/ppl-filter-drawer";
import {
  savePplRouteRmState,
  usePplListQuery,
} from "@/queries/ppl/ppl.queries";
import { formatDate } from "@/lib/formatters/date";
import { downloadCsvFile, openPrintReportWindow } from "@/lib/utils/export";
import {
  PPL_STAGES,
  type PplProspect,
  type PplStageCounts,
  type PplStageFilter,
} from "@/types/ppl";
import {
  BadgeCheck,
  Calendar,
  FileSpreadsheet,
  Filter,
  Layers,
  type LucideIcon,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Printer,
  RotateCcw,
  Search,
  Sparkles,
  Target,
  UserCheck,
  UserSearch,
  X,
} from "lucide-react";
import { getInitials } from "@/lib/formatters/string";
import { cn } from "@/lib/utils";

const STAGE_ICON_MAP: Record<PplStageFilter, LucideIcon> = {
  All: Layers,
  Suspect: UserSearch,
  Prospect: UserCheck,
  Meeting: Calendar,
  Approach: MessageSquare,
  Closing: Target,
  Sell: BadgeCheck,
};

const STAGE_CARDS: { key: PplStageFilter; label: string; icon: LucideIcon }[] =
  [
    { key: "All", label: "All", icon: STAGE_ICON_MAP.All },
    ...PPL_STAGES.map((stage) => ({
      key: stage,
      label: stage,
      icon: STAGE_ICON_MAP[stage],
    })),
  ];

const INITIAL_DRAWER_FILTERS: PplDrawerFilters = {
  user_uuid: "",
  user_name: "",
  datePreset: "all",
  from_date: "",
  to_date: "",
};

function AnimatedCount({ value }: { value: number }) {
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

  return <span>{displayValue.toLocaleString("en-IN")}</span>;
}

export function PplDashboardClient() {
  const router = useRouter();

  const [selectedStage, setSelectedStage] = useState<PplStageFilter>("All");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerFilters, setDrawerFilters] = useState<PplDrawerFilters>(
    INITIAL_DRAWER_FILTERS
  );
  const [previewTarget, setPreviewTarget] = useState<PplProspect | null>(null);
  const { pagination, setPagination, isPaginationReady } =
    usePersistedPagination("ppl_dashboard", 10);
  const [columnVisibility, setColumnVisibility] = useState<
    Record<string, boolean>
  >({});

  useEffect(() => {
    const normalized = searchInput.trim();
    if (normalized === debouncedSearch) return;
    const timer = setTimeout(() => {
      setDebouncedSearch(normalized);
      setPagination((prev) =>
        prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }
      );
    }, 450);
    return () => clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  const [cachedStageCounts, setCachedStageCounts] = useState<PplStageCounts>({
    All: 0,
    Suspect: 0,
    Prospect: 0,
    Meeting: 0,
    Approach: 0,
    Closing: 0,
    Sell: 0,
  });

  const listQuery = usePplListQuery(
    {
      page: pagination.pageIndex + 1,
      per_page: pagination.pageSize,
      prospect_status: selectedStage === "All" ? undefined : selectedStage,
      search: debouncedSearch,
      user_uuid: drawerFilters.user_uuid || undefined,
      from_date: drawerFilters.from_date || undefined,
      to_date: drawerFilters.to_date || undefined,
    },
    isPaginationReady
  );

  useEffect(() => {
    if (listQuery.data?.counts && selectedStage === "All") {
      setCachedStageCounts(listQuery.data.counts);
    }
  }, [listQuery.data?.counts, selectedStage]);

  const stageCounts =
    selectedStage === "All"
      ? listQuery.data?.counts || cachedStageCounts
      : {
        ...cachedStageCounts,
        [selectedStage]:
          listQuery.data?.total ?? cachedStageCounts[selectedStage],
      };

  const rowsData = listQuery.data?.items ?? [];
  const totalItems = listQuery.data?.total ?? 0;
  const pageCount = listQuery.data?.totalPages ?? 1;

  const activeFilterSummary = useMemo(() => {
    const parts: string[] = [];
    if (selectedStage !== "All") parts.push(`Stage: ${selectedStage}`);
    if (drawerFilters.user_uuid) {
      parts.push(`RM: ${drawerFilters.user_name || drawerFilters.user_uuid}`);
    }
    if (drawerFilters.datePreset !== "all") {
      parts.push(
        drawerFilters.datePreset === "custom"
          ? `Date: ${drawerFilters.from_date || "Start"} to ${drawerFilters.to_date || "End"}`
          : `Date: ${drawerFilters.datePreset.charAt(0).toUpperCase() + drawerFilters.datePreset.slice(1)}`
      );
    }
    if (debouncedSearch.trim()) {
      parts.push(`Search: "${debouncedSearch.trim()}"`);
    }
    return parts;
  }, [selectedStage, drawerFilters, debouncedSearch]);

  const activeDrawerCount =
    (drawerFilters.user_uuid ? 1 : 0) +
    (drawerFilters.datePreset !== "all" ? 1 : 0);

  const handleRowNavigate = useCallback(
    (prospect: PplProspect) => {
      savePplRouteRmState(prospect.id, {
        assigned_rm: prospect.assigned_rm,
        assigned_rm_uuid: prospect.assigned_rm_uuid,
      });
      router.push(`/ppl-dashboard/${prospect.id}`);
    },
    [router]
  );

  const handleResetAllFilters = () => {
    setSelectedStage("All");
    setSearchInput("");
    setDebouncedSearch("");
    setDrawerFilters(INITIAL_DRAWER_FILTERS);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  const handleExportExcel = () => {
    downloadCsvFile(
      `ppl-prospects-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Sr. No.",
        "Prospect Name",
        "Mobile",
        "Email",
        "Lead Source",
        "Assigned RM",
        "Current Stage / Step",
        "Prospect Status",
        "Created Date",
      ],
      rowsData.map((row, idx) => [
        pagination.pageIndex * pagination.pageSize + idx + 1,
        row.name,
        row.mobile,
        row.email,
        row.lead_source,
        row.assigned_rm,
        `${row.current_stage} (Step ${row.current_step}/${row.total_steps})`,
        row.prospect_status,
        formatDate(row.created_at, "short"),
      ]),
      "Exported PPL prospects to Excel CSV."
    );
  };

  const handleExportPdf = () => {
    openPrintReportWindow({
      title: "PPL Prospects Report - Prime Wealth Care",
      heading: "Prime Wealth Care — PPL Prospects Report",
      subtitle: `Generated on ${new Date().toLocaleString()} | Total displayed: ${rowsData.length}`,
      headers: [
        "Sr. No.",
        "Prospect Name",
        "Mobile / Email",
        "Lead Source",
        "Assigned RM",
        "Current Stage / Step",
        "Status",
        "Created Date",
      ],
      bodyRowsHtml: rowsData
        .map(
          (row, idx) => `
          <tr>
            <td>${pagination.pageIndex * pagination.pageSize + idx + 1}</td>
            <td>${row.name}</td>
            <td>${row.mobile}<br/><small>${row.email}</small></td>
            <td>${row.lead_source}</td>
            <td>${row.assigned_rm}</td>
            <td>${row.current_stage} (Step ${row.current_step}/${row.total_steps})</td>
            <td>${row.prospect_status}</td>
            <td>${formatDate(row.created_at, "short")}</td>
          </tr>`
        )
        .join(""),
      hasRows: rowsData.length > 0,
    });
  };

  const columns = useMemo(
    () =>
      getPplColumns({
        pageIndex: pagination.pageIndex,
        pageSize: pagination.pageSize,
        onPreview: setPreviewTarget,
        onOpenDetail: handleRowNavigate,
      }),
    [pagination.pageIndex, pagination.pageSize, handleRowNavigate]
  );

  const table = useTable({
    features,
    data: rowsData,
    columns,
    manualPagination: true,
    pageCount,
    rowCount: totalItems,
    state: { pagination, columnVisibility },
    onPaginationChange: setPagination,
    onColumnVisibilityChange: setColumnVisibility,
  });

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title="PPL Prospects Dashboard"
        description="Monitor prospect pipeline stages, assigned relationship managers, and conversion progress."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "PPL" },
        ]}
        actions={
          <div className="flex flex-nowrap items-center gap-1.5 sm:gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleExportExcel}
              className="h-8 px-2.5 text-[11.5px] sm:h-9 sm:px-3 sm:text-xs gap-1.5 whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span>Export Excel</span>
            </Button>
            <Button
              type="button"
              variant="teal"
              size="sm"
              onClick={handleExportPdf}
              className="h-8 px-2.5 text-[11.5px] sm:h-9 sm:px-3 sm:text-xs gap-1.5 whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span>Export PDF</span>
            </Button>
          </div>
        }
      />

      <div className="p-4 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5">
        {/* Stage Filter Strip: Single-row swipeable pills on mobile, 4/7-col grid on tablet/MacBook */}
        <div className="flex overflow-x-auto snap-x snap-mandatory gap-2.5 sm:gap-3 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:grid sm:grid-cols-4 lg:grid-cols-7 sm:overflow-visible sm:pb-0">
          {STAGE_CARDS.map((card) => {
            const isSelected = selectedStage === card.key;
            const StageIcon = card.icon;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => {
                  setSelectedStage(card.key);
                  setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                }}
                className={cn(
                  "group relative flex flex-col items-start justify-between rounded-xl border p-3 sm:p-3.5 text-left transition-all duration-150 cursor-pointer",
                  "min-w-[116px] shrink-0 snap-start sm:min-w-0",
                  isSelected
                    ? "border-[var(--teal-dark)] bg-gradient-to-br from-[var(--teal)] to-[var(--teal-dark)] text-white shadow-md ring-2 ring-[var(--teal)]/20"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:border-[var(--teal)]/50 hover:bg-[var(--section-teal)]/70 shadow-2xs"
                )}
              >
                <div className="flex w-full items-center justify-between gap-1.5">
                  <span
                    className={cn(
                      "text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-wider truncate",
                      isSelected
                        ? "text-white/90"
                        : "text-[var(--text-secondary)]"
                    )}
                  >
                    {card.label}
                  </span>
                  <span
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-lg transition-colors",
                      isSelected
                        ? "bg-white/15 text-white"
                        : "bg-[var(--section-teal)] text-[var(--teal-dark)]"
                    )}
                  >
                    <StageIcon className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div className="mt-2 flex w-full items-baseline justify-between gap-1">
                  <span className="text-xl sm:text-2xl font-bold tracking-tight tabular-nums">
                    <AnimatedCount value={stageCounts[card.key] ?? 0} />
                  </span>
                  {isSelected && (
                    <span className="h-1.5 w-1.5 rounded-full bg-white/90 shrink-0" />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
          <CardContent className="p-3 sm:p-4 space-y-2.5 sm:space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3">
              <div className="flex-1 w-full lg:max-w-md">
                <Input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search prospect name, mobile, email, RM..."
                  className="h-9 sm:h-10"
                  leftIcon={
                    <Search className="h-4 w-4 text-[var(--text-muted)]" />
                  }
                  rightIcon={
                    searchInput ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchInput("");
                          setDebouncedSearch("");
                          setPagination((prev) =>
                            prev.pageIndex === 0
                              ? prev
                              : { ...prev, pageIndex: 0 }
                          );
                        }}
                        className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                        aria-label="Clear search"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    ) : null
                  }
                />
              </div>

              <div className="flex flex-nowrap items-center gap-1.5 sm:gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setDrawerOpen(true)}
                  className="h-8 sm:h-9 px-2.5 sm:px-3 text-xs gap-1.5 shrink-0 whitespace-nowrap"
                >
                  <Filter className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[var(--teal-dark)]" />
                  <span>Filters</span>
                  {activeDrawerCount > 0 && (
                    <span className="ml-0.5 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[var(--teal)] px-1 text-[10px] font-bold text-white">
                      {activeDrawerCount}
                    </span>
                  )}
                </Button>

                <div className="hidden md:block shrink-0">
                  <ColumnVisibilityPopover
                    columns={PPL_TOGGLEABLE_COLUMNS}
                    getColumn={(id) => table.getColumn(id)}
                    title="Toggle Table Columns"
                  />
                </div>

                {activeFilterSummary.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleResetAllFilters}
                    className="h-8 sm:h-9 px-2.5 text-xs gap-1.5 text-[var(--error)] hover:bg-[var(--error)]/10 hover:text-[var(--error)] shrink-0 whitespace-nowrap"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset All
                  </Button>
                )}
              </div>
            </div>

            {activeFilterSummary.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--section-blue)]/80 px-3 py-2 text-xs text-[var(--text-primary)]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--primary)] mr-1">
                    <Sparkles className="h-3 w-3" />
                    Active:
                  </span>
                  {activeFilterSummary.map((chip) => (
                    <span
                      key={chip}
                      className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)]"
                    >
                      {chip}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleResetAllFilters}
                  className="text-[11px] font-semibold text-[var(--teal-dark)] hover:underline cursor-pointer shrink-0"
                >
                  Clear all
                </button>
              </div>
            )}
          </CardContent>
        </Card>

        <ManagementTableCard
          table={table}
          isLoading={listQuery.isLoading}
          isFetching={listQuery.isFetching}
          isError={listQuery.isError}
          errorMessage={(listQuery.error as Error)?.message}
          onRetry={() => void listQuery.refetch()}
          pageIndex={pagination.pageIndex}
          pageSize={pagination.pageSize}
          pageCount={pageCount}
          totalItems={totalItems}
          onPageChange={(newIdx) =>
            setPagination((prev) => ({ ...prev, pageIndex: newIdx }))
          }
          onPageSizeChange={(newSize) =>
            setPagination({ pageIndex: 0, pageSize: newSize })
          }
          onRowClick={(row) => handleRowNavigate(row)}
          tableWrapperClassName="[&_th]:px-2.5 [&_td]:px-2.5 [&_td]:py-3.5 xl:[&_th]:px-3 xl:[&_td]:px-3 2xl:[&_th]:px-4 2xl:[&_td]:px-4 first:[&_th]:pl-4 first:[&_td]:pl-4 last:[&_th]:pr-4 last:[&_td]:pr-4"
          renderMobileCard={(row: PplProspect) => {
            const lower = row.prospect_status.toLowerCase();
            const statusTone =
              lower === "sell"
                ? "success"
                : lower === "closing"
                  ? "blue"
                  : "neutral";
            const totalSteps = Math.max(1, row.total_steps || 6);
            const progressPct = Math.min(
              100,
              Math.round(((row.current_step || 1) / totalSteps) * 100)
            );
            return (
              <MobileRecordCard
                onClick={() => handleRowNavigate(row)}
                className="overflow-hidden border-[var(--border)] hover:shadow-sm"
                headerLeft={
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--teal)] to-[var(--primary)] text-xs font-bold text-white shadow-2xs">
                      {getInitials(row.name || "PP")}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                        {row.name}
                      </p>
                      <p className="flex items-center gap-1 text-[11px] text-[var(--text-secondary)] truncate">
                        <MapPin className="h-3 w-3 shrink-0 text-[var(--teal)]" />
                        <span className="truncate">
                          {row.city || row.state || "Location N/A"}
                        </span>
                      </p>
                    </div>
                  </div>
                }
                headerRight={
                  <TagBadge tone={statusTone} dot>
                    {row.prospect_status}
                  </TagBadge>
                }
                title={
                  <div className="space-y-1.5 pt-0.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[var(--teal-dark)]">
                        {row.current_stage}
                      </span>
                      <span className="font-medium text-[var(--text-secondary)] tabular-nums">
                        Step {row.current_step}/{totalSteps} ({progressPct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-secondary)]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[var(--teal)] to-[var(--primary)] transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                }
                badges={
                  <div
                    className="flex flex-wrap items-center gap-1.5 pt-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <TagBadge tone="blue">{row.lead_source}</TagBadge>
                    {row.mobile && row.mobile !== "—" && (
                      <a
                        href={`tel:${row.mobile}`}
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--background)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--teal)] hover:text-[var(--teal-dark)]"
                      >
                        <Phone className="h-3 w-3 text-[var(--teal)]" />
                        {row.mobile}
                      </a>
                    )}
                    {row.email && row.email !== "—" && (
                      <a
                        href={`mailto:${row.email}`}
                        className="inline-flex max-w-full items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--background)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
                      >
                        <Mail className="h-3 w-3 shrink-0 text-[var(--primary)]" />
                        <span className="truncate max-w-[165px]">
                          {row.email}
                        </span>
                      </a>
                    )}
                  </div>
                }
                metrics={[
                  { label: "Assigned RM", value: row.assigned_rm || "—" },
                  {
                    label: "Created",
                    value: formatDate(row.created_at, "short"),
                  },
                ]}
                footerLeft={
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    {row.meetings.length} Meetings •{" "}
                    {row.approach_logs.length} Logs
                  </span>
                }
                footerRight={
                  <TableActionButtons
                    onPreview={() => setPreviewTarget(row)}
                    onEdit={() => handleRowNavigate(row)}
                    editLabel="View"
                  />
                }
              />
            );
          }}
          errorTitle="Unable to load PPL prospects"
          emptyTitle="No PPL prospects found"
          emptyDescription="Adjust your stage filter, search query, or date filters."
        />
      </div>

      <PplFilterDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        value={drawerFilters}
        onApply={(next) => {
          setDrawerFilters(next);
          setPagination((prev) => ({ ...prev, pageIndex: 0 }));
        }}
        onReset={() => {
          setDrawerFilters(INITIAL_DRAWER_FILTERS);
          setPagination((prev) => ({ ...prev, pageIndex: 0 }));
        }}
      />

      <PplPreviewModal
        prospect={previewTarget}
        open={Boolean(previewTarget)}
        onOpenChange={(open) => !open && setPreviewTarget(null)}
        onOpenFullPage={handleRowNavigate}
      />
    </div>
  );
}
