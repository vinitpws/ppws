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
import type {
  CommissionTypeLower,
  RecoveryFilterValues,
  RecoveryType,
} from "@/types/commission";
import { Filter, RotateCcw } from "lucide-react";

interface RecoveryFilterDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  commissionType: CommissionTypeLower;
  recoveryType: RecoveryType;
  filters: RecoveryFilterValues;
  partyOptions: AppSelectOption[];
  isLoadingParties?: boolean;
  onApply: (next: RecoveryFilterValues) => void;
  onReset: () => void;
}

const LOAN_STATUS_OPTIONS: AppSelectOption[] = [
  { label: "All Loan Statuses", value: "ALL" },
  { label: "Active", value: "ACTIVE" },
  { label: "Paid", value: "PAID" },
];

const RECORD_STATUS_OPTIONS: AppSelectOption[] = [
  { label: "All Record Statuses", value: "ALL" },
  { label: "Active", value: "ACTIVE" },
  { label: "Deactive", value: "DEACTIVE" },
];

export function RecoveryFilterDrawer({
  open,
  onOpenChange,
  commissionType,
  recoveryType,
  filters,
  partyOptions,
  isLoadingParties = false,
  onApply,
  onReset,
}: RecoveryFilterDrawerProps) {
  const [draft, setDraft] = useState<RecoveryFilterValues>(filters);

  useEffect(() => {
    if (open) setDraft(filters);
  }, [open, filters]);

  const partyLabel =
    commissionType === "receivable" ? "Insurance Company" : "Employee / Leader";

  const allPartyOptions: AppSelectOption[] = [
    {
      label:
        commissionType === "receivable"
          ? "All Insurance Companies"
          : "All Employees",
      value: "__ALL__",
    },
    ...partyOptions,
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
            Filter Recovery Records
          </DrawerTitle>
          <DrawerDescription className="text-xs text-[var(--text-secondary)]">
            Filter recovery entries by {partyLabel.toLowerCase()}
            {recoveryType === "loan" ? ", loan status," : ""} and active
            status.
          </DrawerDescription>
        </DrawerHeader>

        <DrawerBody className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div>
            <FormFieldLabel htmlFor="rec-filter-party" required={false}>
              {partyLabel}
            </FormFieldLabel>
            <AppSelect
              id="rec-filter-party"
              options={allPartyOptions}
              value={draft.partyUuid || "__ALL__"}
              isLoading={isLoadingParties}
              onChange={(val) =>
                setDraft((prev) => ({
                  ...prev,
                  partyUuid: val === "__ALL__" ? "" : val,
                }))
              }
              placeholder={`All ${partyLabel}`}
              searchPlaceholder={`Search ${partyLabel.toLowerCase()}...`}
            />
          </div>

          {recoveryType === "loan" && (
            <div>
              <FormFieldLabel htmlFor="rec-filter-loan-status" required={false}>
                Loan Status
              </FormFieldLabel>
              <AppSelect
                id="rec-filter-loan-status"
                searchable={false}
                options={LOAN_STATUS_OPTIONS}
                value={draft.loanStatus}
                onChange={(val) =>
                  setDraft((prev) => ({
                    ...prev,
                    loanStatus:
                      (val as RecoveryFilterValues["loanStatus"]) || "ALL",
                  }))
                }
              />
            </div>
          )}

          <div>
            <FormFieldLabel htmlFor="rec-filter-status" required={false}>
              Record Status
            </FormFieldLabel>
            <AppSelect
              id="rec-filter-status"
              searchable={false}
              options={RECORD_STATUS_OPTIONS}
              value={draft.status}
              onChange={(val) =>
                setDraft((prev) => ({
                  ...prev,
                  status: (val as RecoveryFilterValues["status"]) || "ALL",
                }))
              }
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
