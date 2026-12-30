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
  AIR_AMBULANCE_COVER_OPTIONS,
  CUMULATIVE_BONUS_OPTIONS,
  DURATION_OPTIONS,
  MEDICAL_CONDITION_ITEMS,
  PED_WAITING_PERIOD_OPTIONS,
  PLAN_9_DURATION_OPTIONS,
  POST_HOSPITALIZATION_OPTIONS,
  PRE_HOSPITALIZATION_OPTIONS,
  SPECIFIC_DISEASE_WAITING_OPTIONS,
  SUPER_CUMULATIVE_BONUS_OPTIONS,
  VOLUNTARY_AGGREGATE_DEDUCTIBLE_OPTIONS,
  VOLUNTARY_CO_PAY_OPTIONS,
  YES_NO_OPTIONS,
  ZONE_BADGE,
} from "@/components/quotation/full/bajaj/bajaj-full.constants";
import { isLockedDefaultBajajFullRider } from "@/components/quotation/full/bajaj/bajaj-full.validation";
import { detectIsPlan9 } from "@/components/quotation/full/bajaj/bajaj-full.initial";
import {
  formatExternalMedicalAidDisplay,
  isExternalMedicalAidRider,
  isHiddenBajajUiRider,
} from "@/utils/external-medical-aid";
import { formatZoneDisplay, getZoneCodeValue } from "@/utils/zone.utils";
import { cn } from "@/lib/utils";
import type {
  BajajFullFormValues,
  BajajMedicalConditions,
} from "@/types/full-quotation";
import type { BajajRiderOption, PostOfficeEntry } from "@/types/quick-quotation";
import {
  AlertTriangle,
  FileText,
  HeartPulse,
  Loader2,
  MapPin,
} from "lucide-react";

interface BajajPolicyDetailsSectionProps {
  values: BajajFullFormValues;
  selectedSubProductName?: string;
  selectedSubProductRaw?: Record<string, any>;
  categoryOptions: AppSelectOption[];
  productOptions: AppSelectOption[];
  subProductOptions: AppSelectOption[];
  sumInsuredOptions: AppSelectOption[];
  loadingCategories?: boolean;
  loadingProducts?: boolean;
  loadingSubProducts?: boolean;
  loadingSumInsured?: boolean;
  loadingPincode?: boolean;
  postOffices?: PostOfficeEntry[];
  selectedPostOfficeIdx?: number;
  onSelectPostOffice?: (index: number) => void;
  riders: BajajRiderOption[];
  loadingRiders?: boolean;
  errors: Record<string, string>;
  onCategoryChange: (uuid: string) => void;
  onProductChange: (uuid: string) => void;
  onSubProductChange: (uuid: string) => void;
  onPincodeChange: (pin: string) => void;
  onDurationChange: (duration: string) => void;
  onSumInsuredChange: (si: string) => void;
  onFieldChange: (patch: Partial<BajajFullFormValues>) => void;
  onToggleRider: (rider: BajajRiderOption) => void;
  onRiderAmountChange: (flagKey: string, amount: string) => void;
  onMedicalConditionChange: (
    key: keyof BajajMedicalConditions,
    checked: boolean
  ) => void;
}

function SectionSubHeader({
  title,
  badge,
}: {
  title: string;
  badge?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
      <div className="flex items-center gap-2">
        <span className="h-3.5 w-[3px] rounded-full bg-[#0284C7]" />
        <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-[#0284C7] dark:text-sky-400">
          {title}
        </h4>
      </div>
      {badge}
    </div>
  );
}

export function BajajPolicyDetailsSection({
  values,
  selectedSubProductName = "",
  selectedSubProductRaw,
  categoryOptions,
  productOptions,
  subProductOptions,
  sumInsuredOptions,
  loadingCategories = false,
  loadingProducts = false,
  loadingSubProducts = false,
  loadingSumInsured = false,
  loadingPincode = false,
  postOffices = [],
  selectedPostOfficeIdx = 0,
  onSelectPostOffice,
  riders,
  loadingRiders = false,
  errors,
  onCategoryChange,
  onProductChange,
  onSubProductChange,
  onPincodeChange,
  onDurationChange,
  onSumInsuredChange,
  onFieldChange,
  onToggleRider,
  onRiderAmountChange,
  onMedicalConditionChange,
}: BajajPolicyDetailsSectionProps) {
  const [showRidersBox, setShowRidersBox] = useState(true);

  const isPlan9 = detectIsPlan9(
    selectedSubProductName || values.sub_plan || values.plan,
    selectedSubProductRaw
  );
  const durationOptions = isPlan9 ? PLAN_9_DURATION_OPTIONS : DURATION_OPTIONS;

  const zoneCode =
    getZoneCodeValue(values.zone) || (values.zone as "1" | "2" | "3" | "");
  const zoneMeta =
    zoneCode === "1" || zoneCode === "2" || zoneCode === "3"
      ? ZONE_BADGE[zoneCode]
      : null;

  const hasAnyMedicalCondition =
    values.medical_conditions.asthma ||
    values.medical_conditions.cholesterol ||
    values.medical_conditions.hypertension ||
    values.medical_conditions.diabetes ||
    values.medical_conditions.obesity ||
    values.medical_conditions.hypothyroidism;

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
    return isPlan9 ? true : !isExternalMedicalAidRider(r);
  });
  const instaShieldRider = visibleRiders.find(
    (r) =>
      r.flagKey === "instaShield" ||
      r.name.toLowerCase().includes("insta")
  );
  const isInstaShieldEnabled =
    values.rider_flags?.instaShield === "Y" ||
    Boolean(
      instaShieldRider && values.selected_riders.includes(instaShieldRider.uuid)
    );

  return (
    <FormSectionCard
      title="2. Policy, Location & Plan Features"
      description="Configure Bajaj product variant, pincode zone, waiting periods, Plan 9 benefits, and riders."
      icon={FileText}
      brandTone="blue"
    >
      <div className="space-y-5">
        {/* Product & Cover Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {!values.lockCategory && (
            <div data-error-key="category_uuid">
              <FormFieldLabel required>Product Category</FormFieldLabel>
              <AppSelect
                options={categoryOptions}
                value={values.category_uuid}
                onChange={onCategoryChange}
                placeholder="Select Category"
                isLoading={loadingCategories}
                error={Boolean(errors.category_uuid)}
              />
              <FormFieldError message={errors.category_uuid} />
            </div>
          )}

          <div data-error-key="product_uuid">
            <FormFieldLabel required>Product Name</FormFieldLabel>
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

          <div data-error-key="sub_product_uuid">
            <FormFieldLabel required>Sub Product / Plan Variant</FormFieldLabel>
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
            <div data-error-key="sum_insured">
              <FormFieldLabel required>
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
            <div data-error-key="duration">
              <FormFieldLabel required>Tenure</FormFieldLabel>
              <AppSelect
                options={durationOptions}
                value={values.duration}
                onChange={onDurationChange}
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
          <SectionSubHeader
            title="Location Details"
            badge={
              zoneMeta ? (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold",
                    zoneMeta.badgeClass
                  )}
                >
                  <MapPin className="h-3 w-3" />
                  {zoneMeta.label}
                </span>
              ) : undefined
            }
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div data-error-key="pin_code">
              <FormFieldLabel required>Pincode</FormFieldLabel>
              <div className="relative">
                <Input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  value={values.pin_code}
                  onChange={(e) =>
                    onPincodeChange(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="Enter 6-digit pincode"
                  className={cn(
                    "h-11 rounded-lg border-[var(--input-border)] pr-10",
                    errors.pin_code && "border-[#C83E4D]"
                  )}
                />
                {loadingPincode && (
                  <Loader2 className="absolute right-3 top-3.5 h-4 w-4 animate-spin text-[#205F99]" />
                )}
              </div>
              <FormFieldError message={errors.pin_code} />
            </div>

            {postOffices.length > 1 && (
              <div>
                <FormFieldLabel required={false}>
                  Area / Post Office
                </FormFieldLabel>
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

            <div data-error-key="city">
              <FormFieldLabel required>City</FormFieldLabel>
              <Input
                type="text"
                value={values.city || ""}
                readOnly
                disabled
                placeholder="City name"
                className={cn(
                  "h-11 rounded-lg border-[var(--input-border)] bg-slate-50 dark:bg-slate-900/50 cursor-not-allowed text-[var(--text-body)]",
                  errors.city && "border-[#C83E4D]"
                )}
              />
              <FormFieldError message={errors.city} />
            </div>

            <div data-error-key="state">
              <FormFieldLabel required>State</FormFieldLabel>
              <Input
                type="text"
                value={values.state || ""}
                readOnly
                disabled
                placeholder="State name"
                className={cn(
                  "h-11 rounded-lg border-[var(--input-border)] bg-slate-50 dark:bg-slate-900/50 cursor-not-allowed text-[var(--text-body)]",
                  errors.state && "border-[#C83E4D]"
                )}
              />
              <FormFieldError message={errors.state} />
            </div>

            <div data-error-key="zone">
              <FormFieldLabel required>Zone</FormFieldLabel>
              <Input
                type="text"
                value={
                  values.zone
                    ? zoneMeta?.label || formatZoneDisplay(values.zone)
                    : ""
                }
                readOnly
                disabled
                placeholder="Auto-filled Zone"
                className={cn(
                  "h-11 rounded-lg border-[var(--input-border)] bg-slate-50 dark:bg-slate-900/50 cursor-not-allowed text-[var(--text-body)]",
                  errors.zone && "border-[#C83E4D]"
                )}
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
              <FormFieldLabel required={false}>
                PED Waiting Period
              </FormFieldLabel>
              <AppSelect
                options={PED_WAITING_PERIOD_OPTIONS}
                value={values.ped_waiting_period}
                onChange={(val) => onFieldChange({ ped_waiting_period: val })}
                placeholder="36 Months"
                searchable={false}
              />
            </div>

            <div>
              <FormFieldLabel required={false}>
                Pre-Hospitalization
              </FormFieldLabel>
              <AppSelect
                options={PRE_HOSPITALIZATION_OPTIONS}
                value={values.pre_hospitalization}
                onChange={(val) => onFieldChange({ pre_hospitalization: val })}
                placeholder="60 Days"
                searchable={false}
              />
            </div>

            <div>
              <FormFieldLabel required={false}>
                Post-Hospitalization
              </FormFieldLabel>
              <AppSelect
                options={POST_HOSPITALIZATION_OPTIONS}
                value={values.post_hospitalization}
                onChange={(val) => onFieldChange({ post_hospitalization: val })}
                placeholder="90 Days"
                searchable={false}
              />
            </div>

            <div>
              <FormFieldLabel required={false}>
                Specific Disease Waiting
              </FormFieldLabel>
              <AppSelect
                options={SPECIFIC_DISEASE_WAITING_OPTIONS}
                value={values.specific_disease_waiting}
                onChange={(val) =>
                  onFieldChange({ specific_disease_waiting: val })
                }
                placeholder="12 Months"
                searchable={false}
              />
            </div>
          </div>
        </div>

        {/* PLAN 9 ADDITIONAL FEATURES */}
        {isPlan9 && (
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
                <FormFieldLabel required={false}>
                  Voluntary Aggregate Deductible
                </FormFieldLabel>
                <AppSelect
                  options={VOLUNTARY_AGGREGATE_DEDUCTIBLE_OPTIONS}
                  value={values.voluntary_aggregate_deductible}
                  onChange={(val) =>
                    onFieldChange({ voluntary_aggregate_deductible: val })
                  }
                  placeholder="Select Voluntary Aggregate Deductible"
                  searchable={false}
                />
              </div>

              <div>
                <FormFieldLabel required={false}>Voluntary Co-Pay</FormFieldLabel>
                <AppSelect
                  options={VOLUNTARY_CO_PAY_OPTIONS}
                  value={values.voluntary_co_pay}
                  onChange={(val) => onFieldChange({ voluntary_co_pay: val })}
                  placeholder="Not Applicable"
                  searchable={false}
                />
              </div>

              <div>
                <FormFieldLabel required={false}>Consumable</FormFieldLabel>
                <AppSelect
                  options={YES_NO_OPTIONS}
                  value={values.consumable}
                  onChange={(val) => onFieldChange({ consumable: val })}
                  placeholder="No"
                  searchable={false}
                />
              </div>

              <div>
                <FormFieldLabel required={false}>
                  Super Cumulative Bonus
                </FormFieldLabel>
                <AppSelect
                  options={SUPER_CUMULATIVE_BONUS_OPTIONS}
                  value={values.super_cumulative_bonus}
                  onChange={(val) =>
                    onFieldChange({ super_cumulative_bonus: val })
                  }
                  placeholder="Select Super Cumulative Bonus"
                  searchable={false}
                />
              </div>

              <div>
                <FormFieldLabel required={false}>
                  Cumulative Bonus Option
                </FormFieldLabel>
                <AppSelect
                  options={CUMULATIVE_BONUS_OPTIONS}
                  value={values.cumulative_bonus_options}
                  onChange={(val) =>
                    onFieldChange({ cumulative_bonus_options: val })
                  }
                  placeholder="Not Applicable"
                  searchable={false}
                />
              </div>

              <div>
                <FormFieldLabel required={false}>
                  Procedure-wise Sub Limit
                </FormFieldLabel>
                <AppSelect
                  options={YES_NO_OPTIONS}
                  value={values.procedure_wise_sub_limit}
                  onChange={(val) =>
                    onFieldChange({ procedure_wise_sub_limit: val })
                  }
                  placeholder="No"
                  searchable={false}
                />
              </div>

              <div>
                <FormFieldLabel required={false}>
                  Double Sum Insured Benefit
                </FormFieldLabel>
                <AppSelect
                  options={YES_NO_OPTIONS}
                  value={values.double_sum_insured_benefit}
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

        {/* ADD RIDERS (Inside Policy Section — matching Quick Quote style) */}
        <div className="space-y-4 pt-2">
          <label className="inline-flex items-center gap-2.5 rounded-lg border border-[#93C5FD] dark:border-sky-800 bg-[#EAF3FA] dark:bg-sky-950/60 px-3.5 py-2 text-xs font-bold text-[#0277BD] dark:text-sky-300 cursor-pointer select-none">
            <Checkbox
              checked={showRidersBox}
              onCheckedChange={(val) => setShowRidersBox(Boolean(val))}
            />
            <span>
              Add Riders ({values.family_type === "FAMILY" ? "Floater" : "Individual"}) (
              {visibleRiders.length} available)
            </span>
          </label>

          {showRidersBox && (
            <div className="rounded-xl border border-[#BFDBFE] dark:border-sky-900/60 bg-[#F4F9FD] dark:bg-sky-950/20 p-4 sm:p-5 space-y-4">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0277BD] dark:text-sky-400">
                AVAILABLE RIDERS (
                {values.family_type === "FAMILY"
                  ? "APPLIED TO ALL FAMILY MEMBERS"
                  : "POLICY DEFAULT / CUSTOMIZABLE PER MEMBER"}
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
                      const locked = isLockedDefaultBajajFullRider(
                        rider,
                        isPlan9
                      );
                      const checked =
                        locked || values.selected_riders.includes(rider.uuid);
                      const isAirAmbulance =
                        rider.flagKey === "addon25" ||
                        rider.flagKey === "addon35" ||
                        rider.name.toLowerCase().includes("air ambulance");
                      const isExtMedical = isExternalMedicalAidRider(rider);
                      const isInstaShield =
                        rider.flagKey === "instaShield" ||
                        rider.name.toLowerCase().includes("insta");

                      const airAmbVal =
                        values.rider_amounts?.addon35 ||
                        values.rider_amounts?.addon25 ||
                        rider.sum_insured ||
                        "1000000";
                      const airAmbNum = Number(String(airAmbVal).replace(/[^\d.]/g, ""));
                      const airAmbShortLabel = Number.isFinite(airAmbNum) && airAmbNum > 0
                        ? airAmbNum >= 100000
                          ? `₹${Number((airAmbNum / 100000).toFixed(2))}L`
                          : `₹${airAmbNum.toLocaleString("en-IN")}`
                        : "₹10L";
                      const extMedDisplayText = formatExternalMedicalAidDisplay(
                        values.family_type === "FAMILY"
                          ? values.sum_insured
                          : values.members[0]?.sum_insured
                      );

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
                                isExtMedical ||
                                isInstaShield ||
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
                                            options={AIR_AMBULANCE_COVER_OPTIONS}
                                            value={airAmbVal}
                                            size="sm"
                                            searchable={false}
                                            onChange={(val) =>
                                              onRiderAmountChange("addon35", val)
                                            }
                                            className="h-7 text-[11px]"
                                          />
                                        </div>
                                      </div>
                                    )
                                  )}
                                  {isExtMedical && (
                                    <span className="text-[10.5px] font-semibold text-[#0277BD] dark:text-sky-300">
                                      {extMedDisplayText}
                                    </span>
                                  )}
                                  {isInstaShield && (
                                    <span className="inline-block rounded border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-1.5 py-0.5 text-[9.5px] font-semibold text-amber-700 dark:text-amber-300">
                                      Age ≤ 55 yrs • Opens Medical Declaration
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

              {/* 6 Medical Conditions Declaration — Shown ONLY when Insta Shield is clicked/active in Individual */}
              {!isFamilyFloater && isInstaShieldEnabled && (
                <div className="pt-3 border-t border-[#BFDBFE]/80 dark:border-sky-900/50 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <HeartPulse className="h-4 w-4 text-[#0277BD] dark:text-sky-400" />
                      <span className="text-xs font-bold text-[var(--text-primary)]">
                        Medical Conditions Declaration (Insta Shield)
                      </span>
                    </div>
                    {hasAnyMedicalCondition && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950/60 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                        <AlertTriangle className="h-3 w-3" />
                        Condition Declared
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {MEDICAL_CONDITION_ITEMS.map((item) => {
                      const checked = values.medical_conditions[item.key];
                      return (
                        <label
                          key={item.key}
                          className={cn(
                            "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer transition-colors select-none",
                            checked
                              ? "border-amber-400 bg-amber-50/80 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200"
                              : "border-[var(--input-border)] bg-[var(--surface)] text-[var(--text-body)] hover:border-[#0284C7]"
                          )}
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(val) =>
                              onMedicalConditionChange(item.key, Boolean(val))
                            }
                          />
                          <span>{item.label}</span>
                        </label>
                      );
                    })}

                    <label
                      className={cn(
                        "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer transition-colors select-none",
                        values.medical_conditions.noneOfTheAbove
                          ? "border-emerald-400 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200"
                          : "border-[var(--input-border)] bg-[var(--surface)] text-[var(--text-body)] hover:border-emerald-400"
                      )}
                    >
                      <Checkbox
                        checked={values.medical_conditions.noneOfTheAbove}
                        onCheckedChange={(val) =>
                          onMedicalConditionChange("noneOfTheAbove", Boolean(val))
                        }
                      />
                      <span>None of the Above</span>
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </FormSectionCard>
  );
}
