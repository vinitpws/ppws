"use client";

import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { AppSelect, type AppSelectOption } from "@/components/ui/app-select";
import {
  FormFieldError,
  FormFieldLabel,
  FormSectionCard,
} from "@/components/ui/form-primitives";
import {
  BAJAJ_AIR_AMBULANCE_AMOUNTS,
  BAJAJ_CB_OPTIONS,
  BAJAJ_DEDUCTIBLE_OPTIONS,
  BAJAJ_DURATION_OPTIONS,
  BAJAJ_PED_WAITING_OPTIONS,
  BAJAJ_POST_HOSP_OPTIONS,
  BAJAJ_PRE_HOSP_OPTIONS,
  BAJAJ_SPECIFIC_DISEASE_OPTIONS,
  BAJAJ_SUPER_CB_OPTIONS,
  BAJAJ_YES_NO_OPTIONS,
  isLockedDefaultBajajRider,
} from "@/components/quotation/quick/bajaj/bajaj-quick-validation";
import { formatZoneDisplay, ZONE_LABEL_MAP } from "@/utils/zone.utils";
import {
  formatExternalMedicalAidDisplay,
  isExternalMedicalAidRider,
  isHiddenBajajUiRider,
} from "@/utils/external-medical-aid";
import { cn } from "@/lib/utils";
import type {
  BajajQuickFormValues,
  BajajRiderOption,
  PostOfficeEntry,
  ZoneCode,
} from "@/types/quick-quotation";
import { FileText, Loader2 } from "lucide-react";

interface BajajQuickPolicyDetailsSectionProps {
  values: BajajQuickFormValues;
  companyName?: string;
  categoryName?: string;
  selectedSubProductName?: string;
  productOptions: AppSelectOption[];
  subProductOptions: AppSelectOption[];
  sumInsuredOptions: AppSelectOption[];
  loadingProducts?: boolean;
  loadingSubProducts?: boolean;
  loadingSumInsured?: boolean;
  loadingPincode?: boolean;
  postOffices?: PostOfficeEntry[];
  selectedPostOfficeIdx?: number;
  onSelectPostOffice?: (index: number) => void;
  riders: BajajRiderOption[];
  loadingRiders?: boolean;
  selectedRiders: string[];
  riderAmounts?: Record<string, string>;
  errors: Record<string, string>;
  onProductChange: (uuid: string) => void;
  onSubProductChange: (uuid: string) => void;
  onPincodeChange: (pincode: string) => void;
  onDurationChange: (duration: "1" | "2" | "3" | "4" | "5") => void;
  onSumInsuredChange: (si: string) => void;
  onFieldChange: (patch: Partial<BajajQuickFormValues>) => void;
  onToggleRider: (rider: BajajRiderOption) => void;
  onRiderAmountChange?: (flagKey: string, amount: string) => void;
}

function SectionSubHeader({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2 pt-2">
      <span className="h-3.5 w-[3px] rounded-full bg-[#0284C7]" />
      <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-[#0284C7]">
        {title}
      </h4>
    </div>
  );
}

export function BajajQuickPolicyDetailsSection({
  values,
  companyName = "BAJAJ GENERAL INSURANCE COMPANY",
  categoryName = "HEALTH",
  selectedSubProductName = "",
  productOptions,
  subProductOptions,
  sumInsuredOptions,
  loadingProducts = false,
  loadingSubProducts = false,
  loadingSumInsured = false,
  loadingPincode = false,
  postOffices = [],
  selectedPostOfficeIdx = 0,
  onSelectPostOffice,
  riders,
  loadingRiders = false,
  selectedRiders,
  riderAmounts = {},
  errors,
  onProductChange,
  onSubProductChange,
  onPincodeChange,
  onDurationChange,
  onSumInsuredChange,
  onFieldChange,
  onToggleRider,
  onRiderAmountChange,
}: BajajQuickPolicyDetailsSectionProps) {
  const [showRidersBox, setShowRidersBox] = useState(true);
  const isPlan9Selected =
    selectedSubProductName.toUpperCase().includes("9") ||
    selectedSubProductName.toUpperCase().includes("PLAN 9") ||
    selectedSubProductName.toUpperCase().includes("SUPREME") ||
    (!selectedSubProductName.toUpperCase().includes("PLAN 1") &&
      !selectedSubProductName.toUpperCase().includes("PLAN 2") &&
      Boolean(values.sub_product_uuid));

  const durationOptions = isPlan9Selected
    ? BAJAJ_DURATION_OPTIONS
    : BAJAJ_DURATION_OPTIONS.filter((opt) => Number(opt.value) <= 3);

  const isFamilyFloater = values.family_type === "FAMILY";
  const visibleRiders = riders.filter((r) => {
    if (isHiddenBajajUiRider(r)) return false;
    if (
      isFamilyFloater &&
      (r.flagKey === "instaShield" ||
        r.name.toLowerCase().includes("insta"))
    ) {
      return false;
    }
    return isPlan9Selected ? true : !isExternalMedicalAidRider(r);
  });

  return (
    <FormSectionCard
      title="2. Company & Product Selection"
      description="Insurance provider, product category, plan variant, and Plan 9 features."
      icon={FileText}
      brandTone="blue"
    >
      <div className="space-y-5">
        {/* Read-only Company & Category Row matching GC */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
          <div>
            <FormFieldLabel
              required
              tooltip="Automatically resolved to Bajaj General Insurance Company for this quote."
              brandTone="blue"
            >
              Insurance Company
            </FormFieldLabel>
            <Input
              disabled
              value={companyName}
              className="h-11 rounded-lg border-[var(--input-border)] bg-[var(--surface-muted)] text-[var(--text-primary)] font-semibold"
            />
          </div>

          <div>
            <FormFieldLabel
              required
              tooltip="Active product category for this Bajaj quotation."
              brandTone="blue"
            >
              Product Category Name
            </FormFieldLabel>
            <Input
              disabled
              value={categoryName}
              className="h-11 rounded-lg border-[var(--input-border)] bg-[var(--surface-muted)] text-[var(--text-primary)] font-semibold"
            />
          </div>

          <div>
            <FormFieldLabel
              required
              tooltip="Select the Bajaj health product matching your chosen Family Type (Floater vs Individual)."
              brandTone="blue"
            >
              Product Name
            </FormFieldLabel>
            <AppSelect
              options={productOptions}
              value={values.product_uuid}
              onChange={onProductChange}
              placeholder="Select Bajaj Product"
              isLoading={loadingProducts}
              error={Boolean(errors.product_uuid)}
            />
            <FormFieldError message={errors.product_uuid} />
          </div>
        </div>

        {/* Sub Product & Family Sum Insured Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          <div>
            <FormFieldLabel
              required
              tooltip="Select the plan variant (Plan 1/2 supports 1–3 year tenure; MHCP Plan 9 supports 1–5 years)."
              brandTone="blue"
            >
              Sub Product / Plan Variant
            </FormFieldLabel>
            <AppSelect
              options={subProductOptions}
              value={values.sub_product_uuid}
              onChange={onSubProductChange}
              placeholder={
                values.product_uuid
                  ? "Select Sub Product"
                  : "Select Product First"
              }
              disabled={!values.product_uuid}
              isLoading={loadingSubProducts}
              error={Boolean(errors.sub_product_uuid)}
            />
            <FormFieldError message={errors.sub_product_uuid} />
          </div>

          {values.family_type === "FAMILY" && (
            <div>
              <FormFieldLabel
                required
                tooltip="Shared Sum Insured across all covered family members in Family Floater plans."
                brandTone="blue"
              >
                Family Sum Insured (Shared Cover)
              </FormFieldLabel>
              <AppSelect
                options={sumInsuredOptions}
                value={values.sum_insured}
                onChange={onSumInsuredChange}
                placeholder={
                  values.sub_product_uuid
                    ? "Select Sum Insured"
                    : "Select Sub Product First"
                }
                disabled={!values.sub_product_uuid}
                isLoading={loadingSumInsured}
                error={Boolean(errors.sum_insured)}
              />
              <FormFieldError message={errors.sum_insured} />
            </div>
          )}
        </div>

        {/* TENURE */}
        <div className="space-y-3">
          <SectionSubHeader title="Tenure" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <FormFieldLabel
                required
                tooltip="Choose 1–3 years for Plan 1/2 or 1–5 years for MHCP Plan 9."
                brandTone="blue"
              >
                Tenure
              </FormFieldLabel>
              <AppSelect
                options={durationOptions}
                value={values.duration}
                onChange={(val) =>
                  onDurationChange(val as "1" | "2" | "3" | "4" | "5")
                }
                placeholder="Select Tenure"
                searchable={false}
                error={Boolean(errors.duration)}
              />
              <FormFieldError message={errors.duration} />
            </div>
          </div>
        </div>

        {/* LOCATION DETAILS */}
        <div className="space-y-3">
          <SectionSubHeader title="Location Details" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <FormFieldLabel
                required
                tooltip="Enter a valid 6-digit Indian pincode (cannot start with 0) to auto-resolve City, State, and Bajaj Zone."
                brandTone="blue"
              >
                Pincode
              </FormFieldLabel>
              <div className="relative">
                <Input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  value={values.pincode}
                  onChange={(e) =>
                    onPincodeChange(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="Enter 6-digit pincode"
                  className={cn(
                    "h-11 rounded-lg border-[#CBD5E1] pr-10",
                    errors.pincode && "border-[#C83E4D]"
                  )}
                />
                {loadingPincode && (
                  <Loader2 className="absolute right-3 top-3.5 h-4 w-4 animate-spin text-[#205F99]" />
                )}
              </div>
              <FormFieldError message={errors.pincode} />
            </div>

            {postOffices.length > 1 && (
              <div>
                <FormFieldLabel>Area / Post Office</FormFieldLabel>
                <AppSelect
                  options={postOffices.map((po, idx) => ({
                    label: `${po.Name || po.District || "Area"} (${po.District || po.State || ""})`,
                    value: String(idx),
                  }))}
                  value={String(selectedPostOfficeIdx)}
                  onChange={(val) => onSelectPostOffice?.(Number(val))}
                  placeholder="Select Area"
                  searchable
                />
              </div>
            )}

            <div>
              <FormFieldLabel>City</FormFieldLabel>
              <Input
                type="text"
                value={values.city || ""}
                readOnly
                disabled
                placeholder="City name"
                className="h-11 rounded-lg border-[#CBD5E1] bg-slate-50 cursor-not-allowed text-[#475569]"
              />
              <FormFieldError message={errors.city} />
            </div>

            <div>
              <FormFieldLabel>State</FormFieldLabel>
              <Input
                type="text"
                value={values.state || ""}
                readOnly
                disabled
                placeholder="State name"
                className="h-11 rounded-lg border-[#CBD5E1] bg-slate-50 cursor-not-allowed text-[#475569]"
              />
              <FormFieldError message={errors.state} />
            </div>

            <div>
              <FormFieldLabel>Zone</FormFieldLabel>
              <Input
                type="text"
                value={
                  values.zone
                    ? ZONE_LABEL_MAP[values.zone as ZoneCode] ??
                      formatZoneDisplay(values.zone)
                    : ""
                }
                readOnly
                disabled
                placeholder="Auto-filled Zone"
                className="h-11 rounded-lg border-[#CBD5E1] bg-slate-50 cursor-not-allowed text-[#475569]"
              />
              <FormFieldError message={errors.zone} />
            </div>
          </div>
        </div>

        {/* WAITING PERIODS */}
        <div className="space-y-3">
          <SectionSubHeader title="Waiting Periods" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <FormFieldLabel>PED Waiting Period</FormFieldLabel>
              <AppSelect
                options={BAJAJ_PED_WAITING_OPTIONS}
                value={values.ped_waiting_period || "36"}
                onChange={(val) => onFieldChange({ ped_waiting_period: val })}
                placeholder="36 Months"
                searchable={false}
              />
            </div>

            <div>
              <FormFieldLabel>Pre-Hospitalization</FormFieldLabel>
              <AppSelect
                options={BAJAJ_PRE_HOSP_OPTIONS}
                value={values.pre_hospitalization_expense || "60"}
                onChange={(val) =>
                  onFieldChange({ pre_hospitalization_expense: val })
                }
                placeholder="60 Days"
                searchable={false}
              />
            </div>

            <div>
              <FormFieldLabel>Post-Hospitalization</FormFieldLabel>
              <AppSelect
                options={BAJAJ_POST_HOSP_OPTIONS}
                value={values.post_hospitalization_expense || "90"}
                onChange={(val) =>
                  onFieldChange({ post_hospitalization_expense: val })
                }
                placeholder="90 Days"
                searchable={false}
              />
            </div>

            <div>
              <FormFieldLabel>Specific Disease Waiting</FormFieldLabel>
              <AppSelect
                options={BAJAJ_SPECIFIC_DISEASE_OPTIONS}
                value={values.specific_disease_waiting_period || "12"}
                onChange={(val) =>
                  onFieldChange({ specific_disease_waiting_period: val })
                }
                placeholder="12 Months"
                searchable={false}
              />
            </div>
          </div>
        </div>

        {/* PLAN 9 ADDITIONAL FEATURES */}
        {isPlan9Selected && (
          <div className="space-y-3">
            <SectionSubHeader
              title={
                selectedSubProductName
                  ? `${selectedSubProductName} Additional Features`
                  : "Plan 9 Additional Features"
              }
            />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <FormFieldLabel>Voluntary Aggregate Deductible</FormFieldLabel>
                <AppSelect
                  options={BAJAJ_DEDUCTIBLE_OPTIONS}
                  value={values.deductible || ""}
                  onChange={(val) => onFieldChange({ deductible: val })}
                  placeholder="Select Voluntary Aggregate Deductible"
                  searchable={false}
                />
              </div>

              <div>
                <FormFieldLabel>Consumable</FormFieldLabel>
                <AppSelect
                  options={BAJAJ_YES_NO_OPTIONS}
                  value={values.consumable || "No"}
                  onChange={(val) => onFieldChange({ consumable: val })}
                  placeholder="No"
                  searchable={false}
                />
              </div>

              <div>
                <FormFieldLabel>Super Cumulative Bonus</FormFieldLabel>
                <AppSelect
                  options={BAJAJ_SUPER_CB_OPTIONS}
                  value={values.super_cumulative_bonus || ""}
                  onChange={(val) =>
                    onFieldChange({ super_cumulative_bonus: val })
                  }
                  placeholder="Select Super Cumulative Bonus"
                  searchable={false}
                />
              </div>

              <div>
                <FormFieldLabel>Cumulative Bonus Option</FormFieldLabel>
                <AppSelect
                  options={BAJAJ_CB_OPTIONS}
                  value={values.cumulative_bonus_options || "Not Applicable"}
                  onChange={(val) =>
                    onFieldChange({ cumulative_bonus_options: val })
                  }
                  placeholder="Not Applicable"
                  searchable={false}
                />
              </div>

              <div>
                <FormFieldLabel>Procedure-wise Sub Limit</FormFieldLabel>
                <AppSelect
                  options={BAJAJ_YES_NO_OPTIONS}
                  value={values.procedure_wise_sub_limit || "No"}
                  onChange={(val) =>
                    onFieldChange({ procedure_wise_sub_limit: val })
                  }
                  placeholder="No"
                  searchable={false}
                />
              </div>

              <div>
                <FormFieldLabel>Double Sum Insured Benefit</FormFieldLabel>
                <AppSelect
                  options={BAJAJ_YES_NO_OPTIONS}
                  value={values.double_sum_insured_benefit || "No"}
                  onChange={(val) =>
                    onFieldChange({ double_sum_insured_benefit: val })
                  }
                  placeholder="No"
                  searchable={false}
                />
              </div>
            </div>
          </div>
        )}
        {/* ADD RIDERS (Inside Policy Section) */}
        <div className="space-y-3.5 pt-2">
          <label className="inline-flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[#0277BD] dark:text-sky-300 cursor-pointer select-none shadow-2xs">
            <Checkbox
              checked={showRidersBox}
              onCheckedChange={(val) => setShowRidersBox(Boolean(val))}
              className="border-[#205F99]/60 data-[state=checked]:bg-[#205F99] data-[state=checked]:border-[#205F99]"
            />
            <span>
              Add Riders ({values.family_type === "FAMILY" ? "Floater" : "Individual"}) (
              {visibleRiders.length} available)
            </span>
          </label>

          {showRidersBox && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 sm:p-4 2xl:p-5 space-y-3.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0277BD] dark:text-sky-300">
                AVAILABLE RIDERS (
                {values.family_type === "FAMILY"
                  ? "APPLIED TO ALL FAMILY MEMBERS"
                  : "APPLIED TO SELECTED MEMBERS"}
                ):
              </p>

              {loadingRiders ? (
                <p className="text-xs text-[var(--text-secondary)]">
                  Loading available riders...
                </p>
              ) : visibleRiders.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">
                  Select a Sub Product above to view available riders and add-ons.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[...visibleRiders]
                    .sort((a, b) => a.name.localeCompare(b.name))
                    .map((rider) => {
                      const isExtAid = isExternalMedicalAidRider(rider);
                      const locked =
                        isExtAid
                          ? isPlan9Selected
                          : isLockedDefaultBajajRider(rider);
                      const checked =
                        locked || selectedRiders.includes(rider.uuid);
                      const isAirAmbulance =
                        rider.flagKey === "addon25" ||
                        rider.name.toLowerCase().includes("air ambulance");
                      const amountVal =
                        riderAmounts[rider.flagKey] ||
                        rider.sum_insured ||
                        "1000000";
                      const airAmbNum = Number(String(amountVal).replace(/[^\d.]/g, ""));
                      const airAmbShortLabel = Number.isFinite(airAmbNum) && airAmbNum > 0
                        ? airAmbNum >= 100000
                          ? `₹${Number((airAmbNum / 100000).toFixed(2))}L`
                          : `₹${airAmbNum.toLocaleString("en-IN")}`
                        : "₹10L";

                      return (
                        <div
                          key={rider.uuid}
                          onClick={() => {
                            if (!locked) onToggleRider(rider);
                          }}
                          className={cn(
                            "flex flex-col justify-center gap-1.5 rounded-xl border bg-[var(--surface)] px-3.5 py-2.5 transition-colors",
                            locked ? "cursor-default" : "cursor-pointer",
                            checked
                              ? "border-[#0284C7] ring-1 ring-[#0284C7]/20"
                              : "border-[var(--border)] hover:border-[#93C5FD]"
                          )}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0 space-y-1">
                              <span className="block text-xs font-semibold text-[var(--text-primary)] leading-snug break-words">
                                {rider.name}
                              </span>
                              {(locked ||
                                isExtAid ||
                                (isAirAmbulance && checked)) && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {locked && (
                                    <span className="inline-flex items-center rounded bg-[#0284C7] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                                      INCLUDED
                                    </span>
                                  )}
                                  {isAirAmbulance && checked && (
                                    locked ? (
                                      <span className="inline-flex items-center rounded border border-[#BFDBFE] bg-[#EAF3FA]/80 px-1.5 py-0.5 text-[10px] font-semibold text-[#0277BD] whitespace-nowrap dark:border-sky-800/60 dark:bg-sky-950/35 dark:text-sky-300">
                                        Cover Limit: {airAmbShortLabel}
                                      </span>
                                    ) : (
                                      <div
                                        className="inline-flex items-center gap-1.5 whitespace-nowrap"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <span className="text-[10.5px] font-semibold text-[var(--text-secondary)] shrink-0">
                                          Cover Limit:
                                        </span>
                                        <div className="w-[110px]">
                                          <AppSelect
                                            options={BAJAJ_AIR_AMBULANCE_AMOUNTS}
                                            value={amountVal}
                                            size="sm"
                                            searchable={false}
                                            onChange={(val) =>
                                              onRiderAmountChange?.(
                                                rider.flagKey,
                                                val
                                              )
                                            }
                                            className="h-7 text-[11px]"
                                          />
                                        </div>
                                      </div>
                                    )
                                  )}
                                  {isExtAid && (
                                    <span className="text-[10.5px] font-semibold text-[#0277BD] dark:text-sky-300">
                                      {formatExternalMedicalAidDisplay(
                                        values.family_type === "FAMILY"
                                          ? values.sum_insured
                                          : values.members[0]?.sum_insured
                                      )}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>

                            <div
                              className="shrink-0 pt-0.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Switch
                                checked={checked}
                                disabled={locked}
                                onCheckedChange={() => {
                                  if (!locked) onToggleRider(rider);
                                }}
                                className="data-[state=checked]:bg-[#0284C7] disabled:opacity-100"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </FormSectionCard>
  );
}
