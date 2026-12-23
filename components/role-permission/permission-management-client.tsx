"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  useTable,
  type ColumnDef,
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
import { AppSelect, type AppSelectOption } from "@/components/ui/app-select";
import {
  features,
  type DataTableFeatures,
} from "@/components/ui/data-table/data-table-features";
import { ManagementTableCard } from "@/components/ui/data-table/management-table-card";
import { MobileRecordCard } from "@/components/ui/data-table/mobile-record-card";
import {
  StatusToggleCell,
  SummaryMetricCard,
  TableActionButtons,
  TagBadge,
} from "@/components/ui/data-table/table-primitives";
import {
  DEFAULT_PERMISSIONS,
  FALLBACK_ROLES,
  getModuleLabel,
  loadStoredPermissions,
  loadStoredRoles,
  mergeApiRolesWithStored,
  saveStoredPermissions,
  type PermissionItem,
  type RoleRecord,
} from "@/lib/role-permission/role-permission-data";
import { useLeaderRolesQuery } from "@/queries/leader/leader.queries";
import { downloadCsvFile, openPrintReportWindow } from "@/lib/utils/export";
import type { LeaderEntityStatus } from "@/types/leader";
import {
  CheckCircle2,
  FileSpreadsheet,
  KeyRound,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Shield,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

type ScopeFilter = "ALL" | "ROLE_WIDE" | "PERSON_WISE";

export function PermissionManagementClient() {
  const router = useRouter();
  const rolesApiQuery = useLeaderRolesQuery();

  const [permissions, setPermissions] =
    useState<PermissionItem[]>(DEFAULT_PERMISSIONS);
  const [roles, setRoles] = useState<RoleRecord[]>(FALLBACK_ROLES);
  const [hydrated, setHydrated] = useState(false);

  const [searchInput, setSearchInput] = useState("");
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>("ALL");
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | LeaderEntityStatus>(
    "ACTIVE"
  );
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([]);
  const [deactivateTarget, setDeactivateTarget] =
    useState<PermissionItem | null>(null);

  useEffect(() => {
    setPermissions(loadStoredPermissions());
    setRoles(loadStoredRoles());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || !rolesApiQuery.data) return;
    setRoles((prev) => mergeApiRolesWithStored(rolesApiQuery.data, prev));
  }, [hydrated, rolesApiQuery.data]);

  const roleOptions: AppSelectOption[] = useMemo(() => {
    const activeRoles = roles.filter((r) => r.status === "ACTIVE");
    return [
      { label: "All Roles", value: "ALL" },
      ...activeRoles.map((r) => ({
        label: r.role_name,
        value: r.uuid,
      })),
    ];
  }, [roles]);

  const roleWideCount = useMemo(
    () => permissions.filter((p) => p.employees.length === 0).length,
    [permissions]
  );
  const personWiseCount = useMemo(
    () => permissions.filter((p) => p.employees.length > 0).length,
    [permissions]
  );
  const activeCount = useMemo(
    () => permissions.filter((p) => p.status === "ACTIVE").length,
    [permissions]
  );

  const filteredPermissions = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    return permissions.filter((item) => {
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      if (scopeFilter === "ROLE_WIDE" && item.employees.length > 0) return false;
      if (scopeFilter === "PERSON_WISE" && item.employees.length === 0)
        return false;
      if (roleFilter !== "ALL" && item.role_uuid !== roleFilter) return false;
      if (!q) return true;

      const matchesRole = item.role_name.toLowerCase().includes(q);
      const matchesEmp = item.employees.some(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          (e.emp_code || "").toLowerCase().includes(q)
      );
      const matchesMod = Object.keys(item.module_permissions || {}).some((k) =>
        getModuleLabel(k).toLowerCase().includes(q)
      );
      return matchesRole || matchesEmp || matchesMod;
    });
  }, [permissions, statusFilter, scopeFilter, roleFilter, searchInput]);

  const applyStatusChange = (
    item: PermissionItem,
    nextStatus: LeaderEntityStatus
  ) => {
    const nextList = permissions.map((p) =>
      p.uuid === item.uuid ? { ...p, status: nextStatus } : p
    );
    setPermissions(nextList);
    saveStoredPermissions(nextList);
    toast.success(
      `Permission rule for "${item.role_name}" ${
        nextStatus === "ACTIVE" ? "activated" : "deactivated"
      }.`
    );
  };

  const handleStatusToggle = (
    item: PermissionItem,
    nextStatus: LeaderEntityStatus
  ) => {
    if (nextStatus === item.status) return;
    if (nextStatus === "DEACTIVE") {
      setDeactivateTarget(item);
      return;
    }
    applyStatusChange(item, "ACTIVE");
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setScopeFilter("ALL");
    setRoleFilter("ALL");
    setStatusFilter("ACTIVE");
    setSorting([]);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  const getUniqueActions = (item: PermissionItem): string[] => {
    const set = new Set<string>();
    for (const entry of Object.values(item.module_permissions || {})) {
      for (const act of entry?.permissions || []) {
        set.add(act.toUpperCase());
      }
    }
    return Array.from(set);
  };

  const handleExportExcel = () => {
    downloadCsvFile(
      `permissions-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Sr. No.",
        "Role",
        "Scope",
        "Employees",
        "Configured Modules",
        "Access Summary",
        "Created At",
        "Status",
      ],
      filteredPermissions.map((item, idx) => [
        String(idx + 1),
        item.role_name,
        item.employees.length > 0 ? "Person-Wise" : "Role-Wide",
        item.employees.length > 0
          ? item.employees.map((e) => e.name).join(", ")
          : "All Employees in Role",
        Object.entries(item.module_permissions || {})
          .map(([k, v]) => `${getModuleLabel(k)} (${v.type || "All"})`)
          .join(", "),
        getUniqueActions(item).join(", "),
        item.created_at,
        item.status,
      ]),
      "Exported permission rules to Excel CSV."
    );
  };

  const handleExportPdf = () => {
    openPrintReportWindow({
      title: "Permission Management Report",
      heading: "Prime Wealth Care — Permission Management Report",
      subtitle: `Generated on ${new Date().toLocaleString()} | Rules: ${filteredPermissions.length}`,
      headers: ["#", "Role", "Scope", "Employees", "Modules", "Actions", "Status"],
      bodyRowsHtml: filteredPermissions
        .map(
          (item, idx) => `
          <tr>
            <td>${idx + 1}</td>
            <td><strong>${item.role_name}</strong></td>
            <td>${item.employees.length > 0 ? "Person-Wise" : "Role-Wide"}</td>
            <td>${
              item.employees.length > 0
                ? item.employees.map((e) => e.name).join(", ")
                : "All Employees in Role"
            }</td>
            <td>${Object.keys(item.module_permissions || {}).length} Modules</td>
            <td>${getUniqueActions(item).join(", ") || "—"}</td>
            <td>${item.status}</td>
          </tr>`
        )
        .join(""),
      hasRows: filteredPermissions.length > 0,
    });
  };

  const columns = useMemo<ColumnDef<DataTableFeatures, PermissionItem, any>[]>(
    () => [
      {
        id: "sr_no",
        header: "Sr. No.",
        cell: ({ row }) => (
          <span className="inline-block min-w-[32px] text-xs font-medium text-[var(--text-secondary)] tabular-nums">
            {pagination.pageIndex * pagination.pageSize + row.index + 1}
          </span>
        ),
      },
      {
        id: "role_name",
        accessorKey: "role_name",
        header: "Role",
        cell: ({ row }) => (
          <div className="flex items-center gap-2 text-left min-w-[140px]">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--teal)]/30 bg-[var(--section-teal)] text-[var(--teal-dark)]">
              <Shield className="h-4 w-4" />
            </span>
            <span className="font-semibold text-[var(--text-primary)]">
              {row.original.role_name}
            </span>
          </div>
        ),
      },
      {
        id: "scope",
        header: "Scope",
        cell: ({ row }) => {
          const isPerson = row.original.employees.length > 0;
          return isPerson ? (
            <TagBadge tone="success">Person-Wise</TagBadge>
          ) : (
            <TagBadge tone="blue">Role-Wide</TagBadge>
          );
        },
      },
      {
        id: "employees",
        header: "Employees",
        cell: ({ row }) => {
          const emps = row.original.employees || [];
          if (emps.length === 0) {
            return (
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                All Employees in Role
              </span>
            );
          }
          const visible = emps.slice(0, 2);
          const extra = emps.length - visible.length;
          return (
            <div className="flex flex-wrap items-center justify-center gap-1">
              {visible.map((e) => (
                <TagBadge key={e.uuid} tone="teal">
                  {e.name}
                </TagBadge>
              ))}
              {extra > 0 && <TagBadge tone="neutral">+{extra}</TagBadge>}
            </div>
          );
        },
      },
      {
        id: "modules",
        header: "Modules",
        cell: ({ row }) => {
          const entries = Object.entries(row.original.module_permissions || {});
          if (entries.length === 0) {
            return (
              <span className="text-xs text-[var(--text-muted)]">None</span>
            );
          }
          const visible = entries.slice(0, 2);
          const extra = entries.length - visible.length;
          return (
            <div className="flex flex-wrap items-center justify-center gap-1">
              {visible.map(([key, val]) => (
                <TagBadge key={key} tone="neutral">
                  {getModuleLabel(key)} ({val.type || "All"})
                </TagBadge>
              ))}
              {extra > 0 && <TagBadge tone="blue">+{extra}</TagBadge>}
            </div>
          );
        },
      },
      {
        id: "access_summary",
        header: "Access Summary",
        cell: ({ row }) => {
          const actions = getUniqueActions(row.original);
          if (actions.length === 0) {
            return (
              <span className="text-xs text-[var(--text-muted)]">—</span>
            );
          }
          return (
            <div className="flex flex-wrap items-center justify-center gap-1">
              {actions.map((act) => (
                <TagBadge key={act} tone="teal">
                  {act}
                </TagBadge>
              ))}
            </div>
          );
        },
      },
      {
        id: "created_at",
        accessorKey: "created_at",
        header: "Created At",
        cell: ({ row }) => (
          <span className="text-xs text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
            {row.original.created_at || "—"}
          </span>
        ),
      },
      {
        id: "status",
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <StatusToggleCell
            status={row.original.status}
            onToggle={(next) => handleStatusToggle(row.original, next)}
          />
        ),
      },
      {
        id: "actions",
        header: () => <span className="block text-center">Actions</span>,
        cell: ({ row }) => (
          <TableActionButtons
            onEdit={() =>
              router.push(`/admin/permission/${row.original.uuid}/edit`)
            }
          />
        ),
      },
    ],
    [pagination.pageIndex, pagination.pageSize, router]
  );

  const pageCount = Math.max(
    1,
    Math.ceil(filteredPermissions.length / Math.max(1, pagination.pageSize))
  );

  const paginatedRows = useMemo(() => {
    const start = pagination.pageIndex * pagination.pageSize;
    return filteredPermissions.slice(start, start + pagination.pageSize);
  }, [filteredPermissions, pagination.pageIndex, pagination.pageSize]);

  const table = useTable({
    features,
    data: paginatedRows,
    columns,
    manualPagination: true,
    pageCount,
    rowCount: filteredPermissions.length,
    state: { pagination, sorting },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
  });

  const hasFilters =
    Boolean(searchInput.trim()) ||
    scopeFilter !== "ALL" ||
    roleFilter !== "ALL" ||
    statusFilter !== "ACTIVE";

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title="Permission Management"
        description="Manage role-wide access rules and person-wise employee permission overrides."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Role & Permission" },
          { label: "Permission" },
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
              onClick={() => router.push("/admin/permission/create")}
              className="ml-auto sm:ml-0 h-8 px-2.5 text-[11.5px] sm:h-9 sm:px-3 sm:text-xs gap-1 sm:gap-1.5 font-semibold tracking-wide whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span className="sm:hidden">Add</span>
              <span className="hidden sm:inline">Add Permission</span>
            </Button>
          </div>
        }
      />

      <div className="p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
          <SummaryMetricCard
            label="Total Rules"
            value={permissions.length}
            icon={KeyRound}
          />
          <SummaryMetricCard
            label="Role-Wide Access"
            value={roleWideCount}
            icon={Users}
          />
          <SummaryMetricCard
            label="Person-Wise Rules"
            value={personWiseCount}
            icon={UserCheck}
            tone="success"
          />
          <SummaryMetricCard
            label="Active Rules"
            value={activeCount}
            icon={CheckCircle2}
            tone="success"
          />
        </div>

        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
          <CardContent className="p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 sm:gap-3 items-center">
            <div className="sm:col-span-2 lg:col-span-4">
              <Input
                type="text"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setPagination((prev) =>
                    prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }
                  );
                }}
                placeholder="Search role, employee, or module..."
                leftIcon={
                  <Search className="h-4 w-4 text-[var(--text-muted)]" />
                }
                rightIcon={
                  searchInput ? (
                    <button
                      type="button"
                      onClick={() => setSearchInput("")}
                      className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      aria-label="Clear search"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ) : null
                }
              />
            </div>

            <div className="lg:col-span-2">
              <AppSelect
                searchable={false}
                value={scopeFilter}
                onChange={(val) => {
                  setScopeFilter((val as ScopeFilter) || "ALL");
                  setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                }}
                options={[
                  { label: "All Scopes", value: "ALL" },
                  { label: "Role-Wide Only", value: "ROLE_WIDE" },
                  { label: "Person-Wise Only", value: "PERSON_WISE" },
                ]}
              />
            </div>

            <div className="lg:col-span-3">
              <AppSelect
                value={roleFilter}
                onChange={(val) => {
                  setRoleFilter(val || "ALL");
                  setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                }}
                options={roleOptions}
                placeholder="All Roles"
                searchPlaceholder="Search role..."
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex items-center gap-2">
              <div className="flex-1 min-w-0">
                <Select
                  value={statusFilter}
                  onValueChange={(val) => {
                    setStatusFilter(val as "ALL" | LeaderEntityStatus);
                    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                  }}
                >
                  <SelectTrigger size="sm">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Statuses</SelectItem>
                    <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                    <SelectItem value="DEACTIVE">DEACTIVE</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {hasFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFilters}
                  className="h-8 sm:h-9 px-2 text-xs gap-1 text-[var(--error)] hover:bg-[var(--error)]/10 hover:text-[var(--error)] shrink-0"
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
          isLoading={!hydrated}
          isFetching={rolesApiQuery.isFetching}
          isError={false}
          errorTitle="Unable to load permissions"
          onRetry={() => void rolesApiQuery.refetch()}
          pageIndex={pagination.pageIndex}
          pageSize={pagination.pageSize}
          pageCount={pageCount}
          totalItems={filteredPermissions.length}
          onPageChange={(newIdx) =>
            setPagination((prev) => ({ ...prev, pageIndex: newIdx }))
          }
          onPageSizeChange={(newSize) =>
            setPagination({ pageIndex: 0, pageSize: newSize })
          }
          renderMobileCard={(row: PermissionItem) => {
            const isPerson = row.employees.length > 0;
            const modCount = Object.keys(row.module_permissions || {}).length;
            return (
              <MobileRecordCard
                headerLeft={
                  <div className="flex items-center gap-2 min-w-0">
                    <Shield className="h-4 w-4 text-[var(--teal-dark)] shrink-0" />
                    <span className="text-sm font-bold text-[var(--text-primary)] truncate">
                      {row.role_name}
                    </span>
                  </div>
                }
                headerRight={
                  isPerson ? (
                    <TagBadge tone="success">Person-Wise</TagBadge>
                  ) : (
                    <TagBadge tone="blue">Role-Wide</TagBadge>
                  )
                }
                title={
                  <p className="text-xs text-[var(--text-secondary)]">
                    {isPerson
                      ? row.employees.map((e) => e.name).join(", ")
                      : "All Employees in Role"}
                  </p>
                }
                metrics={[
                  { label: "Modules", value: `${modCount} Configured` },
                  {
                    label: "Actions",
                    value: getUniqueActions(row).join(", ") || "—",
                  },
                ]}
                footerLeft={
                  <StatusToggleCell
                    status={row.status}
                    onToggle={(next) => handleStatusToggle(row, next)}
                  />
                }
                footerRight={
                  <TableActionButtons
                    onEdit={() =>
                      router.push(`/admin/permission/${row.uuid}/edit`)
                    }
                  />
                }
              />
            );
          }}
          emptyTitle="No permission rules found"
          emptyDescription="Adjust filters or configure a new permission rule."
        />
      </div>

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        onOpenChange={(open) => {
          if (!open) setDeactivateTarget(null);
        }}
        title="Deactivate Permission Rule"
        description={
          deactivateTarget
            ? `Are you sure you want to deactivate the permission rule for "${deactivateTarget.role_name}"?`
            : "Are you sure you want to deactivate this rule?"
        }
        confirmText="Yes, Deactivate"
        cancelText="No, Cancel"
        variant="danger"
        onConfirm={() => {
          if (deactivateTarget) {
            applyStatusChange(deactivateTarget, "DEACTIVE");
            setDeactivateTarget(null);
          }
        }}
      />
    </div>
  );
}
