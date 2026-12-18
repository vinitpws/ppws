"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  useTable,
  type PaginationState,
  type SortingState,
} from "@tanstack/react-table";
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
import {
  ColumnVisibilityPopover,
  SummaryMetricCard,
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
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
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

  const subProductsQuery = useSubProductsQuery({
    page: pagination.pageIndex + 1,
    per_page: pagination.pageSize,
    status: statusFilter,
    search: debouncedSearch,
  });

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
        pendingStatusId,
        onStatusToggle: (item, s) => void handleStatusToggle(item, s),
        onPreview: setPreviewTarget,
        onEdit: handleEdit,
        onPrefetch: handlePrefetch,
      }),
    [pendingStatusId, handleStatusToggle, handleEdit, handlePrefetch]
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
              variant="secondary"
              size="sm"
              onClick={handleExportPdf}
              className="gap-1.5"
            >
              <Printer className="h-4 w-4" />
              Export PDF
            </Button>
            <Button
              type="button"
              variant="teal"
              size="sm"
              onClick={() => router.push("/admin/master/sub-product/create")}
              className="gap-1.5 font-semibold tracking-wide"
            >
              <Plus className="h-4 w-4" />
              ADD SUB PRODUCT
            </Button>
          </div>
        }
      />

      <div className="p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <SummaryMetricCard
            label="Total Sub Products"
            value={totalItems}
            icon={Layers}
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
          <CardContent className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex-1 max-w-md">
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

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="w-40">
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

              <ColumnVisibilityPopover
                columns={SUB_PRODUCT_COLUMN_DEFS}
                getColumn={(id) => table.getColumn(id)}
              />

              {hasFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFilters}
                  className="gap-1.5 text-[var(--error)] hover:bg-[var(--error)]/10 hover:text-[var(--error)]"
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
