"use client";

import React, { useEffect, useState } from "react";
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
import { AppSelect, type AppSelectOption } from "@/components/ui/app-select";
import { FormFieldLabel } from "@/components/ui/form-primitives";
import type { LeaderEntityStatus } from "@/types/leader";
import { Filter, RotateCcw } from "lucide-react";

export interface EmployeeFilterValues {
  status: "ALL" | LeaderEntityStatus;
  branch: string;
  department: string;
  role: string;
}

interface EmployeeFilterDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filters: EmployeeFilterValues;
  branchOptions: AppSelectOption[];
  departmentOptions: AppSelectOption[];
  roleOptions: AppSelectOption[];
  isBranchesLoading?: boolean;
  isRolesLoading?: boolean;
  onApply: (next: EmployeeFilterValues) => void;
  onReset: () => void;
}

const STATUS_OPTIONS: AppSelectOption[] = [
  { label: "All Statuses", value: "ALL" },
  { label: "ACTIVE", value: "ACTIVE" },
  { label: "DEACTIVE", value: "DEACTIVE" },
];

export function EmployeeFilterDrawer({
  open,
  onOpenChange,
  filters,
  branchOptions,
  departmentOptions,
  roleOptions,
  isBranchesLoading = false,
  isRolesLoading = false,
  onApply,
  onReset,
}: EmployeeFilterDrawerProps) {
  const [draftBranch, setDraftBranch] = useState(filters.branch);
  const [draftDepartment, setDraftDepartment] = useState(filters.department);
  const [draftRole, setDraftRole] = useState(filters.role);
  const [draftStatus, setDraftStatus] = useState<"ALL" | LeaderEntityStatus>(
    filters.status
  );

  useEffect(() => {
    if (open) {
      setDraftBranch(filters.branch);
      setDraftDepartment(filters.department);
      setDraftRole(filters.role);
      setDraftStatus(filters.status);
    }
  }, [open, filters]);

  const allBranches: AppSelectOption[] = [
    { label: "All Branches", value: "ALL" },
    ...branchOptions,
  ];
  const allDepartments: AppSelectOption[] = [
    { label: "All Departments", value: "ALL" },
    ...departmentOptions,
  ];
  const allRoles: AppSelectOption[] = [
    { label: "All Roles", value: "ALL" },
    ...roleOptions,
  ];

  const handleApply = () => {
    onApply({
      branch: draftBranch,
      department: draftDepartment,
      role: draftRole,
      status: draftStatus,
    });
    onOpenChange(false);
  };

  const handleReset = () => {
    onReset();
    onOpenChange(false);
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent side="right" size="md">
        <DrawerHeader>
          <DrawerTitle className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
            <Filter className="h-4 w-4 text-[var(--teal-dark)]" />
            Filter Employees
          </DrawerTitle>
          <DrawerDescription className="text-xs text-[var(--text-secondary)]">
            Narrow employee records by branch, department, role, or account
            status.
          </DrawerDescription>
        </DrawerHeader>

        <DrawerBody className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div>
            <FormFieldLabel htmlFor="emp-filter-branch" required={false}>
              Branch
            </FormFieldLabel>
            <AppSelect
              id="emp-filter-branch"
              options={allBranches}
              value={draftBranch}
              onChange={(val) => setDraftBranch(val || "ALL")}
              placeholder="All Branches"
              searchPlaceholder="Search branch..."
              isLoading={isBranchesLoading}
            />
          </div>

          <div>
            <FormFieldLabel htmlFor="emp-filter-department" required={false}>
              Department
            </FormFieldLabel>
            <AppSelect
              id="emp-filter-department"
              options={allDepartments}
              value={draftDepartment}
              onChange={(val) => setDraftDepartment(val || "ALL")}
              placeholder="All Departments"
              searchPlaceholder="Search department..."
            />
          </div>

          <div>
            <FormFieldLabel htmlFor="emp-filter-role" required={false}>
              Role
            </FormFieldLabel>
            <AppSelect
              id="emp-filter-role"
              options={allRoles}
              value={draftRole}
              onChange={(val) => setDraftRole(val || "ALL")}
              placeholder="All Roles"
              searchPlaceholder="Search role..."
              isLoading={isRolesLoading}
            />
          </div>

          <div>
            <FormFieldLabel htmlFor="emp-filter-status" required={false}>
              Status
            </FormFieldLabel>
            <AppSelect
              id="emp-filter-status"
              searchable={false}
              options={STATUS_OPTIONS}
              value={draftStatus}
              onChange={(val) =>
                setDraftStatus((val as "ALL" | LeaderEntityStatus) || "ACTIVE")
              }
              placeholder="Select status"
            />
          </div>
        </DrawerBody>

        <DrawerFooter className="flex flex-row items-center justify-between gap-2 border-t border-[var(--border)] px-6 py-4 bg-[var(--surface)]">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleReset}
            className="gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="teal"
              size="sm"
              onClick={handleApply}
              className="font-semibold"
            >
              Apply Filters
            </Button>
          </div>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
