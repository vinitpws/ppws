"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppSelect } from "@/components/ui/app-select";
import {
  FormFieldError,
  FormFieldLabel,
} from "@/components/ui/form-primitives";
import {
  COPAY_OPTIONS,
  POLICY_TERM_OPTIONS,
} from "@/components/policy/gc/gc-proposal.utils";
import {
  validateGcStep3,
  type FieldErrors,
} from "@/components/policy/gc/gc-proposal.validation";
import { useGcProposalAgenciesQuery } from "@/queries/policy/gc-proposal.queries";
import { useQuotationSubProductQuery } from "@/queries/quotation/quick-quotation.queries";
import {
  getGcStep3AutoFillValues,
  useRegisterAutoFill,
} from "@/helpers/auto-fill.helper";
import type { GcStep3PlanValues } from "@/types/gc-proposal";
import { ArrowLeft, ArrowRight, Shield } from "lucide-react";
import { toast } from "sonner";

interface Step3PlanDetailProps {
  values: GcStep3PlanValues;
  onChange: (next: GcStep3PlanValues) => void;
  onBack: () => void;
  onSaveAndNext: (values: GcStep3PlanValues) => Promise<void>;
  isSaving: boolean;
}

export function Step3PlanDetail({
  values,
  onChange,
  onBack,
  onSaveAndNext,
  isSaving,
}: Step3PlanDetailProps) {
  const [errors, setErrors] = useState<FieldErrors>({});

  const agenciesQuery = useGcProposalAgenciesQuery();
  const subProductsQuery = useQuotationSubProductQuery(values.product_uuid);

  const agencies = useMemo(
    () => agenciesQuery.data?.items ?? [],
    [agenciesQuery.data?.items]
  );

  // Auto-select first active agency if none chosen
  useEffect(() => {
    if (!values.agency_uuid && agencies.length > 0) {
      const first = agencies[0];
      onChange({
        ...values,
        agency_uuid: first.uuid,
        agency_name: first.agency_name,
      });
    }
  }, [agencies, values, onChange]);

  const agencyOptions = useMemo(
    () =>
      agencies.map((a) => ({
        label: a.agency_code ? `${a.agency_name} (${a.agency_code})` : a.agency_name,
        value: a.uuid,
      })),
    [agencies]
  );

  const subProductOptions = useMemo(() => {
    const list = (subProductsQuery.data ?? []).map((sp) => ({
      label: sp.sub_product_name,
      value: sp.uuid,
    }));
    if (
      values.sub_product_uuid &&
      values.sub_product_name &&
      !list.some((o) => o.value === values.sub_product_uuid)
    ) {
      list.unshift({
        label: values.sub_product_name,
        value: values.sub_product_uuid,
      });
    }
    return list;
  }, [subProductsQuery.data, values.sub_product_uuid, values.sub_product_name]);

  useRegisterAutoFill({
    id: "gc-policy-step-3",
    label: "GC Step 3 Plan",
    onFill: () => {
      onChange(
        getGcStep3AutoFillValues({
          current: values,
          agencyOptions,
          subProductOptions,
        })
      );
      setErrors({});
      toast.success("GC Step 3 plan details auto-filled.");
    },
  });

  const clearError = (key: string) => {
    if (!errors[key]) return;
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateGcStep3(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.error("Please select Agency, Sub-Product, and Policy Term.");
      return;
    }

    await onSaveAndNext(values);
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 sm:space-y-5">
      <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
        <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
              <Shield className="h-4 w-4" />
            </span>
            Step 3 — Plan Detail
          </CardTitle>
        </CardHeader>

        <CardContent className="p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5">
          {/* Read-only Company & Product */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
            <div>
              <FormFieldLabel required={false}>Insurance Company</FormFieldLabel>
              <Input
                value={values.company_name}
                readOnly
                disabled
                className="bg-[var(--background)] font-semibold"
              />
            </div>

            <div>
              <FormFieldLabel required={false}>Product</FormFieldLabel>
              <Input
                value={values.product_name}
                readOnly
                disabled
                className="bg-[var(--background)] font-semibold"
              />
            </div>
          </div>

          {/* Agency, Sub-Product, Policy Term, Co-pay */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-4">
            <div>
              <FormFieldLabel required>Agency</FormFieldLabel>
              <AppSelect
                options={agencyOptions}
                value={values.agency_uuid}
                onChange={(val) => {
                  const found = agencies.find((a) => a.uuid === val);
                  onChange({
                    ...values,
                    agency_uuid: val,
                    agency_name: found?.agency_name || "",
                  });
                  clearError("agency_uuid");
                }}
                placeholder="Select Agency"
                searchPlaceholder="Search agency..."
                isLoading={agenciesQuery.isLoading}
                error={Boolean(errors.agency_uuid)}
              />
              <FormFieldError message={errors.agency_uuid} />
            </div>

            <div>
              <FormFieldLabel required>Sub-Product</FormFieldLabel>
              <AppSelect
                options={subProductOptions}
                value={values.sub_product_uuid}
                onChange={(val) => {
                  const found = (subProductsQuery.data ?? []).find(
                    (s) => s.uuid === val
                  );
                  onChange({
                    ...values,
                    sub_product_uuid: val,
                    sub_product_name: found?.sub_product_name || "",
                  });
                  clearError("sub_product_uuid");
                }}
                placeholder="Select Sub-Product"
                searchPlaceholder="Search sub-product..."
                isLoading={subProductsQuery.isLoading}
                error={Boolean(errors.sub_product_uuid)}
              />
              <FormFieldError message={errors.sub_product_uuid} />
            </div>

            <div>
              <FormFieldLabel required>Policy Term (Years)</FormFieldLabel>
              <AppSelect
                options={POLICY_TERM_OPTIONS}
                value={values.policy_term}
                onChange={(val) => {
                  onChange({ ...values, policy_term: val });
                  clearError("policy_term");
                }}
                searchable={false}
                error={Boolean(errors.policy_term)}
              />
              <FormFieldError message={errors.policy_term} />
            </div>

            <div>
              <FormFieldLabel required={false}>Co-pay Option</FormFieldLabel>
              <AppSelect
                options={COPAY_OPTIONS}
                value={values.copay}
                onChange={(val) => onChange({ ...values, copay: val })}
                searchable={false}
              />
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-3 border-t border-[var(--border)]">
            <Button
              type="button"
              variant="outline"
              onClick={onBack}
              className="w-full sm:w-auto gap-1.5"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              className="w-full sm:w-auto gap-2 bg-[#C83E4D] text-white hover:bg-[#A32937]"
            >
              Save &amp; Continue to Family
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
