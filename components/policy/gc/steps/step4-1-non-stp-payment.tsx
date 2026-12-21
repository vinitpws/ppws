"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  FormFieldError,
  FormFieldLabel,
} from "@/components/ui/form-primitives";
import {
  GcFilePreviewDialog,
  GcFileUploadField,
} from "@/components/policy/gc/steps/gc-file-upload-field";
import {
  computePolicyEndDate,
  formatGcPolicyNumber,
} from "@/components/policy/gc/gc-proposal.utils";
import {
  validateGcStep41,
  validatePolicyDateParts,
  type FieldErrors,
} from "@/components/policy/gc/gc-proposal.validation";
import { formatCurrency } from "@/lib/formatters/currency";
import {
  useGcDeleteKycMutation,
  useGcUploadKycMutation,
} from "@/queries/policy/gc-proposal.queries";
import {
  createSampleProposalImageFile,
  getGcStep41AutoFillValues,
  useRegisterAutoFill,
} from "@/helpers/auto-fill.helper";
import type {
  GcDateParts,
  GcProposalRecord,
  GcStep41Values,
} from "@/types/gc-proposal";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CreditCard,
  IndianRupee,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";

function SegmentedDateField({
  label,
  required = true,
  value,
  onChange,
  onBlurValidate,
  error,
}: {
  label: string;
  required?: boolean;
  value: GcDateParts;
  onChange: (next: GcDateParts) => void;
  onBlurValidate: (parts: GcDateParts) => void;
  error?: string;
}) {
  const dayRef = useRef<HTMLInputElement>(null);
  const monthRef = useRef<HTMLInputElement>(null);
  const yearRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleSegmentChange = (
    part: keyof GcDateParts,
    raw: string,
    maxLen: number,
    nextRef?: React.RefObject<HTMLInputElement | null>
  ) => {
    const clean = raw.replace(/\D/g, "").slice(0, maxLen);
    const updated = { ...value, [part]: clean };
    onChange(updated);
    if (clean.length === maxLen && nextRef?.current) {
      nextRef.current.focus();
      nextRef.current.select();
    }
  };

  const handleContainerBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (
      containerRef.current &&
      !containerRef.current.contains(e.relatedTarget as Node | null)
    ) {
      onBlurValidate(value);
    }
  };

  return (
    <div>
      <FormFieldLabel required={required}>{label}</FormFieldLabel>
      <div
        ref={containerRef}
        onBlur={handleContainerBlur}
        className="flex max-w-[270px] items-center gap-1.5"
      >
        <Input
          ref={dayRef}
          inputMode="numeric"
          maxLength={2}
          value={value.day}
          onChange={(e) =>
            handleSegmentChange("day", e.target.value, 2, monthRef)
          }
          placeholder="DD"
          error={error}
          className="h-9 w-[66px] text-center font-mono text-xs px-2"
        />
        <span className="text-xs font-bold text-[var(--text-muted)]">/</span>
        <Input
          ref={monthRef}
          inputMode="numeric"
          maxLength={2}
          value={value.month}
          onChange={(e) =>
            handleSegmentChange("month", e.target.value, 2, yearRef)
          }
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !value.month) {
              dayRef.current?.focus();
            }
          }}
          placeholder="MM"
          error={error}
          className="h-9 w-[66px] text-center font-mono text-xs px-2"
        />
        <span className="text-xs font-bold text-[var(--text-muted)]">/</span>
        <Input
          ref={yearRef}
          inputMode="numeric"
          maxLength={4}
          value={value.year}
          onChange={(e) => handleSegmentChange("year", e.target.value, 4)}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !value.year) {
              monthRef.current?.focus();
            }
          }}
          placeholder="YYYY"
          error={error}
          className="h-9 w-[88px] text-center font-mono text-xs px-2"
        />
      </div>
      <FormFieldError message={error} />
    </div>
  );
}

interface Step41NonStpPaymentProps {
  proposal: GcProposalRecord;
  values: GcStep41Values;
  onChange: (next: GcStep41Values) => void;
  onBack: () => void;
  onSubmitStep41: (values: GcStep41Values) => Promise<void>;
  isSaving: boolean;
}

export function Step41NonStpPayment({
  proposal,
  values,
  onChange,
  onBack,
  onSubmitStep41,
  isSaving,
}: Step41NonStpPaymentProps) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isUploadingScreenshot, setIsUploadingScreenshot] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<{
    url: string;
    title: string;
  } | null>(null);
  const endDateEditedRef = useRef(false);

  const uploadMutation = useGcUploadKycMutation();
  const deleteMutation = useGcDeleteKycMutation();

  const memberRows = useMemo(() => {
    const nonProposers = proposal.members.filter(
      (m) => !m.is_proposer_only && m.relation !== "PROPOSER"
    );
    return nonProposers.map((m) => {
      const basePremium = Number(String(m.premium || "0").replace(/[^\d.]/g, "")) || 0;
      const loadingPct = m.medical_loading_enabled
        ? Number(String(m.ped_details?.premium_loading || "0").replace(/[^\d.]/g, "")) || 0
        : 0;
      const totalWithLoading =
        basePremium + (basePremium * loadingPct) / 100;
      const fullName =
        [m.first_name, m.middle_name, m.last_name].filter(Boolean).join(" ") ||
        "Member";
      return {
        id: m.id,
        name: fullName,
        relation: m.relation,
        basePremium,
        loadingPct,
        totalWithLoading,
      };
    });
  }, [proposal.members]);

  const grandTotal = useMemo(
    () => memberRows.reduce((acc, row) => acc + row.totalWithLoading, 0),
    [memberRows]
  );

  useRegisterAutoFill({
    id: "gc-policy-step-4-1",
    label: "GC Step 4.1 Non-STP Payment",
    onFill: async () => {
      const next = getGcStep41AutoFillValues({
        current: values,
        termYears: Number(proposal.step3.policy_term || "1") || 1,
        payableAmount: grandTotal,
      });

      if (!next.payment_screenshot && !next.payment_screenshot_url) {
        try {
          setIsUploadingScreenshot(true);
          const uploaded = await uploadMutation.mutateAsync({
            file: createSampleProposalImageFile("sample-payment-receipt.png"),
            docType: "payment_screenshot",
          });
          next.payment_screenshot = uploaded.uuid;
          next.payment_screenshot_url = uploaded.url;
        } catch {
          // Ignore sample upload errors
        } finally {
          setIsUploadingScreenshot(false);
        }
      }

      onChange(next);
      setErrors({});
      toast.success("GC Step 4.1 Non-STP payment details auto-filled.");
    },
  });

  useEffect(() => {
    if (!values.premium_amount && grandTotal > 0) {
      onChange({
        ...values,
        premium_amount: grandTotal.toFixed(2),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grandTotal]);

  const clearError = (key: string) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const updateField = <K extends keyof GcStep41Values>(
    field: K,
    val: GcStep41Values[K]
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
      toast.success("Payment screenshot uploaded.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to upload payment screenshot.");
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
      toast.success("Payment screenshot removed.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to remove payment screenshot.");
    } finally {
      setIsUploadingScreenshot(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploadingScreenshot) {
      toast.error("Please wait for payment screenshot upload to finish.");
      return;
    }

    const validationErrors = validateGcStep41(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.error("Please fix the highlighted fields before continuing.");
      return;
    }

    await onSubmitStep41(values);
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 sm:space-y-5">
      {/* A. Premium Breakdown Table */}
      <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs overflow-hidden">
        <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
              <IndianRupee className="h-4 w-4" />
            </span>
            Step 4.1 — Non-STP Premium Breakdown
          </CardTitle>
          {grandTotal > 0 && (
            <span className="text-xs sm:text-sm font-extrabold text-[#C83E4D] tabular-nums">
              Total Payable: {formatCurrency(grandTotal, "INR", "en-IN")}
            </span>
          )}
        </CardHeader>

        <CardContent className="p-0">
          {/* Mobile Card List */}
          <div className="sm:hidden divide-y divide-[var(--border-light)]">
            {memberRows.map((row) => (
              <div key={row.id} className="p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                    {row.name}
                  </span>
                  <span className="shrink-0 text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                    {row.relation}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  <div className="rounded-lg bg-[var(--background)] px-2.5 py-1.5">
                    <p className="text-[10px] text-[var(--text-muted)]">Premium</p>
                    <p className="font-semibold tabular-nums text-[var(--text-primary)]">
                      {formatCurrency(row.basePremium, "INR", "en-IN")}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[var(--background)] px-2.5 py-1.5">
                    <p className="text-[10px] text-[var(--text-muted)]">Loading</p>
                    <p className="font-semibold tabular-nums text-[#C83E4D]">
                      {row.loadingPct}%
                    </p>
                  </div>
                  <div className="rounded-lg bg-[var(--background)] px-2.5 py-1.5">
                    <p className="text-[10px] text-[var(--text-muted)]">Total</p>
                    <p className="font-bold tabular-nums text-[var(--text-primary)]">
                      {formatCurrency(row.totalWithLoading, "INR", "en-IN")}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop / Tablet Table */}
          <div className="hidden sm:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Member Name</TableHead>
                  <TableHead className="text-right">Premium</TableHead>
                  <TableHead className="text-right">Loading %</TableHead>
                  <TableHead className="text-right">Premium + Loading</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {memberRows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-semibold text-xs text-[var(--text-primary)]">
                      {row.name}{" "}
                      <span className="text-[10px] font-medium text-[var(--text-muted)]">
                        ({row.relation})
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      {formatCurrency(row.basePremium, "INR", "en-IN")}
                    </TableCell>
                    <TableCell className="text-right text-xs font-semibold text-[#C83E4D] tabular-nums">
                      {row.loadingPct}%
                    </TableCell>
                    <TableCell className="text-right text-xs font-bold text-[var(--text-primary)] tabular-nums">
                      {formatCurrency(row.totalWithLoading, "INR", "en-IN")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="border-t border-[var(--border)] bg-[var(--background)] px-4 py-3.5 sm:px-5 sm:py-4 2xl:px-6">
            <div className="sm:max-w-xs">
              <FormFieldLabel required>
                Total Payable Premium (₹)
              </FormFieldLabel>
              <Input
                inputMode="decimal"
                value={values.premium_amount}
                onChange={(e) =>
                  updateField(
                    "premium_amount",
                    e.target.value.replace(/[^\d.]/g, "")
                  )
                }
                placeholder="0.00"
                error={errors.premium_amount}
              />
              <FormFieldError message={errors.premium_amount} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* B. Payment Details Section */}
      <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
        <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
              <CreditCard className="h-4 w-4" />
            </span>
            Payment Details
          </CardTitle>
        </CardHeader>

        <CardContent className="p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 items-start">
            <div>
              <FormFieldLabel required>Payment Method</FormFieldLabel>
              <div
                role="radiogroup"
                aria-label="Payment Method"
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
                        name="step41_payment_type"
                        value={method}
                        checked={active}
                        onChange={() => {
                          onChange({
                            ...values,
                            payment_type: method,
                          });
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
                placeholder="Enter transaction ID"
                error={errors.transaction_id}
              />
              <FormFieldError message={errors.transaction_id} />
            </div>

            <GcFileUploadField
              label="Payment Screenshot"
              required
              placeholder="Upload screenshot..."
              defaultFileName="Uploaded screenshot"
              fileUrl={values.payment_screenshot_url}
              fileUuid={values.payment_screenshot}
              isBusy={isUploadingScreenshot}
              error={errors.payment_screenshot}
              onSelectFile={(file) => void handleScreenshotUpload(file)}
              onRemoveFile={() => void handleScreenshotRemove()}
              onPreview={(url, title) => setPreviewDoc({ url, title })}
            />
          </div>

          {/* Conditional FIBE Fields */}
          {values.payment_type === "FIBE" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-4 border-t border-[var(--border-light)]">
              <div>
                <FormFieldLabel required>Order ID</FormFieldLabel>
                <Input
                  value={values.order_id}
                  onChange={(e) => updateField("order_id", e.target.value)}
                  placeholder="Fibe Order ID"
                  error={errors.order_id}
                />
                <FormFieldError message={errors.order_id} />
              </div>

              <div>
                <FormFieldLabel required>EMI Amount (₹)</FormFieldLabel>
                <Input
                  inputMode="decimal"
                  value={values.emi_amount}
                  onChange={(e) =>
                    updateField(
                      "emi_amount",
                      e.target.value.replace(/[^\d.]/g, "")
                    )
                  }
                  placeholder="0.00"
                  error={errors.emi_amount}
                />
                <FormFieldError message={errors.emi_amount} />
              </div>

              <div>
                <FormFieldLabel required>Down Payment (₹)</FormFieldLabel>
                <Input
                  inputMode="decimal"
                  value={values.downpayment_amount}
                  onChange={(e) =>
                    updateField(
                      "downpayment_amount",
                      e.target.value.replace(/[^\d.]/g, "")
                    )
                  }
                  placeholder="0.00"
                  error={errors.downpayment_amount}
                />
                <FormFieldError message={errors.downpayment_amount} />
              </div>

              <div>
                <FormFieldLabel required>EMI Tenure (Months)</FormFieldLabel>
                <Input
                  inputMode="numeric"
                  maxLength={3}
                  value={values.emi_tenure}
                  onChange={(e) =>
                    updateField(
                      "emi_tenure",
                      e.target.value.replace(/\D/g, "")
                    )
                  }
                  placeholder="e.g. 6"
                  error={errors.emi_tenure}
                />
                <FormFieldError message={errors.emi_tenure} />
              </div>

              <div>
                <FormFieldLabel required>Loan ID</FormFieldLabel>
                <Input
                  value={values.loan_id}
                  onChange={(e) => updateField("loan_id", e.target.value)}
                  placeholder="Fibe Loan ID"
                  error={errors.loan_id}
                />
                <FormFieldError message={errors.loan_id} />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* C. Policy Number & Dates Section */}
      <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
        <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
              <ShieldCheck className="h-4 w-4" />
            </span>
            Policy Number &amp; Coverage Dates
          </CardTitle>
        </CardHeader>

        <CardContent className="p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5">
          <div className="max-w-md">
            <FormFieldLabel required>Policy Number</FormFieldLabel>
            <Input
              maxLength={50}
              value={values.policy_number}
              onChange={(e) =>
                updateField(
                  "policy_number",
                  formatGcPolicyNumber(e.target.value)
                )
              }
              placeholder="FHA-10-26-0000400-00-000"
              className="font-mono uppercase"
              error={errors.policy_number}
            />
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">
              Auto-formatted in 3-2-2-7-2-3 hyphenated segments.
            </p>
            <FormFieldError message={errors.policy_number} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[var(--border-light)]">
            <SegmentedDateField
              label="Start Date"
              value={values.start_date}
              onChange={handleStartDateChange}
              onBlurValidate={(parts) => {
                const msg = validatePolicyDateParts(parts, "Start Date");
                setErrors((prev) => {
                  const copy = { ...prev };
                  if (msg) copy.start_date = msg;
                  else delete copy.start_date;
                  return copy;
                });
              }}
              error={errors.start_date}
            />

            <SegmentedDateField
              label="End Date"
              value={values.end_date}
              onChange={(nextEnd) => {
                endDateEditedRef.current = true;
                updateField("end_date", nextEnd);
              }}
              onBlurValidate={(parts) => {
                const msg = validatePolicyDateParts(parts, "End Date");
                setErrors((prev) => {
                  const copy = { ...prev };
                  if (msg) copy.end_date = msg;
                  else delete copy.end_date;
                  return copy;
                });
              }}
              error={errors.end_date}
            />

            <SegmentedDateField
              label="Login Date"
              value={values.login_date}
              onChange={(nextLogin) => updateField("login_date", nextLogin)}
              onBlurValidate={(parts) => {
                const msg = validatePolicyDateParts(parts, "Login Date");
                setErrors((prev) => {
                  const copy = { ...prev };
                  if (msg) copy.login_date = msg;
                  else delete copy.login_date;
                  return copy;
                });
              }}
              error={errors.login_date}
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-4 border-t border-[var(--border)]">
            <Button
              type="button"
              variant="outline"
              onClick={onBack}
              className="w-full sm:w-auto gap-1.5"
            >
              <ArrowLeft className="h-4 w-4" />
              BACK TO POLICY TYPE
            </Button>

            <Button
              type="submit"
              disabled={isSaving || isUploadingScreenshot}
              className="w-full sm:w-auto gap-2 bg-[#C83E4D] text-white hover:bg-[#A32937]"
            >
              <Calendar className="h-4 w-4" />
              NEXT
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Screenshot Preview Modal */}
      <GcFilePreviewDialog
        preview={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />
    </form>
  );
}
