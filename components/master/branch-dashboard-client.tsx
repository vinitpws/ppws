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
import { Skeleton } from "@/components/ui/skeleton";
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
  FileSpreadsheet,
  Inbox,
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
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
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

  const branchesQuery = useBranchesQuery({
    page: pagination.pageIndex + 1,
    per_page: pagination.pageSize,
    status: statusFilter,
    search: debouncedSearch,
  });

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
        pendingStatusId,
        onStatusToggle: (b, s) => void handleStatusToggle(b, s),
        onPreview: setPreviewTarget,
        onEdit: handleEditBranch,
        onPrefetch: handlePrefetchBranch,
      }),
    [pendingStatusId, handleStatusToggle, handleEditBranch, handlePrefetchBranch]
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
              onClick={() => router.push("/admin/master/branch/create")}
              className="gap-1.5 font-semibold tracking-wide"
            >
              <Plus className="h-4 w-4" />
              ADD BRANCH
            </Button>
          </div>
        }
      />

      <div className="p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <SummaryMetricCard
            label="Total Branches"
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

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="w-40">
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

              <ColumnVisibilityPopover
                columns={BRANCH_COLUMN_DEFS}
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
