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
  BRANCH_COLUMN_DEFS,
  BRANCH_INITIAL_VISIBILITY,
  getBranchColumns,
} from "@/components/master/branch/branch-columns";
import { BranchDetailModal } from "@/components/master/branch/branch-detail-modal";
import {
  GetBranchesByIdApi,
  useActivateBranchMutation,
  useBranchesQuery,
  useDeactivateBranchMutation,
} from "@/queries/master/branch.queries";
import { QUERY_KEYS } from "@/queries/query-keys";
import { downloadCsvFile, openPrintReportWindow } from "@/lib/utils/export";
import type { BranchItem, BranchStatus } from "@/types/branch";
import {
  Building2,
  CheckCircle2,
  ExternalLink,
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

export function BranchDashboardClient() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | BranchStatus>("ACTIVE");
  const { pagination, setPagination, isPaginationReady } =
    usePersistedPagination("master_branch", 10);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<
    Record<string, boolean>
  >(BRANCH_INITIAL_VISIBILITY);

  const [deactivateTarget, setDeactivateTarget] = useState<BranchItem | null>(
    null
  );
  const [previewTarget, setPreviewTarget] = useState<BranchItem | null>(null);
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

  const branchesQuery = useBranchesQuery(
    {
      page: pagination.pageIndex + 1,
      per_page: pagination.pageSize,
      status: statusFilter,
      search: debouncedSearch,
    },
    isPaginationReady
  );

  const deactivateMutation = useDeactivateBranchMutation();
  const activateMutation = useActivateBranchMutation();

  const rowsData = branchesQuery.data?.items ?? [];
  const totalItems = branchesQuery.data?.total ?? 0;
  const pageCount = branchesQuery.data?.totalPages ?? 1;

  const activeOnPage = useMemo(
    () => rowsData.filter((b) => b.status === "ACTIVE").length,
    [rowsData]
  );
  const deactiveOnPage = useMemo(
    () => rowsData.filter((b) => b.status === "DEACTIVE").length,
    [rowsData]
  );

  const handlePrefetchBranch = useCallback(
    (uuid: string) => {
      if (!uuid) return;
      void queryClient.prefetchQuery({
        queryKey: QUERY_KEYS.MASTER.BRANCH_DETAIL(uuid),
        queryFn: () => GetBranchesByIdApi(uuid),
        staleTime: 60 * 1000,
      });
    },
    [queryClient]
  );

  const handleEditBranch = useCallback(
    (branch: BranchItem) => {
      handlePrefetchBranch(branch.uuid);
      router.push(`/admin/master/branch/${branch.uuid}/edit`);
    },
    [handlePrefetchBranch, router]
  );

  const handleStatusToggle = useCallback(
    async (branch: BranchItem, nextStatus: BranchStatus) => {
      if (nextStatus === branch.status) return;
      if (nextStatus === "DEACTIVE") {
        setDeactivateTarget(branch);
        return;
      }
      try {
        setPendingStatusId(branch.uuid);
        await activateMutation.mutateAsync(branch.uuid);
        toast.success(`Branch "${branch.name}" activated successfully.`);
      } catch (err: any) {
        toast.error(err?.message || "Failed to activate branch.");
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
        `Branch "${deactivateTarget.name}" deactivated successfully.`
      );
      setDeactivateTarget(null);
    } catch (err: any) {
      toast.error(err?.message || "Failed to deactivate branch.");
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
      `branches-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Branch Name",
        "Branch Code",
        "Helpline Number",
        "Email ID",
        "City",
        "State",
        "Pincode",
        "Country",
        "Manager Name",
        "Manager Number",
        "Manager Email",
        "Address Line 1",
        "Address Line 2",
        "Area Code",
        "Map Location",
        "Status",
      ],
      rowsData.map((r) => [
        r.name,
        r.branch_code,
        r.helpline_number ? `+91 ${r.helpline_number}` : "",
        r.email,
        r.city,
        r.state,
        r.pincode,
        r.country,
        r.branch_manager_name,
        r.branch_manager_number,
        r.branch_manager_email,
        r.address_line_1,
        r.address_line_2,
        r.area_code || "",
        r.location_link,
        r.status,
      ]),
      "Exported branches to Excel CSV."
    );
  };

  const handleExportPdf = () => {
    openPrintReportWindow({
      title: "Branch Directory - Prime Wealth Care",
      heading: "Prime Wealth Care — Branch Offices Directory",
      subtitle: `Generated on ${new Date().toLocaleString()} | Displayed: ${rowsData.length} branches`,
      headers: [
        "#",
        "Branch & Address",
        "Code",
        "Helpline",
        "Email ID",
        "Location",
        "Branch Manager",
        "Status",
      ],
      bodyRowsHtml: rowsData
        .map(
          (row, idx) => `
          <tr>
            <td>${pagination.pageIndex * pagination.pageSize + idx + 1}</td>
            <td><strong>${row.name}</strong><br/><small>${row.address_line_1} ${row.address_line_2}</small></td>
            <td>${row.branch_code}</td>
            <td>${row.helpline_number ? `+91 ${row.helpline_number}` : "—"}</td>
            <td>${row.email || "—"}</td>
            <td>${[row.city, row.state, row.pincode].filter(Boolean).join(", ")}</td>
            <td>${row.branch_manager_name || "—"}<br/><small>${row.branch_manager_number || ""}</small></td>
            <td>${row.status}</td>
          </tr>`
        )
        .join(""),
      hasRows: rowsData.length > 0,
    });
  };

  const columns = useMemo(
    () =>
      getBranchColumns({
        pageIndex: pagination.pageIndex,
        pageSize: pagination.pageSize,
        pendingStatusId,
        onStatusToggle: (b, s) => void handleStatusToggle(b, s),
        onPreview: setPreviewTarget,
        onEdit: handleEditBranch,
        onPrefetch: handlePrefetchBranch,
      }),
    [
      pagination.pageIndex,
      pagination.pageSize,
      pendingStatusId,
      handleStatusToggle,
      handleEditBranch,
      handlePrefetchBranch,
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
        title="Branch Dashboard"
        description="Manage and monitor all branch offices"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Master Entry" },
          { label: "Branch" },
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
              onClick={() => router.push("/admin/master/branch/create")}
              className="ml-auto sm:ml-0 h-8 px-2.5 text-[11.5px] sm:h-9 sm:px-3 sm:text-xs gap-1 sm:gap-1.5 font-semibold tracking-wide whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span className="sm:hidden">Add Branch</span>
              <span className="hidden sm:inline">ADD BRANCH</span>
            </Button>
          </div>
        }
      />

      <div className="p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4">
          <SummaryMetricCard
            label="Total Branches"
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
                placeholder="Search branch name, code, city, email, or manager..."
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
                      aria-label="Clear branch search"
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
                    setStatusFilter(val as "ALL" | BranchStatus);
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
                  columns={BRANCH_COLUMN_DEFS}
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
          isLoading={branchesQuery.isLoading}
          isFetching={branchesQuery.isFetching}
          isError={branchesQuery.isError}
          errorMessage={(branchesQuery.error as Error)?.message}
          onRetry={() => void branchesQuery.refetch()}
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
          renderMobileCard={(row: BranchItem) => (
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
                      {row.name || "—"}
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
                  {row.branch_code || "—"}
                </TagBadge>
              }
              title={
                <div
                  className="flex flex-wrap items-center gap-1.5 pt-0.5"
                  onClick={(e) => e.stopPropagation()}
                >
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
                  {row.location_link && (
                    <a
                      href={row.location_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--section-teal)] px-2 py-0.5 text-[11px] font-semibold text-[var(--teal-dark)] hover:bg-[var(--teal-light)]"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Map
                    </a>
                  )}
                </div>
              }
              metrics={[
                { label: "Manager", value: row.branch_manager_name || "—" },
                {
                  label: "City / Pincode",
                  value:
                    [row.city, row.pincode].filter(Boolean).join(" • ") || "—",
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
                  onEdit={() => handleEditBranch(row)}
                />
              }
            />
          )}
          errorTitle="Unable to load branch offices"
          emptyTitle="No branches found"
          emptyDescription="Adjust your search or create a new branch office."
        />
      </div>

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        onOpenChange={(open) => {
          if (!open && !deactivateMutation.isPending) setDeactivateTarget(null);
        }}
        title="Deactivate Branch"
        description={
          deactivateTarget
            ? `Are you sure you want to deactivate "${deactivateTarget.name}" (${deactivateTarget.branch_code})?`
            : "Are you sure you want to deactivate this branch?"
        }
        confirmText="Yes, Deactivate"
        cancelText="No, Cancel"
        variant="danger"
        isLoading={deactivateMutation.isPending}
        onConfirm={handleConfirmDeactivate}
      />

      <BranchDetailModal
        branch={previewTarget}
        onClose={() => setPreviewTarget(null)}
        onEdit={handleEditBranch}
      />
    </div>
  );
}
