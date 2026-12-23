"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { AppSelect } from "@/components/ui/app-select";
import { FormFieldError, FormFieldLabel } from "@/components/ui/form-primitives";
import {
  ACCESS_MODULES,
  MODULE_CATEGORIES,
  getTodayIsoDate,
  toUpperSnakeCase,
  type RoleRecord,
} from "@/lib/role-permission/role-permission-data";
import type { LeaderEntityStatus } from "@/types/leader";
import { CheckSquare, Shield, Square } from "lucide-react";

interface RoleFormDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingRole: RoleRecord | null;
  existingRoles: RoleRecord[];
  onSave: (role: RoleRecord, isEdit: boolean) => void;
}

export function RoleFormDrawer({
  open,
  onOpenChange,
  editingRole,
  existingRoles,
  onSave,
}: RoleFormDrawerProps) {
  const isEdit = Boolean(editingRole);

  const [roleName, setRoleName] = useState("");
  const [roleCode, setRoleCode] = useState("");
  const [codeEditedManually, setCodeEditedManually] = useState(false);
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<LeaderEntityStatus>("ACTIVE");
  const [selectedModules, setSelectedModules] = useState<string[]>([]);
  const [errors, setErrors] = useState<{
    role_name?: string;
    role_code?: string;
    duplicate?: string;
  }>({});

  useEffect(() => {
    if (!open) return;
    if (editingRole) {
      setRoleName(editingRole.role_name);
      setRoleCode(editingRole.role_code);
      setCodeEditedManually(true);
      setDescription(editingRole.description || "");
      setStatus(editingRole.status);
      setSelectedModules([...(editingRole.permissions || [])]);
    } else {
      setRoleName("");
      setRoleCode("");
      setCodeEditedManually(false);
      setDescription("");
      setStatus("ACTIVE");
      setSelectedModules([]);
    }
    setErrors({});
  }, [open, editingRole]);

  const groupedModules = useMemo(() => {
    return MODULE_CATEGORIES.map((category) => ({
      category,
      items: ACCESS_MODULES.filter((m) => m.category === category),
    }));
  }, []);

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

    const duplicate = existingRoles.some(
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

    onSave(saved, isEdit);
    onOpenChange(false);
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent side="right" size="xl">
        <DrawerHeader>
          <DrawerTitle className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
            <Shield className="h-4 w-4 text-[var(--teal-dark)]" />
            {isEdit ? "Update Role" : "Create New Role"}
          </DrawerTitle>
          <DrawerDescription className="text-xs text-[var(--text-secondary)]">
            Define role metadata and assign default accessible modules.
          </DrawerDescription>
        </DrawerHeader>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col min-h-0">
          <DrawerBody className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
            {errors.duplicate && (
              <div className="rounded-lg border border-[var(--error)]/40 bg-[var(--error)]/10 px-3.5 py-2.5 text-xs font-medium text-[var(--error)]">
                {errors.duplicate}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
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

            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <FormFieldLabel required={false}>
                    Accessible Modules ({selectedModules.length} /{" "}
                    {ACCESS_MODULES.length})
                  </FormFieldLabel>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Syncs automatically with Role-Wide permissions.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setSelectedModules(ACCESS_MODULES.map((m) => m.key))
                    }
                    className="h-8 gap-1 text-xs"
                  >
                    <CheckSquare className="h-3.5 w-3.5 text-[var(--teal-dark)]" />
                    Select All
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setSelectedModules([])}
                    className="h-8 gap-1 text-xs"
                  >
                    <Square className="h-3.5 w-3.5" />
                    Clear
                  </Button>
                </div>
              </div>

              <div className="max-h-[42vh] sm:max-h-72 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--background)]/50 p-3 sm:p-3.5 space-y-4">
                {groupedModules.map((group) => (
                  <div key={group.category} className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--teal-dark)]">
                      {group.category}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {group.items.map((mod) => {
                        const checked = selectedModules.includes(mod.key);
                        return (
                          <label
                            key={mod.key}
                            className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--teal)]/50 cursor-pointer select-none"
                          >
                            <Checkbox
                              checked={checked}
                              onCheckedChange={() => toggleModule(mod.key)}
                            />
                            <span className="truncate">{mod.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </DrawerBody>

          <DrawerFooter className="flex flex-row items-center justify-end gap-2 border-t border-[var(--border)] px-6 py-4 bg-[var(--surface)]">
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="teal"
              className="font-semibold min-w-[130px]"
            >
              {isEdit ? "Update Role" : "Save Role"}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
