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
  AGENCY_COLUMN_DEFS,
  AGENCY_INITIAL_VISIBILITY,
  getAgencyColumns,
} from "@/components/master/agency/agency-columns";
import { AgencyDetailModal } from "@/components/master/agency/agency-detail-modal";
import {
  GetAgencyByIdApi,
  useActivateAgencyMutation,
  useAgenciesQuery,
  useDeactivateAgencyMutation,
} from "@/queries/master/agency.queries";
import { QUERY_KEYS } from "@/queries/query-keys";
import { formatDate } from "@/lib/formatters/date";
import { downloadCsvFile, openPrintReportWindow } from "@/lib/utils/export";
import type { AgencyItem, AgencyStatus } from "@/types/agency";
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

export function AgencyDashboardClient() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | AgencyStatus>(
    "ACTIVE"
  );
  const { pagination, setPagination, isPaginationReady } =
    usePersistedPagination("master_agency", 10);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<
    Record<string, boolean>
  >(AGENCY_INITIAL_VISIBILITY);

  const [deactivateTarget, setDeactivateTarget] =
    useState<AgencyItem | null>(null);
  const [previewTarget, setPreviewTarget] = useState<AgencyItem | null>(null);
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

  const activeSort = sorting[0];
  const agenciesQuery = useAgenciesQuery(
    {
      page: pagination.pageIndex + 1,
      per_page: pagination.pageSize,
      status: statusFilter,
      search: debouncedSearch,
      field_name: activeSort?.id || undefined,
      order_type: activeSort ? (activeSort.desc ? "desc" : "asc") : undefined,
    },
    isPaginationReady
  );

  const deactivateMutation = useDeactivateAgencyMutation();
  const activateMutation = useActivateAgencyMutation();

  const rowsData = agenciesQuery.data?.items ?? [];
  const totalItems = agenciesQuery.data?.total ?? 0;
  const pageCount = agenciesQuery.data?.totalPages ?? 1;

  const activeOnPage = useMemo(
    () => rowsData.filter((a) => a.status === "ACTIVE").length,
    [rowsData]
  );
  const deactiveOnPage = useMemo(
    () => rowsData.filter((a) => a.status === "DEACTIVE").length,
    [rowsData]
  );

  const handlePrefetchAgency = useCallback(
    (uuid: string) => {
      if (!uuid) return;
      void queryClient.prefetchQuery({
        queryKey: QUERY_KEYS.MASTER.AGENCY_DETAIL(uuid),
        queryFn: () => GetAgencyByIdApi(uuid),
        staleTime: 60 * 1000,
      });
    },
    [queryClient]
  );

  const handleEditAgency = useCallback(
    (agency: AgencyItem) => {
      handlePrefetchAgency(agency.uuid);
      router.push(`/admin/master/agency/${agency.uuid}/edit`);
    },
    [handlePrefetchAgency, router]
  );

  const handleStatusToggle = useCallback(
    async (agency: AgencyItem, nextStatus: AgencyStatus) => {
      if (nextStatus === agency.status) return;
      if (nextStatus === "DEACTIVE") {
        setDeactivateTarget(agency);
        return;
      }
      try {
        setPendingStatusId(agency.uuid);
        await activateMutation.mutateAsync(agency.uuid);
        toast.success(`Agency "${agency.agency_name}" activated successfully.`);
      } catch (err: any) {
        toast.error(err?.message || "Failed to activate agency.");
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
        `Agency "${deactivateTarget.agency_name}" deactivated successfully.`
      );
      setDeactivateTarget(null);
    } catch (err: any) {
      toast.error(err?.message || "Failed to deactivate agency.");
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
      `agencies-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Company",
        "Agency Name",
        "Agency Code",
        "Helpline Number",
        "Email",
        "Branch Name",
        "Branch Manager",
        "Branch Manager Number",
        "Sales Manager",
        "Sales Manager Number",
        "Company %",
        "License No.",
        "License Valid From",
        "License Valid Till",
        "IMF Code",
        "Address Line 1",
        "Address Line 2",
        "City",
        "State",
        "Pincode",
        "Country",
        "Status",
        "Created At",
      ],
      rowsData.map((r) => [
        r.company_name,
        r.agency_name,
        r.agency_code,
        r.helpline_number ? `+91 ${r.helpline_number}` : "",
        r.email,
        r.branch_name,
        r.branch_manager_name,
        r.branch_manager_number,
        r.sales_manager_name,
        r.sales_manager_number,
        r.company_percentage,
        r.license_no,
        r.license_valid_from,
        r.license_valid_till,
        r.imf_code,
        r.address_line1,
        r.address_line2,
        r.city,
        r.state,
        r.pincode,
        r.country,
        r.status,
        formatDate(r.created_at, "short"),
      ]),
      "Exported agencies to Excel CSV."
    );
  };

  const handleExportPdf = () => {
    openPrintReportWindow({
      title: "Agency Directory - Prime Wealth Care",
      heading: "Prime Wealth Care — Registered Agencies",
      subtitle: `Generated on ${new Date().toLocaleString()} | Displayed: ${rowsData.length} agencies`,
      headers: [
        "#",
        "Company",
        "Agency Name & Code",
        "Branch & License",
        "Helpline & Email",
        "Location",
        "Status",
      ],
      bodyRowsHtml: rowsData
        .map(
          (row, idx) => `
          <tr>
            <td>${pagination.pageIndex * pagination.pageSize + idx + 1}</td>
            <td>${row.company_name || "—"}</td>
            <td><strong>${row.agency_name}</strong><br/><small>${row.agency_code} • ${row.company_percentage || "0"}%</small></td>
            <td>${row.branch_name || "—"}<br/><small>Lic: ${row.license_no || "—"}</small></td>
            <td>${row.helpline_number ? `+91 ${row.helpline_number}` : "—"}<br/><small>${row.email || ""}</small></td>
            <td>${[row.city, row.state, row.pincode].filter(Boolean).join(", ")}</td>
            <td>${row.status}</td>
          </tr>`
        )
        .join(""),
      hasRows: rowsData.length > 0,
    });
  };

  const columns = useMemo(
    () =>
      getAgencyColumns({
        pageIndex: pagination.pageIndex,
        pageSize: pagination.pageSize,
        pendingStatusId,
        onStatusToggle: (a, s) => void handleStatusToggle(a, s),
        onPreview: setPreviewTarget,
        onEdit: handleEditAgency,
        onPrefetch: handlePrefetchAgency,
      }),
    [
      pagination.pageIndex,
      pagination.pageSize,
      pendingStatusId,
      handleStatusToggle,
      handleEditAgency,
      handlePrefetchAgency,
    ]
  );

  const table = useTable({
    features,
    data: rowsData,
    columns,
    manualPagination: true,
    manualSorting: true,
    pageCount,
    rowCount: totalItems,
    state: { pagination, sorting, columnVisibility },
    onPaginationChange: setPagination,
    onSortingChange: (updater) => {
      setSorting(updater);
      setPagination((prev) =>
        prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }
      );
    },
    onColumnVisibilityChange: setColumnVisibility,
  });

  const hasFilters =
    Boolean(debouncedSearch) || statusFilter !== "ACTIVE" || sorting.length > 0;

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title="Agency Dashboard"
        description="Manage registered agencies and their operational details"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Master Entry" },
          { label: "Agency" },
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
              onClick={() => router.push("/admin/master/agency/create")}
              className="ml-auto sm:ml-0 h-8 px-2.5 text-[11.5px] sm:h-9 sm:px-3 sm:text-xs gap-1 sm:gap-1.5 font-semibold tracking-wide whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span className="sm:hidden">Add Agency</span>
              <span className="hidden sm:inline">ADD AGENCY</span>
            </Button>
          </div>
        }
      />

      <div className="p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4">
          <SummaryMetricCard
            label="Total Agencies"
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
                placeholder="Search agency name, code, company, or city..."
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
                      aria-label="Clear agency search"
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
                    setStatusFilter(val as "ALL" | AgencyStatus);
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
                  columns={AGENCY_COLUMN_DEFS}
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
          isLoading={agenciesQuery.isLoading}
          isFetching={agenciesQuery.isFetching}
          isError={agenciesQuery.isError}
          errorMessage={(agenciesQuery.error as Error)?.message}
          onRetry={() => void agenciesQuery.refetch()}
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
          renderMobileCard={(row: AgencyItem) => (
            <MobileRecordCard
              onClick={() => setPreviewTarget(row)}
              className="hover:shadow-sm"
              headerLeft={
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--teal)] to-[var(--teal-dark)] text-white shadow-2xs">
                    <Building2 className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                      {row.agency_name || "—"}
                    </p>
                    <p className="text-[11px] font-medium text-[var(--text-secondary)] truncate">
                      {row.company_name || "No company linked"}
                    </p>
                    <p className="flex items-center gap-1 text-[11px] text-[var(--text-muted)] truncate">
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
                  {row.agency_code || "—"}
                </TagBadge>
              }
              title={
                <div
                  className="flex flex-wrap items-center gap-1.5 pt-0.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  {row.company_percentage && (
                    <TagBadge tone="blue">
                      Share: {row.company_percentage}%
                    </TagBadge>
                  )}
                  {row.helpline_number && (
                    <a
                      href={`tel:+91${row.helpline_number}`}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--background)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--teal)] hover:text-[var(--teal-dark)]"
                    >
                      <Phone className="h-3 w-3 text-[var(--teal)]" />
                      +91 {row.helpline_number}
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
                { label: "Branch", value: row.branch_name || "—" },
                {
                  label: "Branch Manager",
                  value: row.branch_manager_name || "—",
                },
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
                  onEdit={() => handleEditAgency(row)}
                />
              }
            />
          )}
          errorTitle="Unable to load agencies"
          emptyTitle="No agencies found"
          emptyDescription="Adjust your search or register a new agency."
        />
      </div>

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        onOpenChange={(open) => {
          if (!open && !deactivateMutation.isPending) setDeactivateTarget(null);
        }}
        title="Deactivate Agency"
        description={
          deactivateTarget
            ? `Are you sure you want to de-activate "${deactivateTarget.agency_name}" (${deactivateTarget.agency_code})?`
            : "Are you sure you want to de-activate this agency?"
        }
        confirmText="Yes, Deactivate"
        cancelText="No, Cancel"
        variant="danger"
        isLoading={deactivateMutation.isPending}
        onConfirm={handleConfirmDeactivate}
      />

      <AgencyDetailModal
        agency={previewTarget}
        onClose={() => setPreviewTarget(null)}
        onEdit={handleEditAgency}
      />
    </div>
  );
}
