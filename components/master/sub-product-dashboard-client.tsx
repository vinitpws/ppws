"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  useTable,
  type SortingState,
} from "@tanstack/react-table";
import { usePersistedPagination } from "@/hooks/use-persisted-pagination";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { features } from "@/components/ui/data-table/data-table-features";
import { ManagementTableCard } from "@/components/ui/data-table/management-table-card";
import { MobileRecordCard } from "@/components/ui/data-table/mobile-record-card";
import {
  ColumnVisibilityPopover,
  StatusToggleCell,
  SummaryMetricCard,
  TableActionButtons,
  TagBadge,
} from "@/components/ui/data-table/table-primitives";
import {
  getSubProductColumns,
  SUB_PRODUCT_COLUMN_DEFS,
  SUB_PRODUCT_INITIAL_VISIBILITY,
} from "@/components/master/sub-product/sub-product-columns";
import { SubProductDetailModal } from "@/components/master/sub-product/sub-product-detail-modal";
import {
  getSubProductById,
  useActivateSubProductMutation,
  useDeactivateSubProductMutation,
  useSubProductsQuery,
} from "@/queries/master/sub-product.queries";
import { QUERY_KEYS } from "@/queries/query-keys";
import { downloadCsvFile, openPrintReportWindow } from "@/lib/utils/export";
import type { MasterStatus, SubProductItem } from "@/types/product-master";
import {
  CheckCircle2,
  FileSpreadsheet,
  Layers,
  Plus,
  Printer,
  RotateCcw,
  Search,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

export function SubProductDashboardClient() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | MasterStatus>(
    "ACTIVE"
  );
  const { pagination, setPagination, isPaginationReady } =
    usePersistedPagination("master_sub_product", 10);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<
    Record<string, boolean>
  >(SUB_PRODUCT_INITIAL_VISIBILITY);

  const [deactivateTarget, setDeactivateTarget] =
    useState<SubProductItem | null>(null);
  const [previewTarget, setPreviewTarget] = useState<SubProductItem | null>(
    null
  );
  const [pendingStatusId, setPendingStatusId] = useState<string | null>(null);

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
  }, [searchInput, debouncedSearch]);

  const subProductsQuery = useSubProductsQuery(
    {
      page: pagination.pageIndex + 1,
      per_page: pagination.pageSize,
      status: statusFilter,
      search: debouncedSearch,
    },
    isPaginationReady
  );

  const deactivateMutation = useDeactivateSubProductMutation();
  const activateMutation = useActivateSubProductMutation();

  const rowsData = subProductsQuery.data?.items ?? [];
  const totalItems = subProductsQuery.data?.total ?? 0;
  const pageCount = subProductsQuery.data?.totalPages ?? 1;

  const activeOnPage = useMemo(
    () => rowsData.filter((s) => s.status === "ACTIVE").length,
    [rowsData]
  );
  const deactiveOnPage = useMemo(
    () => rowsData.filter((s) => s.status === "DEACTIVE").length,
    [rowsData]
  );

  const handlePrefetch = useCallback(
    (uuid: string) => {
      if (!uuid) return;
      void queryClient.prefetchQuery({
        queryKey: QUERY_KEYS.MASTER.SUB_PRODUCT_DETAIL(uuid),
        queryFn: () => getSubProductById(uuid),
        staleTime: 60 * 1000,
      });
    },
    [queryClient]
  );

  const handleEdit = useCallback(
    (item: SubProductItem) => {
      handlePrefetch(item.uuid);
      router.push(`/admin/master/sub-product/${item.uuid}/edit`);
    },
    [handlePrefetch, router]
  );

  const handleStatusToggle = useCallback(
    async (item: SubProductItem, nextStatus: MasterStatus) => {
      if (nextStatus === item.status) return;
      if (nextStatus === "DEACTIVE") {
        setDeactivateTarget(item);
        return;
      }
      try {
        setPendingStatusId(item.uuid);
        await activateMutation.mutateAsync(item.uuid);
        toast.success(
          `Sub Product "${item.sub_product_name}" activated successfully.`
        );
      } catch (err: any) {
        toast.error(err?.message || "Failed to activate sub product.");
      } finally {
        setPendingStatusId(null);
      }
    },
    [activateMutation]
  );

  const handleConfirmDeactivate = async () => {
    if (!deactivateTarget) return;
    try {
      setPendingStatusId(deactivateTarget.uuid);
      await deactivateMutation.mutateAsync(deactivateTarget.uuid);
      toast.success(
        `Sub Product "${deactivateTarget.sub_product_name}" deactivated successfully.`
      );
      setDeactivateTarget(null);
    } catch (err: any) {
      toast.error(err?.message || "Failed to deactivate sub product.");
    } finally {
      setPendingStatusId(null);
    }
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setStatusFilter("ACTIVE");
    setSorting([]);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  const handleExportExcel = () => {
    downloadCsvFile(
      `sub-products-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Sub Product",
        "Product Name",
        "Company Name",
        "Year",
        "Pre Hospital",
        "Post Hospital",
        "Copayment %",
        "Sum Insured",
        "Riders",
        "Status",
      ],
      rowsData.map((r) => [
        r.sub_product_name.toUpperCase(),
        r.product_name.toUpperCase(),
        r.insurance_company_name.toUpperCase(),
        r.year,
        r.pre_hospital,
        r.post_hospital,
        r.is_copayment === 1 ? r.copayment : "0",
        r.sum_insured || "",
        r.rider_name || "",
        r.status,
      ]),
      "Exported sub products to Excel CSV."
    );
  };

  const handleExportPdf = () => {
    openPrintReportWindow({
      title: "Sub Products - Prime Wealth Care",
      heading: "Prime Wealth Care — Sub Products",
      subtitle: `Generated on ${new Date().toLocaleString()} | Displayed: ${rowsData.length} sub products`,
      headers: [
        "#",
        "Sub Product",
        "Product Name",
        "Company Name",
        "Pre/Post Hosp.",
        "Status",
      ],
      bodyRowsHtml: rowsData
        .map(
          (row, idx) => `
          <tr>
            <td>${pagination.pageIndex * pagination.pageSize + idx + 1}</td>
            <td><strong>${row.sub_product_name.toUpperCase()}</strong></td>
            <td>${row.product_name.toUpperCase() || "—"}</td>
            <td>${row.insurance_company_name.toUpperCase() || "—"}</td>
            <td>${row.pre_hospital || "—"} / ${row.post_hospital || "—"}</td>
            <td>${row.status}</td>
          </tr>`
        )
        .join(""),
      hasRows: rowsData.length > 0,
    });
  };

  const columns = useMemo(
    () =>
      getSubProductColumns({
        pageIndex: pagination.pageIndex,
        pageSize: pagination.pageSize,
        pendingStatusId,
        onStatusToggle: (item, s) => void handleStatusToggle(item, s),
        onPreview: setPreviewTarget,
        onEdit: handleEdit,
        onPrefetch: handlePrefetch,
      }),
    [
      pagination.pageIndex,
      pagination.pageSize,
      pendingStatusId,
      handleStatusToggle,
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

  const hasFilters = Boolean(debouncedSearch) || statusFilter !== "ACTIVE";

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title="Sub Product"
        description="Manage list of sub products and their details"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Master Entry" },
          { label: "Sub Product" },
        ]}
        actions={
          <div className="flex flex-nowrap items-center gap-1.5 sm:gap-2 w-full sm:w-auto overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleExportExcel}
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
              onClick={handleExportPdf}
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
              onClick={() => router.push("/admin/master/sub-product/create")}
              className="ml-auto sm:ml-0 h-8 px-2.5 text-[11.5px] sm:h-9 sm:px-3 sm:text-xs gap-1 sm:gap-1.5 font-semibold tracking-wide whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span className="sm:hidden">Add Sub Product</span>
              <span className="hidden sm:inline">ADD SUB PRODUCT</span>
            </Button>
          </div>
        }
      />

      <div className="p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4">
          <SummaryMetricCard
            label="Total Sub Products"
            value={totalItems}
            icon={Layers}
            className="col-span-2 sm:col-span-1"
          />
          <SummaryMetricCard
            label="Active (Current Page)"
            value={activeOnPage}
            icon={CheckCircle2}
            tone="success"
          />
          <SummaryMetricCard
            label="Deactive (Current Page)"
            value={deactiveOnPage}
            icon={XCircle}
            tone="error"
          />
        </div>

        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
          <CardContent className="p-3 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex-1 w-full md:max-w-md">
              <Input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search sub product, product, or company name..."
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
                          prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }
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

            <div className="w-full md:w-auto flex flex-nowrap items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <div className="flex-1 min-w-0 md:flex-none md:w-40">
                <Select
                  value={statusFilter}
                  onValueChange={(val) => {
                    setStatusFilter(val as "ALL" | MasterStatus);
                    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                  }}
                >
                  <SelectTrigger size="sm">
                    <SelectValue placeholder="Filter status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Statuses</SelectItem>
                    <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                    <SelectItem value="DEACTIVE">DEACTIVE</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="hidden md:block shrink-0">
                <ColumnVisibilityPopover
                  columns={SUB_PRODUCT_COLUMN_DEFS}
                  getColumn={(id) => table.getColumn(id)}
                />
              </div>

              {hasFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFilters}
                  className="h-8 sm:h-9 px-2.5 text-xs gap-1.5 text-[var(--error)] hover:bg-[var(--error)]/10 hover:text-[var(--error)] shrink-0 whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <ManagementTableCard
          table={table}
          isLoading={subProductsQuery.isLoading}
          isFetching={subProductsQuery.isFetching}
          isError={subProductsQuery.isError}
          errorMessage={(subProductsQuery.error as Error)?.message}
          onRetry={() => void subProductsQuery.refetch()}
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
          renderMobileCard={(row: SubProductItem) => (
            <MobileRecordCard
              onClick={() => setPreviewTarget(row)}
              className="hover:shadow-sm"
              headerLeft={
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--teal)] to-[var(--teal-dark)] text-white shadow-2xs">
                    <Layers className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold uppercase text-[var(--text-primary)] truncate">
                      {row.sub_product_name || "—"}
                    </p>
                    <p className="text-[11px] uppercase text-[var(--text-secondary)] truncate">
                      {row.insurance_company_name || "No company mapped"}
                    </p>
                  </div>
                </div>
              }
              headerRight={
                row.year ? (
                  <TagBadge tone="teal" mono>
                    Yr {row.year}
                  </TagBadge>
                ) : null
              }
              title={<span className="sr-only">{row.sub_product_name}</span>}
              badges={
                <div className="flex flex-wrap items-center gap-1.5">
                  {row.product_name && (
                    <TagBadge tone="blue" className="uppercase">
                      {row.product_name}
                    </TagBadge>
                  )}
                  <TagBadge tone="neutral">
                    Co-Pay:{" "}
                    {row.is_copayment === 1
                      ? `${row.copayment || 0}%`
                      : "NO"}
                  </TagBadge>
                </div>
              }
              metrics={[
                { label: "Pre / Post Hosp.", value: `${row.pre_hospital || "—"} / ${row.post_hospital || "—"}` },
                { label: "Riders", value: row.rider_name || (row.is_rider ? "Enabled" : "None") },
              ]}
              footerLeft={
                <StatusToggleCell
                  status={row.status}
                  isBusy={pendingStatusId === row.uuid}
                  onToggle={(next) => void handleStatusToggle(row, next)}
                />
              }
              footerRight={
                <TableActionButtons
                  onPreview={() => setPreviewTarget(row)}
                  onEdit={() => handleEdit(row)}
                />
              }
            />
          )}
          errorTitle="Unable to load sub products"
          emptyTitle="No sub products found"
          emptyDescription="Adjust your search or create a new sub product."
        />
      </div>

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        onOpenChange={(open) => {
          if (!open && !deactivateMutation.isPending) setDeactivateTarget(null);
        }}
        title="Deactivate Sub Product"
        description={
          deactivateTarget
            ? `Are you sure you want to deactivate "${deactivateTarget.sub_product_name}"?`
            : "Are you sure you want to deactivate this sub product?"
        }
        confirmText="Yes, Deactivate"
        cancelText="No, Cancel"
        variant="danger"
        isLoading={deactivateMutation.isPending}
        onConfirm={handleConfirmDeactivate}
      />

      <SubProductDetailModal
        subProduct={previewTarget}
        onClose={() => setPreviewTarget(null)}
        onEdit={handleEdit}
      />
    </div>
  );
}
