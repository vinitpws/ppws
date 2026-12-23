"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useTable, type SortingState } from "@tanstack/react-table";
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
  BranchPills,
  ProfileAvatar,
} from "@/components/leader/shared/leader-ui-primitives";
import { downloadManagerProfilePdf } from "@/components/leader/shared/leader-dossier-pdf";
import {
  MANAGER_COLUMN_DEFS,
  MANAGER_INITIAL_VISIBILITY,
  getManagerColumns,
} from "@/components/leader/managers/manager-columns";
import {
  EmployeeFilterDrawer,
  type EmployeeFilterValues,
} from "@/components/employee/employee-filter-drawer";
import { usePersistedPagination } from "@/hooks/use-persisted-pagination";
import {
  getEmployeeDetailsApi,
  useEmployeesListQuery,
  useLeaderBranchesDropdownQuery,
  useLeaderRolesQuery,
  useManagerStatusUpdateMutation,
} from "@/queries/leader/leader.queries";
import { QUERY_KEYS } from "@/queries/query-keys";
import { downloadCsvFile, openPrintReportWindow } from "@/lib/utils/export";
import type { LeaderEntityStatus, ManagerItem } from "@/types/leader";
import {
  CheckCircle2,
  FileSpreadsheet,
  Filter,
  Mail,
  Phone,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

const DEFAULT_FILTERS: EmployeeFilterValues = {
  status: "ACTIVE",
  branch: "ALL",
  department: "ALL",
  role: "ALL",
};

export function EmployeeDashboardClient() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filters, setFilters] = useState<EmployeeFilterValues>(DEFAULT_FILTERS);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const { pagination, setPagination, isPaginationReady } =
    usePersistedPagination("employee_mgmt", 10);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<
    Record<string, boolean>
  >(MANAGER_INITIAL_VISIBILITY);

  const [deactivateTarget, setDeactivateTarget] = useState<ManagerItem | null>(
    null
  );
  const [pendingStatusId, setPendingStatusId] = useState<string | null>(null);
  const [pendingDownloadId, setPendingDownloadId] = useState<string | null>(
    null
  );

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

  const employeesQuery = useEmployeesListQuery(
    {
      page: pagination.pageIndex + 1,
      per_page: pagination.pageSize,
      search: debouncedSearch,
      status: filters.status,
      branch: filters.branch !== "ALL" ? filters.branch : undefined,
      department: filters.department !== "ALL" ? filters.department : undefined,
      role: filters.role !== "ALL" ? filters.role : undefined,
    },
    isPaginationReady
  );

  const branchesQuery = useLeaderBranchesDropdownQuery();
  const rolesQuery = useLeaderRolesQuery();
  const statusUpdateMutation = useManagerStatusUpdateMutation();

  const rawEmployees = employeesQuery.data?.items ?? [];

  const branchOptions = useMemo(
    () =>
      (branchesQuery.data ?? []).map((b) => ({
        label: b.label,
        value: b.value,
      })),
    [branchesQuery.data]
  );

  const roleOptions = useMemo(
    () =>
      (rolesQuery.data ?? []).map((r) => ({
        label: r.name,
        value: r.value,
      })),
    [rolesQuery.data]
  );

  const departmentOptions = useMemo(() => {
    const unique = new Set<string>();
    for (const emp of rawEmployees) {
      const dept = (emp.department || "").trim().toUpperCase();
      if (dept) unique.add(dept);
    }
    return Array.from(unique)
      .sort()
      .map((dept) => ({ label: dept, value: dept }));
  }, [rawEmployees]);

  // Client-side filtering fallback matching branch, department, and status
  const filteredEmployees = useMemo(() => {
    return rawEmployees.filter((emp) => {
      if (filters.status !== "ALL" && emp.status !== filters.status) {
        return false;
      }
      if (filters.department !== "ALL") {
        const deptUpper = (emp.department || "").trim().toUpperCase();
        if (deptUpper !== filters.department.toUpperCase()) {
          return false;
        }
      }
      if (filters.branch !== "ALL") {
        const target = filters.branch.toLowerCase();
        const matchesId = emp.branches.some((b) => b.toLowerCase() === target);
        const matchesName = emp.branch_names.some(
          (b) => b.toLowerCase() === target
        );
        if (!matchesId && !matchesName) {
          return false;
        }
      }
      return true;
    });
  }, [rawEmployees, filters]);

  const totalItems = employeesQuery.data?.total ?? filteredEmployees.length;
  const pageCount = employeesQuery.data?.totalPages ?? 1;

  const activeOnPage = useMemo(
    () => filteredEmployees.filter((r) => r.status === "ACTIVE").length,
    [filteredEmployees]
  );
  const deactiveOnPage = useMemo(
    () => filteredEmployees.filter((r) => r.status !== "ACTIVE").length,
    [filteredEmployees]
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.status !== "ACTIVE") count += 1;
    if (filters.branch !== "ALL") count += 1;
    if (filters.department !== "ALL") count += 1;
    if (filters.role !== "ALL") count += 1;
    return count;
  }, [filters]);

  const handlePrefetch = useCallback(
    (uuid: string) => {
      if (!uuid) return;
      void queryClient.prefetchQuery({
        queryKey: QUERY_KEYS.EMPLOYEE.DETAIL(uuid),
        queryFn: () => getEmployeeDetailsApi(uuid),
        staleTime: 60 * 1000,
      });
    },
    [queryClient]
  );

  const handleView = useCallback(
    (item: ManagerItem) => {
      handlePrefetch(item.uuid);
      router.push(`/employee/${item.uuid}`);
    },
    [handlePrefetch, router]
  );

  const handleEdit = useCallback(
    (item: ManagerItem) => {
      handlePrefetch(item.uuid);
      if (item.step < 4) {
        router.push(`/employee/create/${item.uuid}`);
      } else {
        router.push(`/employee/update/${item.uuid}`);
      }
    },
    [handlePrefetch, router]
  );

  const handleStatusToggle = useCallback(
    async (item: ManagerItem, nextStatus: LeaderEntityStatus) => {
      if (nextStatus === item.status) return;
      if (nextStatus === "DEACTIVE") {
        setDeactivateTarget(item);
        return;
      }
      try {
        setPendingStatusId(item.uuid);
        await statusUpdateMutation.mutateAsync({
          id: item.uuid,
          status: "ACTIVE",
        });
        toast.success(`Employee "${item.full_name}" activated.`);
      } catch (err: any) {
        toast.error(err?.message || "Failed to activate employee.");
      } finally {
        setPendingStatusId(null);
      }
    },
    [statusUpdateMutation]
  );

  const handleConfirmDeactivate = async () => {
    if (!deactivateTarget) return;
    try {
      setPendingStatusId(deactivateTarget.uuid);
      await statusUpdateMutation.mutateAsync({
        id: deactivateTarget.uuid,
        status: "DEACTIVE",
      });
      toast.success(`Employee "${deactivateTarget.full_name}" deactivated.`);
      setDeactivateTarget(null);
    } catch (err: any) {
      toast.error(err?.message || "Failed to deactivate employee.");
    } finally {
      setPendingStatusId(null);
    }
  };

  const handleResetAllFilters = useCallback(() => {
    setSearchInput("");
    setDebouncedSearch("");
    setFilters(DEFAULT_FILTERS);
    setSorting([]);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  }, [setPagination]);

  const handleExportExcel = () => {
    downloadCsvFile(
      `employees-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Name",
        "Emp Code",
        "Department",
        "Branches",
        "Office Mobile",
        "Office Email",
        "Joining Date",
        "Address",
        "City",
        "State",
        "Pincode",
        "Bank Name",
        "Account Number",
        "IFSC Code",
        "Status",
      ],
      filteredEmployees.map((r) => [
        r.full_name,
        r.emp_code,
        r.department,
        r.branch_names.join(", "),
        r.office_mobile ? `+91 ${r.office_mobile}` : "",
        r.office_email,
        r.joining_date,
        r.address,
        r.city_name || r.city,
        r.state_name || r.state,
        r.pincode,
        r.bank_name,
        r.account_number,
        r.ifsc_code,
        r.status,
      ]),
      "Exported employees to Excel CSV."
    );
  };

  const handleExportPdf = () => {
    openPrintReportWindow({
      title: "Employee Management Report",
      heading: "Prime Wealth Care — Employee Management Report",
      subtitle: `Generated on ${new Date().toLocaleString()} | Displayed: ${filteredEmployees.length} records`,
      headers: [
        "#",
        "Employee",
        "Emp Code",
        "Department",
        "Contact",
        "Branches",
        "Status",
      ],
      bodyRowsHtml: filteredEmployees
        .map(
          (row, idx) => `
          <tr>
            <td>${pagination.pageIndex * pagination.pageSize + idx + 1}</td>
            <td><strong>${row.full_name}</strong></td>
            <td>${row.emp_code || "—"}</td>
            <td>${row.department || "—"}</td>
            <td>${row.office_mobile ? `+91 ${row.office_mobile}` : "—"}<br/><small>${row.office_email || ""}</small></td>
            <td>${row.branch_names.join(", ") || "—"}</td>
            <td>${row.status}</td>
          </tr>`
        )
        .join(""),
      hasRows: filteredEmployees.length > 0,
    });
  };

  const handleDownloadRowPdf = useCallback(
    async (item: ManagerItem) => {
      if (!item.uuid) return;
      try {
        setPendingDownloadId(item.uuid);
        const fullDetail = await queryClient.fetchQuery({
          queryKey: QUERY_KEYS.EMPLOYEE.DETAIL(item.uuid),
          queryFn: () => getEmployeeDetailsApi(item.uuid),
          staleTime: 60 * 1000,
        });
        downloadManagerProfilePdf(fullDetail, "Employee");
      } catch {
        downloadManagerProfilePdf(item, "Employee");
      } finally {
        setPendingDownloadId(null);
      }
    },
    [queryClient]
  );

  const columns = useMemo(
    () =>
      getManagerColumns({
        pageIndex: pagination.pageIndex,
        pageSize: pagination.pageSize,
        entityLabel: "Employee",
        pendingStatusId,
        pendingDownloadId,
        onStatusToggle: (r, s) => void handleStatusToggle(r, s),
        onView: handleView,
        onEdit: handleEdit,
        onDownloadPdf: (r) => void handleDownloadRowPdf(r),
        onPrefetch: handlePrefetch,
      }),
    [
      pagination.pageIndex,
      pagination.pageSize,
      pendingStatusId,
      pendingDownloadId,
      handleStatusToggle,
      handleView,
      handleEdit,
      handleDownloadRowPdf,
      handlePrefetch,
    ]
  );

  const table = useTable({
    features,
    data: filteredEmployees,
    columns,
    manualPagination: true,
    pageCount,
    rowCount: totalItems,
    state: { pagination, sorting, columnVisibility },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
  });

  const hasFilters = Boolean(debouncedSearch) || activeFilterCount > 0;

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title="Employee Management"
        description="Manage employees, branch & department assignments, onboarding steps, and compliance KYC."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Employee Mgmt." },
          { label: "Employee" },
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
              onClick={() => router.push("/employee/create")}
              className="ml-auto sm:ml-0 h-8 px-2.5 text-[11.5px] sm:h-9 sm:px-3 sm:text-xs gap-1 sm:gap-1.5 font-semibold tracking-wide whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span className="sm:hidden">Add</span>
              <span className="hidden sm:inline">ADD Employee</span>
            </Button>
          </div>
        }
      />

      <div className="p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4">
          <SummaryMetricCard
            label="Total Employees"
            value={totalItems}
            icon={Users}
            className="col-span-2 sm:col-span-1"
          />
          <SummaryMetricCard
            label="Active (Current Page)"
            value={activeOnPage}
            icon={CheckCircle2}
            tone="success"
          />
          <SummaryMetricCard
            label="Inactive (Current Page)"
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
                placeholder="Search employee name, emp code, mobile, or email..."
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
                  value={filters.status}
                  onValueChange={(val) => {
                    setFilters((prev) => ({
                      ...prev,
                      status: val as "ALL" | LeaderEntityStatus,
                    }));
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

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setFilterDrawerOpen(true)}
                className="h-8 sm:h-9 gap-1.5 px-2.5 sm:px-3 text-xs shrink-0 whitespace-nowrap"
              >
                <Filter className="h-3.5 w-3.5 text-[var(--teal-dark)]" />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--teal-dark)] px-1 text-[10px] font-bold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </Button>

              <div className="hidden md:block shrink-0">
                <ColumnVisibilityPopover
                  columns={MANAGER_COLUMN_DEFS.map((c) =>
                    c.id === "department" ? { ...c, label: "Department" } : c
                  )}
                  getColumn={(id) => table.getColumn(id)}
                />
              </div>

              {hasFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetAllFilters}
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
          isLoading={employeesQuery.isLoading}
          isFetching={employeesQuery.isFetching}
          isError={employeesQuery.isError}
          errorMessage={(employeesQuery.error as Error)?.message}
          onRetry={() => void employeesQuery.refetch()}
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
          onRowClick={handleView}
          renderMobileCard={(row: ManagerItem) => (
            <MobileRecordCard
              onClick={() => handleView(row)}
              headerLeft={
                <div className="flex items-center gap-2.5 min-w-0">
                  <ProfileAvatar
                    src={row.profile_photo_url}
                    name={
                      !row.full_name || row.full_name === "—"
                        ? "EM"
                        : row.full_name
                    }
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                      {row.full_name}
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)] truncate">
                      {row.department || "Employee"}
                    </p>
                  </div>
                </div>
              }
              headerRight={
                <TagBadge tone="teal" mono>
                  {row.emp_code || "—"}
                </TagBadge>
              }
              title={
                <div
                  className="flex flex-wrap items-center gap-1.5 pt-0.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  {row.office_mobile && (
                    <a
                      href={`tel:+91${row.office_mobile}`}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--background)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)]"
                    >
                      <Phone className="h-3 w-3 text-[var(--teal)]" />
                      +91 {row.office_mobile}
                    </a>
                  )}
                  {row.office_email && (
                    <a
                      href={`mailto:${row.office_email}`}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--background)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]"
                    >
                      <Mail className="h-3 w-3 text-[var(--primary)]" />
                      <span className="truncate max-w-[170px]">
                        {row.office_email}
                      </span>
                    </a>
                  )}
                </div>
              }
              metrics={[
                {
                  label: "Branches",
                  value: (
                    <BranchPills branches={row.branch_names} maxVisible={2} />
                  ),
                },
                {
                  label: "Joining Date",
                  value: row.joining_date || "—",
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
                  previewLabel="View"
                  onPreview={() => handleView(row)}
                  onEdit={() => handleEdit(row)}
                  onDownloadPdf={() => void handleDownloadRowPdf(row)}
                  isDownloadingPdf={pendingDownloadId === row.uuid}
                />
              }
            />
          )}
          errorTitle="Unable to load employees"
          emptyTitle="No employees found"
          emptyDescription="Adjust your filters or add a new employee."
        />
      </div>

      <EmployeeFilterDrawer
        open={filterDrawerOpen}
        onOpenChange={setFilterDrawerOpen}
        filters={filters}
        branchOptions={branchOptions}
        departmentOptions={departmentOptions}
        roleOptions={roleOptions}
        isBranchesLoading={branchesQuery.isLoading}
        isRolesLoading={rolesQuery.isLoading}
        onApply={(next) => {
          setFilters(next);
          setPagination((prev) => ({ ...prev, pageIndex: 0 }));
        }}
        onReset={handleResetAllFilters}
      />

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        onOpenChange={(open) => {
          if (!open && !statusUpdateMutation.isPending)
            setDeactivateTarget(null);
        }}
        title="Deactivate Employee"
        description={
          deactivateTarget
            ? `Are you sure you want to deactivate "${deactivateTarget.full_name}" (${deactivateTarget.emp_code || "Employee"})?`
            : "Are you sure you want to deactivate this employee?"
        }
        confirmText="Yes, Deactivate"
        cancelText="No, Cancel"
        variant="danger"
        isLoading={statusUpdateMutation.isPending}
        onConfirm={handleConfirmDeactivate}
      />
    </div>
  );
}
