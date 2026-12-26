"use client";

import React, { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppSelect } from "@/components/ui/app-select";
import {
  FormFieldError,
  FormFieldLabel,
} from "@/components/ui/form-primitives";
import {
  PED_WAITING_PERIOD_OPTIONS,
  POST_HOSPITALIZATION_OPTIONS,
  PRE_HOSPITALIZATION_OPTIONS,
} from "@/components/quotation/full/bajaj/bajaj-full.constants";
import {
  BAJAJ_PLAN9_CB_OPTIONS,
  BAJAJ_PLAN9_COPAY_OPTIONS,
  BAJAJ_PLAN9_DEDUCTIBLE_OPTIONS,
  BAJAJ_PLAN9_SUPER_CB_OPTIONS,
  BAJAJ_PLAN9_YN_OPTIONS,
} from "@/components/policy/bajaj/steps/bajaj-step4-plan9-features";
import { BajajSegmentedDateInput } from "@/components/policy/bajaj/steps/bajaj-segmented-date-input";
import {
  BAJAJ_PORTABILITY_INSURERS,
  BAJAJ_PORTING_REASONS,
  BAJAJ_TERM_OPTIONS,
  detectIsBajajPlan9,
  formatBajajDatePartsIso,
  getSpecificDiseaseWaiting,
  isBajajFloaterPlan,
  parseBajajDateParts,
} from "@/components/policy/bajaj/bajaj-proposal.utils";
import {
  validateBajajStep3,
  type FieldErrors,
} from "@/components/policy/bajaj/bajaj-proposal.validation";
import { useQuotationSubProductQuery } from "@/queries/quotation/quick-quotation.queries";
import {
  getBajajStep3AutoFillValues,
  useRegisterAutoFill,
} from "@/helpers/auto-fill.helper";
import type { BajajStep3Values } from "@/types/bajaj-proposal";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  RefreshCw,
  Shield,
  SlidersHorizontal,
} from "lucide-react";
import { toast } from "sonner";

interface BajajStep3PolicyDetailProps {
  values: BajajStep3Values;
  businessType: string;
  planType: string;
  onChange: (next: BajajStep3Values) => void;
  onBack: () => void;
  onSaveAndNext: (values: BajajStep3Values) => Promise<void>;
  isSaving: boolean;
}

const YES_NO_YN_OPTIONS = [
  { label: "No", value: "N" },
  { label: "Yes", value: "Y" },
];

export function BajajStep3PolicyDetail({
  values,
  businessType,
  planType,
  onChange,
  onBack,
  onSaveAndNext,
  isSaving,
}: BajajStep3PolicyDetailProps) {
  const [errors, setErrors] = useState<FieldErrors>({});

  const subProductsQuery = useQuotationSubProductQuery(values.product_uuid);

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

  const isFloater = isBajajFloaterPlan(planType);
  const isPlan9 =
    isFloater &&
    detectIsBajajPlan9(values.sub_product_name, values.sub_product_uuid);
  const isPort = businessType.trim().toUpperCase() === "PORT";
  const derivedSpecificDiseaseWaiting =
    values.specific_disease_waiting || getSpecificDiseaseWaiting(businessType);

  useRegisterAutoFill({
    id: "bajaj-policy-step-3",
    label: "Bajaj Step 3 Plan",
    onFill: () => {
      onChange(
        getBajajStep3AutoFillValues({
          current: values,
          businessType,
          planType,
          subProductOptions,
        })
      );
      setErrors({});
      toast.success("Bajaj Step 3 policy & plan details auto-filled.");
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

  const updatePortField = <K extends keyof BajajStep3Values["portability"]>(
    field: K,
    val: string
  ) => {
    onChange({
      ...values,
      portability: {
        ...values.portability,
        [field]: val,
      },
    });
    clearError(`portability.${field}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateBajajStep3(values, businessType);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.error("Please complete all required policy & plan fields.");
      return;
    }
    await onSaveAndNext(values);
    setErrors({});
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 sm:space-y-5">
      {/* Base Policy & Plan Card */}
      <Card className="border-[var(--border)] border-t-4 border-t-[#0277BD] bg-[var(--surface)] shadow-2xs">
        <CardHeader className="border-b border-[var(--border)] bg-gradient-to-r from-[#EAF3FA]/60 to-transparent px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4 dark:from-sky-950/25">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[#0277BD] dark:text-sky-300">
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF3FA] border border-[#BFDBFE] text-[#0277BD] dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300">
              <Shield className="h-4 w-4" />
            </span>
            Step 3 — Policy &amp; Plan Details
          </CardTitle>
        </CardHeader>

        <CardContent className="p-3.5 sm:p-5 2xl:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            <div>
              <FormFieldLabel required={false}>Insurance Company</FormFieldLabel>
              <Input
                value={values.company_name || "BAJAJ"}
                readOnly
                disabled
                className="bg-[var(--background)] font-semibold"
              />
            </div>

            <div>
              <FormFieldLabel required={false}>Product</FormFieldLabel>
              <Input
                value={values.product_name || "HEALTH"}
                readOnly
                disabled
                className="bg-[var(--background)] font-semibold"
              />
            </div>

            <div>
              <FormFieldLabel required>Sub-Product / Plan</FormFieldLabel>
              <AppSelect
                options={subProductOptions}
                value={values.sub_product_uuid}
                onChange={(val) => {
                  const found = (subProductsQuery.data ?? []).find(
                    (s) => s.uuid === val
                  );
                  const nextName = found?.sub_product_name || "";
                  const nextIsPlan9 = detectIsBajajPlan9(nextName, val);
                  onChange({
                    ...values,
                    sub_product_uuid: val,
                    sub_product_name: nextName,
                    ...(nextIsPlan9
                      ? { pre_hospitalization: "60", post_hospitalization: "90" }
                      : {}),
                  });
                  clearError("sub_product_uuid");
                }}
                placeholder="Select Sub-Product"
                searchPlaceholder="Search plan..."
                isLoading={subProductsQuery.isLoading}
                error={Boolean(errors.sub_product_uuid)}
              />
              <FormFieldError message={errors.sub_product_uuid} />
            </div>

            <div>
              <FormFieldLabel required>Policy Tenure</FormFieldLabel>
              <AppSelect
                options={BAJAJ_TERM_OPTIONS}
                value={values.pre_installment}
                onChange={(val) => {
                  onChange({ ...values, pre_installment: val });
                  clearError("pre_installment");
                }}
                searchable={false}
                error={Boolean(errors.pre_installment)}
              />
              <FormFieldError message={errors.pre_installment} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Floater Waiting Periods */}
      {isFloater && (
        <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
          <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5">
            <CardTitle className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <Clock className="h-4 w-4 text-[#0277BD]" />
              Waiting Periods (Floater)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3.5 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            <div>
              <FormFieldLabel required={false}>PED Waiting Period</FormFieldLabel>
              <AppSelect
                options={PED_WAITING_PERIOD_OPTIONS}
                value={values.ped_waiting_period}
                onChange={(val) =>
                  onChange({ ...values, ped_waiting_period: val })
                }
                searchable={false}
              />
            </div>

            <div>
              <FormFieldLabel required={false}>Pre-Hospitalization</FormFieldLabel>
              <AppSelect
                options={PRE_HOSPITALIZATION_OPTIONS}
                value={values.pre_hospitalization}
                disabled={isPlan9}
                onChange={(val) =>
                  onChange({ ...values, pre_hospitalization: val })
                }
                searchable={false}
              />
            </div>

            <div>
              <FormFieldLabel required={false}>Post-Hospitalization</FormFieldLabel>
              <AppSelect
                options={POST_HOSPITALIZATION_OPTIONS}
                value={values.post_hospitalization}
                disabled={isPlan9}
                onChange={(val) =>
                  onChange({ ...values, post_hospitalization: val })
                }
                searchable={false}
              />
            </div>

            <div>
              <FormFieldLabel required={false}>
                Specific Disease Waiting (Months)
              </FormFieldLabel>
              <Input
                value={`${derivedSpecificDiseaseWaiting} Months`}
                readOnly
                disabled
                className="bg-[var(--background)] font-semibold"
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Floater + Plan 9 Additional Features */}
      {isFloater && isPlan9 && (
        <Card className="border-[#BFDBFE] bg-[var(--surface)] shadow-2xs dark:border-sky-900/60">
          <CardHeader className="border-b border-[var(--border)] bg-[#EAF3FA]/60 px-4 py-3 sm:px-5 sm:py-3.5 dark:bg-sky-950/25">
            <CardTitle className="flex items-center gap-2 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#0277BD] dark:text-sky-300">
              <span className="h-4 w-1 rounded-full bg-[#0277BD]" />
              <SlidersHorizontal className="h-4 w-4" />
              PLAN 9 ADDITIONAL FEATURES
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3.5 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            <div>
              <FormFieldLabel required={false}>
                Voluntary Aggregate Deductible
              </FormFieldLabel>
              <AppSelect
                options={BAJAJ_PLAN9_DEDUCTIBLE_OPTIONS}
                value={values.voluntary_aggregate_deductible || "__"}
                onChange={(val) =>
                  onChange({
                    ...values,
                    voluntary_aggregate_deductible: val === "__" ? "" : val,
                  })
                }
                searchable={false}
              />
            </div>

            <div>
              <FormFieldLabel required={false}>Voluntary Co Pay</FormFieldLabel>
              <AppSelect
                options={BAJAJ_PLAN9_COPAY_OPTIONS}
                value={values.voluntary_co_pay || "__"}
                onChange={(val) =>
                  onChange({
                    ...values,
                    voluntary_co_pay: val === "__" ? "" : val,
                  })
                }
                searchable={false}
              />
            </div>

            <div>
              <FormFieldLabel required={false}>Consumable</FormFieldLabel>
              <AppSelect
                options={BAJAJ_PLAN9_YN_OPTIONS}
                value={values.consumable || "N"}
                onChange={(val) => onChange({ ...values, consumable: val })}
                searchable={false}
              />
            </div>

            <div>
              <FormFieldLabel required={false}>
                Super Cumulative Bonus
              </FormFieldLabel>
              <AppSelect
                options={BAJAJ_PLAN9_SUPER_CB_OPTIONS}
                value={values.super_cumulative_bonus_options || "__"}
                onChange={(val) =>
                  onChange({
                    ...values,
                    super_cumulative_bonus_options: val === "__" ? "" : val,
                  })
                }
                searchable={false}
              />
            </div>

            <div>
              <FormFieldLabel required={false}>
                Cumulative Bonus Option
              </FormFieldLabel>
              <AppSelect
                options={BAJAJ_PLAN9_CB_OPTIONS}
                value={values.cumulative_bonus_options || "NA"}
                onChange={(val) =>
                  onChange({
                    ...values,
                    cumulative_bonus_options: val || "NA",
                  })
                }
                searchable={false}
              />
            </div>

            <div>
              <FormFieldLabel required={false}>
                Procedure-wise Sub Limit
              </FormFieldLabel>
              <AppSelect
                options={BAJAJ_PLAN9_YN_OPTIONS}
                value={values.procedure_wise_sub_limit || "N"}
                onChange={(val) =>
                  onChange({ ...values, procedure_wise_sub_limit: val })
                }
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
                onChange={(val) =>
                  onChange({ ...values, double_sum_insured_benefit: val })
                }
                searchable={false}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Portability Section (when business_type === "PORT") */}
      {isPort && (
        <Card className="border-[#BFDBFE] bg-[var(--surface)] shadow-2xs dark:border-sky-900/60">
          <CardHeader className="border-b border-[var(--border)] bg-[#EAF3FA]/60 px-4 py-3 sm:px-5 sm:py-3.5 dark:bg-sky-950/25">
            <CardTitle className="flex items-center gap-2 text-sm font-bold text-[#0277BD] dark:text-sky-300">
              <RefreshCw className="h-4 w-4" />
              Previous Policy Details (Portability)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3.5 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              <div>
                <FormFieldLabel required>Previous Policy Number</FormFieldLabel>
                <Input
                  value={values.portability.previousPolicyNumber}
                  onChange={(e) =>
                    updatePortField(
                      "previousPolicyNumber",
                      e.target.value.toUpperCase()
                    )
                  }
                  placeholder="PREVIOUS POLICY NO."
                  error={errors["portability.previousPolicyNumber"]}
                />
                <FormFieldError
                  message={errors["portability.previousPolicyNumber"]}
                />
              </div>

              <div>
                <FormFieldLabel required>Previous Insurer</FormFieldLabel>
                <AppSelect
                  options={BAJAJ_PORTABILITY_INSURERS}
                  value={values.portability.insurerName}
                  onChange={(val) => updatePortField("insurerName", val)}
                  placeholder="Select Insurer"
                  searchPlaceholder="Search insurer..."
                  error={Boolean(errors["portability.insurerName"])}
                />
                <FormFieldError message={errors["portability.insurerName"]} />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-4">
              <div className="min-w-0">
                <FormFieldLabel required>Previous Start Date</FormFieldLabel>
                <BajajSegmentedDateInput
                  idPrefix="bajaj-port-start"
                  value={parseBajajDateParts(
                    values.portability.previousPolicyStartDate
                  )}
                  onChange={(parts) =>
                    updatePortField(
                      "previousPolicyStartDate",
                      formatBajajDatePartsIso(parts)
                    )
                  }
                  error={Boolean(errors["portability.previousPolicyStartDate"])}
                />
                <FormFieldError
                  message={errors["portability.previousPolicyStartDate"]}
                />
              </div>

              <div className="min-w-0">
                <FormFieldLabel required>Previous Expiry Date</FormFieldLabel>
                <BajajSegmentedDateInput
                  idPrefix="bajaj-port-expiry"
                  allowFutureYears={5}
                  value={parseBajajDateParts(
                    values.portability.previousPolicyExpiryDate
                  )}
                  onChange={(parts) =>
                    updatePortField(
                      "previousPolicyExpiryDate",
                      formatBajajDatePartsIso(parts)
                    )
                  }
                  error={Boolean(errors["portability.previousPolicyExpiryDate"])}
                />
                <FormFieldError
                  message={errors["portability.previousPolicyExpiryDate"]}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
              <div>
                <FormFieldLabel required>Previous Sum Insured</FormFieldLabel>
                <Input
                  inputMode="numeric"
                  value={values.portability.sumInsuredInPreviousPolicy}
                  onChange={(e) =>
                    updatePortField(
                      "sumInsuredInPreviousPolicy",
                      e.target.value.replace(/\D/g, "")
                    )
                  }
                  placeholder="e.g. 500000"
                  error={errors["portability.sumInsuredInPreviousPolicy"]}
                />
                <FormFieldError
                  message={errors["portability.sumInsuredInPreviousPolicy"]}
                />
              </div>

              <div>
                <FormFieldLabel required>Cumulative Bonus</FormFieldLabel>
                <Input
                  inputMode="numeric"
                  value={values.portability.cumulativeBonusInPreviousPolicy}
                  onChange={(e) =>
                    updatePortField(
                      "cumulativeBonusInPreviousPolicy",
                      e.target.value.replace(/\D/g, "")
                    )
                  }
                  placeholder="e.g. 50000"
                  error={errors["portability.cumulativeBonusInPreviousPolicy"]}
                />
                <FormFieldError
                  message={
                    errors["portability.cumulativeBonusInPreviousPolicy"]
                  }
                />
              </div>

              <div>
                <FormFieldLabel required>No. of Claims</FormFieldLabel>
                <Input
                  inputMode="numeric"
                  value={values.portability.noOfClaims}
                  onChange={(e) =>
                    updatePortField(
                      "noOfClaims",
                      e.target.value.replace(/\D/g, "")
                    )
                  }
                  placeholder="0"
                  error={errors["portability.noOfClaims"]}
                />
                <FormFieldError message={errors["portability.noOfClaims"]} />
              </div>

              <div>
                <FormFieldLabel required>Reason for Porting</FormFieldLabel>
                <AppSelect
                  options={BAJAJ_PORTING_REASONS}
                  value={values.portability.reasons_for_porting}
                  onChange={(val) =>
                    updatePortField("reasons_for_porting", val)
                  }
                  placeholder="Select Reason"
                  searchable={false}
                  error={Boolean(errors["portability.reasons_for_porting"])}
                />
                <FormFieldError
                  message={errors["portability.reasons_for_porting"]}
                />
              </div>
            </div>

            {values.portability.reasons_for_porting === "OTH" && (
              <div>
                <FormFieldLabel required>Other Reason Details</FormFieldLabel>
                <Input
                  value={values.portability.other_reson_for_change}
                  onChange={(e) =>
                    updatePortField("other_reson_for_change", e.target.value)
                  }
                  placeholder="Specify reason for porting..."
                  error={errors["portability.other_reson_for_change"]}
                />
                <FormFieldError
                  message={errors["portability.other_reson_for_change"]}
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Navigation Footer */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-2">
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
          className="w-full sm:w-auto gap-2 bg-gradient-to-r from-[#0277BD] to-[#01579B] text-white hover:from-[#0266A4] hover:to-[#014C86] shadow-xs"
        >
          Save &amp; Continue to Family
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </form>
  );
}
