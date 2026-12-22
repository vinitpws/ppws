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
  Mail,
  MapPin,
  Phone,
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
  const { pagination, setPagination, isPaginationReady } =
    usePersistedPagination("master_company", 10);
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

  const companiesQuery = useCompaniesQuery(
    {
      page: pagination.pageIndex + 1,
      page_size: pagination.pageSize,
      status: statusFilter,
      search: debouncedSearch,
    },
    isPaginationReady
  );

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
        pageIndex: pagination.pageIndex,
        pageSize: pagination.pageSize,
        pendingStatusId,
        onStatusToggle: (c, s) => void handleStatusToggle(c, s),
        onPreview: setPreviewTarget,
        onEdit: handleEditCompany,
        onPrefetch: handlePrefetchCompany,
      }),
    [
      pagination.pageIndex,
      pagination.pageSize,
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
              onClick={() => router.push("/admin/master/company/create")}
              className="ml-auto sm:ml-0 h-8 px-2.5 text-[11.5px] sm:h-9 sm:px-3 sm:text-xs gap-1 sm:gap-1.5 font-semibold tracking-wide whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span className="sm:hidden">Add Company</span>
              <span className="hidden sm:inline">ADD COMPANY</span>
            </Button>
          </div>
        }
      />

      <div className="p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4">
          <SummaryMetricCard
            label="Total Companies"
            value={totalItems}
            icon={Building2}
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

            <div className="w-full md:w-auto flex flex-nowrap items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <div className="flex-1 min-w-0 md:flex-none md:w-40">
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

              <div className="hidden md:block shrink-0">
                <ColumnVisibilityPopover
                  columns={COMPANY_COLUMN_DEFS}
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
          renderMobileCard={(row: CompanyItem) => (
            <MobileRecordCard
              onClick={() => setPreviewTarget(row)}
              className="hover:shadow-sm"
              headerLeft={
                <div className="flex items-center gap-2.5 min-w-0">
                  {row.company_logo ? (
                    <div className="flex h-10 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--border)] bg-white p-1">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={row.company_logo}
                        alt={row.insurance_company_name || "Company logo"}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--teal)] to-[var(--primary)] text-white shadow-2xs">
                      <Building2 className="h-4.5 w-4.5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                      {row.insurance_company_name || "—"}
                    </p>
                    <p className="flex items-center gap-1 text-[11px] text-[var(--text-secondary)] truncate">
                      <MapPin className="h-3 w-3 shrink-0 text-[var(--teal)]" />
                      <span className="truncate">
                        {[row.city, row.state].filter(Boolean).join(", ") ||
                          "Location N/A"}
                      </span>
                    </p>
                  </div>
                </div>
              }
              headerRight={
                <TagBadge tone="teal" mono>
                  {row.short_name || row.ado_code || "—"}
                </TagBadge>
              }
              title={
                <div
                  className="flex flex-wrap items-center gap-1.5 pt-0.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  {row.insurance_type && (
                    <TagBadge tone="blue">{row.insurance_type}</TagBadge>
                  )}
                  {row.helpline_no && (
                    <a
                      href={`tel:${row.helpline_no}`}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--background)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--teal)] hover:text-[var(--teal-dark)]"
                    >
                      <Phone className="h-3 w-3 text-[var(--teal)]" />
                      {row.helpline_no}
                    </a>
                  )}
                  {row.email && (
                    <a
                      href={`mailto:${row.email}`}
                      className="inline-flex max-w-full items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--background)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
                    >
                      <Mail className="h-3 w-3 shrink-0 text-[var(--primary)]" />
                      <span className="truncate max-w-[175px]">
                        {row.email}
                      </span>
                    </a>
                  )}
                </div>
              }
              metrics={[
                { label: "Zone Head", value: row.zone_head || "—" },
                { label: "ADO Code", value: row.ado_code || "—" },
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
                  onEdit={() => handleEditCompany(row)}
                />
              }
            />
          )}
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
