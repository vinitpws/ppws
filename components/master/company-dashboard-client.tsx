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
  COMPANY_COLUMN_DEFS,
  COMPANY_INITIAL_VISIBILITY,
  getCompanyColumns,
} from "@/components/master/company/company-columns";
import { CompanyDetailModal } from "@/components/master/company/company-detail-modal";
import {
  GetCompanyByIdApi,
  useActivateCompanyMutation,
  useCompaniesQuery,
  useDeactivateCompanyMutation,
} from "@/queries/master/company.queries";
import { QUERY_KEYS } from "@/queries/query-keys";
import { formatDate } from "@/lib/formatters/date";
import { downloadCsvFile, openPrintReportWindow } from "@/lib/utils/export";
import type { CompanyItem, CompanyStatus } from "@/types/company";
import {
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  Plus,
  Printer,
  RotateCcw,
  Search,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

export function CompanyDashboardClient() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | CompanyStatus>("ACTIVE");
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<
    Record<string, boolean>
  >(COMPANY_INITIAL_VISIBILITY);

  const [deactivateTarget, setDeactivateTarget] =
    useState<CompanyItem | null>(null);
  const [previewTarget, setPreviewTarget] = useState<CompanyItem | null>(null);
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

  const companiesQuery = useCompaniesQuery({
    page: pagination.pageIndex + 1,
    page_size: pagination.pageSize,
    status: statusFilter,
    search: debouncedSearch,
  });

  const deactivateMutation = useDeactivateCompanyMutation();
  const activateMutation = useActivateCompanyMutation();

  const rowsData = companiesQuery.data?.items ?? [];
  const totalItems = companiesQuery.data?.total ?? 0;
  const pageCount = companiesQuery.data?.totalPages ?? 1;

  const activeOnPage = useMemo(
    () => rowsData.filter((c) => c.status === "ACTIVE").length,
    [rowsData]
  );
  const deactiveOnPage = useMemo(
    () => rowsData.filter((c) => c.status === "DEACTIVE").length,
    [rowsData]
  );

  const handlePrefetchCompany = useCallback(
    (uuid: string) => {
      if (!uuid) return;
      void queryClient.prefetchQuery({
        queryKey: QUERY_KEYS.MASTER.COMPANY_DETAIL(uuid),
        queryFn: () => GetCompanyByIdApi(uuid),
        staleTime: 60 * 1000,
      });
    },
    [queryClient]
  );

  const handleEditCompany = useCallback(
    (company: CompanyItem) => {
      handlePrefetchCompany(company.uuid);
      router.push(`/admin/master/company/${company.uuid}/edit`);
    },
    [handlePrefetchCompany, router]
  );

  const handleStatusToggle = useCallback(
    async (company: CompanyItem, nextStatus: CompanyStatus) => {
      if (nextStatus === company.status) return;
      if (nextStatus === "DEACTIVE") {
        setDeactivateTarget(company);
        return;
      }
      try {
        setPendingStatusId(company.uuid);
        await activateMutation.mutateAsync(company.uuid);
        toast.success(
          `Company "${company.insurance_company_name}" activated successfully.`
        );
      } catch (err: any) {
        toast.error(err?.message || "Failed to activate company.");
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
        `Company "${deactivateTarget.insurance_company_name}" deactivated successfully.`
      );
      setDeactivateTarget(null);
    } catch (err: any) {
      toast.error(err?.message || "Failed to deactivate company.");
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
      `companies-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Company Name",
        "Short Name",
        "Insurance Type",
        "ADO Code",
        "Helpline Number",
        "Email",
        "Zone Head Name",
        "Zone Head Mobile",
        "Zone Head Email",
        "Address Line 1",
        "Address Line 2",
        "City",
        "State",
        "Pincode",
        "Status",
        "Created At",
      ],
      rowsData.map((r) => [
        r.insurance_company_name,
        r.short_name,
        r.insurance_type,
        r.ado_code,
        r.helpline_no,
        r.email,
        r.zone_head,
        r.zone_head_mobile,
        r.zone_head_email,
        r.address_line1,
        r.address_line2,
        r.city,
        r.state,
        r.pincode,
        r.status,
        formatDate(r.created_at, "short"),
      ]),
      "Exported companies to Excel CSV."
    );
  };

  const handleExportPdf = () => {
    openPrintReportWindow({
      title: "Insurance Companies - Prime Wealth Care",
      heading: "Prime Wealth Care — Insurance Companies",
      subtitle: `Generated on ${new Date().toLocaleString()} | Displayed: ${rowsData.length} companies`,
      headers: [
        "#",
        "Company",
        "Contact",
        "Zone Head",
        "Address & Location",
        "Status",
        "Created At",
      ],
      bodyRowsHtml: rowsData
        .map(
          (row, idx) => `
          <tr>
            <td>${pagination.pageIndex * pagination.pageSize + idx + 1}</td>
            <td><strong>${row.insurance_company_name}</strong><br/><small>${row.short_name} • ${row.insurance_type} • ADO: ${row.ado_code}</small></td>
            <td>${row.helpline_no || "—"}<br/><small>${row.email || ""}</small></td>
            <td>${row.zone_head || "—"}<br/><small>${row.zone_head_mobile || ""} • ${row.zone_head_email || ""}</small></td>
            <td>${[row.address_line1, row.address_line2, row.city, row.state, row.pincode].filter(Boolean).join(", ")}</td>
            <td>${row.status}</td>
            <td>${formatDate(row.created_at, "short")}</td>
          </tr>`
        )
        .join(""),
      hasRows: rowsData.length > 0,
    });
  };

  const columns = useMemo(
    () =>
      getCompanyColumns({
        pendingStatusId,
        onStatusToggle: (c, s) => void handleStatusToggle(c, s),
        onPreview: setPreviewTarget,
        onEdit: handleEditCompany,
        onPrefetch: handlePrefetchCompany,
      }),
    [
      pendingStatusId,
      handleStatusToggle,
      handleEditCompany,
      handlePrefetchCompany,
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
        title="Company Management"
        description="Manage insurance partner companies, logos, zone heads, and active status."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Master Entry" },
          { label: "Companies" },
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
              onClick={() => router.push("/admin/master/company/create")}
              className="gap-1.5 font-semibold tracking-wide"
            >
              <Plus className="h-4 w-4" />
              ADD COMPANY
            </Button>
          </div>
        }
      />

      <div className="p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <SummaryMetricCard
            label="Total Companies"
            value={totalItems}
            icon={Building2}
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
                placeholder="Search company name, short name, ADO code, or city..."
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
                      aria-label="Clear company search"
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
                    setStatusFilter(val as "ALL" | CompanyStatus);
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
                columns={COMPANY_COLUMN_DEFS}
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
          isLoading={companiesQuery.isLoading}
          isFetching={companiesQuery.isFetching}
          isError={companiesQuery.isError}
          errorMessage={(companiesQuery.error as Error)?.message}
          onRetry={() => void companiesQuery.refetch()}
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
          errorTitle="Unable to load insurance companies"
          emptyTitle="No companies found"
          emptyDescription="Adjust your search or create a new insurance company."
        />
      </div>

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        onOpenChange={(open) => {
          if (!open && !deactivateMutation.isPending) setDeactivateTarget(null);
        }}
        title="Deactivate Company"
        description={
          deactivateTarget
            ? `Are you sure you want to deactivate "${deactivateTarget.insurance_company_name}"?`
            : "Are you sure you want to deactivate this company?"
        }
        confirmText="Yes, Deactivate"
        cancelText="No, Cancel"
        variant="danger"
        isLoading={deactivateMutation.isPending}
        onConfirm={handleConfirmDeactivate}
      />

      <CompanyDetailModal
        company={previewTarget}
        onClose={() => setPreviewTarget(null)}
        onEdit={handleEditCompany}
      />
    </div>
  );
}
