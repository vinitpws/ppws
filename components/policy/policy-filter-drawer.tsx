"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerField,
  DrawerFooter,
  DrawerHeader,
  DrawerLabel,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AppSelect } from "@/components/ui/app-select";
import type {
  QuotationCompanyOption,
  RiskManagerOption,
} from "@/types/quick-quotation";
import type {
  PolicyActiveStatus,
  PolicyDashboardFilters,
  PolicyDatePreset,
} from "@/types/policy";
import { Building2 } from "lucide-react";

export interface PolicyDrawerFilterDraft {
  companyUuid: string;
  rmUuid: string;
  activeStatus: PolicyActiveStatus | "ALL";
  datePreset: PolicyDatePreset;
  fromDate: string;
  toDate: string;
}

interface PolicyFilterDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filters: PolicyDashboardFilters;
  canFilterByRm: boolean;
  companies: QuotationCompanyOption[];
  isCompaniesLoading: boolean;
  riskManagers: RiskManagerOption[];
  isRiskManagersLoading: boolean;
  onApply: (next: PolicyDrawerFilterDraft) => void;
  onReset: () => void;
}

function formatIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function resolvePolicyDatePreset(preset: PolicyDatePreset): {
  fromDate: string;
  toDate: string;
} {
  const now = new Date();
  if (preset === "today") {
    const d = formatIsoDate(now);
    return { fromDate: d, toDate: d };
  }
  if (preset === "yesterday") {
    const y = new Date(now);
    y.setDate(y.getDate() - 1);
    const d = formatIsoDate(y);
    return { fromDate: d, toDate: d };
  }
  if (preset === "last_7_days") {
    const start = new Date(now);
    start.setDate(start.getDate() - 6);
    return { fromDate: formatIsoDate(start), toDate: formatIsoDate(now) };
  }
  if (preset === "this_month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { fromDate: formatIsoDate(start), toDate: formatIsoDate(now) };
  }
  return { fromDate: "", toDate: "" };
}

export function PolicyFilterDrawer({
  open,
  onOpenChange,
  filters,
  canFilterByRm,
  companies,
  isCompaniesLoading,
  riskManagers,
  isRiskManagersLoading,
  onApply,
  onReset,
}: PolicyFilterDrawerProps) {
  const [draft, setDraft] = useState<PolicyDrawerFilterDraft>({
    companyUuid: filters.companyUuid,
    rmUuid: filters.rmUuid,
    activeStatus: filters.activeStatus,
    datePreset: filters.datePreset,
    fromDate: filters.fromDate,
    toDate: filters.toDate,
  });

  useEffect(() => {
    if (open) {
      setDraft({
        companyUuid: filters.companyUuid,
        rmUuid: filters.rmUuid,
        activeStatus: filters.activeStatus,
        datePreset: filters.datePreset,
        fromDate: filters.fromDate,
        toDate: filters.toDate,
      });
    }
  }, [open, filters]);

  const rmOptions = useMemo(
    () => [
      { label: "All Risk Managers", value: "__ALL__" },
      ...riskManagers.map((rm) => ({
        label: rm.branch ? `${rm.name} (${rm.branch})` : rm.name,
        value: rm.uuid,
      })),
    ],
    [riskManagers]
  );

  const handlePresetChange = (preset: PolicyDatePreset) => {
    if (preset === "custom") {
      setDraft((prev) => ({ ...prev, datePreset: "custom" }));
      return;
    }
    const { fromDate, toDate } = resolvePolicyDatePreset(preset);
    setDraft((prev) => ({
      ...prev,
      datePreset: preset,
      fromDate,
      toDate,
    }));
  };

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
      <DrawerContent side="right" size="lg">
        <DrawerHeader>
          <DrawerTitle>Filter Policies</DrawerTitle>
          <DrawerDescription>
            Filter policy records by insurance company, status, risk manager, or date range.
          </DrawerDescription>
        </DrawerHeader>

        <DrawerBody>
          {/* Insurance Company Selector */}
          <DrawerField>
            <div className="flex items-center justify-between">
              <DrawerLabel className="flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-[var(--teal)]" />
                Insurance Company
              </DrawerLabel>
              {draft.companyUuid && (
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, companyUuid: "" }))
                  }
                  className="text-[11px] font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                >
                  Clear Insurer
                </button>
              )}
            </div>

            <Select
              value={draft.companyUuid || "__ALL__"}
              onValueChange={(val) =>
                setDraft((prev) => ({
                  ...prev,
                  companyUuid: val === "__ALL__" ? "" : val,
                }))
              }
            >
              <SelectTrigger disabled={isCompaniesLoading}>
                <SelectValue placeholder="All Insurers" />
              </SelectTrigger>
              <SelectContent searchable searchPlaceholder="Search insurer...">
                <SelectItem value="__ALL__">All Insurers</SelectItem>
                {companies.map((comp) => (
                  <SelectItem key={comp.uuid} value={comp.uuid}>
                    {comp.insurance_company_name || comp.short_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </DrawerField>

          {/* Policy Active Status */}
          <DrawerField>
            <DrawerLabel>Record Status</DrawerLabel>
            <Select
              value={draft.activeStatus}
              onValueChange={(val) =>
                setDraft((prev) => ({
                  ...prev,
                  activeStatus: val as PolicyActiveStatus | "ALL",
                }))
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Status</SelectItem>
                <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                <SelectItem value="DEACTIVE">DEACTIVE</SelectItem>
              </SelectContent>
            </Select>
          </DrawerField>

          {/* Assigned Risk Manager (ADMIN / LEADER only) */}
          {canFilterByRm && (
            <DrawerField>
              <div className="flex items-center justify-between">
                <DrawerLabel>Assigned Risk Manager</DrawerLabel>
                {draft.rmUuid && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, rmUuid: "" }))
                    }
                    className="text-[11px] font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                  >
                    Clear RM
                  </button>
                )}
              </div>

              <AppSelect
                options={rmOptions}
                value={draft.rmUuid || "__ALL__"}
                onChange={(val) =>
                  setDraft((prev) => ({
                    ...prev,
                    rmUuid: val === "__ALL__" ? "" : val,
                  }))
                }
                placeholder="All Risk Managers"
                searchPlaceholder="Search Risk Manager..."
                isLoading={isRiskManagersLoading}
              />
            </DrawerField>
          )}

          {/* Date Preset & Range */}
          <DrawerField>
            <DrawerLabel>Date Filter Preset</DrawerLabel>
            <Select
              value={draft.datePreset}
              onValueChange={(val) =>
                handlePresetChange(val as PolicyDatePreset)
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select date range..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Dates</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="yesterday">Yesterday</SelectItem>
                <SelectItem value="last_7_days">Last 7 Days</SelectItem>
                <SelectItem value="this_month">This Month</SelectItem>
                <SelectItem value="custom">Custom From / To Range</SelectItem>
              </SelectContent>
            </Select>
          </DrawerField>

          {draft.datePreset !== "all" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <DrawerField>
                <DrawerLabel htmlFor="policy-filter-from-date">
                  From Date
                </DrawerLabel>
                <DatePicker
                  id="policy-filter-from-date"
                  value={draft.fromDate}
                  onChange={(iso) =>
                    setDraft((prev) => ({
                      ...prev,
                      datePreset: "custom",
                      fromDate: iso,
                      toDate:
                        iso && prev.toDate && prev.toDate < iso
                          ? ""
                          : prev.toDate,
                    }))
                  }
                />
              </DrawerField>
              <DrawerField>
                <DrawerLabel htmlFor="policy-filter-to-date">
                  To Date
                </DrawerLabel>
                <DatePicker
                  id="policy-filter-to-date"
                  value={draft.toDate}
                  minDate={draft.fromDate || undefined}
                  onChange={(iso) =>
                    setDraft((prev) => ({
                      ...prev,
                      datePreset: "custom",
                      toDate: iso,
                    }))
                  }
                />
              </DrawerField>
            </div>
          )}
        </DrawerBody>

        <DrawerFooter>
          <Button type="button" variant="outline" onClick={handleReset}>
            Reset
          </Button>
          <Button
            type="button"
            onClick={handleApply}
            className="bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]"
          >
            Apply Filters
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
