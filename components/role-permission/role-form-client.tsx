"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { AppSelect } from "@/components/ui/app-select";
import { FormFieldError, FormFieldLabel } from "@/components/ui/form-primitives";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import {
  ACCESS_MODULES,
  FALLBACK_ROLES,
  MODULE_CATEGORIES,
  getTodayIsoDate,
  loadStoredRoles,
  mergeApiRolesWithStored,
  saveStoredRoles,
  syncRoleModulesToPermissionStore,
  toUpperSnakeCase,
  type RoleRecord,
} from "@/lib/role-permission/role-permission-data";
import { useLeaderRolesQuery } from "@/queries/leader/leader.queries";
import type { LeaderEntityStatus } from "@/types/leader";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  CheckCircle2,
  CheckSquare,
  Save,
  Search,
  Shield,
  ShieldCheck,
  Square,
} from "lucide-react";
import { toast } from "sonner";

export function RoleFormClient({ mode }: { mode: "create" | "edit" }) {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const editId =
    mode === "edit" && typeof params?.id === "string"
      ? decodeURIComponent(params.id)
      : "";

  const rolesApiQuery = useLeaderRolesQuery();

  const [roles, setRoles] = useState<RoleRecord[]>(FALLBACK_ROLES);
  const [hydrated, setHydrated] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleRecord | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [roleName, setRoleName] = useState("");
  const [roleCode, setRoleCode] = useState("");
  const [codeEditedManually, setCodeEditedManually] = useState(false);
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<LeaderEntityStatus>("ACTIVE");
  const [selectedModules, setSelectedModules] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>("ALL");
  const [moduleSearch, setModuleSearch] = useState("");
  const [errors, setErrors] = useState<{
    role_name?: string;
    role_code?: string;
    duplicate?: string;
  }>({});

  useEffect(() => {
    const stored = loadStoredRoles();
    setRoles(stored);

    if (mode === "edit" && editId) {
      const target = stored.find((r) => r.uuid === editId) || null;
      if (target) {
        setEditingRole(target);
        setRoleName(target.role_name);
        setRoleCode(target.role_code);
        setCodeEditedManually(true);
        setDescription(target.description || "");
        setStatus(target.status);
        setSelectedModules([...(target.permissions || [])]);
        setNotFound(false);
      } else {
        setNotFound(true);
      }
    }

    setHydrated(true);
  }, [mode, editId]);

  useEffect(() => {
    if (!hydrated || !rolesApiQuery.data) return;
    setRoles((prev) => {
      const merged = mergeApiRolesWithStored(rolesApiQuery.data, prev);
      if (mode === "edit" && editId && !editingRole) {
        const target = merged.find((r) => r.uuid === editId) || null;
        if (target) {
          setEditingRole(target);
          setRoleName(target.role_name);
          setRoleCode(target.role_code);
          setCodeEditedManually(true);
          setDescription(target.description || "");
          setStatus(target.status);
          setSelectedModules([...(target.permissions || [])]);
          setNotFound(false);
        }
      }
      return merged;
    });
  }, [hydrated, rolesApiQuery.data, mode, editId, editingRole]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: ACCESS_MODULES.length,
      SELECTED: selectedModules.length,
    };
    for (const cat of MODULE_CATEGORIES) {
      counts[cat] = ACCESS_MODULES.filter((m) => m.category === cat).length;
    }
    return counts;
  }, [selectedModules.length]);

  const groupedVisibleModules = useMemo(() => {
    const q = moduleSearch.trim().toLowerCase();
    const filtered = ACCESS_MODULES.filter((mod) => {
      if (
        activeCategory === "SELECTED" &&
        !selectedModules.includes(mod.key)
      ) {
        return false;
      }
      if (
        activeCategory !== "ALL" &&
        activeCategory !== "SELECTED" &&
        mod.category !== activeCategory
      ) {
        return false;
      }
      if (!q) return true;
      return (
        mod.label.toLowerCase().includes(q) ||
        mod.key.toLowerCase().includes(q) ||
        mod.category.toLowerCase().includes(q)
      );
    });

    return MODULE_CATEGORIES.map((category) => ({
      category,
      items: filtered.filter((m) => m.category === category),
    })).filter((g) => g.items.length > 0);
  }, [activeCategory, moduleSearch, selectedModules]);

  const handleRoleNameChange = (val: string) => {
    setRoleName(val);
    if (!codeEditedManually) {
      setRoleCode(toUpperSnakeCase(val));
    }
    setErrors((prev) => ({
      ...prev,
      role_name: undefined,
      duplicate: undefined,
    }));
  };

  const toggleModule = (key: string) => {
    setSelectedModules((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const toggleCategoryModules = (items: { key: string }[]) => {
    const keys = items.map((i) => i.key);
    const allSelected = keys.every((k) => selectedModules.includes(k));
    if (allSelected) {
      setSelectedModules((prev) => prev.filter((k) => !keys.includes(k)));
    } else {
      setSelectedModules((prev) => Array.from(new Set([...prev, ...keys])));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = roleName.trim();
    const cleanCode = toUpperSnakeCase(roleCode);
    const nextErrors: typeof errors = {};

    if (!cleanName) {
      nextErrors.role_name = "Role name is required";
    }
    if (!cleanCode) {
      nextErrors.role_code = "Role code is required";
    }

    const duplicate = roles.some(
      (r) =>
        r.uuid !== editingRole?.uuid &&
        (r.role_name.trim().toLowerCase() === cleanName.toLowerCase() ||
          r.role_code.trim().toUpperCase() === cleanCode)
    );
    if (duplicate) {
      nextErrors.duplicate = "A role with this name or code already exists";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error(
        nextErrors.duplicate ||
          nextErrors.role_name ||
          nextErrors.role_code ||
          "Please fix form validation errors."
      );
      return;
    }

    const now = getTodayIsoDate();
    const saved: RoleRecord = editingRole
      ? {
          ...editingRole,
          role_name: cleanName,
          role_code: cleanCode,
          description: description.trim(),
          status,
          permissions: selectedModules,
          updated_at: now,
        }
      : {
          uuid: `role-${cleanCode.toLowerCase()}-${Date.now()}`,
          role_name: cleanName,
          role_code: cleanCode,
          description: description.trim(),
          status,
          permissions: selectedModules,
          created_at: now,
          updated_at: now,
        };

    const nextRoles =
      mode === "edit" && editingRole
        ? roles.map((r) => (r.uuid === saved.uuid ? saved : r))
        : [saved, ...roles];

    saveStoredRoles(nextRoles);
    syncRoleModulesToPermissionStore(saved, saved.permissions);

    toast.success(
      mode === "edit"
        ? `Role "${saved.role_name}" updated.`
        : `Role "${saved.role_name}" created.`
    );
    router.push("/admin/role");
  };

  if (mode === "edit" && hydrated && notFound && !rolesApiQuery.isFetching) {
    return (
      <div className="flex flex-col min-h-full">
        <PageHeader
          title="Update Role"
          description="Modify role details and default accessible modules."
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Role & Permission" },
            { label: "Role", href: "/admin/role" },
            { label: "Edit" },
          ]}
          backButton={
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => router.push("/admin/role")}
              className="gap-1.5"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          }
        />
        <div className="p-6 max-w-xl mx-auto w-full">
          <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
            <CardContent className="p-8 text-center space-y-4">
              <Shield className="mx-auto h-10 w-10 text-[var(--text-muted)]" />
              <div className="space-y-1">
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  Role not found
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  The requested role could not be found or may have been removed.
                </p>
              </div>
              <Button
                type="button"
                variant="teal"
                onClick={() => router.push("/admin/role")}
                className="gap-1.5"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Roles
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title={mode === "edit" ? "Update Role" : "Create New Role"}
        description="Define role metadata and assign default accessible modules."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Role & Permission" },
          { label: "Role", href: "/admin/role" },
          { label: mode === "edit" ? "Edit" : "Create" },
        ]}
        backButton={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => router.push("/admin/role")}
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
        {/* Role Metadata Card */}
        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
          <CardHeader className="pb-3 border-b border-[var(--border-light)]">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                <Shield className="h-4 w-4 text-[var(--teal-dark)]" />
                Role Details
              </CardTitle>
              {roleCode && (
                <TagBadge tone="teal" mono>
                  {roleCode}
                </TagBadge>
              )}
            </div>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            {errors.duplicate && (
              <div className="rounded-lg border border-[var(--error)]/40 bg-[var(--error)]/10 px-3.5 py-2.5 text-xs font-medium text-[var(--error)]">
                {errors.duplicate}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <FormFieldLabel htmlFor="role-name">Role Name</FormFieldLabel>
                <Input
                  id="role-name"
                  value={roleName}
                  onChange={(e) => handleRoleNameChange(e.target.value)}
                  placeholder="e.g. Area Sales Manager"
                  error={errors.role_name}
                  className="h-11"
                />
                <FormFieldError message={errors.role_name} />
              </div>

              <div>
                <FormFieldLabel htmlFor="role-code">Role Code</FormFieldLabel>
                <Input
                  id="role-code"
                  value={roleCode}
                  onChange={(e) => {
                    setCodeEditedManually(true);
                    setRoleCode(toUpperSnakeCase(e.target.value));
                    setErrors((prev) => ({
                      ...prev,
                      role_code: undefined,
                      duplicate: undefined,
                    }));
                  }}
                  placeholder="e.g. AREA_SALES_MANAGER"
                  error={errors.role_code}
                  className="h-11 font-mono uppercase"
                />
                <FormFieldError message={errors.role_code} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <FormFieldLabel htmlFor="role-desc" required={false}>
                  Description
                </FormFieldLabel>
                <Input
                  id="role-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Role responsibilities and scope..."
                  className="h-11"
                />
              </div>

              <div>
                <FormFieldLabel htmlFor="role-status">Status</FormFieldLabel>
                <AppSelect
                  id="role-status"
                  searchable={false}
                  value={status}
                  onChange={(val) =>
                    setStatus((val as LeaderEntityStatus) || "ACTIVE")
                  }
                  options={[
                    { label: "ACTIVE", value: "ACTIVE" },
                    { label: "DEACTIVE", value: "DEACTIVE" },
                  ]}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Accessible Modules Matrix Card */}
        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
          <CardHeader className="pb-3 border-b border-[var(--border-light)] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                  <ShieldCheck className="h-4 w-4 text-[var(--teal-dark)]" />
                  Accessible Modules ({selectedModules.length} /{" "}
                  {ACCESS_MODULES.length})
                </CardTitle>
                <p className="text-[11.5px] text-[var(--text-secondary)] mt-0.5">
                  Syncs automatically with Role-Wide permissions.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setSelectedModules(ACCESS_MODULES.map((m) => m.key))
                  }
                  className="h-8 gap-1.5 text-xs border-[var(--teal)]/40 text-[var(--teal-dark)] hover:bg-[var(--section-teal)]"
                >
                  <CheckSquare className="h-3.5 w-3.5" />
                  Select All Modules
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setSelectedModules([])}
                  className="h-8 gap-1.5 text-xs"
                >
                  <Square className="h-3.5 w-3.5" />
                  Clear All
                </Button>
              </div>
            </div>

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-nowrap overflow-x-auto sm:flex-wrap items-center gap-1.5 pb-1 sm:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {["ALL", "SELECTED", ...MODULE_CATEGORIES].map((cat) => {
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
                          : cat === "SELECTED"
                            ? "Selected"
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

          <CardContent className="pt-4 space-y-5">
            {groupedVisibleModules.length === 0 ? (
              <div className="py-10 text-center text-xs text-[var(--text-secondary)]">
                No modules match the selected category or search query.
              </div>
            ) : (
              groupedVisibleModules.map((group) => {
                const allGroupSelected = group.items.every((m) =>
                  selectedModules.includes(m.key)
                );
                return (
                  <div key={group.category} className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 border-b border-[var(--border-light)] pb-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--teal-dark)]">
                        {group.category} ({group.items.filter((m) => selectedModules.includes(m.key)).length}/{group.items.length})
                      </p>
                      <button
                        type="button"
                        onClick={() => toggleCategoryModules(group.items)}
                        className="text-[11px] font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                      >
                        {allGroupSelected ? "Unselect Group" : "Select Group"}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
                      {group.items.map((mod) => {
                        const checked = selectedModules.includes(mod.key);
                        return (
                          <label
                            key={mod.key}
                            className={cn(
                              "flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer select-none",
                              checked
                                ? "border-[var(--teal)]/50 bg-[var(--section-teal)]/35 text-[var(--text-primary)]"
                                : "border-[var(--border)] bg-[var(--background)]/40 text-[var(--text-primary)] hover:border-[var(--teal)]/40"
                            )}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <Checkbox
                                checked={checked}
                                onCheckedChange={() => toggleModule(mod.key)}
                              />
                              <span className="truncate">{mod.label}</span>
                            </span>
                            {checked && (
                              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--teal-dark)] shrink-0" />
                            )}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Sticky Bottom Action Bar */}
        <div className="sticky bottom-2 z-10 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xs px-3.5 py-3 sm:px-4 shadow-sm">
          <Button
            type="button"
            variant="secondary"
            onClick={() => router.push("/admin/role")}
            className="w-full sm:w-auto gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Cancel
          </Button>
          <Button
            type="submit"
            variant="teal"
            className="w-full sm:w-auto gap-2 min-w-[160px] font-semibold"
          >
            <Save className="h-4 w-4" />
            {mode === "edit" ? "Update Role" : "Save Role"}
          </Button>
        </div>
      </form>
    </div>
  );
}
