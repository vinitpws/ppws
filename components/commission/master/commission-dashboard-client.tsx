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
  SummaryMetricCard,
  TagBadge,
} from "@/components/ui/data-table/table-primitives";
import {
  COMMISSION_COLUMN_DEFS,
  COMMISSION_INITIAL_VISIBILITY,
  getCommissionColumns,
  getRateSummaryText,
} from "@/components/commission/master/commission-columns";
import { CommissionFilterDrawer } from "@/components/commission/master/commission-filter-drawer";
import {
  getCommissionByIdApi,
  useCommissionsQuery,
  useDeleteCommissionMutation,
} from "@/queries/commission/commission.queries";
import { useCompaniesQuery } from "@/queries/master/company.queries";
import { useProductCategoriesQuery } from "@/queries/master/product-category.queries";
import { QUERY_KEYS } from "@/queries/query-keys";
import { downloadCsvFile, openPrintReportWindow } from "@/lib/utils/export";
import type {
  CommissionFilterValues,
  CommissionRuleItem,
  CommissionTypeLower,
} from "@/types/commission";
import {
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  Filter,
  GitBranch,
  Layers,
  Pencil,
  Percent,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const EMPTY_FILTERS: CommissionFilterValues = {
  companyUuid: "",
  categoryUuid: "",
  policyType: "",
  status: "ALL",
};

export function CommissionDashboardClient() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [commissionType, setCommissionType] =
    useState<CommissionTypeLower>("receivable");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filters, setFilters] = useState<CommissionFilterValues>(EMPTY_FILTERS);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const { pagination, setPagination, isPaginationReady } =
    usePersistedPagination("commission_master", 10);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<
    Record<string, boolean>
  >(COMMISSION_INITIAL_VISIBILITY);

  const [deleteTarget, setDeleteTarget] =
    useState<CommissionRuleItem | null>(null);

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

  const handleSwitchType = (nextType: CommissionTypeLower) => {
    if (nextType === commissionType) return;
    setCommissionType(nextType);
    setSearchInput("");
    setDebouncedSearch("");
    setFilters(EMPTY_FILTERS);
    setPagination((prev) =>
      prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }
    );
  };

  const companiesQuery = useCompaniesQuery(
    { page: 1, page_size: 200, status: "ACTIVE" },
    true
  );
  const categoriesQuery = useProductCategoriesQuery(
    { page: 1, per_page: 200, status: "ACTIVE" },
    true
  );

  const companyOptions = useMemo(
    () =>
      (companiesQuery.data?.items ?? []).map((c) => ({
        label: c.insurance_company_name,
        value: c.uuid,
      })),
    [companiesQuery.data?.items]
  );

  const categoryOptions = useMemo(
    () =>
      (categoriesQuery.data?.items ?? []).map((c) => ({
        label: c.product_category_name,
        value: c.uuid,
      })),
    [categoriesQuery.data?.items]
  );

  const commissionsQuery = useCommissionsQuery(
    {
      commission_type:
        commissionType === "payable" ? "PAYABLE" : "RECEIVABLE",
      company_uuid: filters.companyUuid || undefined,
      product_category_uuid: filters.categoryUuid || undefined,
      policy_type: filters.policyType || undefined,
      status: filters.status,
    },
    isPaginationReady
  );

  const deleteMutation = useDeleteCommissionMutation();

  const filteredRows = useMemo(() => {
    const all = commissionsQuery.data ?? [];
    const q = debouncedSearch.toLowerCase();
    return all.filter((item) => {
      if (filters.status !== "ALL" && item.status !== filters.status) {
        return false;
      }
      if (!q) return true;
      return (
        item.company_name.toLowerCase().includes(q) ||
        item.product_category_name.toLowerCase().includes(q) ||
        item.product_name.toLowerCase().includes(q) ||
        item.policy_type.toLowerCase().includes(q)
      );
    });
  }, [commissionsQuery.data, debouncedSearch, filters.status]);

  const totalItems = filteredRows.length;
  const pageCount = Math.max(
    1,
    Math.ceil(totalItems / Math.max(1, pagination.pageSize))
  );

  useEffect(() => {
    if (pagination.pageIndex >= pageCount) {
      setPagination((prev) => ({
        ...prev,
        pageIndex: Math.max(0, pageCount - 1),
      }));
    }
  }, [pagination.pageIndex, pageCount, setPagination]);

  const pagedRows = useMemo(() => {
    const start = pagination.pageIndex * pagination.pageSize;
    return filteredRows.slice(start, start + pagination.pageSize);
  }, [filteredRows, pagination.pageIndex, pagination.pageSize]);

  const activeCount = useMemo(
    () => filteredRows.filter((r) => r.status === "ACTIVE").length,
    [filteredRows]
  );
  const splitCount = useMemo(
    () => filteredRows.filter((r) => r.is_split_commission).length,
    [filteredRows]
  );
  const fixCount = useMemo(
    () => filteredRows.filter((r) => r.percentage_type === "fix").length,
    [filteredRows]
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.companyUuid) count++;
    if (filters.categoryUuid) count++;
    if (filters.policyType) count++;
    if (filters.status !== "ALL") count++;
    return count;
  }, [filters]);

  const handlePrefetch = useCallback(
    (uuid: string) => {
      if (!uuid) return;
      void queryClient.prefetchQuery({
        queryKey: QUERY_KEYS.COMMISSION.DETAIL(uuid),
        queryFn: () => getCommissionByIdApi(uuid),
        staleTime: 60 * 1000,
      });
    },
    [queryClient]
  );

  const handleView = useCallback(
    (rule: CommissionRuleItem) => {
      handlePrefetch(rule.uuid);
      router.push(`/admin/master/commission/detail/${rule.uuid}`);
    },
    [handlePrefetch, router]
  );

  const handleEdit = useCallback(
    (rule: CommissionRuleItem) => {
      handlePrefetch(rule.uuid);
      router.push(`/admin/master/commission/${rule.uuid}/edit`);
    },
    [handlePrefetch, router]
  );

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.uuid);
      toast.success(
        `Commission rule for "${deleteTarget.product_name || deleteTarget.company_name}" deleted.`
      );
      setDeleteTarget(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete commission rule."
      );
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Sr. No.",
      "Type",
      "Company",
      "Product Category",
      "Product",
      "Policy Type",
      "Mode",
      "Rate Summary",
      "Year Split",
      "Age Criteria",
      "Status",
    ];
    const rows = filteredRows.map((r, idx) => [
      idx + 1,
      r.commission_type,
      r.company_name,
      r.product_category_name,
      r.product_name,
      r.policy_type,
      r.percentage_type.toUpperCase(),
      getRateSummaryText(r),
      r.is_split_commission ? "YES" : "NO",
      r.age_criteria ? `Age <= ${r.max_age} (${r.age_band_percentage}%)` : "NO",
      r.status,
    ]);
    downloadCsvFile(
      `commission-${commissionType}-${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      rows
    );
  };

  const handlePrint = () => {
    openPrintReportWindow({
      title: `Commission Master Report (${commissionType.toUpperCase()})`,
      heading: `Prime Wealth Care — Commission Master (${commissionType.toUpperCase()})`,
      subtitle: `Generated on ${new Date().toLocaleString()} | Displayed: ${filteredRows.length} rules`,
      headers: [
        "Sr. No.",
        "Company",
        "Category",
        "Product",
        "Policy Type",
        "Mode & Rate",
        "Status",
      ],
      bodyRowsHtml: filteredRows
        .map(
          (row, idx) => `
          <tr>
            <td>${idx + 1}</td>
            <td><strong>${row.company_name || "—"}</strong></td>
            <td>${row.product_category_name || "—"}</td>
            <td>${row.product_name || "—"}</td>
            <td>${row.policy_type}</td>
            <td>${row.percentage_type.toUpperCase()} • ${getRateSummaryText(row)}</td>
            <td>${row.status}</td>
          </tr>`
        )
        .join(""),
      hasRows: filteredRows.length > 0,
    });
  };

  const columns = useMemo(
    () =>
      getCommissionColumns({
        pageIndex: pagination.pageIndex,
        pageSize: pagination.pageSize,
        onView: handleView,
        onEdit: handleEdit,
        onDelete: setDeleteTarget,
        onPrefetch: handlePrefetch,
      }),
    [
      pagination.pageIndex,
      pagination.pageSize,
      handleView,
      handleEdit,
      handlePrefetch,
    ]
  );

  const table = useTable({
    features,
    data: pagedRows,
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
    Boolean(filters.companyUuid) ||
    Boolean(filters.categoryUuid) ||
    Boolean(filters.policyType) ||
    filters.status !== "ALL";

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title="Commission Master"
        description="Configure insurer receivable and advisor payable commission slabs, range tiers, split schedules, and age overrides."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Commission" },
          { label: "Commission Master" },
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
              variant="secondary"
              size="sm"
              onClick={handlePrint}
              className="h-8 px-2.5 text-[11.5px] sm:h-9 sm:px-3 sm:text-xs gap-1 sm:gap-1.5 whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span className="sm:hidden">PDF</span>
              <span className="hidden sm:inline">Export PDF</span>
            </Button>
            <Button
              type="button"
              variant="teal"
              size="sm"
              onClick={() =>
                router.push(`/admin/master/commission/${commissionType}`)
              }
              className="h-8 px-2.5 text-[11.5px] sm:h-9 sm:px-3 sm:text-xs gap-1 sm:gap-1.5 font-semibold tracking-wide whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              {commissionType === "receivable"
                ? "ADD RECEIVABLE"
                : "ADD PAYABLE"}
            </Button>
          </div>
        }
      />

      <div className="p-3.5 sm:p-5 2xl:p-6 space-y-4">
        {/* Toggle Pill Tabs + KPI Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="grid grid-cols-2 w-full sm:inline-flex sm:w-auto items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 shadow-2xs">
            {(["receivable", "payable"] as CommissionTypeLower[]).map((tab) => {
              const active = commissionType === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => handleSwitchType(tab)}
                  className={cn(
                    "inline-flex items-center justify-center gap-2 w-full sm:w-auto rounded-lg px-4 sm:px-5 py-2 text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer",
                    active
                      ? "bg-[var(--teal-dark)] text-white shadow-2xs"
                      : "text-[var(--text-secondary)] hover:bg-[var(--section-teal)] hover:text-[var(--teal-dark)]"
                  )}
                >
                  <Layers className="h-3.5 w-3.5 shrink-0" />
                  <span>{tab}</span>
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center gap-1.5 self-end sm:self-auto shrink-0 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-xs font-medium text-[var(--text-secondary)] shadow-2xs">
            <span>Showing</span>
            <strong className="font-bold text-[var(--text-primary)] tabular-nums">
              {totalItems}
            </strong>
            <span>{commissionType} rules</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <SummaryMetricCard
            label={`Total ${commissionType === "receivable" ? "Receivable" : "Payable"} Rules`}
            value={totalItems}
            icon={Layers}
            tone="teal"
          />
          <SummaryMetricCard
            label="Active Rules"
            value={activeCount}
            icon={CheckCircle2}
            tone="success"
          />
          <SummaryMetricCard
            label="Fix / Range Rules"
            value={`${fixCount} / ${totalItems - fixCount}`}
            icon={Percent}
            tone="teal"
          />
          <SummaryMetricCard
            label="Year-Split Enabled"
            value={splitCount}
            icon={GitBranch}
            tone="teal"
          />
        </div>

        {/* Search & Filter Toolbar */}
        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
          <CardContent className="p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search company, category, product, or policy type..."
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
                columns={COMMISSION_COLUMN_DEFS}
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
          isLoading={commissionsQuery.isLoading}
          isFetching={commissionsQuery.isFetching}
          isError={commissionsQuery.isError}
          errorMessage={(commissionsQuery.error as Error)?.message}
          onRetry={() => void commissionsQuery.refetch()}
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
          errorTitle="Unable to load commission rules"
          emptyTitle={`No ${commissionType} commission rules found`}
          emptyDescription="Adjust your search/filters or click Add to configure a new commission rule."
          renderMobileCard={(row: CommissionRuleItem, idx: number) => (
            <MobileRecordCard
              onClick={() => handleView(row)}
              title={`${pagination.pageIndex * pagination.pageSize + idx + 1} • ${row.company_name || "Company"}`}
              subtitle={row.product_name || row.product_category_name}
              headerRight={
                <TagBadge
                  tone={row.status === "ACTIVE" ? "success" : "error"}
                  dot
                >
                  {row.status}
                </TagBadge>
              }
              metrics={[
                { label: "Category", value: row.product_category_name || "—" },
                { label: "Policy Type", value: row.policy_type },
                {
                  label: "Mode & Rate",
                  value: `${row.percentage_type.toUpperCase()} • ${getRateSummaryText(row)}`,
                },
                {
                  label: "Features",
                  value: [
                    row.is_split_commission ? "Year Split" : null,
                    row.age_criteria ? `Age <= ${row.max_age}` : null,
                  ]
                    .filter(Boolean)
                    .join(", ") || "Standard",
                },
              ]}
              footerRight={
                <div
                  className="flex items-center justify-end gap-1.5 w-full"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleView(row)}
                    className="h-8 gap-1 px-2.5 text-xs"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => handleEdit(row)}
                    className="h-8 gap-1 px-2.5 text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDeleteTarget(row)}
                    className="h-8 gap-1 border-rose-200 px-2.5 text-xs text-[var(--error)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              }
            />
          )}
        />
      </div>

      <CommissionFilterDrawer
        open={filterDrawerOpen}
        onOpenChange={setFilterDrawerOpen}
        filters={filters}
        companyOptions={companyOptions}
        categoryOptions={categoryOptions}
        onApply={(next) => {
          setFilters(next);
          setPagination((prev) => ({ ...prev, pageIndex: 0 }));
        }}
        onReset={() => {
          setFilters(EMPTY_FILTERS);
          setPagination((prev) => ({ ...prev, pageIndex: 0 }));
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete Commission Rule"
        description={
          deleteTarget
            ? `Are you sure you want to permanently delete the ${deleteTarget.commission_type.toLowerCase()} commission rule for "${deleteTarget.product_name || deleteTarget.company_name}"?`
            : ""
        }
        confirmText="Yes, Delete Rule"
        cancelText="No, Cancel"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
