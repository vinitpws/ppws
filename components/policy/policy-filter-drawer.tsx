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
  PolicyCompanyFilter,
  PolicyDashboardFilters,
  PolicyDatePreset,
} from "@/types/policy";
import { Building2 } from "lucide-react";

export interface PolicyDrawerFilterDraft {
  companyFilter: PolicyCompanyFilter;
  rmUuid: string;
  businessType: string;
  paymentType: string;
  tenure: string;
  datePreset: PolicyDatePreset;
  startDate: string;
  endDate: string;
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
  startDate: string;
  endDate: string;
} {
  const now = new Date();
  if (preset === "today") {
    const d = formatIsoDate(now);
    return { startDate: d, endDate: d };
  }
  if (preset === "yesterday") {
    const y = new Date(now);
    y.setDate(y.getDate() - 1);
    const d = formatIsoDate(y);
    return { startDate: d, endDate: d };
  }
  if (preset === "last_7_days") {
    const start = new Date(now);
    start.setDate(start.getDate() - 6);
    return { startDate: formatIsoDate(start), endDate: formatIsoDate(now) };
  }
  if (preset === "this_month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { startDate: formatIsoDate(start), endDate: formatIsoDate(now) };
  }
  return { startDate: "", endDate: "" };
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
    companyFilter: filters.companyFilter,
    rmUuid: filters.rmUuid,
    businessType: filters.businessType,
    paymentType: filters.paymentType,
    tenure: filters.tenure,
    datePreset: filters.datePreset,
    startDate: filters.startDate,
    endDate: filters.endDate,
  });

  useEffect(() => {
    if (open) {
      setDraft({
        companyFilter: filters.companyFilter,
        rmUuid: filters.rmUuid,
        businessType: filters.businessType,
        paymentType: filters.paymentType,
        tenure: filters.tenure,
        datePreset: filters.datePreset,
        startDate: filters.startDate,
        endDate: filters.endDate,
      });
    }
  }, [open, filters]);

  const rmOptions = useMemo(
    () => [
      { label: "All Risk Managers", value: "ALL" },
      ...riskManagers.map((rm) => ({
        label: rm.branch ? `${rm.name} (${rm.branch})` : rm.name,
        value: rm.uuid,
      })),
    ],
    [riskManagers]
  );

  const extraCompanies = useMemo(
    () => companies.filter((c) => !c.isBajaj && !c.isGenerali),
    [companies]
  );

  const handlePresetChange = (preset: PolicyDatePreset) => {
    if (preset === "custom") {
      setDraft((prev) => ({ ...prev, datePreset: "custom" }));
      return;
    }
    const { startDate, endDate } = resolvePolicyDatePreset(preset);
    setDraft((prev) => ({
      ...prev,
      datePreset: preset,
      startDate,
      endDate,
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
        <DrawerHeader className="px-4 py-4 sm:px-6 sm:py-5">
          <DrawerTitle>Filter Policies</DrawerTitle>
          <DrawerDescription>
            Refine policy records by company, risk manager, business type, payment mode, tenure, or date range.
          </DrawerDescription>
        </DrawerHeader>

        <DrawerBody className="px-4 py-4 sm:px-6 sm:py-5 space-y-4">
          {/* Insurance Company Selector */}
          <DrawerField>
            <div className="flex items-center justify-between">
              <DrawerLabel className="flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-[var(--teal)]" />
                Insurance Company
              </DrawerLabel>
              {draft.companyFilter !== "PARALLEL" && (
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, companyFilter: "PARALLEL" }))
                  }
                  className="text-[11px] font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                >
                  Reset Company
                </button>
              )}
            </div>

            <Select
              value={draft.companyFilter || "PARALLEL"}
              onValueChange={(val) =>
                setDraft((prev) => ({ ...prev, companyFilter: val }))
              }
            >
              <SelectTrigger disabled={isCompaniesLoading}>
                <SelectValue placeholder="All Companies (Parallel)" />
              </SelectTrigger>
              <SelectContent searchable searchPlaceholder="Search company...">
                <SelectItem value="PARALLEL">All Companies (Parallel)</SelectItem>
                <SelectItem value="GENERALI_CENTRAL">Generali Central</SelectItem>
                <SelectItem value="BAJAJ">Bajaj General</SelectItem>
                {extraCompanies.map((comp) => (
                  <SelectItem key={comp.uuid} value={comp.uuid}>
                    {comp.insurance_company_name || comp.short_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </DrawerField>

          {/* Assigned Risk Manager (ADMIN / LEADER only) */}
          {canFilterByRm && (
            <DrawerField>
              <div className="flex items-center justify-between">
                <DrawerLabel>Risk Manager</DrawerLabel>
                {draft.rmUuid && draft.rmUuid !== "ALL" && (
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
                value={draft.rmUuid || "ALL"}
                onChange={(val) =>
                  setDraft((prev) => ({
                    ...prev,
                    rmUuid: val === "ALL" ? "" : val,
                  }))
                }
                placeholder="All Risk Managers"
                searchPlaceholder="Search Risk Manager..."
                isLoading={isRiskManagersLoading}
              />
            </DrawerField>
          )}

          {/* Business Type & Payment Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DrawerField>
              <DrawerLabel>Business Type</DrawerLabel>
              <Select
                value={draft.businessType || "ALL"}
                onValueChange={(val) =>
                  setDraft((prev) => ({
                    ...prev,
                    businessType: val === "ALL" ? "" : val,
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Types</SelectItem>
                  <SelectItem value="NEW">New</SelectItem>
                  <SelectItem value="RENEW">Renew</SelectItem>
                  <SelectItem value="PORT">Port</SelectItem>
                  <SelectItem value="ROLLOVER">Rollover</SelectItem>
                </SelectContent>
              </Select>
            </DrawerField>

            <DrawerField>
              <DrawerLabel>Payment Type</DrawerLabel>
              <Select
                value={draft.paymentType || "ALL"}
                onValueChange={(val) =>
                  setDraft((prev) => ({
                    ...prev,
                    paymentType: val === "ALL" ? "" : val,
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Payment Modes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Payment Modes</SelectItem>
                  <SelectItem value="PAYU">PayU</SelectItem>
                  <SelectItem value="FIBE">Fibe</SelectItem>
                  <SelectItem value="ONLINE">Online</SelectItem>
                  <SelectItem value="CHEQUE">Cheque</SelectItem>
                  <SelectItem value="CASH">Cash</SelectItem>
                </SelectContent>
              </Select>
            </DrawerField>
          </div>

          {/* Tenure */}
          <DrawerField>
            <DrawerLabel>Tenure</DrawerLabel>
            <Select
              value={draft.tenure || "ALL"}
              onValueChange={(val) =>
                setDraft((prev) => ({
                  ...prev,
                  tenure: val === "ALL" ? "" : val,
                }))
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="All Tenures" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Tenures</SelectItem>
                <SelectItem value="1">1 Year</SelectItem>
                <SelectItem value="2">2 Years</SelectItem>
                <SelectItem value="3">3 Years</SelectItem>
              </SelectContent>
            </Select>
          </DrawerField>

          {/* Date Preset & DatePicker Range */}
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
                  value={draft.startDate}
                  onChange={(iso) =>
                    setDraft((prev) => ({
                      ...prev,
                      datePreset: "custom",
                      startDate: iso,
                      endDate:
                        iso && prev.endDate && prev.endDate < iso
                          ? ""
                          : prev.endDate,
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
                  value={draft.endDate}
                  minDate={draft.startDate || undefined}
                  onChange={(iso) =>
                    setDraft((prev) => ({
                      ...prev,
                      datePreset: "custom",
                      endDate: iso,
                    }))
                  }
                />
              </DrawerField>
            </div>
          )}
        </DrawerBody>

        <DrawerFooter className="px-4 py-3 sm:px-6 sm:py-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
            className="flex-1 sm:flex-initial"
          >
            Reset
          </Button>
          <Button
            type="button"
            onClick={handleApply}
            className="flex-1 sm:flex-initial bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]"
          >
            Apply Filters
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
