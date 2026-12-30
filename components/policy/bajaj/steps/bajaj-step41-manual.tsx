"use client";

import React, { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppSelect } from "@/components/ui/app-select";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import {
  extractFibeEsStatus,
  getPaymentGatewayStatusTone,
  resolvePaymentGatewayStatus,
} from "@/helpers/policy.helper";
import {
  FormFieldError,
  FormFieldLabel,
} from "@/components/ui/form-primitives";
import { BajajSegmentedDateInput } from "@/components/policy/bajaj/steps/bajaj-segmented-date-input";
import {
  BajajFilePreviewDialog,
  BajajFileUploadField,
} from "@/components/policy/bajaj/steps/bajaj-file-upload-field";
import {
  BAJAJ_PAYMENT_MODE_OPTIONS,
  computeBajajEndDate,
  formatBajajDatePartsIso,
} from "@/components/policy/bajaj/bajaj-proposal.utils";
import {
  validateBajajStep41Manual,
  type FieldErrors,
} from "@/components/policy/bajaj/bajaj-proposal.validation";
import {
  useBajajDeleteDocMutation,
  useBajajUploadMutation,
} from "@/queries/policy/bajaj-proposal.queries";
import {
  createSampleProposalImageFile,
  getBajajStep41AutoFillValues,
  useRegisterAutoFill,
} from "@/helpers/auto-fill.helper";
import type {
  BajajDateParts,
  BajajProposalRecord,
  BajajStep41ManualValues,
} from "@/types/bajaj-proposal";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  CreditCard,
  FileText,
  IndianRupee,
} from "lucide-react";
import { toast } from "sonner";

interface BajajStep5ManualPolicyProps {
  proposal: BajajProposalRecord;
  values: BajajStep41ManualValues;
  forceView: "form" | "details";
  onChange: (next: BajajStep41ManualValues) => void;
  onBack: () => void;
  onSubmitManual: (payload: Record<string, any>) => Promise<void>;
  onGoToPolicyList: () => void;
  isSaving: boolean;
}

export function BajajStep5ManualPolicy({
  proposal,
  values,
  forceView,
  onChange,
  onBack,
  onSubmitManual,
  onGoToPolicyList,
  isSaving,
}: BajajStep5ManualPolicyProps) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [uploading, setUploading] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<{
    url: string;
    title: string;
  } | null>(null);

  const uploadMutation = useBajajUploadMutation();
  const deleteMutation = useBajajDeleteDocMutation();

  const termYears = Number(proposal.step3.pre_installment || "1") || 1;
  const isFibe = values.payment_type.toUpperCase() === "FIBE";

  useRegisterAutoFill(
    forceView === "form"
      ? {
          id: "bajaj-policy-step-4-1",
          label: "Bajaj Step 4.1 Manual Policy",
          onFill: async () => {
            const next = getBajajStep41AutoFillValues({
              current: values,
              termYears,
              payableAmount: Number(
                proposal.step5_data?.finalPremium ||
                  proposal.raw?.total_payable_premium ||
                  0
              ),
            });

            if (!next.payment_screenshot && !next.payment_screenshot_url) {
              try {
                setUploading(true);
                const uploaded = await uploadMutation.mutateAsync({
                  file: createSampleProposalImageFile("sample-bajaj-receipt.png"),
                  docType: "document",
                });
                next.payment_screenshot = uploaded.uuid;
                next.payment_screenshot_url = uploaded.url;
              } catch {
                // Ignore sample upload errors
              } finally {
                setUploading(false);
              }
            }

            onChange(next);
            setErrors({});
            toast.success("Bajaj Step 4.1 manual policy details auto-filled.");
          },
        }
      : null
  );

  const clearError = (key: string) => {
    if (!errors[key]) return;
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const handleStartDateChange = (nextStart: BajajDateParts) => {
    const autoEnd = computeBajajEndDate(nextStart, termYears);
    onChange({
      ...values,
      start_date: nextStart,
      ...(autoEnd ? { end_date: autoEnd } : {}),
    });
    clearError("start_date");
    if (autoEnd) clearError("end_date");
  };

  const handleUploadReceipt = async (file: File) => {
    try {
      setUploading(true);
      const uploaded = await uploadMutation.mutateAsync({
        file,
        docType: "document",
      });
      onChange({
        ...values,
        payment_screenshot: uploaded.uuid,
        payment_screenshot_url: uploaded.url,
      });
      toast.success("Receipt uploaded.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to upload receipt.");
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveReceipt = async () => {
    try {
      setUploading(true);
      if (values.payment_screenshot) {
        await deleteMutation.mutateAsync(values.payment_screenshot);
      }
      onChange({
        ...values,
        payment_screenshot: "",
        payment_screenshot_url: "",
      });
      toast.success("Receipt removed.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to remove receipt.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateBajajStep41Manual(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.error("Please fix the highlighted manual policy fields.");
      return;
    }

    const payload: Record<string, any> = {
      step: "4.1",
      company_type: "BAJAJ",
      policy_uuid: proposal.policy_uuid,
      policy_number: values.policy_number.trim().toUpperCase(),
      basic_premium: (values.basic_premium || values.premium_amount).trim(),
      premium_amount: values.premium_amount.trim(),
      payment_type: values.payment_type || "PAYU",
      transaction_id: values.transaction_id.trim(),
      payment_transaction_id: values.transaction_id.trim(),
      ...(values.payment_uuid ? { payment_uuid: values.payment_uuid } : {}),
      ...(values.policy_payment_uuid
        ? { policy_payment_uuid: values.policy_payment_uuid }
        : {}),
      start_date: formatBajajDatePartsIso(values.start_date),
      end_date: formatBajajDatePartsIso(values.end_date),
      login_date: formatBajajDatePartsIso(values.login_date),
      payment_screenshot: values.payment_screenshot,
      payment_screenshot_url: values.payment_screenshot_url,
      payment_file_uuid: values.payment_screenshot,
      payment_file_path: values.payment_screenshot_url,
      ...(isFibe
        ? {
            customer_ref_id: values.customer_ref_id.trim(),
            emi_amount: values.emi_amount.trim(),
            downpayment_amount: values.downpayment_amount.trim(),
            emi_tenure: values.emi_tenure.trim(),
          }
        : {}),
    };

    await onSubmitManual(payload);
  };

  const proposerName = useMemo(
    () =>
      [proposal.step1.first_name, proposal.step1.middle_name, proposal.step1.last_name]
        .filter(Boolean)
        .join(" ") || "—",
    [proposal.step1]
  );

  if (forceView === "details") {
    const raw = proposal.raw || {};
    const resolvedPaymentMode = String(
      values.payment_type || raw.payment_type || "PAYU"
    ).toUpperCase();
    const fibeEsStatus = extractFibeEsStatus(
      raw,
      values as Record<string, any>,
      proposal as Record<string, any>
    );
    const resolvedGatewayStatus = resolvePaymentGatewayStatus(
      resolvedPaymentMode,
      raw.payment_status || proposal.payment_status,
      "SUCCESS",
      fibeEsStatus
    );
    const gatewayStatusTone = getPaymentGatewayStatusTone(resolvedGatewayStatus);

    return (
      <Card className="border-emerald-200 bg-[var(--surface)] shadow-xs dark:border-emerald-900/50">
        <CardHeader className="border-b border-[var(--border)] bg-emerald-50/50 px-5 py-4 dark:bg-emerald-950/20">
          <CardTitle className="flex items-center gap-2 text-base font-bold text-[#16845B] dark:text-emerald-300">
            <CheckCircle2 className="h-5 w-5" />
            Manual Policy Recorded Successfully
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 text-xs">
            <div>
              <p className="text-[var(--text-muted)]">Policy Number</p>
              <p className="font-mono text-sm font-bold text-[#0277BD] dark:text-sky-300">
                {values.policy_number || proposal.policy_number || "—"}
              </p>
            </div>
            <div>
              <p className="text-[var(--text-muted)]">Policy Holder</p>
              <p className="font-semibold text-[var(--text-primary)]">{proposerName}</p>
            </div>
            <div>
              <p className="text-[var(--text-muted)]">Premium Amount</p>
              <p className="font-bold text-[var(--success)]">
                ₹{Number(values.premium_amount || 0).toLocaleString("en-IN")}
              </p>
            </div>
            <div>
              <p className="text-[var(--text-muted)]">Payment Mode</p>
              <p className="font-semibold text-[var(--text-primary)]">
                {resolvedPaymentMode || "—"}
              </p>
            </div>
            <div>
              <p className="text-[var(--text-muted)]">Payment Gateway Status</p>
              <div className="mt-1">
                <TagBadge tone={gatewayStatusTone} dot>
                  {resolvedGatewayStatus}
                </TagBadge>
              </div>
            </div>
            <div>
              <p className="text-[var(--text-muted)]">Transaction ID</p>
              <p className="font-mono font-semibold text-[var(--text-primary)] break-all">
                {values.transaction_id || raw.transaction_id || "—"}
              </p>
            </div>
            <div>
              <p className="text-[var(--text-muted)]">Policy Period</p>
              <p className="font-mono font-semibold text-[var(--text-primary)]">
                {formatBajajDatePartsIso(values.start_date) || "—"} →{" "}
                {formatBajajDatePartsIso(values.end_date) || "—"}
              </p>
            </div>
            <div>
              <p className="text-[var(--text-muted)]">Login Date</p>
              <p className="font-mono font-semibold text-[var(--text-primary)]">
                {formatBajajDatePartsIso(values.login_date) || "—"}
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              type="button"
              onClick={onGoToPolicyList}
              className="gap-2 bg-[#0277BD] text-white hover:bg-[#01579B]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Policy Dashboard
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <form onSubmit={(e) => void handleSubmitForm(e)} className="space-y-4 sm:space-y-5">
      <Card className="border-[var(--border)] border-t-4 border-t-[#0277BD] bg-[var(--surface)] shadow-2xs">
        <CardHeader className="border-b border-[var(--border)] bg-gradient-to-r from-[#EAF3FA]/60 to-transparent px-4 py-3 sm:px-5 sm:py-3.5 dark:from-sky-950/25">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[#0277BD] dark:text-sky-300">
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF3FA] border border-[#BFDBFE] text-[#0277BD] dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300">
              <FileText className="h-4 w-4" />
            </span>
            Step 4.1 — Bajaj Manual Policy Entry
          </CardTitle>
        </CardHeader>

        <CardContent className="p-3.5 sm:p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            <div>
              <FormFieldLabel required>Policy Number</FormFieldLabel>
              <Input
                value={values.policy_number}
                onChange={(e) => {
                  onChange({
                    ...values,
                    policy_number: e.target.value.toUpperCase(),
                  });
                  clearError("policy_number");
                }}
                placeholder="BAJAJ POLICY NO."
                error={errors.policy_number}
              />
              <FormFieldError message={errors.policy_number} />
            </div>

            <div>
              <FormFieldLabel required>Total Premium Amount (₹)</FormFieldLabel>
              <Input
                inputMode="decimal"
                leftIcon={<IndianRupee className="h-3.5 w-3.5" />}
                value={values.premium_amount}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^\d.]/g, "");
                  onChange({
                    ...values,
                    premium_amount: val,
                    basic_premium: values.basic_premium || val,
                  });
                  clearError("premium_amount");
                }}
                placeholder="e.g. 18500"
                error={errors.premium_amount}
              />
              <FormFieldError message={errors.premium_amount} />
            </div>

            <div>
              <FormFieldLabel required>Payment Mode</FormFieldLabel>
              <AppSelect
                options={BAJAJ_PAYMENT_MODE_OPTIONS}
                value={values.payment_type || "PAYU"}
                onChange={(val) => {
                  onChange({ ...values, payment_type: val });
                  clearError("payment_type");
                }}
                searchable={false}
                error={Boolean(errors.payment_type)}
              />
              <FormFieldError message={errors.payment_type} />
            </div>

            <div>
              <FormFieldLabel required={false}>Transaction ID</FormFieldLabel>
              <Input
                value={values.transaction_id}
                onChange={(e) =>
                  onChange({ ...values, transaction_id: e.target.value })
                }
                placeholder="TXN / UTR NO."
              />
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-3 border-t border-[var(--border-light)]">
            <div className="min-w-0">
              <FormFieldLabel required>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-[#0277BD]" />
                  Policy Start Date
                </span>
              </FormFieldLabel>
              <BajajSegmentedDateInput
                idPrefix="bajaj-manual-start"
                allowFutureYears={1}
                value={values.start_date}
                onChange={handleStartDateChange}
                error={Boolean(errors.start_date)}
              />
              <FormFieldError message={errors.start_date} />
            </div>

            <div className="min-w-0">
              <FormFieldLabel required>
                Policy End Date ({termYears} Yr Term)
              </FormFieldLabel>
              <BajajSegmentedDateInput
                idPrefix="bajaj-manual-end"
                allowFutureYears={10}
                value={values.end_date}
                onChange={(end_date) => {
                  onChange({ ...values, end_date });
                  clearError("end_date");
                }}
                error={Boolean(errors.end_date)}
              />
              <FormFieldError message={errors.end_date} />
            </div>

            <div className="min-w-0">
              <FormFieldLabel required>Login Date</FormFieldLabel>
              <BajajSegmentedDateInput
                idPrefix="bajaj-manual-login"
                allowFutureYears={1}
                value={values.login_date}
                onChange={(login_date) => {
                  onChange({ ...values, login_date });
                  clearError("login_date");
                }}
                error={Boolean(errors.login_date)}
              />
              <FormFieldError message={errors.login_date} />
            </div>
          </div>

          {/* FIBE EMI Fields */}
          {isFibe && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 rounded-xl border border-[#BFDBFE] bg-[#EAF3FA]/55 p-4 dark:border-sky-900/50 dark:bg-sky-950/20">
              <div>
                <FormFieldLabel required={false}>
                  <span className="inline-flex items-center gap-1">
                    <CreditCard className="h-3.5 w-3.5 text-[#0277BD]" />
                    Customer Ref / Loan ID
                  </span>
                </FormFieldLabel>
                <Input
                  value={values.customer_ref_id}
                  onChange={(e) =>
                    onChange({ ...values, customer_ref_id: e.target.value })
                  }
                  placeholder="Loan / Ref ID"
                />
              </div>
              <div>
                <FormFieldLabel required={false}>EMI Amount (₹)</FormFieldLabel>
                <Input
                  inputMode="decimal"
                  value={values.emi_amount}
                  onChange={(e) =>
                    onChange({
                      ...values,
                      emi_amount: e.target.value.replace(/[^\d.]/g, ""),
                    })
                  }
                  placeholder="Monthly EMI"
                />
              </div>
              <div>
                <FormFieldLabel required={false}>Downpayment (₹)</FormFieldLabel>
                <Input
                  inputMode="decimal"
                  value={values.downpayment_amount}
                  onChange={(e) =>
                    onChange({
                      ...values,
                      downpayment_amount: e.target.value.replace(/[^\d.]/g, ""),
                    })
                  }
                  placeholder="Downpayment"
                />
              </div>
              <div>
                <FormFieldLabel required={false}>EMI Tenure (Months)</FormFieldLabel>
                <Input
                  inputMode="numeric"
                  value={values.emi_tenure}
                  onChange={(e) =>
                    onChange({
                      ...values,
                      emi_tenure: e.target.value.replace(/\D/g, ""),
                    })
                  }
                  placeholder="e.g. 6"
                />
              </div>
            </div>
          )}

          {/* Receipt Upload */}
          <div className="pt-3 border-t border-[var(--border-light)] max-w-md">
            <BajajFileUploadField
              label="Payment Receipt / Screenshot (Optional)"
              required={false}
              fileUrl={values.payment_screenshot_url}
              fileUuid={values.payment_screenshot}
              isBusy={uploading}
              onSelectFile={(f) => void handleUploadReceipt(f)}
              onRemoveFile={() => void handleRemoveReceipt()}
              onPreview={(url, title) => setPreviewDoc({ url, title })}
            />
          </div>

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-3 border-t border-[var(--border)]">
            <Button
              type="button"
              variant="outline"
              onClick={onBack}
              className="w-full sm:w-auto gap-1.5"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Family
            </Button>

            <Button
              type="submit"
              disabled={isSaving || uploading}
              className="w-full sm:w-auto gap-2 bg-gradient-to-r from-[#0277BD] to-[#01579B] text-white hover:from-[#0266A4] hover:to-[#014C86] shadow-xs"
            >
              Save Manual Policy
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <BajajFilePreviewDialog
        preview={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />
    </form>
  );
}
