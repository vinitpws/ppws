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
import { COMMISSION_POLICY_TYPES } from "@/components/commission/master/commission-validation";
import type { CommissionFilterValues } from "@/types/commission";
import { Filter, RotateCcw } from "lucide-react";

interface CommissionFilterDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filters: CommissionFilterValues;
  companyOptions: AppSelectOption[];
  categoryOptions: AppSelectOption[];
  onApply: (next: CommissionFilterValues) => void;
  onReset: () => void;
}

const STATUS_OPTIONS: AppSelectOption[] = [
  { label: "All Statuses", value: "ALL" },
  { label: "Active", value: "ACTIVE" },
  { label: "Deactive", value: "DEACTIVE" },
];

export function CommissionFilterDrawer({
  open,
  onOpenChange,
  filters,
  companyOptions,
  categoryOptions,
  onApply,
  onReset,
}: CommissionFilterDrawerProps) {
  const [draft, setDraft] = useState<CommissionFilterValues>(filters);

  useEffect(() => {
    if (open) setDraft(filters);
  }, [open, filters]);

  const allCompanies: AppSelectOption[] = [
    { label: "All Companies", value: "__ALL__" },
    ...companyOptions,
  ];
  const allCategories: AppSelectOption[] = [
    { label: "All Product Categories", value: "__ALL__" },
    ...categoryOptions,
  ];
  const allPolicyTypes: AppSelectOption[] = [
    { label: "All Policy Types", value: "__ALL__" },
    ...COMMISSION_POLICY_TYPES.map((p) => ({
      label: p.label,
      value: p.value,
    })),
  ];

  const handleApply = () => {
    onApply(draft);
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
            Filter Commission Rules
          </DrawerTitle>
          <DrawerDescription className="text-xs text-[var(--text-secondary)]">
            Narrow rules by insurance company, product category, policy type, or
            active status.
          </DrawerDescription>
        </DrawerHeader>

        <DrawerBody className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div>
            <FormFieldLabel htmlFor="filter-company" required={false}>
              Insurance Company
            </FormFieldLabel>
            <AppSelect
              id="filter-company"
              options={allCompanies}
              value={draft.companyUuid || "__ALL__"}
              onChange={(val) =>
                setDraft((prev) => ({
                  ...prev,
                  companyUuid: val === "__ALL__" ? "" : val,
                }))
              }
              placeholder="All Companies"
              searchPlaceholder="Search company..."
            />
          </div>

          <div>
            <FormFieldLabel htmlFor="filter-category" required={false}>
              Product Category
            </FormFieldLabel>
            <AppSelect
              id="filter-category"
              options={allCategories}
              value={draft.categoryUuid || "__ALL__"}
              onChange={(val) =>
                setDraft((prev) => ({
                  ...prev,
                  categoryUuid: val === "__ALL__" ? "" : val,
                }))
              }
              placeholder="All Product Categories"
              searchPlaceholder="Search category..."
            />
          </div>

          <div>
            <FormFieldLabel htmlFor="filter-policy-type" required={false}>
              Policy Type
            </FormFieldLabel>
            <AppSelect
              id="filter-policy-type"
              searchable={false}
              options={allPolicyTypes}
              value={draft.policyType || "__ALL__"}
              onChange={(val) =>
                setDraft((prev) => ({
                  ...prev,
                  policyType: val === "__ALL__" ? "" : val,
                }))
              }
              placeholder="All Policy Types"
            />
          </div>

          <div>
            <FormFieldLabel htmlFor="filter-status" required={false}>
              Status
            </FormFieldLabel>
            <AppSelect
              id="filter-status"
              searchable={false}
              options={STATUS_OPTIONS}
              value={draft.status}
              onChange={(val) =>
                setDraft((prev) => ({
                  ...prev,
                  status: (val as CommissionFilterValues["status"]) || "ALL",
                }))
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
