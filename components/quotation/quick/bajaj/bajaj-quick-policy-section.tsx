"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { AppSelect, type AppSelectOption } from "@/components/ui/app-select";
import {
  FormFieldError,
  FormFieldLabel,
  FormSectionCard,
} from "@/components/ui/form-primitives";
import { BAJAJ_DURATION_OPTIONS } from "@/components/quotation/quick/bajaj/bajaj-quick-validation";
import type { BajajQuickFormValues } from "@/types/quick-quotation";
import { FileText, Loader2, MapPin } from "lucide-react";

interface BajajQuickPolicyDetailsSectionProps {
  values: BajajQuickFormValues;
  productOptions: AppSelectOption[];
  subProductOptions: AppSelectOption[];
  sumInsuredOptions: AppSelectOption[];
  loadingProducts?: boolean;
  loadingSubProducts?: boolean;
  loadingSumInsured?: boolean;
  loadingPincode?: boolean;
  errors: Record<string, string>;
  onProductChange: (uuid: string) => void;
  onSubProductChange: (uuid: string) => void;
  onPincodeChange: (pincode: string) => void;
  onDurationChange: (duration: "1" | "2" | "3" | "4" | "5") => void;
  onSumInsuredChange: (si: string) => void;
}

export function BajajQuickPolicyDetailsSection({
  values,
  productOptions,
  subProductOptions,
  sumInsuredOptions,
  loadingProducts = false,
  loadingSubProducts = false,
  loadingSumInsured = false,
  loadingPincode = false,
  errors,
  onProductChange,
  onSubProductChange,
  onPincodeChange,
  onDurationChange,
  onSumInsuredChange,
}: BajajQuickPolicyDetailsSectionProps) {
  return (
    <FormSectionCard
      title="2. Policy & Location Details"
      description="Select Bajaj product plan, zone-resolved pincode, tenure, and coverage pool."
      icon={FileText}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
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

        <div>
          <FormFieldLabel required>Sub Product / Plan Variant</FormFieldLabel>
          <AppSelect
            options={subProductOptions}
            value={values.sub_product_uuid}
            onChange={onSubProductChange}
            placeholder={
              values.product_uuid ? "Select Sub Product" : "Select Product First"
            }
            disabled={!values.product_uuid}
            isLoading={loadingSubProducts}
            error={Boolean(errors.sub_product_uuid)}
          />
          <FormFieldError message={errors.sub_product_uuid} />
        </div>

        <div>
          <FormFieldLabel required>Policy Duration</FormFieldLabel>
          <AppSelect
            options={BAJAJ_DURATION_OPTIONS}
            value={values.duration}
            onChange={(val) =>
              onDurationChange(val as "1" | "2" | "3" | "4" | "5")
            }
            placeholder="Select Duration"
            searchable={false}
            error={Boolean(errors.duration)}
          />
          <FormFieldError message={errors.duration} />
        </div>

        <div>
          <FormFieldLabel required>Pincode (Auto Zone Lookup)</FormFieldLabel>
          <div className="relative">
            <Input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={values.pincode}
              onChange={(e) =>
                onPincodeChange(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              placeholder="Enter 6-digit pincode"
              className="h-11 rounded-lg border-[#CBD5E1] pr-10"
            />
            {loadingPincode && (
              <Loader2 className="absolute right-3 top-3.5 h-4 w-4 animate-spin text-[#205F99]" />
            )}
          </div>
          <FormFieldError message={errors.pincode} />
          {(values.city || values.state || values.zone) && (
            <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-md border border-[#BFDBFE] bg-[#EAF3FA] px-2.5 py-1 text-[11px] font-medium text-[#205F99]">
              <MapPin className="h-3 w-3 shrink-0" />
              <span>
                {[values.city, values.state, values.zone]
                  .filter(Boolean)
                  .join(" • ")}
              </span>
            </div>
          )}
        </div>

        {values.family_type === "FAMILY" && (
          <div className="md:col-span-2">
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
    </FormSectionCard>
  );
}
