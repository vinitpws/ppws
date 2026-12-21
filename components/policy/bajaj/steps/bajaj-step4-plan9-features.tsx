"use client";

import React from "react";
import { AppSelect } from "@/components/ui/app-select";
import { FormFieldLabel } from "@/components/ui/form-primitives";
import type { BajajPlan9Values } from "@/types/bajaj-proposal";
import { ShieldCheck } from "lucide-react";

export const BAJAJ_PLAN9_DEDUCTIBLE_OPTIONS = [
  { label: "Not Applicable", value: "__" },
  { label: "₹50,000", value: "50000" },
  { label: "₹1,00,000", value: "100000" },
  { label: "₹2,00,000", value: "200000" },
];

export const BAJAJ_PLAN9_COPAY_OPTIONS = [
  { label: "Not Applicable (0%)", value: "__" },
  { label: "5%", value: "5" },
  { label: "10%", value: "10" },
  { label: "15%", value: "15" },
  { label: "20%", value: "20" },
];

export const BAJAJ_PLAN9_YN_OPTIONS = [
  { label: "No", value: "N" },
  { label: "Yes", value: "Y" },
];

export const BAJAJ_PLAN9_SUPER_CB_OPTIONS = [
  { label: "Not Applicable", value: "__" },
  { label: "50% upto 200%", value: "50% upto 200%" },
  { label: "50% upto 500%", value: "50% upto 500%" },
  { label: "100% upto 200%", value: "100% upto 200%" },
  { label: "100% upto 500%", value: "100% upto 500%" },
  { label: "100% upto 600%", value: "100% upto 600%" },
];

export const BAJAJ_PLAN9_CB_OPTIONS = [
  { label: "NA", value: "NA" },
  { label: "25% to 100%", value: "25% to 100%" },
];

function Plan9FeatureGrid({
  values,
  onChangeField,
  includeCoPay = false,
}: {
  values: Partial<BajajPlan9Values>;
  onChangeField: (field: keyof BajajPlan9Values, val: string) => void;
  includeCoPay?: boolean;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
      <div>
        <FormFieldLabel required={false}>
          Voluntary Aggregate Deductible
        </FormFieldLabel>
        <AppSelect
          options={BAJAJ_PLAN9_DEDUCTIBLE_OPTIONS}
          value={values.voluntary_aggregate_deductible || "__"}
          onChange={(val) =>
            onChangeField(
              "voluntary_aggregate_deductible",
              val === "__" ? "" : val
            )
          }
          searchable={false}
        />
      </div>

      {includeCoPay && (
        <div>
          <FormFieldLabel required={false}>Voluntary Co Pay</FormFieldLabel>
          <AppSelect
            options={BAJAJ_PLAN9_COPAY_OPTIONS}
            value={values.voluntary_co_pay || "__"}
            onChange={(val) =>
              onChangeField("voluntary_co_pay", val === "__" ? "" : val)
            }
            searchable={false}
          />
        </div>
      )}

      <div>
        <FormFieldLabel required={false}>Consumable</FormFieldLabel>
        <AppSelect
          options={BAJAJ_PLAN9_YN_OPTIONS}
          value={values.consumable || "N"}
          onChange={(val) => onChangeField("consumable", val)}
          searchable={false}
        />
      </div>

      <div>
        <FormFieldLabel required={false}>Super Cumulative Bonus</FormFieldLabel>
        <AppSelect
          options={BAJAJ_PLAN9_SUPER_CB_OPTIONS}
          value={values.super_cumulative_bonus_options || "__"}
          onChange={(val) =>
            onChangeField(
              "super_cumulative_bonus_options",
              val === "__" ? "" : val
            )
          }
          searchable={false}
        />
      </div>

      <div>
        <FormFieldLabel required={false}>Cumulative Bonus Option</FormFieldLabel>
        <AppSelect
          options={BAJAJ_PLAN9_CB_OPTIONS}
          value={values.cumulative_bonus_options || "NA"}
          onChange={(val) =>
            onChangeField("cumulative_bonus_options", val || "NA")
          }
          searchable={false}
        />
      </div>

      <div>
        <FormFieldLabel required={false}>Procedure-wise Sub Limit</FormFieldLabel>
        <AppSelect
          options={BAJAJ_PLAN9_YN_OPTIONS}
          value={values.procedure_wise_sub_limit || "N"}
          onChange={(val) => onChangeField("procedure_wise_sub_limit", val)}
          searchable={false}
        />
      </div>

      <div>
        <FormFieldLabel required={false}>
          Double Sum Insured Benefit
        </FormFieldLabel>
        <AppSelect
          options={BAJAJ_PLAN9_YN_OPTIONS}
          value={values.double_sum_insured_benefit || "N"}
          onChange={(val) => onChangeField("double_sum_insured_benefit", val)}
          searchable={false}
        />
      </div>
    </div>
  );
}

export function BajajStep4PolicyFeatures({
  values,
  onChangeField,
}: {
  values: Partial<BajajPlan9Values>;
  onChangeField: (field: keyof BajajPlan9Values, val: string) => void;
}) {
  return (
    <div className="rounded-xl border border-[#BFDBFE] bg-gradient-to-r from-[#EAF3FA]/60 to-white p-3.5 sm:p-4 space-y-3 sm:space-y-3.5 shadow-2xs mb-4 dark:border-sky-900/60 dark:from-sky-950/30 dark:to-[var(--surface)]">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 text-[#0277BD]" />
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0277BD] dark:text-sky-300">
          PLAN 9 POLICY FEATURES
        </h3>
      </div>
      <Plan9FeatureGrid values={values} onChangeField={onChangeField} />
    </div>
  );
}

export function BajajStep4PlanNineFeatures({
  values,
  onChangeField,
}: {
  values: Partial<BajajPlan9Values>;
  onChangeField: (field: keyof BajajPlan9Values, val: string) => void;
}) {
  return (
    <div className="pt-3.5 sm:pt-4 border-t border-[var(--border-light)] space-y-3">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 text-[#0277BD]" />
        <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#0277BD] dark:text-sky-300">
          PLAN 9 ADDITIONAL FEATURES
        </h4>
      </div>
      <Plan9FeatureGrid values={values} onChangeField={onChangeField} />
    </div>
  );
}
