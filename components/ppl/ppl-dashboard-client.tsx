"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useTable } from "@tanstack/react-table";
import { usePersistedPagination } from "@/hooks/use-persisted-pagination";
import { useAuth } from "@/hooks/use-auth";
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
import { PplRmStatusFilter } from "@/components/ppl/ppl-status-filter";
import { PplPreviewModal } from "@/components/ppl/ppl-preview-modal";
import {
  PplFilterDrawer,
  type PplDrawerFilters,
} from "@/components/ppl/ppl-filter-drawer";
import {
  savePplRouteRmState,
  usePplRmList,
} from "@/queries/ppl/ppl.queries";
import { formatDate } from "@/lib/formatters/date";
import { downloadCsvFile, openPrintReportWindow } from "@/lib/utils/export";
import { ProspectStatus, type PplProspect } from "@/types/ppl";
import {
  CalendarRange,
  FileSpreadsheet,
  Filter,
  Mail,
  MapPin,
  Phone,
  Printer,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  UserCheck,
  X,
} from "lucide-react";
import { getInitials } from "@/lib/formatters/string";

const INITIAL_DRAWER_FILTERS: PplDrawerFilters = {
  user_uuid: "",
  user_name: "",
  datePreset: "all",
  from_date: "",
  to_date: "",
};

export function PplDashboardClient() {
  const router = useRouter();
  const { user, role } = useAuth();

  const isAdminOrLeader = useMemo(() => {
    const rawRoles = [
      ...(user?.user_roles || []),
      ...(user?.roles || []),
      ...(role ? [role] : []),
    ].map((r) => String(r).trim().toUpperCase());

    return (
      rawRoles.includes("ADMIN") ||
      rawRoles.includes("LEADER") ||
      rawRoles.includes("SUPER_ADMIN")
    );
  }, [user?.user_roles, user?.roles, role]);

  const [selectedProspectStatus, setSelectedProspectStatus] =
    useState<ProspectStatus>(ProspectStatus.ALL);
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
  }, [searchInput, debouncedSearch, setPagination]);

  const effectiveUserUuid = isAdminOrLeader
    ? drawerFilters.user_uuid || undefined
    : user?.uuid || undefined;

  const fromDateParam = drawerFilters.from_date || undefined;
  const toDateParam = drawerFilters.to_date || undefined;

  const listQuery = usePplRmList({
    pageIndex: pagination.pageIndex,
    pageSize: pagination.pageSize,
    prospectStatus: selectedProspectStatus,
    search: debouncedSearch,
    userUuid: effectiveUserUuid,
    fromDate: fromDateParam,
    toDate: toDateParam,
    enabled: isPaginationReady && (isAdminOrLeader || Boolean(effectiveUserUuid)),
  });

  const rowsData = listQuery.data?.items ?? [];
  const totalItems = listQuery.data?.total ?? 0;
  const pageCount = listQuery.data?.totalPages ?? 1;

  const handleProspectStatusFilterChange = useCallback(
    (nextStatus: ProspectStatus) => {
      setSelectedProspectStatus(nextStatus);
      setPagination((prev) =>
        prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }
      );
    },
    [setPagination]
  );

  const activeDateLabel = useMemo(() => {
    if (drawerFilters.datePreset === "all" && !fromDateParam && !toDateParam) {
      return "";
    }
    if (drawerFilters.datePreset === "custom" || (fromDateParam && toDateParam && fromDateParam !== toDateParam)) {
      return `${fromDateParam || "Start"} to ${toDateParam || "End"}`;
    }
    if (fromDateParam) {
      return `${drawerFilters.datePreset.charAt(0).toUpperCase() + drawerFilters.datePreset.slice(1)} (${fromDateParam})`;
    }
    return drawerFilters.datePreset.charAt(0).toUpperCase() + drawerFilters.datePreset.slice(1);
  }, [drawerFilters.datePreset, fromDateParam, toDateParam]);

  const hasRmFilter = Boolean(isAdminOrLeader && drawerFilters.user_uuid);

  const activeFilterSummary = useMemo(() => {
    const parts: string[] = [];
    if (selectedProspectStatus !== ProspectStatus.ALL) {
      parts.push(`Stage: ${selectedProspectStatus}`);
    }
    if (hasRmFilter) {
      parts.push(`RM selected: ${drawerFilters.user_name || "Selected RM"}`);
    }
    if (activeDateLabel) {
      parts.push(`Date: ${activeDateLabel}`);
    }
    if (debouncedSearch.trim()) {
      parts.push(`Search: "${debouncedSearch.trim()}"`);
    }
    return parts;
  }, [
    selectedProspectStatus,
    hasRmFilter,
    drawerFilters.user_name,
    drawerFilters.user_uuid,
    activeDateLabel,
    debouncedSearch,
  ]);

  const activeDrawerCount =
    (hasRmFilter ? 1 : 0) + (activeDateLabel ? 1 : 0);

  const handleRowNavigate = useCallback(
    (prospect: PplProspect) => {
      const targetId = prospect.uuid || prospect.id;
      savePplRouteRmState(targetId, {
        assigned_rm: prospect.assigned_rm,
        assigned_rm_uuid: prospect.assigned_rm_uuid,
      });
      router.push(`/ppl-dashboard/${targetId}`);
    },
    [router]
  );

  const handleResetAllFilters = useCallback(() => {
    setSelectedProspectStatus(ProspectStatus.ALL);
    setSearchInput("");
    setDebouncedSearch("");
    setDrawerFilters(INITIAL_DRAWER_FILTERS);
    setPagination({ pageIndex: 0, pageSize: 10 });
  }, [setPagination]);

  const handleExportExcel = () => {
    downloadCsvFile(
      `ppl-prospects-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Sr No",
        "Prospect Name",
        "Mobile",
        "Email",
        "Assigned RM / User",
        "Prospect Status",
        "Lead Source",
        "Activity & Meeting",
        "Created Date",
        "Rating",
      ],
      rowsData.map((row, idx) => [
        pagination.pageIndex * pagination.pageSize + idx + 1,
        row.name,
        row.mobile,
        row.email,
        row.assigned_rm,
        row.prospect_status,
        row.lead_source,
        row.activity_type || "—",
        formatDate(row.created_at, "short"),
        `${Number(row.star_count ?? row.rating ?? 0)} / 5`,
      ]),
      "Exported PPL prospects to Excel CSV."
    );
  };

  const handleExportPdf = () => {
    const stageLabel =
      selectedProspectStatus === ProspectStatus.ALL
        ? "All Stages"
        : selectedProspectStatus;
    openPrintReportWindow({
      title: "PPL Prospects Report - Prime Wealth Care",
      heading: isAdminOrLeader
        ? "PPL Dashboard Report"
        : "My PPL Prospects Report",
      subtitle: `${stageLabel} • Displayed: ${rowsData.length} of ${totalItems}`,
      headers: [
        "Sr No",
        "Prospect Name",
        "Contact Info",
        "Assigned RM",
        "Status",
        "Lead Source",
        "Date",
        "Rating",
      ],
      bodyRowsHtml: rowsData
        .map(
          (row, idx) => `
          <tr>
            <td class="nowrap text-center muted">${pagination.pageIndex * pagination.pageSize + idx + 1}</td>
            <td><strong>${row.name}</strong></td>
            <td class="nowrap">${row.mobile}${row.email && row.email !== "—" ? `<br/><span class="muted">${row.email}</span>` : ""}</td>
            <td>${row.assigned_rm}</td>
            <td class="nowrap"><span class="badge badge-teal">${row.prospect_status}</span></td>
            <td class="nowrap">${row.lead_source}</td>
            <td class="nowrap">${formatDate(row.created_at, "short")}</td>
            <td class="nowrap text-center">${Number(row.star_count ?? row.rating ?? 0)} / 5</td>
          </tr>`
        )
        .join(""),
      hasRows: rowsData.length > 0,
      footerNote: "Prime Wealthcare Solution • Prospect Pipeline Report",
    });
  };

  const visibleToggleColumns = useMemo(() => {
    const hideActivity =
      selectedProspectStatus === ProspectStatus.SUSPECT ||
      selectedProspectStatus === ProspectStatus.PROSPECT;
    return hideActivity
      ? PPL_TOGGLEABLE_COLUMNS.filter((c) => c.id !== "activity_type")
      : PPL_TOGGLEABLE_COLUMNS;
  }, [selectedProspectStatus]);

  const columns = useMemo(
    () =>
      getPplColumns({
        pageIndex: pagination.pageIndex,
        pageSize: pagination.pageSize,
        selectedStatus: selectedProspectStatus,
        onPreview: setPreviewTarget,
        onOpenDetail: handleRowNavigate,
      }),
    [
      pagination.pageIndex,
      pagination.pageSize,
      selectedProspectStatus,
      handleRowNavigate,
    ]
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
        title={isAdminOrLeader ? "PPL Dashboard" : "My PPL Prospects"}
        description="Monitor prospect pipeline stages, assigned relationship managers, and conversion progress."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "PPL" },
        ]}
        actions={
          <div className="flex flex-nowrap items-center justify-end gap-1.5 sm:gap-2 w-full sm:w-auto overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
        {/* Interactive KPI Status Cards synced with GET /prospect2/dashboard */}
        <PplRmStatusFilter
          value={selectedProspectStatus}
          onChange={handleProspectStatusFilterChange}
          userUuid={effectiveUserUuid}
          fromDate={fromDateParam}
          toDate={toDateParam}
          enabled={isAdminOrLeader || Boolean(effectiveUserUuid)}
        />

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

              <div className="flex flex-nowrap items-center justify-end gap-1.5 sm:gap-2 w-full sm:w-auto overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
                    columns={visibleToggleColumns}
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
                  {selectedProspectStatus !== ProspectStatus.ALL && (
                    <span className="inline-flex items-center rounded-md border border-teal-300 bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-300">
                      Stage: {selectedProspectStatus}
                    </span>
                  )}
                  {hasRmFilter && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-[var(--teal)]/40 bg-[var(--section-teal)] px-2 py-0.5 text-[11px] font-semibold text-[var(--teal-dark)]">
                      <UserCheck className="h-3 w-3" />
                      RM selected:{" "}
                      {drawerFilters.user_name || "Selected RM"}
                    </span>
                  )}
                  {activeDateLabel && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)]">
                      <CalendarRange className="h-3 w-3 text-[var(--primary)]" />
                      {activeDateLabel}
                    </span>
                  )}
                  {debouncedSearch.trim() && (
                    <span className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)]">
                      Search: &ldquo;{debouncedSearch.trim()}&rdquo;
                    </span>
                  )}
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
          onRowClick={handleRowNavigate}
          tableWrapperClassName="[&_th]:px-2.5 [&_td]:px-2.5 [&_td]:py-3.5 xl:[&_th]:px-3 xl:[&_td]:px-3 2xl:[&_th]:px-4 2xl:[&_td]:px-4 first:[&_th]:pl-4 first:[&_td]:pl-4 last:[&_th]:pr-4 last:[&_td]:pr-4"
          renderMobileCard={(row: PplProspect) => {
            const lower = row.prospect_status.toLowerCase();
            const statusTone =
              lower === "sell"
                ? "success"
                : lower === "closing"
                  ? "error"
                  : lower === "meeting"
                    ? "teal"
                    : lower === "approach"
                      ? "warning"
                      : lower === "prospect"
                        ? "blue"
                        : "neutral";
            const totalSteps = Math.max(1, row.total_steps || 6);
            const progressPct = Math.min(
              100,
              Math.round(((row.current_step || 1) / totalSteps) * 100)
            );
            const starCount = Number(row.star_count ?? row.rating ?? 0);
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
                    {row.activity_type &&
                      selectedProspectStatus !== ProspectStatus.SUSPECT &&
                      selectedProspectStatus !== ProspectStatus.PROSPECT && (
                        <TagBadge tone="teal">{row.activity_type}</TagBadge>
                      )}
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10.5px] font-semibold text-amber-700">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                      {starCount} / 5
                    </span>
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
        canSelectRm={isAdminOrLeader}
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
