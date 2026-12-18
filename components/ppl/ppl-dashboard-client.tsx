"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useTable, type PaginationState } from "@tanstack/react-table";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { features } from "@/components/ui/data-table/data-table-features";
import { ManagementTableCard } from "@/components/ui/data-table/management-table-card";
import { ColumnVisibilityPopover } from "@/components/ui/data-table/table-primitives";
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
  MessageSquare,
  Printer,
  RotateCcw,
  Search,
  Target,
  UserCheck,
  UserSearch,
  X,
} from "lucide-react";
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
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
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

  const listQuery = usePplListQuery({
    page: pagination.pageIndex + 1,
    per_page: pagination.pageSize,
    prospect_status: selectedStage === "All" ? undefined : selectedStage,
    search: debouncedSearch,
    user_uuid: drawerFilters.user_uuid || undefined,
    from_date: drawerFilters.from_date || undefined,
    to_date: drawerFilters.to_date || undefined,
  });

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
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleExportExcel}
              className="gap-1.5"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export Excel
            </Button>
            <Button
              type="button"
              variant="teal"
              size="sm"
              onClick={handleExportPdf}
              className="gap-1.5"
            >
              <Printer className="h-4 w-4" />
              Export PDF
            </Button>
          </div>
        }
      />

      <div className="p-6 space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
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
                  "flex flex-col items-start justify-between rounded-xl border p-4 text-left transition-all cursor-pointer",
                  isSelected
                    ? "border-[var(--teal)] bg-[var(--teal)] text-white shadow-sm"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:border-[var(--teal)]/50 hover:bg-[var(--section-teal)]"
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className={cn(
                      "text-xs font-semibold uppercase tracking-wider",
                      isSelected
                        ? "text-white/90"
                        : "text-[var(--text-secondary)]"
                    )}
                  >
                    {card.label}
                  </span>
                  <StageIcon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      isSelected ? "text-white/85" : "text-[var(--teal)]"
                    )}
                  />
                </div>
                <div className="mt-2.5 text-2xl font-bold tracking-tight">
                  <AnimatedCount value={stageCounts[card.key] ?? 0} />
                </div>
              </button>
            );
          })}
        </div>

        <Card className="border border-[var(--border)] bg-[var(--surface)]">
          <CardContent className="p-4 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex-1 max-w-md">
                <Input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search prospect name, mobile, email, RM..."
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

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setDrawerOpen(true)}
                  className="gap-1.5"
                >
                  <Filter className="h-4 w-4 text-[var(--teal-dark)]" />
                  <span>Filters</span>
                  {activeDrawerCount > 0 && (
                    <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--teal)] px-1.5 text-[10px] font-bold text-white">
                      {activeDrawerCount}
                    </span>
                  )}
                </Button>

                <ColumnVisibilityPopover
                  columns={PPL_TOGGLEABLE_COLUMNS}
                  getColumn={(id) => table.getColumn(id)}
                  title="Toggle Table Columns"
                />

                {activeFilterSummary.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleResetAllFilters}
                    className="gap-1.5 text-[var(--error)] hover:bg-[var(--error)]/10 hover:text-[var(--error)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset All
                  </Button>
                )}
              </div>
            </div>

            {activeFilterSummary.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--section-blue)] px-3.5 py-2 text-xs text-[var(--text-primary)]">
                <span>
                  <strong className="font-semibold">Active Filters:</strong>{" "}
                  {activeFilterSummary.join("  •  ")}
                </span>
                <button
                  type="button"
                  onClick={handleResetAllFilters}
                  className="font-semibold text-[var(--teal-dark)] hover:underline cursor-pointer"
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
