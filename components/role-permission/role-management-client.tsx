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
import { RoleFormDrawer } from "@/components/role-permission/role-form-drawer";
import {
  FALLBACK_ROLES,
  getModuleLabel,
  loadStoredPermissions,
  loadStoredRoles,
  mergeApiRolesWithStored,
  saveStoredRoles,
  syncRoleModulesToPermissionStore,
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
  Settings2,
  Shield,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

export function RoleManagementClient() {
  const router = useRouter();
  const rolesApiQuery = useLeaderRolesQuery();

  const [roles, setRoles] = useState<RoleRecord[]>(FALLBACK_ROLES);
  const [permissionsList, setPermissionsList] = useState<PermissionItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | LeaderEntityStatus>(
    "ACTIVE"
  );
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([]);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleRecord | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<RoleRecord | null>(
    null
  );

  // Hydrate initial roles & permissions from storage on mount
  useEffect(() => {
    const stored = loadStoredRoles();
    setRoles(stored);
    setPermissionsList(loadStoredPermissions());
    setHydrated(true);
  }, []);

  // Merge API roles once loaded without overwriting local customizations
  useEffect(() => {
    if (!hydrated || !rolesApiQuery.data) return;
    setRoles((prev) => mergeApiRolesWithStored(rolesApiQuery.data, prev));
  }, [hydrated, rolesApiQuery.data]);

  const overrideCountsByRole = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const perm of permissionsList) {
      if (Array.isArray(perm.employees) && perm.employees.length > 0) {
        counts[perm.role_uuid] = (counts[perm.role_uuid] || 0) + 1;
      }
    }
    return counts;
  }, [permissionsList]);

  const filteredRoles = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    return roles.filter((r) => {
      if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.role_name.toLowerCase().includes(q) ||
        r.role_code.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
      );
    });
  }, [roles, statusFilter, searchInput]);

  const activeCount = useMemo(
    () => roles.filter((r) => r.status === "ACTIVE").length,
    [roles]
  );
  const deactiveCount = useMemo(
    () => roles.filter((r) => r.status !== "ACTIVE").length,
    [roles]
  );

  const handleSaveRole = (saved: RoleRecord, isEdit: boolean) => {
    const nextRoles = isEdit
      ? roles.map((r) => (r.uuid === saved.uuid ? saved : r))
      : [saved, ...roles];

    setRoles(nextRoles);
    saveStoredRoles(nextRoles);
    const updatedPerms = syncRoleModulesToPermissionStore(
      saved,
      saved.permissions
    );
    setPermissionsList(updatedPerms);
    toast.success(
      isEdit
        ? `Role "${saved.role_name}" updated.`
        : `Role "${saved.role_name}" created.`
    );
  };

  const applyStatusChange = (target: RoleRecord, nextStatus: LeaderEntityStatus) => {
    const nextRoles = roles.map((r) =>
      r.uuid === target.uuid ? { ...r, status: nextStatus } : r
    );
    setRoles(nextRoles);
    saveStoredRoles(nextRoles);
    toast.success(
      `Role "${target.role_name}" ${nextStatus === "ACTIVE" ? "activated" : "deactivated"}.`
    );
  };

  const handleStatusToggle = (role: RoleRecord, nextStatus: LeaderEntityStatus) => {
    if (nextStatus === role.status) return;
    if (nextStatus === "DEACTIVE") {
      setDeactivateTarget(role);
      return;
    }
    applyStatusChange(role, "ACTIVE");
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setStatusFilter("ACTIVE");
    setSorting([]);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  const handleExportExcel = () => {
    downloadCsvFile(
      `roles-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Sr. No.", "Role Name", "Role Code", "Description", "Modules", "Created At", "Status"],
      filteredRoles.map((r, idx) => [
        String(idx + 1),
        r.role_name,
        r.role_code,
        r.description,
        r.permissions.map(getModuleLabel).join(", "),
        r.created_at,
        r.status,
      ]),
      "Exported roles to Excel CSV."
    );
  };

  const handleExportPdf = () => {
    openPrintReportWindow({
      title: "Role Management Report",
      heading: "Prime Wealth Care — Role Management Report",
      subtitle: `Generated on ${new Date().toLocaleString()} | Total: ${filteredRoles.length} roles`,
      headers: ["#", "Role Name", "Role Code", "Modules", "Created", "Status"],
      bodyRowsHtml: filteredRoles
        .map(
          (r, idx) => `
          <tr>
            <td>${idx + 1}</td>
            <td><strong>${r.role_name}</strong></td>
            <td>${r.role_code}</td>
            <td>${r.permissions.map(getModuleLabel).join(", ") || "—"}</td>
            <td>${r.created_at}</td>
            <td>${r.status}</td>
          </tr>`
        )
        .join(""),
      hasRows: filteredRoles.length > 0,
    });
  };

  const columns = useMemo<ColumnDef<DataTableFeatures, RoleRecord, any>[]>(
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
        header: "Role Name",
        cell: ({ row }) => (
          <div className="flex items-center gap-2 text-left min-w-[130px] xl:min-w-[155px]">
            <span className="flex h-7 w-7 xl:h-8 xl:w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--teal)]/30 bg-[var(--section-teal)] text-[var(--teal-dark)]">
              <Shield className="h-3.5 w-3.5 xl:h-4 xl:w-4" />
            </span>
            <span className="font-semibold text-[var(--text-primary)] truncate">
              {row.original.role_name}
            </span>
          </div>
        ),
      },
      {
        id: "role_code",
        accessorKey: "role_code",
        header: "Role Code",
        cell: ({ row }) => (
          <TagBadge tone="teal" mono>
            {row.original.role_code}
          </TagBadge>
        ),
      },
      {
        id: "description",
        accessorKey: "description",
        header: "Description",
        cell: ({ row }) => (
          <span className="text-xs text-[var(--text-secondary)] line-clamp-2 max-w-[150px] xl:max-w-[210px] block mx-auto">
            {row.original.description || "—"}
          </span>
        ),
      },
      {
        id: "permissions",
        header: "Modules",
        cell: ({ row }) => {
          const mods = row.original.permissions || [];
          if (mods.length === 0) {
            return (
              <span className="text-xs text-[var(--text-muted)]">
                None assigned
              </span>
            );
          }
          const visible = mods.slice(0, 2);
          const extra = mods.length - visible.length;
          return (
            <div className="flex flex-wrap items-center justify-center gap-1">
              {visible.map((k) => (
                <TagBadge key={k} tone="neutral">
                  {getModuleLabel(k)}
                </TagBadge>
              ))}
              {extra > 0 && <TagBadge tone="blue">+{extra}</TagBadge>}
            </div>
          );
        },
      },
      {
        id: "access_config",
        header: "Access Config",
        cell: ({ row }) => {
          const overrideCount = overrideCountsByRole[row.original.uuid] || 0;
          return (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                router.push(
                  `/admin/permission/create?role=${encodeURIComponent(
                    row.original.uuid
                  )}`
                );
              }}
              className="h-8 gap-1.5 px-2.5 text-xs border-[var(--teal)]/40 text-[var(--teal-dark)] hover:bg-[var(--section-teal)]"
            >
              <Settings2 className="h-3.5 w-3.5" />
              Configure
              {overrideCount > 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--teal-dark)] px-1 text-[10px] font-bold text-white">
                  {overrideCount}
                </span>
              )}
            </Button>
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
            onEdit={() => {
              setEditingRole(row.original);
              setDrawerOpen(true);
            }}
          />
        ),
      },
    ],
    [pagination.pageIndex, pagination.pageSize, overrideCountsByRole, router]
  );

  const pageCount = Math.max(
    1,
    Math.ceil(filteredRoles.length / Math.max(1, pagination.pageSize))
  );

  const paginatedRows = useMemo(() => {
    const start = pagination.pageIndex * pagination.pageSize;
    return filteredRoles.slice(start, start + pagination.pageSize);
  }, [filteredRoles, pagination.pageIndex, pagination.pageSize]);

  const table = useTable({
    features,
    data: paginatedRows,
    columns,
    manualPagination: true,
    pageCount,
    rowCount: filteredRoles.length,
    state: { pagination, sorting },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
  });

  const hasFilters = Boolean(searchInput.trim()) || statusFilter !== "ACTIVE";

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title="Role Management"
        description="Configure system & custom roles, default module access, and jump to granular permission overrides."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Role & Permission" },
          { label: "Role" },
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
              onClick={() => {
                setEditingRole(null);
                setDrawerOpen(true);
              }}
              className="ml-auto sm:ml-0 h-8 px-2.5 text-[11.5px] sm:h-9 sm:px-3 sm:text-xs gap-1 sm:gap-1.5 font-semibold tracking-wide whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span>Add Role</span>
            </Button>
          </div>
        }
      />

      <div className="p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4">
          <SummaryMetricCard
            label="Total Roles"
            value={roles.length}
            icon={KeyRound}
            className="col-span-2 sm:col-span-1"
          />
          <SummaryMetricCard
            label="Active Roles"
            value={activeCount}
            icon={CheckCircle2}
            tone="success"
          />
          <SummaryMetricCard
            label="Inactive Roles"
            value={deactiveCount}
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
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setPagination((prev) =>
                    prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }
                  );
                }}
                placeholder="Search role name, code, or description..."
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

            <div className="w-full md:w-auto flex items-center gap-2">
              <div className="flex-1 min-w-0 md:flex-none md:w-40">
                <Select
                  value={statusFilter}
                  onValueChange={(val) => {
                    setStatusFilter(val as "ALL" | LeaderEntityStatus);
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

              {hasFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFilters}
                  className="h-8 sm:h-9 px-2.5 text-xs gap-1.5 text-[var(--error)] hover:bg-[var(--error)]/10 hover:text-[var(--error)] shrink-0"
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
          errorTitle="Unable to load roles"
          onRetry={() => void rolesApiQuery.refetch()}
          pageIndex={pagination.pageIndex}
          pageSize={pagination.pageSize}
          pageCount={pageCount}
          totalItems={filteredRoles.length}
          onPageChange={(newIdx) =>
            setPagination((prev) => ({ ...prev, pageIndex: newIdx }))
          }
          onPageSizeChange={(newSize) =>
            setPagination({ pageIndex: 0, pageSize: newSize })
          }
          renderMobileCard={(row: RoleRecord) => {
            const overrideCount = overrideCountsByRole[row.uuid] || 0;
            return (
              <MobileRecordCard
                headerLeft={
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--teal)]/30 bg-[var(--section-teal)] text-[var(--teal-dark)]">
                      <Shield className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                        {row.role_name}
                      </p>
                      <p className="text-[11px] font-mono text-[var(--teal-dark)]">
                        {row.role_code}
                      </p>
                    </div>
                  </div>
                }
                headerRight={
                  <TagBadge tone="teal">
                    {row.permissions.length} Modules
                  </TagBadge>
                }
                title={
                  <p className="text-xs text-[var(--text-secondary)]">
                    {row.description || "No description"}
                  </p>
                }
                metrics={[
                  {
                    label: "Created",
                    value: row.created_at || "—",
                  },
                  {
                    label: "Overrides",
                    value: `${overrideCount} Person-Wise`,
                  },
                ]}
                footerLeft={
                  <StatusToggleCell
                    status={row.status}
                    onToggle={(next) => handleStatusToggle(row, next)}
                  />
                }
                footerRight={
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        router.push(
                          `/admin/permission/create?role=${encodeURIComponent(row.uuid)}`
                        )
                      }
                      className="h-8 gap-1 text-xs"
                    >
                      <Settings2 className="h-3.5 w-3.5" />
                      Configure
                    </Button>
                    <TableActionButtons
                      onEdit={() => {
                        setEditingRole(row);
                        setDrawerOpen(true);
                      }}
                    />
                  </div>
                }
              />
            );
          }}
          emptyTitle="No roles found"
          emptyDescription="Adjust filters or create a custom role."
        />
      </div>

      <RoleFormDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        editingRole={editingRole}
        existingRoles={roles}
        onSave={handleSaveRole}
      />

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        onOpenChange={(open) => {
          if (!open) setDeactivateTarget(null);
        }}
        title="Deactivate Role"
        description={
          deactivateTarget
            ? `Are you sure you want to deactivate "${deactivateTarget.role_name}" (${deactivateTarget.role_code})?`
            : "Are you sure you want to deactivate this role?"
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
