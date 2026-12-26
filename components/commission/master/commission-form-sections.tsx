"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/ui/date-picker";
import { AppSelect, type AppSelectOption } from "@/components/ui/app-select";
import {
  FormFieldError,
  FormFieldLabel,
  FormSectionCard,
} from "@/components/ui/form-primitives";
import {
  COMMISSION_POLICY_TYPES,
  COMMISSION_RANGE_TYPES,
  getRequiredSplitYearCount,
  type CommissionFormErrors,
} from "@/components/commission/master/commission-validation";
import type {
  CommissionFormValues,
  CommissionPolicyType,
  CommissionRangeType,
  YearSplitValues,
} from "@/types/commission";
import {
  Building2,
  GitBranch,
  Percent,
  Plus,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { sanitizeDecimal, sanitizeDigits } from "@/lib/regex";

interface CommissionPrimarySectionProps {
  values: CommissionFormValues;
  errors: CommissionFormErrors;
  companyOptions: AppSelectOption[];
  categoryOptions: AppSelectOption[];
  productOptions: AppSelectOption[];
  isLoadingCompanies: boolean;
  isLoadingCategories: boolean;
  isLoadingProducts: boolean;
  onCompanyChange: (companyId: string) => void;
  onCategoryChange: (categoryId: string) => void;
  onProductChange: (productId: string) => void;
  onPolicyTypeChange: (policyType: CommissionPolicyType) => void;
}

export function CommissionPrimarySection({
  values,
  errors,
  companyOptions,
  categoryOptions,
  productOptions,
  isLoadingCompanies,
  isLoadingCategories,
  isLoadingProducts,
  onCompanyChange,
  onCategoryChange,
  onProductChange,
  onPolicyTypeChange,
}: CommissionPrimarySectionProps) {
  return (
    <FormSectionCard
      title="Rule Scope & Mapping"
      description="Select insurance company, product category, product, and policy transaction type."
      icon={Building2}
      brandTone="blue"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <FormFieldLabel htmlFor="comm-company">Insurance Company</FormFieldLabel>
          <AppSelect
            id="comm-company"
            options={companyOptions}
            value={values.company_id}
            onChange={onCompanyChange}
            isLoading={isLoadingCompanies}
            placeholder="Select company"
            searchPlaceholder="Search company..."
            error={Boolean(errors.company_id)}
          />
          <FormFieldError message={errors.company_id} />
        </div>

        <div>
          <FormFieldLabel htmlFor="comm-category">Product Category</FormFieldLabel>
          <AppSelect
            id="comm-category"
            options={categoryOptions}
            value={values.product_category_id}
            onChange={onCategoryChange}
            isLoading={isLoadingCategories}
            placeholder="Select category"
            searchPlaceholder="Search category..."
            error={Boolean(errors.product_category_id)}
          />
          <FormFieldError message={errors.product_category_id} />
        </div>

        <div>
          <FormFieldLabel htmlFor="comm-product">Product</FormFieldLabel>
          <AppSelect
            id="comm-product"
            options={productOptions}
            value={values.product_id}
            onChange={onProductChange}
            isLoading={isLoadingProducts}
            disabled={!values.company_id || !values.product_category_id}
            placeholder={
              !values.company_id || !values.product_category_id
                ? "Select company & category first"
                : "Select product"
            }
            searchPlaceholder="Search product..."
            error={Boolean(errors.product_id)}
          />
          <FormFieldError message={errors.product_id} />
        </div>

        <div>
          <FormFieldLabel htmlFor="comm-policy-type">Policy Type</FormFieldLabel>
          <AppSelect
            id="comm-policy-type"
            searchable={false}
            options={COMMISSION_POLICY_TYPES.map((p) => ({
              label: p.label,
              value: p.value,
            }))}
            value={values.policy_type}
            onChange={(val) => onPolicyTypeChange(val as CommissionPolicyType)}
            placeholder="Select policy type"
            error={Boolean(errors.policy_type)}
          />
          <FormFieldError message={errors.policy_type} />
        </div>
      </div>
    </FormSectionCard>
  );
}

interface FixPercentageSectionProps {
  values: CommissionFormValues;
  errors: CommissionFormErrors;
  onAddRow: () => void;
  onRemoveRow: (localId: string) => void;
  onUpdateRow: (
    localId: string,
    field: "percentage" | "start_date" | "end_date",
    value: string
  ) => void;
}

export function FixPercentageSection({
  values,
  errors,
  onAddRow,
  onRemoveRow,
  onUpdateRow,
}: FixPercentageSectionProps) {
  return (
    <FormSectionCard
      title="Fix Percentage Schedule"
      description="Configure flat commission percentages and effective date ranges."
      icon={Percent}
      brandTone="teal"
    >
      <div className="space-y-3">
        {values.fix_rows.map((row, index) => {
          const rowErr = errors.fix_rows[row.local_id] || {};
          return (
            <div
              key={row.local_id}
              className="rounded-xl border border-[var(--border)] bg-[var(--background)]/60 p-3.5"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  Slab #{index + 1}
                </span>
                {values.fix_rows.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onRemoveRow(row.local_id)}
                    className="h-7 px-2 text-xs text-[var(--error)] hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1" />
                    Remove
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div>
                  <FormFieldLabel htmlFor={`fix-pct-${row.local_id}`}>
                    Commission (%)
                  </FormFieldLabel>
                  <Input
                    id={`fix-pct-${row.local_id}`}
                    type="text"
                    inputMode="decimal"
                    value={row.percentage}
                    onChange={(e) =>
                      onUpdateRow(
                        row.local_id,
                        "percentage",
                        sanitizeDecimal(e.target.value)
                      )
                    }
                    placeholder="e.g. 15 or 15.50"
                    error={rowErr.percentage}
                  />
                  <FormFieldError message={rowErr.percentage} />
                </div>

                <div>
                  <FormFieldLabel htmlFor={`fix-start-${row.local_id}`}>
                    Start Date
                  </FormFieldLabel>
                  <DatePicker
                    id={`fix-start-${row.local_id}`}
                    value={row.start_date}
                    onChange={(val) =>
                      onUpdateRow(row.local_id, "start_date", val)
                    }
                    error={Boolean(rowErr.start_date)}
                  />
                  <FormFieldError message={rowErr.start_date} />
                </div>

                <div>
                  <FormFieldLabel
                    htmlFor={`fix-end-${row.local_id}`}
                    required={false}
                  >
                    End Date (Optional)
                  </FormFieldLabel>
                  <DatePicker
                    id={`fix-end-${row.local_id}`}
                    value={row.end_date}
                    minDate={row.start_date || undefined}
                    onChange={(val) =>
                      onUpdateRow(row.local_id, "end_date", val)
                    }
                    error={Boolean(rowErr.end_date)}
                  />
                  <FormFieldError message={rowErr.end_date} />
                </div>
              </div>
            </div>
          );
        })}

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onAddRow}
          className="gap-1.5 border-dashed border-[var(--teal)] text-[var(--teal-dark)] hover:bg-[var(--section-teal)]"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Fix Percentage Slab
        </Button>
      </div>
    </FormSectionCard>
  );
}

interface RangeTypeSectionProps {
  values: CommissionFormValues;
  errors: CommissionFormErrors;
  onAddRow: () => void;
  onRemoveRow: (localId: string) => void;
  onUpdateRow: (
    localId: string,
    field:
      | "range_type"
      | "range_from"
      | "range_to"
      | "range_percentage"
      | "start_date"
      | "end_date",
    value: string
  ) => void;
}

export function RangeTypeSection({
  values,
  errors,
  onAddRow,
  onRemoveRow,
  onUpdateRow,
}: RangeTypeSectionProps) {
  return (
    <FormSectionCard
      title="Range-Wise Percentage Tiers"
      description="Define commission slabs based on Premium or Sum Insured amount bands."
      icon={SlidersHorizontal}
      brandTone="teal"
    >
      <div className="space-y-3">
        {values.range_rows.map((row, index) => {
          const rowErr = errors.range_rows[row.local_id] || {};
          return (
            <div
              key={row.local_id}
              className="rounded-xl border border-[var(--border)] bg-[var(--background)]/60 p-3.5"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  Range Tier #{index + 1}
                </span>
                {values.range_rows.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onRemoveRow(row.local_id)}
                    className="h-7 px-2 text-xs text-[var(--error)] hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1" />
                    Remove
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
                <div>
                  <FormFieldLabel htmlFor={`rng-type-${row.local_id}`}>
                    Range Basis
                  </FormFieldLabel>
                  <AppSelect
                    id={`rng-type-${row.local_id}`}
                    searchable={false}
                    options={COMMISSION_RANGE_TYPES.map((t) => ({
                      label: t.label,
                      value: t.value,
                    }))}
                    value={row.range_type}
                    onChange={(val) =>
                      onUpdateRow(
                        row.local_id,
                        "range_type",
                        val as CommissionRangeType
                      )
                    }
                    error={Boolean(rowErr.range_type)}
                  />
                  <FormFieldError message={rowErr.range_type} />
                </div>

                <div>
                  <FormFieldLabel htmlFor={`rng-from-${row.local_id}`}>
                    Range From (₹)
                  </FormFieldLabel>
                  <Input
                    id={`rng-from-${row.local_id}`}
                    type="text"
                    inputMode="numeric"
                    value={row.range_from}
                    onChange={(e) =>
                      onUpdateRow(
                        row.local_id,
                        "range_from",
                        sanitizeDigits(e.target.value)
                      )
                    }
                    placeholder="0"
                    error={rowErr.range_from}
                  />
                  <FormFieldError message={rowErr.range_from} />
                </div>

                <div>
                  <FormFieldLabel htmlFor={`rng-to-${row.local_id}`}>
                    Range To (₹)
                  </FormFieldLabel>
                  <Input
                    id={`rng-to-${row.local_id}`}
                    type="text"
                    inputMode="numeric"
                    value={row.range_to}
                    onChange={(e) =>
                      onUpdateRow(
                        row.local_id,
                        "range_to",
                        sanitizeDigits(e.target.value)
                      )
                    }
                    placeholder="50000"
                    error={rowErr.range_to}
                  />
                  <FormFieldError message={rowErr.range_to} />
                </div>

                <div>
                  <FormFieldLabel htmlFor={`rng-pct-${row.local_id}`}>
                    Commission (%)
                  </FormFieldLabel>
                  <Input
                    id={`rng-pct-${row.local_id}`}
                    type="text"
                    inputMode="decimal"
                    value={row.range_percentage}
                    onChange={(e) =>
                      onUpdateRow(
                        row.local_id,
                        "range_percentage",
                        sanitizeDecimal(e.target.value)
                      )
                    }
                    placeholder="15.00"
                    error={rowErr.range_percentage}
                  />
                  <FormFieldError message={rowErr.range_percentage} />
                </div>

                <div>
                  <FormFieldLabel htmlFor={`rng-start-${row.local_id}`}>
                    Start Date
                  </FormFieldLabel>
                  <DatePicker
                    id={`rng-start-${row.local_id}`}
                    value={row.start_date}
                    onChange={(val) =>
                      onUpdateRow(row.local_id, "start_date", val)
                    }
                    error={Boolean(rowErr.start_date)}
                  />
                  <FormFieldError message={rowErr.start_date} />
                </div>

                <div>
                  <FormFieldLabel
                    htmlFor={`rng-end-${row.local_id}`}
                    required={false}
                  >
                    End Date
                  </FormFieldLabel>
                  <DatePicker
                    id={`rng-end-${row.local_id}`}
                    value={row.end_date}
                    minDate={row.start_date || undefined}
                    onChange={(val) =>
                      onUpdateRow(row.local_id, "end_date", val)
                    }
                    error={Boolean(rowErr.end_date)}
                  />
                  <FormFieldError message={rowErr.end_date} />
                </div>
              </div>
            </div>
          );
        })}

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onAddRow}
          className="gap-1.5 border-dashed border-[var(--teal)] text-[var(--teal-dark)] hover:bg-[var(--section-teal)]"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Range Tier
        </Button>
      </div>
    </FormSectionCard>
  );
}

interface YearWiseSplitSectionProps {
  values: CommissionFormValues;
  errors: CommissionFormErrors;
  selectedCompanyName?: string;
  onToggleSplit: (checked: boolean) => void;
  onUpdateYearSplit: (key: keyof YearSplitValues, value: string) => void;
  onToggleAgeCriteria: (checked: boolean) => void;
  onUpdateAgeField: (field: "max_age" | "age_band_percentage", value: string) => void;
}

const YEAR_FIELD_META: {
  key: keyof YearSplitValues;
  label: string;
}[] = [
  { key: "first_year", label: "1st Year (%)" },
  { key: "second_year", label: "2nd Year (%)" },
  { key: "third_year", label: "3rd Year (%)" },
  { key: "fourth_year", label: "4th Year (%)" },
  { key: "fifth_year", label: "5th Year (%)" },
];

export function YearWiseSplitSection({
  values,
  errors,
  selectedCompanyName,
  onToggleSplit,
  onUpdateYearSplit,
  onToggleAgeCriteria,
  onUpdateAgeField,
}: YearWiseSplitSectionProps) {
  const yearCount = getRequiredSplitYearCount(selectedCompanyName);
  const visibleYears = YEAR_FIELD_META.slice(0, yearCount);

  return (
    <FormSectionCard
      title="Year-Wise Split & Age Criteria"
      description="Configure multi-year policy commission split ratios and senior-age band overrides."
      icon={GitBranch}
      brandTone="blue"
    >
      <div className="space-y-5">
        {/* Split Commission */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--background)]/60 p-4 space-y-4">
          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
            <Checkbox
              checked={values.is_split_commission}
              onCheckedChange={(checked) => onToggleSplit(checked === true)}
            />
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Enable Year-Wise Split Commission
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                {yearCount === 3
                  ? "Generali Central (GC) supports 1 - 3 Years split percentages (default 100%)."
                  : "Standard insurers support 1 - 5 Years split percentages (default 100%)."}
              </p>
            </div>
          </label>

          {values.is_split_commission && (
            <div
              className={cn(
                "grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2 border-t border-[var(--border-light)]",
                yearCount === 5 ? "lg:grid-cols-5" : "lg:grid-cols-3"
              )}
            >
              {visibleYears.map((meta) => (
                <div key={meta.key}>
                  <FormFieldLabel htmlFor={`split-${meta.key}`}>
                    {meta.label}
                  </FormFieldLabel>
                  <Input
                    id={`split-${meta.key}`}
                    type="text"
                    inputMode="decimal"
                    value={values.year_split[meta.key]}
                    onChange={(e) =>
                      onUpdateYearSplit(
                        meta.key,
                        sanitizeDecimal(e.target.value)
                      )
                    }
                    error={errors.year_split[meta.key]}
                  />
                  <FormFieldError message={errors.year_split[meta.key]} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Age Criteria */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--background)]/60 p-4 space-y-4">
          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
            <Checkbox
              checked={values.age_criteria}
              onCheckedChange={(checked) =>
                onToggleAgeCriteria(checked === true)
              }
            />
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Enable Age Criteria Override
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Apply an alternate commission percentage when proposer/member age
                reaches or exceeds the Max Age threshold.
              </p>
            </div>
          </label>

          {values.age_criteria && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border-light)]">
              <div>
                <FormFieldLabel htmlFor="age-max">
                  Max Age (1 – 120 yrs)
                </FormFieldLabel>
                <Input
                  id="age-max"
                  type="text"
                  inputMode="numeric"
                  value={values.max_age}
                  onChange={(e) =>
                    onUpdateAgeField("max_age", sanitizeDigits(e.target.value))
                  }
                  placeholder="e.g. 60"
                  error={errors.max_age}
                />
                <FormFieldError message={errors.max_age} />
              </div>

              <div>
                <FormFieldLabel htmlFor="age-band-pct">
                  Age Band Commission (%)
                </FormFieldLabel>
                <Input
                  id="age-band-pct"
                  type="text"
                  inputMode="decimal"
                  value={values.age_band_percentage}
                  onChange={(e) =>
                    onUpdateAgeField(
                      "age_band_percentage",
                      sanitizeDecimal(e.target.value)
                    )
                  }
                  placeholder="e.g. 10.00"
                  error={errors.age_band_percentage}
                />
                <FormFieldError message={errors.age_band_percentage} />
              </div>
            </div>
          )}
        </div>
      </div>
    </FormSectionCard>
  );
}
