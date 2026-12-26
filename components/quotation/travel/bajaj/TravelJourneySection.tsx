"use client";

import React, { useEffect, useMemo, useState } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { preventMobilePopoverOpenAutoFocus } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/date-picker";
import { Checkbox } from "@/components/ui/checkbox";
import { AppSelect, type AppSelectOption } from "@/components/ui/app-select";
import { FormFieldLabel, FormSectionCard } from "@/components/ui/form-primitives";
import {
  ErrMsg,
  TRAVEL_ERROR_BORDER_CLASS,
} from "@/components/quotation/travel/bajaj/TravelErrMsg";
import {
  TRAVEL_DESTINATION_COUNTRIES,
  TRAVEL_TOOLTIPS,
} from "@/components/quotation/travel/bajaj/travelConstants";
import {
  formatDateToIso,
  getNormalizedToday,
  isUsaOrCanadaCountry,
  type TravelPlanLimits,
  type TravelValidationErrors,
} from "@/components/quotation/travel/bajaj/travelValidation";
import {
  normalizeTravelPlanCategory,
  useBajajTravelPlanDetails,
  useBajajTravelPlans,
} from "@/queries/quotation/travel-quotation.queries";
import { cn } from "@/lib/utils";
import { sanitizeDigits } from "@/lib/regex";
import type {
  TravelJourneyData,
  TravelPlanDetailItem,
} from "@/types/travel-quotation";
import {
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Globe2,
  Loader2,
  Plane,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";

interface TravelJourneySectionProps {
  journey: TravelJourneyData;
  errors: TravelValidationErrors;
  onChange: (field: keyof TravelJourneyData, value: any) => void;
  onPlanLimitsChange?: (limits: TravelPlanLimits | undefined) => void;
  onPlanDetailChange?: (detail: TravelPlanDetailItem | null) => void;
}

/**
 * Journey & cascading plan selection section (`ACE` / `NON ACE` -> Plan -> Area -> Plan Limits & Covers)
 * with synchronized dates/duration, multi-country selection, and inline validation.
 */
export function TravelJourneySection({
  journey,
  errors,
  onChange,
  onPlanLimitsChange,
  onPlanDetailChange,
}: TravelJourneySectionProps) {
  const [countryPopoverOpen, setCountryPopoverOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");
  const [coversExpanded, setCoversExpanded] = useState(true);

  const plansQuery = useBajajTravelPlans();
  const plansResponse = plansQuery.data;
  const planDetailsQuery = useBajajTravelPlanDetails(
    journey.planName,
    Boolean(journey.planName?.trim())
  );
  const planDetailsResponse = planDetailsQuery.data;

  // 1. Plan Category Options ("NON ACE", "ACE", normalizing legacy "BASIC" -> "NON ACE")
  const planCategoryOptions = useMemo<AppSelectOption[]>(() => {
    const rawCats = plansResponse?.data?.plan_category ?? ["NON ACE", "ACE"];
    const seen = new Set<string>();
    const opts: AppSelectOption[] = [];
    for (const cat of rawCats) {
      const normalized = normalizeTravelPlanCategory(cat);
      if (!normalized || seen.has(normalized)) continue;
      seen.add(normalized);
      opts.push({ label: normalized, value: normalized });
    }
    if (opts.length === 0) {
      return [
        { label: "NON ACE", value: "NON ACE" },
        { label: "ACE", value: "ACE" },
      ];
    }
    return opts;
  }, [plansResponse]);

  // 2. Plan Options filtered by selected planCategory and deduplicated by plan_name
  const planOptions = useMemo<AppSelectOption[]>(() => {
    const rawData = plansResponse?.data;
    if (!rawData) return [];

    const normalizedCat = normalizeTravelPlanCategory(journey.planCategory);
    const list =
      normalizedCat === "ACE"
        ? rawData.ace_plans ?? []
        : normalizedCat === "NON ACE"
          ? rawData.non_ace_plans ?? rawData.basic_plans ?? []
          : [
              ...(rawData.non_ace_plans ?? rawData.basic_plans ?? []),
              ...(rawData.ace_plans ?? []),
            ];

    const seen = new Set<string>();
    const opts: AppSelectOption[] = [];
    for (const item of list) {
      const name = String(item?.plan_name ?? "").trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      opts.push({ label: name, value: name });
    }
    return opts;
  }, [plansResponse, journey.planCategory]);

  // 3. Area / Geographical Cover options from plansResponse.data.area_plans or deduplicated plan_details[].area_name
  const areaOptions = useMemo<AppSelectOption[]>(() => {
    const detailAreas = (planDetailsResponse?.data?.plan_details ?? [])
      .map((d) => String(d.area_name ?? "").trim())
      .filter(Boolean);
    const responseAreas = (plansResponse?.data?.area_plans ?? [])
      .map((a) => String(a ?? "").trim())
      .filter(Boolean);

    const source = detailAreas.length > 0 ? detailAreas : responseAreas;
    const seen = new Set<string>();
    const opts: AppSelectOption[] = [];
    for (const area of source) {
      const key = area.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      opts.push({ label: area, value: area });
    }
    return opts;
  }, [plansResponse, planDetailsResponse]);

  // 4. Match currentPlanDetail by area_name (case-insensitive trimmed), falling back to plan_details[0]
  const currentPlanDetail = useMemo<TravelPlanDetailItem | null>(() => {
    const details = planDetailsResponse?.data?.plan_details ?? [];
    if (details.length === 0) return null;
    const targetArea = (journey.geographicalCover ?? "").trim().toLowerCase();
    if (targetArea) {
      const matched = details.find(
        (d) => (d.area_name ?? "").trim().toLowerCase() === targetArea
      );
      if (matched) return matched;
    }
    return details[0];
  }, [planDetailsResponse, journey.geographicalCover]);

  // Emit planLimits & currentPlanDetail to parent whenever currentPlanDetail changes
  useEffect(() => {
    if (!currentPlanDetail) {
      onPlanLimitsChange?.(undefined);
      onPlanDetailChange?.(null);
      return;
    }
    onPlanLimitsChange?.({
      minAge: currentPlanDetail.min_age,
      maxAge: currentPlanDetail.max_age,
      minDays: currentPlanDetail.min_days,
      maxDays: currentPlanDetail.max_days,
    });
    onPlanDetailChange?.(currentPlanDetail);
  }, [currentPlanDetail, onPlanLimitsChange, onPlanDetailChange]);

  const todayIso = useMemo(() => formatDateToIso(getNormalizedToday()), []);
  const excludesUsaCanada = (journey.geographicalCover ?? "")
    .toLowerCase()
    .includes("excluding usa and canada");

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    return q
      ? TRAVEL_DESTINATION_COUNTRIES.filter((c) => c.toLowerCase().includes(q))
      : TRAVEL_DESTINATION_COUNTRIES;
  }, [countrySearch]);

  const toggleCountry = (country: string) => {
    const current = Array.isArray(journey.destinationCountry)
      ? journey.destinationCountry
      : [];
    const exists = current.includes(country);
    const next = exists
      ? current.filter((c) => c !== country)
      : [...current, country];
    onChange("destinationCountry", next);
  };

  const countryError = errors.destinationCountry || errors.countryName;

  // Immediate inline max_days check alongside form submit error
  const maxDaysLimit = currentPlanDetail?.max_days;
  const parsedNumDays = Number(journey.numberOfDays);
  const liveMaxDaysError =
    maxDaysLimit !== undefined &&
    String(journey.numberOfDays ?? "").trim() !== "" &&
    Number.isFinite(parsedNumDays) &&
    parsedNumDays > Number(maxDaysLimit)
      ? `Maximum trip duration for this plan is ${maxDaysLimit} days`
      : undefined;

  const daysError = liveMaxDaysError || errors.numberOfDays;
  const covers = planDetailsResponse?.data?.covers ?? [];
  const isLoadingDetails = planDetailsQuery.isFetching;
  const showPlanSummaryCard =
    Boolean(journey.planName?.trim()) &&
    Boolean(journey.geographicalCover?.trim()) &&
    Boolean(currentPlanDetail);

  return (
    <FormSectionCard
      title="2. Journey & Plan Details"
      description="Configure ACE / NON ACE plan category, travel plan, geographical cover, destination countries, and trip duration."
      icon={Plane}
      brandTone="blue"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {/* Plan Category */}
          <div>
            <FormFieldLabel
              htmlFor="travel-plan-category"
              required
              tooltip={TRAVEL_TOOLTIPS.planCategory}
              brandTone="blue"
            >
              Plan Category
            </FormFieldLabel>
            <AppSelect
              id="travel-plan-category"
              options={planCategoryOptions}
              value={normalizeTravelPlanCategory(journey.planCategory)}
              onChange={(val) => onChange("planCategory", val)}
              placeholder="Select ACE or NON ACE"
              searchable={false}
              isLoading={plansQuery.isLoading}
              error={Boolean(errors.planCategory)}
              className={cn(errors.planCategory && TRAVEL_ERROR_BORDER_CLASS)}
            />
            <ErrMsg msg={errors.planCategory} />
          </div>

          {/* Plan Name */}
          <div>
            <FormFieldLabel
              htmlFor="travel-plan-name"
              required
              tooltip={TRAVEL_TOOLTIPS.planName}
              brandTone="blue"
            >
              Plan Name
            </FormFieldLabel>
            <AppSelect
              id="travel-plan-name"
              options={planOptions}
              value={journey.planName}
              onChange={(val) => onChange("planName", val)}
              placeholder={
                journey.planCategory
                  ? "Select travel plan"
                  : "Select plan category first"
              }
              isLoading={plansQuery.isLoading || isLoadingDetails}
              disabled={!journey.planCategory}
              error={Boolean(errors.planName)}
              className={cn(errors.planName && TRAVEL_ERROR_BORDER_CLASS)}
            />
            <ErrMsg msg={errors.planName} />
          </div>

          {/* Geographical Cover / Area Plan */}
          <div>
            <FormFieldLabel
              htmlFor="travel-geo-cover"
              required
              tooltip={TRAVEL_TOOLTIPS.geographicalCover}
              brandTone="blue"
            >
              Geographical Cover
            </FormFieldLabel>
            <AppSelect
              id="travel-geo-cover"
              options={areaOptions}
              value={journey.geographicalCover}
              onChange={(val) => onChange("geographicalCover", val)}
              placeholder="Select geographical cover"
              searchable={false}
              isLoading={isLoadingDetails}
              error={Boolean(errors.geographicalCover)}
              className={cn(
                errors.geographicalCover && TRAVEL_ERROR_BORDER_CLASS
              )}
            />
            <ErrMsg msg={errors.geographicalCover} />
          </div>

          {/* Destination Countries (Multi-select Popover) */}
          <div className="sm:col-span-2 lg:col-span-3">
            <FormFieldLabel
              htmlFor="travel-destination-countries"
              required
              tooltip={TRAVEL_TOOLTIPS.destinationCountry}
              brandTone="blue"
            >
              Destination Country
            </FormFieldLabel>
            <PopoverPrimitive.Root
              open={countryPopoverOpen}
              onOpenChange={setCountryPopoverOpen}
            >
              <PopoverPrimitive.Trigger asChild>
                <button
                  id="travel-destination-countries"
                  type="button"
                  aria-expanded={countryPopoverOpen}
                  className={cn(
                    "flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border bg-[var(--surface)] px-3 py-2 text-left text-sm transition-colors cursor-pointer",
                    countryError
                      ? TRAVEL_ERROR_BORDER_CLASS
                      : "border-[var(--input-border)] hover:border-[#94A3B8]"
                  )}
                >
                  <div className="flex flex-1 flex-wrap items-center gap-1.5 min-w-0">
                    {journey.destinationCountry.length === 0 ? (
                      <span className="flex items-center gap-2 text-[var(--text-muted)]">
                        <Globe2 className="h-4 w-4 shrink-0" />
                        <span>Select destination countries...</span>
                      </span>
                    ) : (
                      journey.destinationCountry.map((country) => (
                        <span
                          key={country}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold",
                            excludesUsaCanada && isUsaOrCanadaCountry(country)
                              ? "border-red-400 bg-red-50 text-red-700 dark:bg-rose-950/60 dark:text-rose-300"
                              : "border-[#BFDBFE] bg-[#EAF3FA] text-[#205F99] dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
                          )}
                        >
                          <span>{country}</span>
                          <span
                            role="button"
                            tabIndex={0}
                            aria-label={`Remove ${country}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleCountry(country);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                e.stopPropagation();
                                toggleCountry(country);
                              }
                            }}
                            className="rounded-full p-0.5 hover:bg-black/10 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </span>
                        </span>
                      ))
                    )}
                  </div>
                  <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                </button>
              </PopoverPrimitive.Trigger>

              <PopoverPrimitive.Portal>
                <PopoverPrimitive.Content
                  align="start"
                  sideOffset={6}
                  tabIndex={-1}
                  onOpenAutoFocus={(e) =>
                    preventMobilePopoverOpenAutoFocus(
                      e,
                      e.currentTarget as HTMLElement
                    )
                  }
                  className="z-[70] w-[var(--radix-popover-trigger-width)] min-w-[260px] rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-xl outline-none"
                >
                  <div className="relative mb-2">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                    <Input
                      type="text"
                      value={countrySearch}
                      onChange={(e) => setCountrySearch(e.target.value)}
                      placeholder="Search country..."
                      className="h-9 pl-8 text-xs"
                    />
                  </div>
                  <div className="max-h-56 overflow-y-auto space-y-0.5 pr-1">
                    {filteredCountries.length === 0 ? (
                      <p className="py-4 text-center text-xs text-[var(--text-muted)]">
                        No countries matched &ldquo;{countrySearch}&rdquo;
                      </p>
                    ) : (
                      filteredCountries.map((country) => {
                        const checked =
                          journey.destinationCountry.includes(country);
                        const blockedByCover =
                          excludesUsaCanada && isUsaOrCanadaCountry(country);
                        return (
                          <label
                            key={country}
                            className={cn(
                              "flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors cursor-pointer",
                              checked
                                ? "bg-[#EAF3FA] text-[#173F5F] font-semibold dark:bg-sky-950/50 dark:text-sky-200"
                                : "hover:bg-[var(--surface-muted)] text-[var(--text-primary)]"
                            )}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <Checkbox
                                checked={checked}
                                onCheckedChange={() => toggleCountry(country)}
                              />
                              <span className="truncate">{country}</span>
                            </div>
                            {blockedByCover && (
                              <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                Excluded by cover
                              </span>
                            )}
                          </label>
                        );
                      })
                    )}
                  </div>
                </PopoverPrimitive.Content>
              </PopoverPrimitive.Portal>
            </PopoverPrimitive.Root>
            <ErrMsg msg={countryError} />
          </div>

          {/* Start Date */}
          <div>
            <FormFieldLabel
              htmlFor="travel-start-date"
              required
              tooltip={TRAVEL_TOOLTIPS.startDate}
              brandTone="blue"
            >
              Travel Start Date
            </FormFieldLabel>
            <DatePicker
              id="travel-start-date"
              value={journey.startDate}
              minDate={todayIso}
              allowFutureDates
              onChange={(iso) => onChange("startDate", iso)}
              error={Boolean(errors.startDate)}
              className={cn(errors.startDate && TRAVEL_ERROR_BORDER_CLASS)}
            />
            <ErrMsg msg={errors.startDate} />
          </div>

          {/* End Date */}
          <div>
            <FormFieldLabel
              htmlFor="travel-end-date"
              required
              tooltip={TRAVEL_TOOLTIPS.endDate}
              brandTone="blue"
            >
              Travel End Date
            </FormFieldLabel>
            <DatePicker
              id="travel-end-date"
              value={journey.endDate}
              minDate={journey.startDate || todayIso}
              allowFutureDates
              onChange={(iso) => onChange("endDate", iso)}
              error={Boolean(errors.endDate)}
              className={cn(errors.endDate && TRAVEL_ERROR_BORDER_CLASS)}
            />
            <ErrMsg msg={errors.endDate} />
          </div>

          {/* Number of Days + Max Badge */}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <FormFieldLabel
                  htmlFor="travel-num-days"
                  required
                  tooltip={TRAVEL_TOOLTIPS.numberOfDays}
                  brandTone="blue"
                >
                  No. of Days
                </FormFieldLabel>
              </div>
              {maxDaysLimit !== undefined && (
                <span className="mb-1.5 inline-flex items-center rounded-full border border-[#BFDBFE] bg-[#EAF3FA] px-2 py-0.5 text-[10px] font-bold text-[#205F99] dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
                  Max: {maxDaysLimit} Days
                </span>
              )}
            </div>
            <Input
              id="travel-num-days"
              type="text"
              inputMode="numeric"
              value={journey.numberOfDays}
              placeholder="e.g. 7"
              leftIcon={<CalendarDays className="h-4 w-4" />}
              onChange={(e) =>
                onChange("numberOfDays", sanitizeDigits(e.target.value))
              }
              className={cn(
                "h-11 rounded-lg tabular-nums",
                daysError && TRAVEL_ERROR_BORDER_CLASS
              )}
            />
            <ErrMsg msg={daysError} />
          </div>
        </div>

        {/* Selected Plan Details & Coverages Card */}
        {showPlanSummaryCard && currentPlanDetail && (
          <div className="overflow-hidden rounded-xl border border-[#BFDBFE] bg-[#F8FBFF] dark:border-sky-900/70 dark:bg-sky-950/20">
            {/* Plan Summary Info Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#BFDBFE]/70 bg-[#EAF3FA]/60 px-4 py-3 dark:border-sky-900/60 dark:bg-sky-950/40">
              <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#205F99] text-white">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-[#173F5F] dark:text-sky-100 truncate">
                    {journey.planName}
                  </p>
                  <p className="text-[11px] text-[#205F99] dark:text-sky-300 truncate">
                    Geographical Cover: {journey.geographicalCover}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {currentPlanDetail.max_days !== undefined && (
                  <span className="rounded-full border border-[#BFDBFE] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#173F5F] dark:border-sky-800 dark:bg-slate-900 dark:text-sky-200">
                    Max Travel Days: {currentPlanDetail.max_days} Days
                  </span>
                )}
                {currentPlanDetail.min_age !== undefined &&
                  currentPlanDetail.max_age !== undefined && (
                    <span className="rounded-full border border-[#BFDBFE] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#173F5F] dark:border-sky-800 dark:bg-slate-900 dark:text-sky-200">
                      Allowed Age: {currentPlanDetail.min_age} -{" "}
                      {currentPlanDetail.max_age} Years
                    </span>
                  )}
              </div>
            </div>

            {/* Collapsible Plan Coverages & Limits */}
            <div>
              <button
                type="button"
                onClick={() => setCoversExpanded((v) => !v)}
                className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-bold text-[#173F5F] hover:bg-[#EAF3FA]/40 dark:text-sky-200 dark:hover:bg-sky-950/30 transition-colors cursor-pointer"
              >
                <span>
                  Plan Coverages &amp; Limits ({covers.length})
                </span>
                {coversExpanded ? (
                  <ChevronUp className="h-4 w-4 text-[#205F99]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#205F99]" />
                )}
              </button>

              {coversExpanded && (
                <div className="border-t border-[#BFDBFE]/60 px-4 py-3 dark:border-sky-900/50">
                  {isLoadingDetails ? (
                    <div className="flex items-center justify-center gap-2 py-6 text-xs text-[var(--text-secondary)]">
                      <Loader2 className="h-4 w-4 animate-spin text-[#205F99]" />
                      <span>Loading plan coverages &amp; limits...</span>
                    </div>
                  ) : covers.length === 0 ? (
                    <p className="py-4 text-center text-xs text-[var(--text-muted)]">
                      No cover benefits listed for this plan.
                    </p>
                  ) : (
                    <>
                      {/* Desktop Table */}
                      <div className="hidden sm:block overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-[#BFDBFE]/70 text-[var(--text-secondary)] dark:border-sky-900/60">
                              <th className="py-2 pr-3 font-semibold">
                                Benefit / Cover
                              </th>
                              <th className="py-2 pr-3 font-semibold">
                                Coverage Limit
                              </th>
                              <th className="py-2 font-semibold">Deductible</th>
                            </tr>
                          </thead>
                          <tbody>
                            {covers.map((c, idx) => (
                              <tr
                                key={`${c.benefit}-${idx}`}
                                className="border-b border-[var(--border-light)] last:border-0"
                              >
                                <td className="py-2 pr-3 font-medium text-[var(--text-primary)]">
                                  {c.benefit}
                                </td>
                                <td className="py-2 pr-3 font-semibold text-[#205F99] dark:text-sky-300">
                                  {c.limit}
                                </td>
                                <td className="py-2 text-[var(--text-secondary)]">
                                  {c.deductible || "Nil"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile Cards */}
                      <div className="sm:hidden grid grid-cols-1 gap-2">
                        {covers.map((c, idx) => (
                          <div
                            key={`${c.benefit}-${idx}`}
                            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-xs space-y-1"
                          >
                            <p className="font-semibold text-[var(--text-primary)]">
                              {c.benefit}
                            </p>
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-semibold text-[#205F99] dark:text-sky-300">
                                Limit: {c.limit}
                              </span>
                              <span className="text-[var(--text-secondary)]">
                                Deductible: {c.deductible || "Nil"}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </FormSectionCard>
  );
}
