"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { AppSelect, type AppSelectOption } from "@/components/ui/app-select";
import { AppMultiSelect } from "@/components/leader/shared/leader-ui-primitives";
import { FormFieldError, FormFieldLabel } from "@/components/ui/form-primitives";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import {
  ACCESS_MODULES,
  FALLBACK_ROLES,
  MODULE_ACCESS_TYPES,
  MODULE_CATEGORIES,
  MODULE_PERMISSION_ACTIONS,
  fetchEmployeesByRole,
  findEmployeePermission,
  findRoleWidePermission,
  getTodayIsoDate,
  loadStoredPermissions,
  loadStoredRoles,
  mergeApiRolesWithStored,
  saveStoredPermissions,
  syncRoleWideToStoredRole,
  type ModuleAccessType,
  type ModulePermissionAction,
  type ModulePermissionsMap,
  type PermissionEmployeeRef,
  type PermissionItem,
  type RoleRecord,
} from "@/lib/role-permission/role-permission-data";
import { useLeaderRolesQuery } from "@/queries/leader/leader.queries";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  CheckCircle2,
  CheckSquare,
  Info,
  Loader2,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  Users,
} from "lucide-react";
import { toast } from "sonner";

type HydrationOrigin =
  | "existing_employee"
  | "inherited_from_role"
  | "existing_role"
  | "new"
  | "edit";

export function PermissionFormClient({ mode }: { mode: "create" | "edit" }) {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();
  const editId = mode === "edit" && typeof params?.id === "string" ? params.id : "";
  const preselectRoleId = searchParams.get("role") || "";

  const rolesApiQuery = useLeaderRolesQuery();

  const [roles, setRoles] = useState<RoleRecord[]>(FALLBACK_ROLES);
  const [storedPermissions, setStoredPermissions] = useState<PermissionItem[]>(
    []
  );
  const [hydrated, setHydrated] = useState(false);

  const [roleUuid, setRoleUuid] = useState("");
  const [selectedEmpIds, setSelectedEmpIds] = useState<string[]>([]);
  const [roleEmployees, setRoleEmployees] = useState<PermissionEmployeeRef[]>(
    []
  );
  const [isLoadingEmployees, setIsLoadingEmployees] = useState(false);
  const [modulePermissions, setModulePermissions] =
    useState<ModulePermissionsMap>({});
  const [hydrationOrigin, setHydrationOrigin] = useState<HydrationOrigin>("new");

  const [activeCategory, setActiveCategory] = useState<string>("ALL");
  const [moduleSearch, setModuleSearch] = useState("");
  const [roleError, setRoleError] = useState("");

  useEffect(() => {
    const initialRoles = loadStoredRoles();
    const initialPerms = loadStoredPermissions();
    setRoles(initialRoles);
    setStoredPermissions(initialPerms);

    if (mode === "edit" && editId) {
      const target = initialPerms.find((p) => p.uuid === editId);
      if (target) {
        setRoleUuid(target.role_uuid);
        setSelectedEmpIds(target.employees.map((e) => e.uuid));
        setRoleEmployees(target.employees);
        setModulePermissions(structuredClone(target.module_permissions || {}));
        setHydrationOrigin("edit");
      }
    } else if (preselectRoleId) {
      setRoleUuid(preselectRoleId);
    }

    setHydrated(true);
  }, [mode, editId, preselectRoleId]);

  useEffect(() => {
    if (!hydrated || !rolesApiQuery.data) return;
    setRoles((prev) => mergeApiRolesWithStored(rolesApiQuery.data, prev));
  }, [hydrated, rolesApiQuery.data]);

  const selectedRole = useMemo(
    () => roles.find((r) => r.uuid === roleUuid) || null,
    [roles, roleUuid]
  );

  // Fetch employees when selected role changes
  useEffect(() => {
    if (!selectedRole) {
      setRoleEmployees([]);
      return;
    }
    let cancelled = false;
    setIsLoadingEmployees(true);
    void fetchEmployeesByRole(selectedRole)
      .then((list) => {
        if (cancelled) return;
        setRoleEmployees((prev) => {
          // Preserve any preloaded employees in edit mode not in fetched list
          const ids = new Set(list.map((e) => e.uuid));
          const merged = [...list];
          for (const existing of prev) {
            if (!ids.has(existing.uuid) && selectedEmpIds.includes(existing.uuid)) {
              merged.push(existing);
            }
          }
          return merged;
        });
      })
      .finally(() => {
        if (!cancelled) setIsLoadingEmployees(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedRole]);

  const applyContextPermissions = useCallback(
    (nextRoleUuid: string, nextEmpIds: string[], allPerms: PermissionItem[]) => {
      if (mode === "edit" || !nextRoleUuid) return;

      if (nextEmpIds.length === 1) {
        const empRule = findEmployeePermission(
          nextRoleUuid,
          nextEmpIds[0],
          allPerms
        );
        if (empRule) {
          setModulePermissions(structuredClone(empRule.module_permissions || {}));
          setHydrationOrigin("existing_employee");
          return;
        }
      }

      const roleWide = findRoleWidePermission(nextRoleUuid, allPerms);
      if (nextEmpIds.length > 0) {
        if (roleWide) {
          setModulePermissions(
            structuredClone(roleWide.module_permissions || {})
          );
          setHydrationOrigin("inherited_from_role");
        } else {
          setModulePermissions({});
          setHydrationOrigin("new");
        }
        return;
      }

      if (roleWide) {
        setModulePermissions(structuredClone(roleWide.module_permissions || {}));
        setHydrationOrigin("existing_role");
      } else {
        setModulePermissions({});
        setHydrationOrigin("new");
      }
    },
    [mode]
  );

  // Sync context when role preselection arrives after hydration
  useEffect(() => {
    if (!hydrated || mode !== "create" || !roleUuid) return;
    applyContextPermissions(roleUuid, selectedEmpIds, storedPermissions);
  }, [hydrated, mode, roleUuid, selectedEmpIds, storedPermissions, applyContextPermissions]);

  const roleOptions: AppSelectOption[] = useMemo(
    () =>
      roles
        .filter((r) => r.status === "ACTIVE" || r.uuid === roleUuid)
        .map((r) => ({
          label: `${r.role_name} (${r.role_code})`,
          value: r.uuid,
        })),
    [roles, roleUuid]
  );

  const employeeMultiOptions = useMemo(
    () =>
      roleEmployees.map((e) => ({
        label: e.emp_code ? `${e.name} (${e.emp_code})` : e.name,
        value: e.uuid,
      })),
    [roleEmployees]
  );

  const isModuleConfigured = useCallback(
    (key: string) => {
      const entry = modulePermissions[key];
      return Boolean(
        entry && (Boolean(entry.type) || entry.permissions.length > 0)
      );
    },
    [modulePermissions]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: ACCESS_MODULES.length,
      CONFIGURED: ACCESS_MODULES.filter((m) => isModuleConfigured(m.key)).length,
    };
    for (const cat of MODULE_CATEGORIES) {
      counts[cat] = ACCESS_MODULES.filter((m) => m.category === cat).length;
    }
    return counts;
  }, [isModuleConfigured]);

  const visibleModules = useMemo(() => {
    const q = moduleSearch.trim().toLowerCase();
    return ACCESS_MODULES.filter((m) => {
      if (activeCategory === "CONFIGURED" && !isModuleConfigured(m.key)) {
        return false;
      }
      if (
        activeCategory !== "ALL" &&
        activeCategory !== "CONFIGURED" &&
        m.category !== activeCategory
      ) {
        return false;
      }
      if (!q) return true;
      return (
        m.label.toLowerCase().includes(q) ||
        m.key.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, moduleSearch, isModuleConfigured]);

  const setModuleType = (key: string, nextType: ModuleAccessType | "") => {
    setModulePermissions((prev) => {
      const cur = prev[key] || { type: "", permissions: [] };
      if (!nextType && cur.permissions.length === 0) {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      }
      return {
        ...prev,
        [key]: { ...cur, type: nextType },
      };
    });
  };

  const toggleModuleAction = (key: string, action: ModulePermissionAction) => {
    setModulePermissions((prev) => {
      const cur = prev[key] || { type: "", permissions: [] };
      const exists = cur.permissions.includes(action);
      const nextActions = exists
        ? cur.permissions.filter((a) => a !== action)
        : [...cur.permissions, action];
      const nextType =
        !exists && !cur.type ? ("All" as ModuleAccessType) : cur.type;

      if (!nextType && nextActions.length === 0) {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      }

      return {
        ...prev,
        [key]: {
          type: nextType,
          permissions: nextActions,
        },
      };
    });
  };

  const toggleAllActionsForModule = (key: string) => {
    setModulePermissions((prev) => {
      const cur = prev[key];
      const hasAll =
        cur && cur.permissions.length === MODULE_PERMISSION_ACTIONS.length;
      if (hasAll) {
        return {
          ...prev,
          [key]: { type: cur?.type || "All", permissions: [] },
        };
      }
      return {
        ...prev,
        [key]: {
          type: cur?.type || "All",
          permissions: [...MODULE_PERMISSION_ACTIONS],
        },
      };
    });
  };

  const grantFullModule = (key: string) => {
    setModulePermissions((prev) => ({
      ...prev,
      [key]: {
        type: "All",
        permissions: [...MODULE_PERMISSION_ACTIONS],
      },
    }));
  };

  const resetModule = (key: string) => {
    setModulePermissions((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const handleSelectAllModules = () => {
    const next: ModulePermissionsMap = {};
    for (const mod of ACCESS_MODULES) {
      next[mod.key] = {
        type: "All",
        permissions: [...MODULE_PERMISSION_ACTIONS],
      };
    }
    setModulePermissions(next);
  };

  const handleClearAllModules = () => {
    setModulePermissions({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleUuid || !selectedRole) {
      setRoleError("Please select a role");
      toast.error("Please select a role");
      return;
    }

    // Clean empty entries and default missing type on action-enabled modules to "All"
    const cleanedMap: ModulePermissionsMap = {};
    for (const [key, entry] of Object.entries(modulePermissions)) {
      if (!entry) continue;
      const hasType = Boolean(entry.type);
      const hasActions = (entry.permissions || []).length > 0;
      if (!hasType && !hasActions) continue;
      cleanedMap[key] = {
        type: entry.type || "All",
        permissions: [...entry.permissions],
      };
    }

    if (Object.keys(cleanedMap).length === 0) {
      toast.error("Please select Type or Permission for at least one module");
      return;
    }

    const selectedEmpRefs: PermissionEmployeeRef[] = roleEmployees.filter((emp) =>
      selectedEmpIds.includes(emp.uuid)
    );

    const now = getTodayIsoDate();
    const list = loadStoredPermissions();
    let updatedList: PermissionItem[];

    if (mode === "edit" && editId) {
      updatedList = list.map((p) =>
        p.uuid === editId
          ? {
              ...p,
              role_uuid: selectedRole.uuid,
              role_name: selectedRole.role_name,
              employees: selectedEmpRefs,
              module_permissions: cleanedMap,
              updated_at: now,
            }
          : p
      );
    } else if (selectedEmpRefs.length === 0) {
      // Role-Wide upsert
      const existingRoleRule = findRoleWidePermission(selectedRole.uuid, list);
      if (existingRoleRule) {
        updatedList = list.map((p) =>
          p.uuid === existingRoleRule.uuid
            ? {
                ...p,
                role_name: selectedRole.role_name,
                module_permissions: cleanedMap,
                updated_at: now,
              }
            : p
        );
      } else {
        updatedList = [
          {
            uuid: `perm-${selectedRole.uuid}-${Date.now()}`,
            role_uuid: selectedRole.uuid,
            role_name: selectedRole.role_name,
            employees: [],
            module_permissions: cleanedMap,
            status: "ACTIVE",
            created_at: now,
            updated_at: now,
          },
          ...list,
        ];
      }
    } else if (selectedEmpRefs.length === 1) {
      // Single Person-Wise upsert
      const existingEmpRule = findEmployeePermission(
        selectedRole.uuid,
        selectedEmpRefs[0].uuid,
        list
      );
      if (existingEmpRule && existingEmpRule.employees.length === 1) {
        updatedList = list.map((p) =>
          p.uuid === existingEmpRule.uuid
            ? {
                ...p,
                role_name: selectedRole.role_name,
                employees: selectedEmpRefs,
                module_permissions: cleanedMap,
                updated_at: now,
              }
            : p
        );
      } else {
        updatedList = [
          {
            uuid: `perm-emp-${Date.now()}`,
            role_uuid: selectedRole.uuid,
            role_name: selectedRole.role_name,
            employees: selectedEmpRefs,
            module_permissions: cleanedMap,
            status: "ACTIVE",
            created_at: now,
            updated_at: now,
          },
          ...list,
        ];
      }
    } else {
      updatedList = [
        {
          uuid: `perm-emp-${Date.now()}`,
          role_uuid: selectedRole.uuid,
          role_name: selectedRole.role_name,
          employees: selectedEmpRefs,
          module_permissions: cleanedMap,
          status: "ACTIVE",
          created_at: now,
          updated_at: now,
        },
        ...list,
      ];
    }

    saveStoredPermissions(updatedList);
    if (selectedEmpRefs.length === 0) {
      syncRoleWideToStoredRole(selectedRole.uuid, cleanedMap, roles);
    }

    toast.success(
      mode === "edit"
        ? "Permission rule updated successfully."
        : "Permission rule saved successfully."
    );
    router.push("/admin/permission");
  };

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title={mode === "edit" ? "Update Permission Rule" : "Configure Permission"}
        description="Assign role-wide or person-wise access scopes and module-level actions."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Role & Permission" },
          { label: "Permission", href: "/admin/permission" },
          { label: mode === "edit" ? "Edit" : "Create" },
        ]}
        backButton={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => router.push("/admin/permission")}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
        }
      />

      <form
        onSubmit={handleSubmit}
        className="flex-1 p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5"
      >
        {/* Step 1: Context Selection (Role & Optional Employees) */}
        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
          <CardHeader className="pb-3 border-b border-[var(--border-light)]">
            <CardTitle className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <Users className="h-4 w-4 text-[var(--teal-dark)]" />
              Role &amp; Employee Scope
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              <div>
                <FormFieldLabel htmlFor="perm-role">Select Role</FormFieldLabel>
                <AppSelect
                  id="perm-role"
                  options={roleOptions}
                  value={roleUuid}
                  disabled={mode === "edit"}
                  onChange={(val) => {
                    setRoleUuid(val);
                    setSelectedEmpIds([]);
                    setRoleError("");
                    applyContextPermissions(val, [], storedPermissions);
                  }}
                  placeholder="Choose a role..."
                  searchPlaceholder="Search role..."
                  error={Boolean(roleError)}
                />
                <FormFieldError message={roleError} />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <FormFieldLabel htmlFor="perm-employees" required={false}>
                    Employees (Optional — leave blank for Role-Wide)
                  </FormFieldLabel>
                  {roleEmployees.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedEmpIds(roleEmployees.map((e) => e.uuid))
                        }
                        className="text-[11px] font-semibold text-[var(--teal-dark)] hover:underline cursor-pointer"
                      >
                        Select All ({roleEmployees.length})
                      </button>
                      <span className="text-[var(--text-muted)]">•</span>
                      <button
                        type="button"
                        onClick={() => setSelectedEmpIds([])}
                        className="text-[11px] font-semibold text-[var(--text-secondary)] hover:underline cursor-pointer"
                      >
                        Clear to Role-Wide
                      </button>
                    </div>
                  )}
                </div>

                <AppMultiSelect
                  id="perm-employees"
                  options={employeeMultiOptions}
                  value={selectedEmpIds}
                  onChange={(next) => {
                    setSelectedEmpIds(next);
                    applyContextPermissions(roleUuid, next, storedPermissions);
                  }}
                  placeholder={
                    !roleUuid
                      ? "Select a role first..."
                      : isLoadingEmployees
                        ? "Loading employees..."
                        : roleEmployees.length === 0
                          ? "No employees found — saves as Role-Wide"
                          : "All Employees in Role (or select specific)"
                  }
                  searchPlaceholder="Search employee..."
                  disabled={!roleUuid}
                  isLoading={isLoadingEmployees}
                />
              </div>
            </div>

            {roleUuid && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--teal)]/25 bg-[var(--section-teal)]/50 px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2 text-[var(--text-primary)]">
                  {isLoadingEmployees ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--teal-dark)]" />
                  ) : (
                    <Info className="h-4 w-4 text-[var(--teal-dark)] shrink-0" />
                  )}
                  <span>
                    {hydrationOrigin === "existing_employee"
                      ? "Loaded existing person-wise override for the selected employee."
                      : hydrationOrigin === "inherited_from_role"
                        ? "Inherited Role-Wide defaults as baseline for the selected employee(s)."
                        : hydrationOrigin === "existing_role"
                          ? "Editing existing Role-Wide permission defaults."
                          : hydrationOrigin === "edit"
                            ? "Editing saved permission rule."
                            : "Starting a new blank permission configuration."}
                  </span>
                </div>
                <TagBadge
                  tone={selectedEmpIds.length > 0 ? "success" : "blue"}
                >
                  {selectedEmpIds.length > 0
                    ? `Person-Wise (${selectedEmpIds.length})`
                    : "Role-Wide"}
                </TagBadge>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Step 2: Module Permission Matrix */}
        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
          <CardHeader className="pb-3 border-b border-[var(--border-light)] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <CardTitle className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                <ShieldCheck className="h-4 w-4 text-[var(--teal-dark)]" />
                Module Permissions Matrix ({categoryCounts.CONFIGURED} /{" "}
                {ACCESS_MODULES.length} configured)
              </CardTitle>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleSelectAllModules}
                  className="h-8 gap-1.5 text-xs border-[var(--teal)]/40 text-[var(--teal-dark)] hover:bg-[var(--section-teal)]"
                >
                  <CheckSquare className="h-3.5 w-3.5" />
                  Select All Modules
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleClearAllModules}
                  className="h-8 gap-1.5 text-xs"
                >
                  <Square className="h-3.5 w-3.5" />
                  Clear All
                </Button>
              </div>
            </div>

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-nowrap overflow-x-auto sm:flex-wrap items-center gap-1.5 pb-1 sm:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {["ALL", "CONFIGURED", ...MODULE_CATEGORIES].map((cat) => {
                  const active = activeCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0",
                        active
                          ? "border-[var(--teal-dark)] bg-[var(--teal-dark)] text-white"
                          : "border-[var(--border)] bg-[var(--background)] text-[var(--text-secondary)] hover:border-[var(--teal)] hover:text-[var(--teal-dark)]"
                      )}
                    >
                      <span>
                        {cat === "ALL"
                          ? "All"
                          : cat === "CONFIGURED"
                            ? "Configured"
                            : cat}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.2 text-[10px] font-bold",
                          active
                            ? "bg-white/20 text-white"
                            : "bg-[var(--surface)] text-[var(--text-primary)]"
                        )}
                      >
                        {categoryCounts[cat] ?? 0}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="w-full lg:w-64">
                <Input
                  type="text"
                  value={moduleSearch}
                  onChange={(e) => setModuleSearch(e.target.value)}
                  placeholder="Filter modules..."
                  leftIcon={
                    <Search className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  }
                  className="h-9"
                />
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-4">
            {visibleModules.length === 0 ? (
              <div className="py-10 text-center text-xs text-[var(--text-secondary)]">
                No modules match the selected category or search query.
              </div>
            ) : (
              <div className="grid grid-cols-1 2xl:grid-cols-2 gap-3">
                {visibleModules.map((mod) => {
                  const entry = modulePermissions[mod.key] || {
                    type: "",
                    permissions: [],
                  };
                  const configured = isModuleConfigured(mod.key);
                  return (
                    <div
                      key={mod.key}
                      className={cn(
                        "rounded-xl border p-3 sm:p-3.5 space-y-3 transition-colors",
                        configured
                          ? "border-[var(--teal)]/45 bg-[var(--section-teal)]/20"
                          : "border-[var(--border)] bg-[var(--background)]/40"
                      )}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                              {mod.label}
                            </span>
                            {configured && (
                              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--teal-dark)] shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-[var(--text-secondary)]">
                            {mod.category}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleAllActionsForModule(mod.key)}
                            className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--teal-dark)] cursor-pointer"
                          >
                            Toggle Actions
                          </button>
                          <button
                            type="button"
                            onClick={() => grantFullModule(mod.key)}
                            className="inline-flex items-center gap-1 rounded-md border border-[var(--teal)]/35 bg-[var(--section-teal)] px-2 py-1 text-[11px] font-semibold text-[var(--teal-dark)] hover:bg-[var(--teal)] hover:text-white cursor-pointer"
                          >
                            <Sparkles className="h-3 w-3" />
                            Grant Full
                          </button>
                          {configured && (
                            <button
                              type="button"
                              onClick={() => resetModule(mod.key)}
                              className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px] font-semibold text-[var(--error)] hover:bg-[var(--error)]/10 cursor-pointer"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Reset
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-3 items-center">
                        <div className="sm:col-span-4 2xl:col-span-5">
                          <AppSelect
                            searchable={false}
                            value={entry.type || "__NONE__"}
                            onChange={(val) =>
                              setModuleType(
                                mod.key,
                                val === "__NONE__"
                                  ? ""
                                  : (val as ModuleAccessType)
                              )
                            }
                            options={[
                              { label: "No Access Type", value: "__NONE__" },
                              ...MODULE_ACCESS_TYPES.map((t) => ({
                                label: `${t} Scope`,
                                value: t,
                              })),
                            ]}
                            placeholder="Access Type"
                          />
                        </div>

                        <div className="sm:col-span-8 2xl:col-span-7 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                          {MODULE_PERMISSION_ACTIONS.map((action) => {
                            const checked = entry.permissions.includes(action);
                            return (
                              <label
                                key={action}
                                className={cn(
                                  "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer select-none transition-colors",
                                  checked
                                    ? "border-[var(--teal)]/45 bg-[var(--surface)] text-[var(--teal-dark)]"
                                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]"
                                )}
                              >
                                <Checkbox
                                  checked={checked}
                                  onCheckedChange={() =>
                                    toggleModuleAction(mod.key, action)
                                  }
                                />
                                <span>{action}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="sticky bottom-2 z-10 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xs px-3.5 py-3 sm:px-4 shadow-sm">
          <Button
            type="button"
            variant="secondary"
            onClick={() => router.push("/admin/permission")}
            className="w-full sm:w-auto gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Cancel
          </Button>
          <Button
            type="submit"
            variant="teal"
            className="w-full sm:w-auto gap-2 min-w-[170px] font-semibold"
          >
            <Save className="h-4 w-4" />
            {mode === "edit" ? "Update Permissions" : "Save Permissions"}
          </Button>
        </div>
      </form>
    </div>
  );
}
