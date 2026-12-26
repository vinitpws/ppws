"use client";

import React, { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  FormFieldError,
  FormFieldLabel,
} from "@/components/ui/form-primitives";
import {
  GcFilePreviewDialog,
  GcFileUploadField,
} from "@/components/policy/gc/steps/gc-file-upload-field";
import { GcDatePartsInput } from "@/components/policy/gc/steps/gc-date-parts-input";
import {
  computePolicyEndDate,
  formatGcPolicyNumber,
} from "@/components/policy/gc/gc-proposal.utils";
import {
  validateGcStep41,
  type FieldErrors,
} from "@/components/policy/gc/gc-proposal.validation";
import {
  useGcDeleteKycMutation,
  useGcUploadKycMutation,
} from "@/queries/policy/gc-proposal.queries";
import type { GcDateParts, GcProposalRecord } from "@/types/gc-proposal";
import type { GcRenewStep41Values } from "@/types/gc-renew";
import { sanitizeDecimal, sanitizeDigits } from "@/lib/regex";
import {
  ArrowLeft,
  CalendarCheck,
  CreditCard,
  FileCheck2,
  Receipt,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface GcRenewExistingPolicyFormProps {
  values: GcRenewStep41Values;
  proposal: GcProposalRecord;
  isSaving: boolean;
  onChange: (next: GcRenewStep41Values) => void;
  onBack: () => void;
  onSubmit: (values: GcRenewStep41Values) => void;
}

/**
 * Manual Renewal Step 4.1: Existing policy payment, dates, Fibe/PayU metadata,
 * and receipt upload before finalizing Step 5 summary.
 */
export function GcRenewExistingPolicyForm({
  values,
  proposal,
  isSaving,
  onChange,
  onBack,
  onSubmit,
}: GcRenewExistingPolicyFormProps) {
  const uploadMutation = useGcUploadKycMutation();
  const deleteMutation = useGcDeleteKycMutation();

  const endDateEditedRef = useRef(
    Boolean(values.end_date.day && values.end_date.month && values.end_date.year)
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isUploadingScreenshot, setIsUploadingScreenshot] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Sync login_date default to today if empty on mount
  useEffect(() => {
    if (!values.login_date.day || !values.login_date.month || !values.login_date.year) {
      const now = new Date();
      onChange({
        ...values,
        login_date: {
          day: String(now.getDate()).padStart(2, "0"),
          month: String(now.getMonth() + 1).padStart(2, "0"),
          year: String(now.getFullYear()),
        },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearError = (key: string) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const updateField = <K extends keyof GcRenewStep41Values>(
    field: K,
    val: GcRenewStep41Values[K]
  ) => {
    onChange({ ...values, [field]: val });
    clearError(field);
  };

  const handleStartDateChange = (nextStart: GcDateParts) => {
    const autoEnd = !endDateEditedRef.current
      ? computePolicyEndDate(nextStart, proposal.step3.policy_term || "1")
      : null;

    onChange({
      ...values,
      start_date: nextStart,
      ...(autoEnd ? { end_date: autoEnd } : {}),
    });
    clearError("start_date");
    if (autoEnd) clearError("end_date");
  };

  const handleScreenshotUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      setIsUploadingScreenshot(true);
      const uploaded = await uploadMutation.mutateAsync({
        file,
        docType: "payment_screenshot",
      });
      onChange({
        ...values,
        payment_screenshot: uploaded.uuid,
        payment_screenshot_url: uploaded.url,
      });
      clearError("payment_screenshot");
      toast.success("Payment receipt uploaded.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to upload payment receipt.");
    } finally {
      setIsUploadingScreenshot(false);
    }
  };

  const handleScreenshotRemove = async () => {
    try {
      setIsUploadingScreenshot(true);
      if (values.payment_screenshot) {
        await deleteMutation.mutateAsync(values.payment_screenshot);
      }
      onChange({
        ...values,
        payment_screenshot: "",
        payment_screenshot_url: "",
      });
      toast.success("Payment receipt removed.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to remove payment receipt.");
    } finally {
      setIsUploadingScreenshot(false);
    }
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateGcStep41(values);

    const basicNum = Number(values.basic_premium);
    if (
      values.basic_premium.trim() &&
      (!Number.isFinite(basicNum) || basicNum <= 0)
    ) {
      validationErrors.basic_premium = "Basic premium must be a positive number.";
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      const firstErr = Object.values(validationErrors)[0];
      toast.error(firstErr || "Please complete all required renewal policy fields.");
      return;
    }

    onSubmit(values);
  };

  const isBusy = isSaving || isUploadingScreenshot;

  return (
    <form onSubmit={handleSubmitForm} className="space-y-4 sm:space-y-5">
      {/* A. Premium Amounts */}
      <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
        <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
              <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
                <Receipt className="h-4 w-4" />
              </span>
              4.1 Manual Renewal Policy & Payment Details
            </CardTitle>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F3C8CE] bg-[#FDF2F4] px-3 py-1 text-[11px] font-bold text-[#A32937] dark:border-rose-900/50 dark:bg-rose-950/35 dark:text-rose-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Existing Manual Renewal
            </span>
          </div>
        </CardHeader>

        <CardContent className="p-3.5 sm:p-5 2xl:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 items-start">
            <div>
              <FormFieldLabel>Basic Premium (Rs.)</FormFieldLabel>
              <Input
                type="text"
                inputMode="decimal"
                value={values.basic_premium}
                onChange={(e) =>
                  updateField("basic_premium", sanitizeDecimal(e.target.value))
                }
                placeholder="e.g. 15000.00"
                error={errors.basic_premium}
              />
              <FormFieldError message={errors.basic_premium} />
            </div>

            <div>
              <FormFieldLabel required>Total Paid Premium (Rs.)</FormFieldLabel>
              <Input
                type="text"
                inputMode="decimal"
                value={values.premium_amount}
                onChange={(e) =>
                  updateField("premium_amount", sanitizeDecimal(e.target.value))
                }
                placeholder="e.g. 17700.00"
                error={errors.premium_amount}
              />
              <FormFieldError message={errors.premium_amount} />
            </div>

            <div>
              <FormFieldLabel required>New / Renewed Policy Number</FormFieldLabel>
              <Input
                value={values.policy_number}
                onChange={(e) =>
                  updateField(
                    "policy_number",
                    formatGcPolicyNumber(e.target.value)
                  )
                }
                placeholder="Enter policy number"
                error={errors.policy_number}
                className="uppercase"
              />
              <FormFieldError message={errors.policy_number} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* B. Payment Gateway & Receipt */}
      <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
        <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
              <CreditCard className="h-4 w-4" />
            </span>
            Payment Reference & Receipt
          </CardTitle>
        </CardHeader>

        <CardContent className="p-3.5 sm:p-5 2xl:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 items-start">
            <div>
              <FormFieldLabel required>Payment Mode</FormFieldLabel>
              <div
                role="radiogroup"
                aria-label="Payment Mode"
                className="grid grid-cols-2 gap-2.5"
              >
                {(["PAYU", "FIBE"] as const).map((method) => {
                  const active = values.payment_type === method;
                  return (
                    <label
                      key={method}
                      className={cn(
                        "flex h-10 items-center justify-center gap-2 rounded-lg border px-3 text-xs font-bold cursor-pointer transition-all select-none",
                        active
                          ? "border-[#C83E4D] bg-[#FDF2F4] text-[#C83E4D] dark:border-rose-500/70 dark:bg-rose-950/35 dark:text-rose-300"
                          : "border-[var(--input-border)] bg-[var(--surface)] text-[var(--text-primary)] hover:border-[#C83E4D]/50"
                      )}
                    >
                      <input
                        type="radio"
                        name="gc_renew_step41_payment_type"
                        value={method}
                        checked={active}
                        onChange={() => {
                          onChange({ ...values, payment_type: method });
                          clearError("payment_type");
                          if (method === "PAYU") {
                            setErrors((prev) => {
                              const copy = { ...prev };
                              delete copy.order_id;
                              delete copy.emi_amount;
                              delete copy.downpayment_amount;
                              delete copy.emi_tenure;
                              delete copy.loan_id;
                              return copy;
                            });
                          }
                        }}
                        className="h-3.5 w-3.5 accent-[#C83E4D]"
                      />
                      <span>{method}</span>
                    </label>
                  );
                })}
              </div>
              <FormFieldError message={errors.payment_type} />
            </div>

            <div>
              <FormFieldLabel required>Transaction ID</FormFieldLabel>
              <Input
                value={values.transaction_id}
                onChange={(e) => updateField("transaction_id", e.target.value)}
                placeholder="Enter transaction / UTR number"
                error={errors.transaction_id}
              />
              <FormFieldError message={errors.transaction_id} />
            </div>

            <div>
              <GcFileUploadField
                label="Payment Receipt / Screenshot"
                required
                accept="image/*,application/pdf"
                fileUrl={values.payment_screenshot_url}
                fileUuid={values.payment_screenshot}
                isBusy={isUploadingScreenshot}
                error={errors.payment_screenshot}
                onSelectFile={(f) => void handleScreenshotUpload(f)}
                onRemoveFile={() => void handleScreenshotRemove()}
                onPreview={(url) => setPreviewUrl(url)}
              />
            </div>
          </div>

          {values.payment_type === "FIBE" && (
            <div className="rounded-xl border border-rose-200/80 bg-[#FDF2F4]/60 p-3.5 sm:p-4 dark:border-rose-900/50 dark:bg-rose-950/20">
              <p className="text-xs font-bold uppercase tracking-wider text-[#A32937] dark:text-rose-300 mb-3">
                Fibe EMI Loan Details
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-start">
                <div>
                  <FormFieldLabel required>Order ID</FormFieldLabel>
                  <Input
                    value={values.order_id}
                    onChange={(e) => updateField("order_id", e.target.value)}
                    placeholder="Order ID"
                    error={errors.order_id}
                  />
                  <FormFieldError message={errors.order_id} />
                </div>

                <div>
                  <FormFieldLabel required>EMI Amount (Rs.)</FormFieldLabel>
                  <Input
                    type="text"
                    inputMode="decimal"
                    value={values.emi_amount}
                    onChange={(e) =>
                      updateField("emi_amount", sanitizeDecimal(e.target.value))
                    }
                    placeholder="EMI amount"
                    error={errors.emi_amount}
                  />
                  <FormFieldError message={errors.emi_amount} />
                </div>

                <div>
                  <FormFieldLabel required>Downpayment (Rs.)</FormFieldLabel>
                  <Input
                    type="text"
                    inputMode="decimal"
                    value={values.downpayment_amount}
                    onChange={(e) =>
                      updateField(
                        "downpayment_amount",
                        sanitizeDecimal(e.target.value)
                      )
                    }
                    placeholder="Downpayment"
                    error={errors.downpayment_amount}
                  />
                  <FormFieldError message={errors.downpayment_amount} />
                </div>

                <div>
                  <FormFieldLabel required>EMI Tenure (Months)</FormFieldLabel>
                  <Input
                    type="text"
                    inputMode="numeric"
                    value={values.emi_tenure}
                    onChange={(e) =>
                      updateField("emi_tenure", sanitizeDigits(e.target.value))
                    }
                    placeholder="e.g. 6"
                    error={errors.emi_tenure}
                  />
                  <FormFieldError message={errors.emi_tenure} />
                </div>

                <div>
                  <FormFieldLabel>Loan ID (Optional)</FormFieldLabel>
                  <Input
                    value={values.loan_id}
                    onChange={(e) => updateField("loan_id", e.target.value)}
                    placeholder="Loan reference"
                    error={errors.loan_id}
                  />
                  <FormFieldError message={errors.loan_id} />
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* C. Policy Tenure Dates */}
      <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
        <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
              <CalendarCheck className="h-4 w-4" />
            </span>
            Policy Coverage & Login Dates
          </CardTitle>
        </CardHeader>

        <CardContent className="p-3.5 sm:p-5 2xl:p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
            <div>
              <FormFieldLabel required>Policy Start Date</FormFieldLabel>
              <GcDatePartsInput
                idPrefix="renew-start-date"
                value={values.start_date}
                onChange={handleStartDateChange}
                allowFutureYears
                error={Boolean(errors.start_date)}
              />
              <FormFieldError message={errors.start_date} />
            </div>

            <div>
              <FormFieldLabel required>Policy End Date</FormFieldLabel>
              <GcDatePartsInput
                idPrefix="renew-end-date"
                value={values.end_date}
                allowFutureYears
                onChange={(nextEnd) => {
                  endDateEditedRef.current = true;
                  updateField("end_date", nextEnd);
                }}
                error={Boolean(errors.end_date)}
              />
              <FormFieldError message={errors.end_date} />
            </div>

            <div>
              <FormFieldLabel required>Login Date</FormFieldLabel>
              <GcDatePartsInput
                idPrefix="renew-login-date"
                value={values.login_date}
                onChange={(nextLogin) => updateField("login_date", nextLogin)}
                error={Boolean(errors.login_date)}
              />
              <FormFieldError message={errors.login_date} />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          disabled={isBusy}
          className="h-10 sm:px-5"
        >
          <ArrowLeft className="h-4 w-4" />
          Previous
        </Button>

        <Button
          type="submit"
          isLoading={isSaving}
          disabled={isUploadingScreenshot}
          className="h-10 sm:px-6 bg-[#C83E4D] hover:bg-[#A32937] text-white font-semibold"
        >
          <FileCheck2 className="h-4 w-4" />
          Save & View Policy Summary
        </Button>
      </div>

      <GcFilePreviewDialog
        preview={previewUrl ? { url: previewUrl, title: "Payment Receipt Preview" } : null}
        onClose={() => setPreviewUrl(null)}
      />
    </form>
  );
}
