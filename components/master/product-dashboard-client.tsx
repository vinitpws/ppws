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
  getProductColumns,
  PRODUCT_COLUMN_DEFS,
  PRODUCT_INITIAL_VISIBILITY,
} from "@/components/master/product/product-columns";
import { ProductDetailModal } from "@/components/master/product/product-detail-modal";
import {
  getProductById,
  useActivateProductMutation,
  useDeactivateProductMutation,
  useProductsQuery,
} from "@/queries/master/product.queries";
import { QUERY_KEYS } from "@/queries/query-keys";
import { downloadCsvFile, openPrintReportWindow } from "@/lib/utils/export";
import type { MasterStatus, ProductItem } from "@/types/product-master";
import {
  CheckCircle2,
  FileSpreadsheet,
  PackageCheck,
  Plus,
  Printer,
  RotateCcw,
  Search,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

export function ProductDashboardClient() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | MasterStatus>(
    "ACTIVE"
  );
  const { pagination, setPagination, isPaginationReady } =
    usePersistedPagination("master_product", 10);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<
    Record<string, boolean>
  >(PRODUCT_INITIAL_VISIBILITY);

  const [deactivateTarget, setDeactivateTarget] =
    useState<ProductItem | null>(null);
  const [previewTarget, setPreviewTarget] = useState<ProductItem | null>(null);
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

  const productsQuery = useProductsQuery(
    {
      page: pagination.pageIndex + 1,
      per_page: pagination.pageSize,
      status: statusFilter,
      search: debouncedSearch,
    },
    isPaginationReady
  );

  const deactivateMutation = useDeactivateProductMutation();
  const activateMutation = useActivateProductMutation();

  const rowsData = productsQuery.data?.items ?? [];
  const totalItems = productsQuery.data?.total ?? 0;
  const pageCount = productsQuery.data?.totalPages ?? 1;

  const activeOnPage = useMemo(
    () => rowsData.filter((p) => p.status === "ACTIVE").length,
    [rowsData]
  );
  const deactiveOnPage = useMemo(
    () => rowsData.filter((p) => p.status === "DEACTIVE").length,
    [rowsData]
  );

  const handlePrefetch = useCallback(
    (uuid: string) => {
      if (!uuid) return;
      void queryClient.prefetchQuery({
        queryKey: QUERY_KEYS.MASTER.PRODUCT_DETAIL(uuid),
        queryFn: () => getProductById(uuid),
        staleTime: 60 * 1000,
      });
    },
    [queryClient]
  );

  const handleEdit = useCallback(
    (product: ProductItem) => {
      handlePrefetch(product.uuid);
      router.push(`/admin/master/product/${product.uuid}/edit`);
    },
    [handlePrefetch, router]
  );

  const handleStatusToggle = useCallback(
    async (product: ProductItem, nextStatus: MasterStatus) => {
      if (nextStatus === product.status) return;
      if (nextStatus === "DEACTIVE") {
        setDeactivateTarget(product);
        return;
      }
      try {
        setPendingStatusId(product.uuid);
        await activateMutation.mutateAsync(product.uuid);
        toast.success(`Product "${product.product_name}" activated successfully.`);
      } catch (err: any) {
        toast.error(err?.message || "Failed to activate product.");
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
        `Product "${deactivateTarget.product_name}" deactivated successfully.`
      );
      setDeactivateTarget(null);
    } catch (err: any) {
      toast.error(err?.message || "Failed to deactivate product.");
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
      `products-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Product Name",
        "Company Name",
        "Product Category",
        "Major Class",
        "Contract Type",
        "Product Code",
        "Status",
      ],
      rowsData.map((r) => [
        r.product_name.toUpperCase(),
        r.insurance_company_name.toUpperCase(),
        r.product_category_name.toUpperCase(),
        r.major_class || "",
        r.contract_type || "",
        r.code || "",
        r.status,
      ]),
      "Exported products to Excel CSV."
    );
  };

  const handleExportPdf = () => {
    openPrintReportWindow({
      title: "Product Management - Prime Wealth Care",
      heading: "Prime Wealth Care — Insurance Products",
      subtitle: `Generated on ${new Date().toLocaleString()} | Displayed: ${rowsData.length} products`,
      headers: [
        "#",
        "Product Name",
        "Company Name",
        "Product Category",
        "Major Class",
        "Code",
        "Status",
      ],
      bodyRowsHtml: rowsData
        .map(
          (row, idx) => `
          <tr>
            <td>${pagination.pageIndex * pagination.pageSize + idx + 1}</td>
            <td><strong>${row.product_name.toUpperCase()}</strong></td>
            <td>${row.insurance_company_name.toUpperCase() || "—"}</td>
            <td>${row.product_category_name.toUpperCase() || "—"}</td>
            <td>${row.major_class || "—"}</td>
            <td>${row.code || "—"}</td>
            <td>${row.status}</td>
          </tr>`
        )
        .join(""),
      hasRows: rowsData.length > 0,
    });
  };

  const columns = useMemo(
    () =>
      getProductColumns({
        pageIndex: pagination.pageIndex,
        pageSize: pagination.pageSize,
        pendingStatusId,
        onStatusToggle: (p, s) => void handleStatusToggle(p, s),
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
        title="Product Management"
        description="Manage list of products and their details"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Master Entry" },
          { label: "Product" },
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
              onClick={() => router.push("/admin/master/product/create")}
              className="ml-auto sm:ml-0 h-8 px-2.5 text-[11.5px] sm:h-9 sm:px-3 sm:text-xs gap-1 sm:gap-1.5 font-semibold tracking-wide whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span className="sm:hidden">Add Product</span>
              <span className="hidden sm:inline">ADD PRODUCT</span>
            </Button>
          </div>
        }
      />

      <div className="p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4">
          <SummaryMetricCard
            label="Total Products"
            value={totalItems}
            icon={PackageCheck}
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
                placeholder="Search product name, company, or category..."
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
                  columns={PRODUCT_COLUMN_DEFS}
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
          isLoading={productsQuery.isLoading}
          isFetching={productsQuery.isFetching}
          isError={productsQuery.isError}
          errorMessage={(productsQuery.error as Error)?.message}
          onRetry={() => void productsQuery.refetch()}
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
          renderMobileCard={(row: ProductItem) => (
            <MobileRecordCard
              onClick={() => setPreviewTarget(row)}
              className="hover:shadow-sm"
              headerLeft={
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--teal)] to-[var(--teal-dark)] text-white shadow-2xs">
                    <PackageCheck className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold uppercase text-[var(--text-primary)] truncate">
                      {row.product_name || "—"}
                    </p>
                    <p className="text-[11px] uppercase text-[var(--text-secondary)] truncate">
                      {row.insurance_company_name || "No company mapped"}
                    </p>
                  </div>
                </div>
              }
              headerRight={
                row.code ? (
                  <TagBadge tone="neutral" mono>
                    {row.code}
                  </TagBadge>
                ) : null
              }
              title={<span className="sr-only">{row.product_name}</span>}
              badges={
                row.product_category_name || row.major_class ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {row.product_category_name && (
                      <TagBadge tone="teal" className="uppercase">
                        {row.product_category_name}
                      </TagBadge>
                    )}
                    {row.major_class && (
                      <TagBadge tone="blue">{row.major_class}</TagBadge>
                    )}
                  </div>
                ) : undefined
              }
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
          errorTitle="Unable to load products"
          emptyTitle="No products found"
          emptyDescription="Adjust your search or create a new insurance product."
        />
      </div>

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        onOpenChange={(open) => {
          if (!open && !deactivateMutation.isPending) setDeactivateTarget(null);
        }}
        title="Deactivate Product"
        description={
          deactivateTarget
            ? `Are you sure you want to deactivate "${deactivateTarget.product_name}"?`
            : "Are you sure you want to deactivate this product?"
        }
        confirmText="Yes, Deactivate"
        cancelText="No, Cancel"
        variant="danger"
        isLoading={deactivateMutation.isPending}
        onConfirm={handleConfirmDeactivate}
      />

      <ProductDetailModal
        product={previewTarget}
        onClose={() => setPreviewTarget(null)}
        onEdit={handleEdit}
      />
    </div>
  );
}
