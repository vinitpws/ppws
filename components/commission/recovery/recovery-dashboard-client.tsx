"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useTable, type SortingState } from "@tanstack/react-table";
import { usePersistedPagination } from "@/hooks/use-persisted-pagination";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { features } from "@/components/ui/data-table/data-table-features";
import { ManagementTableCard } from "@/components/ui/data-table/management-table-card";
import { MobileRecordCard } from "@/components/ui/data-table/mobile-record-card";
import {
  ColumnVisibilityPopover,
  StatusToggleCell,
  TableActionButtons,
  TagBadge,
} from "@/components/ui/data-table/table-primitives";
import {
  getRecoveryColumns,
  RECOVERY_COLUMN_DEFS,
  RECOVERY_INITIAL_VISIBILITY,
} from "@/components/commission/recovery/recovery-columns";
import { RecoverySummaryCards } from "@/components/commission/recovery/recovery-summary-cards";
import { RecoveryFilterDrawer } from "@/components/commission/recovery/recovery-filter-drawer";
import {
  getRecoveryByIdApi,
  useRecoveriesQuery,
  useRecoveryEmployeeOptionsQuery,
  useToggleRecoveryStatusMutation,
} from "@/queries/commission/recovery.queries";
import { useCompaniesQuery } from "@/queries/master/company.queries";
import { QUERY_KEYS } from "@/queries/query-keys";
import {
  formatDisplayDate,
  formatInrCurrency,
  getStatusToggleDialogProps,
} from "@/lib/utils/commission-status";
import { downloadCsvFile } from "@/lib/utils/export";
import type {
  CommissionRecordStatus,
  CommissionTypeLower,
  RecoveryFilterValues,
  RecoveryItem,
  RecoveryType,
} from "@/types/commission";
import {
  BadgePercent,
  CalendarCheck,
  FileSpreadsheet,
  Filter,
  Layers,
  Plus,
  RotateCcw,
  Search,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const EMPTY_FILTERS: RecoveryFilterValues = {
  partyUuid: "",
  loanStatus: "ALL",
  status: "ALL",
};

const RECOVERY_TABS: {
  id: RecoveryType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
    { id: "loan", label: "Loan", icon: Wallet },
    { id: "tds", label: "TDS", icon: BadgePercent },
    { id: "advance", label: "Advance", icon: CalendarCheck },
  ];

export function RecoveryDashboardClient() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [commissionType, setCommissionType] =
    useState<CommissionTypeLower>("payable");
  const [recoveryType, setRecoveryType] = useState<RecoveryType>("loan");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filters, setFilters] = useState<RecoveryFilterValues>(EMPTY_FILTERS);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const { pagination, setPagination, isPaginationReady } =
    usePersistedPagination("commission_recovery", 10);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<
    Record<string, boolean>
  >(RECOVERY_INITIAL_VISIBILITY);

  const [pendingStatusId, setPendingStatusId] = useState<string | null>(null);
  const [statusTarget, setStatusTarget] = useState<RecoveryItem | null>(null);

  useEffect(() => {
    const normalized = searchInput.trim();
    if (normalized === debouncedSearch) return;
    const timer = setTimeout(() => {
      setDebouncedSearch(normalized);
      setPagination((prev) =>
        prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, debouncedSearch, setPagination]);

  const handleCommissionTypeSwitch = (nextType: CommissionTypeLower) => {
    if (nextType === commissionType) return;
    setCommissionType(nextType);
    setFilters(EMPTY_FILTERS);
    setSearchInput("");
    setDebouncedSearch("");
    setPagination((prev) =>
      prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }
    );
  };

  const handleRecoveryTabSwitch = (nextTab: RecoveryType) => {
    if (nextTab === recoveryType) return;
    setRecoveryType(nextTab);
    setFilters((prev) => ({ ...prev, loanStatus: "ALL" }));
    setPagination((prev) =>
      prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }
    );
  };

  // Party options for filter drawer
  const companiesQuery = useCompaniesQuery(
    { page: 1, page_size: 200, status: "ACTIVE" },
    commissionType === "receivable"
  );
  const employeesQuery = useRecoveryEmployeeOptionsQuery(
    "EMPLOYEE",
    commissionType === "payable"
  );
  const rmQuery = useRecoveryEmployeeOptionsQuery(
    "RISK_MANAGER",
    commissionType === "payable"
  );
  const smQuery = useRecoveryEmployeeOptionsQuery(
    "SALES_MANAGER",
    commissionType === "payable"
  );
  const leaderQuery = useRecoveryEmployeeOptionsQuery(
    "LEADER",
    commissionType === "payable"
  );

  const partyOptions = useMemo(() => {
    if (commissionType === "receivable") {
      return (companiesQuery.data?.items ?? []).map((c) => ({
        label: c.insurance_company_name,
        value: c.uuid,
      }));
    }
    const merged = [
      ...(employeesQuery.data ?? []),
      ...(rmQuery.data ?? []),
      ...(smQuery.data ?? []),
      ...(leaderQuery.data ?? []),
    ];
    const seen = new Set<string>();
    return merged.filter((opt) => {
      if (seen.has(opt.value)) return false;
      seen.add(opt.value);
      return true;
    });
  }, [
    commissionType,
    companiesQuery.data?.items,
    employeesQuery.data,
    rmQuery.data,
    smQuery.data,
    leaderQuery.data,
  ]);

  const recoveriesQuery = useRecoveriesQuery(
    {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      commission_type:
        commissionType === "receivable" ? "RECEIVABLE" : "PAYABLE",
      recovery_type: recoveryType,
      company_uuid:
        commissionType === "receivable"
          ? filters.partyUuid || undefined
          : undefined,
      user_uuid:
        commissionType === "payable"
          ? filters.partyUuid || undefined
          : undefined,
      loan_status:
        recoveryType === "loan" && filters.loanStatus !== "ALL"
          ? filters.loanStatus
          : undefined,
      status: filters.status !== "ALL" ? filters.status : undefined,
      search: debouncedSearch || undefined,
    },
    isPaginationReady
  );

  const toggleMutation = useToggleRecoveryStatusMutation();

  const rowsData = recoveriesQuery.data?.items ?? [];
  const totalItems = recoveriesQuery.data?.total ?? 0;
  const pageCount = recoveriesQuery.data?.totalPages ?? 1;

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.partyUuid) count++;
    if (recoveryType === "loan" && filters.loanStatus !== "ALL") count++;
    if (filters.status !== "ALL") count++;
    return count;
  }, [filters, recoveryType]);

  const handlePrefetch = useCallback(
    (uuid: string) => {
      if (!uuid) return;
      void queryClient.prefetchQuery({
        queryKey: QUERY_KEYS.COMMISSION.RECOVERY_DETAIL(uuid),
        queryFn: () => getRecoveryByIdApi(uuid),
        staleTime: 60 * 1000,
      });
    },
    [queryClient]
  );

  const handleView = useCallback(
    (item: RecoveryItem) => {
      handlePrefetch(item.uuid);
      router.push(`/commission/recovery/detail/${item.uuid}`);
    },
    [handlePrefetch, router]
  );

  const handleEdit = useCallback(
    (item: RecoveryItem) => {
      handlePrefetch(item.uuid);
      router.push(`/commission/recovery/${item.uuid}/edit`);
    },
    [handlePrefetch, router]
  );

  const handleRequestStatusToggle = useCallback(
    (item: RecoveryItem, nextStatus: CommissionRecordStatus) => {
      if (nextStatus === item.status) return;
      setStatusTarget(item);
    },
    []
  );

  const dialogProps = statusTarget
    ? getStatusToggleDialogProps("Recovery", statusTarget.status)
    : null;

  const confirmStatusToggle = async () => {
    if (!statusTarget || !dialogProps) return;
    try {
      setPendingStatusId(statusTarget.uuid);
      await toggleMutation.mutateAsync({
        uuid: statusTarget.uuid,
        status: dialogProps.nextStatus,
      });
      toast.success(
        `Recovery record ${dialogProps.nextStatus === "ACTIVE" ? "activated" : "deactivated"
        } successfully.`
      );
      setStatusTarget(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update recovery status."
      );
    } finally {
      setPendingStatusId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Sr. No.",
      "Commission Type",
      "Recovery Type",
      "Party",
      "Amount / Rate",
      "Loan Status",
      "Status",
      "Remarks",
    ];
    const rows = rowsData.map((r, idx) => [
      pagination.pageIndex * pagination.pageSize + idx + 1,
      r.commission_type,
      r.recovery_type.toUpperCase(),
      r.party_name,
      r.recovery_type === "tds" ? `${r.tds_percentage}%` : r.loan_amount,
      r.recovery_type === "loan" ? r.loan_status : "—",
      r.status,
      r.remarks || "—",
    ]);
    downloadCsvFile(
      `recovery-${commissionType}-${recoveryType}-${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      rows
    );
  };

  const columns = useMemo(
    () =>
      getRecoveryColumns({
        pageIndex: pagination.pageIndex,
        pageSize: pagination.pageSize,
        recoveryType,
        pendingStatusId,
        onStatusToggle: handleRequestStatusToggle,
        onView: handleView,
        onEdit: handleEdit,
        onPrefetch: handlePrefetch,
      }),
    [
      pagination.pageIndex,
      pagination.pageSize,
      recoveryType,
      pendingStatusId,
      handleRequestStatusToggle,
      handleView,
      handleEdit,
      handlePrefetch,
    ]
  );

  const table = useTable({
    features,
    data: rowsData,
    columns,
    manualPagination: true,
    pageCount,
    rowCount: totalItems,
    state: { pagination, sorting, columnVisibility },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
  });

  const hasFilters =
    Boolean(debouncedSearch) ||
    Boolean(filters.partyUuid) ||
    filters.loanStatus !== "ALL" ||
    filters.status !== "ALL";

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title="Commission Recovery"
        description="Manage employee loans & EMIs, insurer/advisor TDS rate slabs, and advance disbursements."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Commission" },
          { label: "Recovery" },
        ]}
        actions={
          <div className="flex flex-nowrap items-center justify-end gap-1.5 sm:gap-2 w-full sm:w-auto overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleExportCsv}
              className="h-8 px-2.5 text-[11.5px] sm:h-9 sm:px-3 sm:text-xs gap-1 sm:gap-1.5 whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span className="sm:hidden">Excel</span>
              <span className="hidden sm:inline">Export Excel</span>
            </Button>
            <Button
              type="button"
              variant="teal"
              size="sm"
              onClick={() =>
                router.push(`/commission/recovery/create/${commissionType}`)
              }
              className="h-8 px-2.5 text-[11.5px] sm:h-9 sm:px-3 sm:text-xs gap-1 sm:gap-1.5 font-semibold tracking-wide whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              ADD {commissionType === "payable" ? "PAYABLE" : "RECEIVABLE"} RECOVERY
            </Button>
          </div>
        }
      />

      <div className="p-3.5 sm:p-5 2xl:p-6 space-y-4">
        {/* Top Commission Type Toggle + Secondary Recovery Type Tabs */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 shadow-2xs">
            {(["payable", "receivable"] as CommissionTypeLower[]).map((tab) => {
              const active = commissionType === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => handleCommissionTypeSwitch(tab)}
                  className={cn(
                    "inline-flex flex-wrap items-center justify-center gap-1 sm:gap-1.5 w-full sm:w-auto rounded-lg px-2 py-2 sm:px-4 sm:py-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider transition-all cursor-pointer text-center",
                    active
                      ? "bg-[var(--teal-dark)] text-white shadow-2xs"
                      : "text-[var(--text-secondary)] hover:bg-[var(--section-teal)] hover:text-[var(--teal-dark)]"
                  )}
                >
                  <Layers className="h-3.5 w-3.5 shrink-0" />
                  <span>{tab}</span>
                  <span className="text-[10px] opacity-85 font-medium normal-case">
                    ({tab === "payable" ? "Employee" : "Company"})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 shadow-2xs">
            {RECOVERY_TABS.map((tab) => {
              const active = recoveryType === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleRecoveryTabSwitch(tab.id)}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 w-full sm:w-auto rounded-lg px-2.5 py-2 sm:px-3.5 text-[11.5px] sm:text-xs font-bold whitespace-nowrap transition-all cursor-pointer",
                    active
                      ? "bg-[var(--teal-dark)] text-white shadow-2xs"
                      : "text-[var(--text-secondary)] hover:bg-[var(--section-teal)] hover:text-[var(--teal-dark)]"
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Summary Cards */}
        <RecoverySummaryCards
          items={rowsData}
          recoveryType={recoveryType}
          totalCount={totalItems}
        />

        {/* Search & Filter Toolbar */}
        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
          <CardContent className="p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={`Search ${commissionType === "payable" ? "employee" : "company"}, remarks...`}
                leftIcon={<Search className="h-4 w-4 text-[var(--text-muted)]" />}
                rightIcon={
                  searchInput ? (
                    <button
                      type="button"
                      onClick={() => setSearchInput("")}
                      className="rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      aria-label="Clear search"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ) : null
                }
                className="h-10 bg-[var(--background)] focus:bg-[var(--surface)]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setFilterDrawerOpen(true)}
                className="h-9 gap-1.5"
              >
                <Filter className="h-3.5 w-3.5" />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="ml-0.5 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-[var(--teal-dark)] px-1 text-[10px] font-bold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </Button>

              <ColumnVisibilityPopover
                columns={RECOVERY_COLUMN_DEFS}
                getColumn={(id) => table.getColumn(id)}
              />

              {hasFilters && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearchInput("");
                    setDebouncedSearch("");
                    setFilters(EMPTY_FILTERS);
                    setPagination((p) => ({ ...p, pageIndex: 0 }));
                  }}
                  className="h-9 gap-1.5 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Data Table + Mobile Cards */}
        <ManagementTableCard
          table={table}
          isLoading={recoveriesQuery.isLoading}
          isFetching={recoveriesQuery.isFetching}
          isError={recoveriesQuery.isError}
          errorMessage={(recoveriesQuery.error as Error)?.message}
          onRetry={() => void recoveriesQuery.refetch()}
          pageIndex={pagination.pageIndex}
          pageSize={pagination.pageSize}
          pageCount={pageCount}
          totalItems={totalItems}
          onPageChange={(idx) =>
            setPagination((prev) => ({ ...prev, pageIndex: idx }))
          }
          onPageSizeChange={(size) =>
            setPagination({ pageIndex: 0, pageSize: size })
          }
          onRowClick={handleView}
          errorTitle="Unable to load recovery records"
          emptyTitle={`No ${commissionType} ${recoveryType.toUpperCase()} records found`}
          emptyDescription="Adjust your search/filters or click Add to record a new entry."
          renderMobileCard={(row: RecoveryItem) => (
            <MobileRecordCard
              onClick={() => handleView(row)}
              title={row.party_name || "—"}
              subtitle={row.commission_type}
              headerRight={
                <TagBadge
                  tone={row.status === "ACTIVE" ? "success" : "error"}
                  dot
                >
                  {row.status}
                </TagBadge>
              }
              metrics={[
                {
                  label: row.recovery_type === "tds" ? "TDS Rate" : "Amount",
                  value:
                    row.recovery_type === "tds"
                      ? `${row.tds_percentage}%`
                      : formatInrCurrency(row.loan_amount),
                },
                {
                  label:
                    row.recovery_type === "loan" ? "EMIs" : "Date",
                  value:
                    row.recovery_type === "loan"
                      ? `${row.paid_emis}/${row.emi_tenure} (${formatInrCurrency(row.emi_amount)}/mo)`
                      : formatDisplayDate(
                        row.recovery_type === "tds"
                          ? row.tds_slabs[0]?.start_date
                          : row.advance_date
                      ),
                },
              ]}
              footerLeft={
                <StatusToggleCell
                  status={row.status}
                  isBusy={pendingStatusId === row.uuid}
                  onToggle={(next) => handleRequestStatusToggle(row, next)}
                />
              }
              footerRight={
                <TableActionButtons
                  onPreview={() => handleView(row)}
                  onEdit={() => handleEdit(row)}
                  previewLabel="View"
                  editLabel="Edit"
                />
              }
            />
          )}
        />
      </div>

      <RecoveryFilterDrawer
        open={filterDrawerOpen}
        onOpenChange={setFilterDrawerOpen}
        commissionType={commissionType}
        recoveryType={recoveryType}
        filters={filters}
        partyOptions={partyOptions}
        isLoadingParties={
          commissionType === "receivable"
            ? companiesQuery.isLoading
            : employeesQuery.isLoading
        }
        onApply={(next) => {
          setFilters(next);
          setPagination((prev) => ({ ...prev, pageIndex: 0 }));
        }}
        onReset={() => {
          setFilters(EMPTY_FILTERS);
          setPagination((prev) => ({ ...prev, pageIndex: 0 }));
        }}
      />

      {statusTarget && dialogProps && (
        <ConfirmDialog
          open={Boolean(statusTarget)}
          onOpenChange={(open) => {
            if (!open) setStatusTarget(null);
          }}
          title={dialogProps.title}
          description={dialogProps.description}
          confirmText={dialogProps.confirmText}
          cancelText={dialogProps.cancelText}
          variant={dialogProps.variant}
          isLoading={toggleMutation.isPending}
          onConfirm={confirmStatusToggle}
        />
      )}
    </div>
  );
}
