"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppSelect } from "@/components/ui/app-select";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerField,
  DrawerFooter,
  DrawerHeader,
  DrawerLabel,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  FormFieldError,
  FormFieldLabel,
} from "@/components/ui/form-primitives";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import {
  createEmptyFibeValues,
  EMPLOYMENT_TYPE_OPTIONS,
} from "@/components/policy/gc/gc-proposal.utils";
import {
  validateFibeApplication,
  type FieldErrors,
} from "@/components/policy/gc/gc-proposal.validation";
import {
  GcPaymentGatewayBadge,
  GcPaymentProofModal,
} from "@/components/policy/gc/steps/policy-details/gc-payment-proof-modal";
import {
  useGcFibeApplyMutation,
  useGcFibeStatusMutation,
  useGcPaymentStatusQuery,
  useGcPayuGatewayMutation,
  useGcPayuLinkMutation,
} from "@/queries/policy/gc-proposal.queries";
import { formatCurrency } from "@/lib/formatters/currency";
import type {
  GcFibeApplicationValues,
  GcPaymentReceipt,
  GcPayuLinkState,
  GcProposalRecord,
} from "@/types/gc-proposal";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Landmark,
  Link2,
  ReceiptText,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

interface Step8PaymentProps {
  proposal: GcProposalRecord;
  onPaymentSuccess: (receipt: GcPaymentReceipt) => void;
  onBack: () => void;
  onNext: () => void;
}

const APPLICANT_TYPE_OPTIONS = [
  { label: "Self (Proposer)", value: "SELF" },
  { label: "Other Insured Member", value: "OTHER" },
];

function formatCountdown(expiresAt?: string): string {
  if (!expiresAt) return "24:00:00";
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (isNaN(diff) || diff <= 0) return "00:00:00";
  const hrs = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  return [hrs, mins, secs].map((n) => String(n).padStart(2, "0")).join(":");
}

export function Step8Payment({
  proposal,
  onPaymentSuccess,
  onBack,
  onNext,
}: Step8PaymentProps) {
  const [linkState, setLinkState] = useState<GcPayuLinkState>({
    link_url: "",
    status: "NOT_ISSUED",
  });
  const [countdown, setCountdown] = useState("24:00:00");
  const [proofOpen, setProofOpen] = useState(false);
  const [fibeOpen, setFibeOpen] = useState(false);
  const [fibeValues, setFibeValues] = useState<GcFibeApplicationValues>(() => ({
    ...createEmptyFibeValues(),
    applicant_name: `${proposal.step1.first_name} ${proposal.step1.last_name}`.trim(),
    applicant_mobile: proposal.step1.mobile,
    nominee_name: proposal.members[0]?.nominees[0]?.nominee_name || "",
    nominee_mobile: proposal.step1.mobile,
  }));
  const [fibeErrors, setFibeErrors] = useState<FieldErrors>({});

  const payuLinkMutation = useGcPayuLinkMutation();
  const payuGatewayMutation = useGcPayuGatewayMutation(proposal.policy_uuid);
  const fibeApplyMutation = useGcFibeApplyMutation(proposal.policy_uuid);
  const fibeStatusMutation = useGcFibeStatusMutation(proposal.policy_uuid);

  const isPaid = proposal.payment_status === "SUCCESS" && Boolean(proposal.payment_receipt);

  // Periodic polling every 5s while payment is pending
  const paymentPollQuery = useGcPaymentStatusQuery(
    proposal.policy_uuid,
    !isPaid
  );

  useEffect(() => {
    const data = paymentPollQuery.data;
    if (!data) return;
    if (data.link_state?.link_url) {
      setLinkState((prev) => ({
        link_url: data.link_state?.link_url || prev.link_url,
        status: data.link_state?.status || prev.status,
        expires_at: data.link_state?.expires_at || prev.expires_at,
      }));
    }
    if (data.status === "SUCCESS" && data.receipt && !isPaid) {
      onPaymentSuccess(data.receipt);
      toast.success("Payment received successfully!");
    }
  }, [paymentPollQuery.data, isPaid, onPaymentSuccess]);

  // Live countdown timer for payment link
  useEffect(() => {
    if (linkState.status !== "ISSUED" || !linkState.expires_at) return;
    setCountdown(formatCountdown(linkState.expires_at));
    const interval = setInterval(() => {
      const next = formatCountdown(linkState.expires_at);
      setCountdown(next);
      if (next === "00:00:00") {
        setLinkState((prev) => ({ ...prev, status: "EXPIRED" }));
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [linkState.status, linkState.expires_at]);

  const payableAmount = proposal.premium_breakdown?.final_premium ?? 0;

  const handlePayNowGateway = async () => {
    try {
      const url = await payuGatewayMutation.mutateAsync();
      window.open(url, "_blank", "noopener,noreferrer");
      toast.info("PayU checkout opened. Payment status is being monitored.");
    } catch (err: any) {
      toast.error(err?.message || "Unable to start PayU payment gateway.");
    }
  };

  const handleGeneratePaymentLink = async () => {
    try {
      const res = await payuLinkMutation.mutateAsync({
        policy_uuid: proposal.policy_uuid,
        amount: payableAmount,
        customer_name: `${proposal.step1.first_name} ${proposal.step1.last_name}`.trim(),
        email: proposal.step1.email,
        mobile: proposal.step1.mobile,
      });
      setLinkState({
        ...res,
        expires_at:
          res.expires_at ||
          new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      toast.success("PayU Payment Link generated.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to generate payment link.");
    }
  };

  const handleCopyLink = async () => {
    if (!linkState.link_url) return;
    try {
      await navigator.clipboard.writeText(linkState.link_url);
      toast.success("Payment link copied to clipboard.");
    } catch {
      toast.error("Unable to copy payment link.");
    }
  };

  const memberSelectOptions = useMemo(
    () =>
      proposal.members.map((m) => ({
        label: `${m.first_name} ${m.last_name} (${m.relation})`,
        value: m.id,
      })),
    [proposal.members]
  );

  const updateFibeField = <K extends keyof GcFibeApplicationValues>(
    field: K,
    val: GcFibeApplicationValues[K]
  ) => {
    setFibeValues((prev) => ({ ...prev, [field]: val }));
    if (fibeErrors[field]) {
      setFibeErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  const handleSubmitFibe = async () => {
    const errs = validateFibeApplication(fibeValues);
    if (Object.keys(errs).length > 0) {
      setFibeErrors(errs);
      toast.error("Please fix the highlighted Fibe EMI fields.");
      return;
    }

    try {
      await fibeApplyMutation.mutateAsync(fibeValues);
      toast.success("Fibe EMI application submitted!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to submit Fibe EMI application.");
    }
  };

  const handleCheckFibeStatus = async () => {
    try {
      const res = await fibeStatusMutation.mutateAsync();
      if ((res.status === "SUCCESS" || res.status === "DISBURSED") && res.receipt) {
        onPaymentSuccess(res.receipt);
        setFibeOpen(false);
        toast.success("Fibe EMI loan disbursed & payment confirmed!");
      } else if (res.status === "REJECTED") {
        toast.error(res.message || "Fibe loan rejected.");
      } else {
        toast.info(res.message || "Fibe verification is still pending.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to check Fibe status.");
    }
  };

  return (
    <div className="space-y-5">
      {isPaid && proposal.payment_receipt ? (
        <Card className="border-emerald-200 bg-emerald-50/60 dark:border-emerald-800/60 dark:bg-emerald-950/25 shadow-2xs">
          <CardHeader className="border-b border-emerald-200 dark:border-emerald-800/60 px-6 py-4 flex flex-wrap flex-row items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base font-bold text-[#16845B] dark:text-emerald-300">
              <CheckCircle2 className="h-5 w-5" />
              Payment Receipt — Confirmed
            </CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <GcPaymentGatewayBadge
                paymentType={proposal.payment_receipt.payment_mode}
              />
              <TagBadge tone="success">SUCCESS</TagBadge>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setProofOpen(true)}
                className="h-8 gap-1.5 border-[#16845B]/35 bg-white text-xs font-bold text-[#16845B] hover:bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
              >
                <ReceiptText className="h-3.5 w-3.5" />
                Payment Proof
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-6 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <p className="text-[var(--text-muted)]">Customer Name</p>
              <p className="font-bold text-[var(--text-primary)]">
                {proposal.payment_receipt.customer_name}
              </p>
            </div>
            <div>
              <p className="text-[var(--text-muted)]">Transaction ID</p>
              <p className="font-mono font-bold text-[var(--text-primary)]">
                {proposal.payment_receipt.transaction_id}
              </p>
            </div>
            <div>
              <p className="text-[var(--text-muted)]">Amount Paid</p>
              <p className="font-bold text-[#16845B] dark:text-emerald-300">
                {formatCurrency(
                  proposal.payment_receipt.amount || payableAmount,
                  "INR",
                  "en-IN"
                )}
              </p>
            </div>
            <div>
              <p className="text-[var(--text-muted)]">Proposal Number</p>
              <p className="font-mono font-semibold text-[var(--text-primary)]">
                {proposal.payment_receipt.proposal_number}
              </p>
            </div>
            <div>
              <p className="text-[var(--text-muted)]">Gateway Reference ID</p>
              <p className="font-mono font-semibold text-[var(--text-primary)]">
                {proposal.payment_receipt.gateway_id}
              </p>
            </div>
            <div>
              <p className="text-[var(--text-muted)]">Payment Timestamp</p>
              <p className="font-medium text-[var(--text-primary)]">
                {new Date(proposal.payment_receipt.paid_at).toLocaleString("en-IN")}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Option 1: PayU */}
          <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
            <CardHeader className="border-b border-[var(--border)] px-6 py-4 flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <CreditCard className="h-4 w-4 text-[#C83E4D]" />
                Option 1 — PayU Payment
              </CardTitle>
              <TagBadge tone="teal">
                {formatCurrency(payableAmount, "INR", "en-IN")}
              </TagBadge>
            </CardHeader>

            <CardContent className="p-6 space-y-4">
              <p className="text-xs text-[var(--text-secondary)]">
                Complete payment immediately via the PayU gateway or generate a shareable payment link for the customer.
              </p>

              <div className="flex flex-wrap gap-2.5">
                <Button
                  type="button"
                  isLoading={payuGatewayMutation.isPending}
                  onClick={() => void handlePayNowGateway()}
                  className="gap-1.5 bg-[#C83E4D] text-white hover:bg-[#A32937]"
                >
                  <ExternalLink className="h-4 w-4" />
                  Pay Now via PayU
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  isLoading={payuLinkMutation.isPending}
                  onClick={() => void handleGeneratePaymentLink()}
                  className="gap-1.5"
                >
                  <Link2 className="h-4 w-4" />
                  Generate Payment Link
                </Button>
              </div>

              {linkState.link_url && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <TagBadge
                      tone={
                        linkState.status === "CONSUMED"
                          ? "success"
                          : linkState.status === "EXPIRED"
                            ? "error"
                            : "blue"
                      }
                      dot
                    >
                      Link {linkState.status}
                    </TagBadge>
                    {linkState.status === "ISSUED" && (
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-amber-700 dark:text-amber-300">
                        <Clock className="h-3.5 w-3.5" />
                        Expires in {countdown}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Input
                      readOnly
                      value={linkState.link_url}
                      className="h-9 font-mono text-xs"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => void handleCopyLink()}
                      className="gap-1 shrink-0"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </Button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 text-[11px] text-[var(--text-muted)]">
                <span>Auto-checking payment status every 5 seconds</span>
                <button
                  type="button"
                  onClick={() => void paymentPollQuery.refetch()}
                  className="inline-flex items-center gap-1 font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  Check Now
                </button>
              </div>
            </CardContent>
          </Card>

          {/* Option 2: Fibe EMI */}
          <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
            <CardHeader className="border-b border-[var(--border)] px-6 py-4">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <Landmark className="h-4 w-4 text-[var(--primary)]" />
                Option 2 — Fibe EMI Financing
              </CardTitle>
            </CardHeader>

            <CardContent className="p-6 space-y-4">
              <p className="text-xs text-[var(--text-secondary)]">
                Apply for monthly EMI financing via Fibe for the proposer or an eligible adult insured member.
              </p>

              <div className="flex flex-wrap gap-2.5">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setFibeOpen(true)}
                  className="gap-1.5"
                >
                  <Landmark className="h-4 w-4" />
                  Open Fibe EMI Application
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  isLoading={fibeStatusMutation.isPending}
                  onClick={() => void handleCheckFibeStatus()}
                  className="gap-1.5"
                >
                  <RefreshCw className="h-4 w-4" />
                  Verify Fibe Status
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Navigation Bar */}
      <div className="flex items-center justify-between pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          className="gap-1.5"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Preview
        </Button>

        <Button
          type="button"
          disabled={!isPaid}
          onClick={onNext}
          className="gap-2 bg-[#C83E4D] text-white hover:bg-[#A32937]"
        >
          Continue to Policy Issuance
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Fibe EMI Drawer */}
      <Drawer open={fibeOpen} onOpenChange={setFibeOpen}>
        <DrawerContent side="right" size="lg">
          <DrawerHeader>
            <DrawerTitle>Fibe EMI Application</DrawerTitle>
            <DrawerDescription>
              Submit applicant and employment details for Fibe EMI loan approval.
            </DrawerDescription>
          </DrawerHeader>

          <DrawerBody>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <DrawerField>
                <DrawerLabel required>Applicant Type</DrawerLabel>
                <AppSelect
                  options={APPLICANT_TYPE_OPTIONS}
                  value={fibeValues.applicant_type}
                  onChange={(val) =>
                    updateFibeField(
                      "applicant_type",
                      val === "OTHER" ? "OTHER" : "SELF"
                    )
                  }
                  searchable={false}
                />
              </DrawerField>

              {fibeValues.applicant_type === "OTHER" && (
                <DrawerField>
                  <FormFieldLabel required>Select Member</FormFieldLabel>
                  <AppSelect
                    options={memberSelectOptions}
                    value={fibeValues.member_id}
                    onChange={(val) => updateFibeField("member_id", val)}
                    placeholder="Choose member"
                    searchable={false}
                    error={Boolean(fibeErrors.member_id)}
                  />
                  <FormFieldError message={fibeErrors.member_id} />
                </DrawerField>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <DrawerField>
                <FormFieldLabel required>Applicant Name</FormFieldLabel>
                <Input
                  value={fibeValues.applicant_name}
                  onChange={(e) =>
                    updateFibeField("applicant_name", e.target.value.toUpperCase())
                  }
                  error={fibeErrors.applicant_name}
                />
                <FormFieldError message={fibeErrors.applicant_name} />
              </DrawerField>

              <DrawerField>
                <FormFieldLabel required>Applicant Mobile</FormFieldLabel>
                <Input
                  inputMode="numeric"
                  maxLength={10}
                  value={fibeValues.applicant_mobile}
                  onChange={(e) =>
                    updateFibeField(
                      "applicant_mobile",
                      e.target.value.replace(/\D/g, "").slice(0, 10)
                    )
                  }
                  error={fibeErrors.applicant_mobile}
                />
                <FormFieldError message={fibeErrors.applicant_mobile} />
              </DrawerField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <DrawerField>
                <FormFieldLabel required>Nominee Name</FormFieldLabel>
                <Input
                  value={fibeValues.nominee_name}
                  onChange={(e) =>
                    updateFibeField("nominee_name", e.target.value.toUpperCase())
                  }
                  error={fibeErrors.nominee_name}
                />
                <FormFieldError message={fibeErrors.nominee_name} />
              </DrawerField>

              <DrawerField>
                <FormFieldLabel required>Nominee Mobile</FormFieldLabel>
                <Input
                  inputMode="numeric"
                  maxLength={10}
                  value={fibeValues.nominee_mobile}
                  onChange={(e) =>
                    updateFibeField(
                      "nominee_mobile",
                      e.target.value.replace(/\D/g, "").slice(0, 10)
                    )
                  }
                  error={fibeErrors.nominee_mobile}
                />
                <FormFieldError message={fibeErrors.nominee_mobile} />
              </DrawerField>
            </div>

            <DrawerField>
              <FormFieldLabel required>Employment Type</FormFieldLabel>
              <AppSelect
                options={EMPLOYMENT_TYPE_OPTIONS}
                value={fibeValues.employment_type}
                onChange={(val) =>
                  updateFibeField(
                    "employment_type",
                    val as GcFibeApplicationValues["employment_type"]
                  )
                }
                placeholder="Select Employment Type"
                searchable={false}
                error={Boolean(fibeErrors.employment_type)}
              />
              <FormFieldError message={fibeErrors.employment_type} />
            </DrawerField>

            {fibeValues.employment_type === "SALARIED" && (
              <div className="space-y-4 pt-2 border-t border-[var(--border-light)]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <DrawerField>
                    <DrawerLabel>Employer Name</DrawerLabel>
                    <Input
                      value={fibeValues.employer_name}
                      onChange={(e) =>
                        updateFibeField("employer_name", e.target.value.toUpperCase())
                      }
                    />
                  </DrawerField>

                  <DrawerField>
                    <DrawerLabel>Designation</DrawerLabel>
                    <Input
                      value={fibeValues.designation}
                      onChange={(e) =>
                        updateFibeField("designation", e.target.value.toUpperCase())
                      }
                    />
                  </DrawerField>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <DrawerField>
                    <DrawerLabel>Experience (Years)</DrawerLabel>
                    <Input
                      inputMode="decimal"
                      value={fibeValues.work_experience_years}
                      onChange={(e) =>
                        updateFibeField(
                          "work_experience_years",
                          e.target.value.replace(/[^\d.]/g, "")
                        )
                      }
                    />
                  </DrawerField>

                  <DrawerField>
                    <DrawerLabel>Monthly Income (Min ₹15,000)</DrawerLabel>
                    <Input
                      inputMode="numeric"
                      value={fibeValues.monthly_income}
                      onChange={(e) =>
                        updateFibeField(
                          "monthly_income",
                          e.target.value.replace(/\D/g, "")
                        )
                      }
                      error={fibeErrors.monthly_income}
                    />
                    <FormFieldError message={fibeErrors.monthly_income} />
                  </DrawerField>
                </div>

                <DrawerField>
                  <DrawerLabel>Office Address</DrawerLabel>
                  <Input
                    value={fibeValues.office_address}
                    onChange={(e) =>
                      updateFibeField("office_address", e.target.value)
                    }
                  />
                </DrawerField>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <DrawerField>
                    <DrawerLabel>Office Pincode</DrawerLabel>
                    <Input
                      inputMode="numeric"
                      maxLength={6}
                      value={fibeValues.office_pincode}
                      onChange={(e) =>
                        updateFibeField(
                          "office_pincode",
                          e.target.value.replace(/\D/g, "").slice(0, 6)
                        )
                      }
                    />
                  </DrawerField>
                  <DrawerField>
                    <DrawerLabel>Office City</DrawerLabel>
                    <Input
                      value={fibeValues.office_city}
                      onChange={(e) =>
                        updateFibeField("office_city", e.target.value.toUpperCase())
                      }
                    />
                  </DrawerField>
                  <DrawerField>
                    <DrawerLabel>Office State</DrawerLabel>
                    <Input
                      value={fibeValues.office_state}
                      onChange={(e) =>
                        updateFibeField("office_state", e.target.value.toUpperCase())
                      }
                    />
                  </DrawerField>
                </div>
              </div>
            )}
          </DrawerBody>

          <DrawerFooter className="justify-between">
            <Button
              type="button"
              variant="outline"
              isLoading={fibeStatusMutation.isPending}
              onClick={() => void handleCheckFibeStatus()}
            >
              Check Loan Status
            </Button>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFibeOpen(false)}
              >
                Close
              </Button>
              <Button
                type="button"
                isLoading={fibeApplyMutation.isPending}
                onClick={() => void handleSubmitFibe()}
                className="bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]"
              >
                Submit Fibe Application
              </Button>
            </div>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      <GcPaymentProofModal
        open={proofOpen}
        onOpenChange={setProofOpen}
        proposal={proposal}
      />
    </div>
  );
}
