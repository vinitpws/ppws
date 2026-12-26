"use client";

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import {
  computeAgeFromDateParts,
  formatDatePartsToDdMmYyyy,
} from "@/components/policy/gc/gc-proposal.utils";
import { formatCurrency } from "@/lib/formatters/currency";
import {
  getGcProposalById,
  useGcPreCrtMutation,
} from "@/queries/policy/gc-proposal.queries";
import { QuoteExpiredModal } from "@/components/policy/QuoteExpiredModal";
import {
  checkQuoteExpiry,
  extractUpdatedAtFromPolicyPayload,
  isQuoteExpiredGatewayError,
  type QuoteExpiryResult,
} from "@/helpers/quoteExpiryUtils";
import type {
  GcProposalStepNumber,
  GcProposalRecord,
} from "@/types/gc-proposal";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Edit3,
  FileCheck2,
  MapPin,
  Shield,
  UserCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";

interface Step7PreviewProps {
  proposal: GcProposalRecord;
  onJumpToStep: (step: GcProposalStepNumber) => void;
  onBack: () => void;
  onSuccessNext: () => void;
}

function inr(val: number | string | undefined): string {
  return formatCurrency(val ?? 0, "INR", "en-IN", "₹0.00");
}

function SummaryField({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) {
  return (
    <div>
      <p className="text-[11px] text-[var(--text-muted)]">{label}</p>
      <p className="text-xs font-semibold text-[var(--text-primary)] break-words">
        {value || "—"}
      </p>
    </div>
  );
}

export function Step7Preview({
  proposal,
  onJumpToStep,
  onBack,
  onSuccessNext,
}: Step7PreviewProps) {
  const preCrtMutation = useGcPreCrtMutation(proposal.policy_uuid);
  const [preCrtError, setPreCrtError] = useState("");
  const [isCheckingExpiry, setIsCheckingExpiry] = useState(false);
  const [quoteExpiredState, setQuoteExpiredState] =
    useState<QuoteExpiryResult | null>(null);

  const inlineQuoteExpiry = checkQuoteExpiry(
    extractUpdatedAtFromPolicyPayload(proposal)
  );

  const handleRunPreCrtAndNext = async () => {
    setPreCrtError("");
    setIsCheckingExpiry(true);
    try {
      try {
        const fresh = await getGcProposalById(proposal.policy_uuid);
        const expiry = checkQuoteExpiry(
          extractUpdatedAtFromPolicyPayload(fresh)
        );
        if (expiry.isExpired) {
          setQuoteExpiredState(expiry);
          return;
        }
      } catch {
        if (inlineQuoteExpiry.isExpired) {
          setQuoteExpiredState(inlineQuoteExpiry);
          return;
        }
      } finally {
        setIsCheckingExpiry(false);
      }

      await preCrtMutation.mutateAsync();
      toast.success("PRE-CRT pre-issuance check passed!");
      onSuccessNext();
    } catch (err: any) {
      const msg =
        err?.message || "PRE-CRT validation failed. Please review proposal details.";
      if (isQuoteExpiredGatewayError(msg)) {
        setQuoteExpiredState({
          ...inlineQuoteExpiry,
          isExpired: true,
        });
        return;
      }
      setPreCrtError(msg);
      toast.error(msg);
    }
  };

  const { step1, step2, step3, members, premium_breakdown, raw } = proposal;
  const insuredMembers = members.filter(
    (m) => !m.is_proposer_only && m.relation !== "PROPOSER"
  );
  const totalPayable =
    Number(
      premium_breakdown?.final_premium ||
        raw?.total_payable_premium ||
        raw?.basic_premium ||
        0
    ) || 0;

  return (
    <div className="space-y-4 sm:space-y-5">
      <BrandLoaderOverlay
        open={isCheckingExpiry || preCrtMutation.isPending}
        text={
          isCheckingExpiry
            ? "Verifying Quotation Validity..."
            : "Running PRE-CRT Validation..."
        }
        subtext="Verifying proposal details with Generali Central before payment"
      />

      {inlineQuoteExpiry.isExpired && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 sm:p-4 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold text-amber-950 dark:text-amber-100">
                Quotation Expired (Generated on {inlineQuoteExpiry.generatedDateLabel})
              </p>
              <p className="text-amber-800 dark:text-amber-300">
                Today is {inlineQuoteExpiry.currentDateLabel}. Please move to Step 4 and recreate the quotation before proceeding to payment.
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => onJumpToStep(4)}
            className="shrink-0 gap-1.5 bg-[#C83E4D] text-white hover:bg-[#A32937] font-semibold"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Move to Step 4
          </Button>
        </div>
      )}

      {preCrtError && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 p-3.5 sm:p-4 text-xs text-[#C83E4D] dark:border-rose-800/60 dark:bg-rose-950/35 dark:text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Pre-Issuance Validation (PRE-CRT) Error</p>
            <p className="mt-0.5">{preCrtError}</p>
          </div>
        </div>
      )}

      {/* Proposer Summary */}
      <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
        <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5 flex flex-row items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-sm font-bold">
            <UserCheck className="h-4 w-4 text-[#C83E4D] shrink-0" />
            Proposer Details
          </CardTitle>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onJumpToStep(1)}
            className="gap-1 text-xs text-[var(--primary)] shrink-0"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit
          </Button>
        </CardHeader>
        <CardContent className="p-3.5 sm:p-5 grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <SummaryField
            label="Full Name"
            value={`${step1.first_name} ${step1.middle_name} ${step1.last_name}`.trim()}
          />
          <SummaryField label="Mobile" value={step1.mobile} />
          <SummaryField label="Email" value={step1.email} />
          <SummaryField label="Client / Business" value={`${step1.client_status} • ${step1.business_type}`} />
          <SummaryField label="Plan Type" value={step1.plan_type} />
          <SummaryField label="Gender / Marital" value={`${step1.gender} / ${step1.marital_status}`} />
          <SummaryField label="DOB" value={formatDatePartsToDdMmYyyy(step1.dob)} />
          <SummaryField label="Pincode / RM" value={`${step1.pincode} • ${step1.rm_name || "—"}`} />
          {(proposal.proposal_number || proposal.ckyc.proposal_id) && (
            <SummaryField
              label="Proposal ID"
              value={proposal.proposal_number || proposal.ckyc.proposal_id}
            />
          )}
          {step1.group_name && (
            <SummaryField
              label="Group"
              value={
                step1.group_code
                  ? `${step1.group_name} (${step1.group_code})`
                  : step1.group_name
              }
            />
          )}
        </CardContent>
      </Card>

      {/* Address Summary */}
      <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
        <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5 flex flex-row items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-sm font-bold">
            <MapPin className="h-4 w-4 text-[var(--primary)] shrink-0" />
            Home &amp; Work Addresses
          </CardTitle>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onJumpToStep(2)}
            className="gap-1 text-xs text-[var(--primary)] shrink-0"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit
          </Button>
        </CardHeader>
        <CardContent className="p-3.5 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-5">
          <div className="rounded-xl border border-[var(--border-light)] bg-[var(--background)] p-3.5 sm:p-4 space-y-1">
            <p className="text-xs font-bold text-[var(--text-primary)]">Home Address</p>
            <p className="text-xs text-[var(--text-secondary)]">
              {[step2.home.flat_house_no, step2.home.area, step2.home.landmark]
                .filter(Boolean)
                .join(", ")}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              {step2.home.city}, {step2.home.state} — {step2.home.pincode}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-light)] bg-[var(--background)] p-3.5 sm:p-4 space-y-1">
            <p className="text-xs font-bold text-[var(--text-primary)]">Work Address</p>
            <p className="text-xs text-[var(--text-secondary)]">
              {[step2.work.flat_house_no, step2.work.area, step2.work.landmark]
                .filter(Boolean)
                .join(", ")}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              {step2.work.city}, {step2.work.state} — {step2.work.pincode}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Plan & Riders Summary */}
      <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
        <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5 flex flex-row items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-sm font-bold">
            <Shield className="h-4 w-4 text-[var(--teal)] shrink-0" />
            Plan &amp; Riders
          </CardTitle>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onJumpToStep(3)}
            className="gap-1 text-xs text-[var(--primary)] shrink-0"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit
          </Button>
        </CardHeader>
        <CardContent className="p-3.5 sm:p-5 space-y-3">
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <SummaryField label="Insurer" value={step3.company_name} />
            <SummaryField label="Product" value={step3.product_name} />
            <SummaryField label="Sub-Product" value={step3.sub_product_name} />
            <SummaryField label="Agency" value={step3.agency_name} />
            <SummaryField label="Policy Term" value={`${step3.policy_term} Year(s)`} />
            <SummaryField
              label="Co-pay"
              value={
                !step3.copay || step3.copay === "0" || step3.copay === "N"
                  ? "0% (No Co-pay)"
                  : `${step3.copay}%`
              }
            />
          </div>
          {step3.riders.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border-light)]">
              {step3.riders.map((r) => (
                <TagBadge key={r.id} tone="teal">
                  {r.rider_name}: {inr(r.rider_premium)}
                </TagBadge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Insured Members Summary */}
      <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
        <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5 flex flex-row items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-sm font-bold">
            <Users className="h-4 w-4 text-[#C83E4D] shrink-0" />
            Insured Members ({insuredMembers.length})
          </CardTitle>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onJumpToStep(4)}
            className="gap-1 text-xs text-[var(--primary)] shrink-0"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit
          </Button>
        </CardHeader>
        <CardContent className="p-3.5 sm:p-5 space-y-3">
          {insuredMembers.map((m, idx) => (
            <div
              key={m.id}
              className="rounded-xl border border-[var(--border-light)] bg-[var(--background)] p-3.5 sm:p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    {idx + 1}. {m.first_name} {m.last_name}
                  </span>
                  <TagBadge tone="teal">{m.relation}</TagBadge>
                  <TagBadge tone="neutral">
                    Age {computeAgeFromDateParts(m.dob)}
                  </TagBadge>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[var(--text-primary)] tabular-nums">
                  <span>SI: {inr(m.sum_insured)}</span>
                  {Number(m.premium || 0) > 0 && (
                    <TagBadge tone="error">
                      Premium: {inr(m.premium)}
                    </TagBadge>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <SummaryField label="Occupation" value={m.occupation} />
                <SummaryField
                  label="DOB / Height / Weight"
                  value={`${formatDatePartsToDdMmYyyy(m.dob) || "—"} • ${m.height || "—"} cm / ${m.weight || "—"} kg`}
                />
                <SummaryField
                  label="Aadhaar / PAN"
                  value={`${m.aadhaar_number || "—"} / ${m.pan_number || "—"}`}
                />
                <SummaryField
                  label="PED / Disease"
                  value={
                    m.ped_details?.diseases
                      ?.map((d) => d.disease_name)
                      .filter(Boolean)
                      .join(", ") ||
                    m.disease_name ||
                    "None"
                  }
                />
              </div>

              {m.nominees.length > 0 && (
                <div className="pt-2 border-t border-[var(--border)] flex flex-wrap gap-2 text-[11px] text-[var(--text-secondary)]">
                  <span className="font-semibold">Nominees:</span>
                  {m.nominees.map((n) => (
                    <span key={n.id}>
                      {n.nominee_name} ({n.nominee_relation},{" "}
                      {formatDatePartsToDdMmYyyy(n.nominee_dob)})
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Premium Summary & Footer */}
      <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
        <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
              <FileCheck2 className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Total Payable Premium
              </p>
              <p className="text-lg sm:text-xl font-extrabold text-[#C83E4D] dark:text-rose-400 tabular-nums">
                {inr(totalPayable)}
              </p>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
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
              type="button"
              disabled={isCheckingExpiry || preCrtMutation.isPending}
              onClick={() => void handleRunPreCrtAndNext()}
              className="w-full sm:w-auto gap-2 bg-[#C83E4D] text-white hover:bg-[#A32937]"
            >
              Verify PRE-CRT &amp; Proceed to Payment
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <QuoteExpiredModal
        open={Boolean(quoteExpiredState)}
        onClose={() => setQuoteExpiredState(null)}
        onMoveToStep4={() => onJumpToStep(4)}
        generatedDateLabel={quoteExpiredState?.generatedDateLabel || "—"}
        currentDateLabel={quoteExpiredState?.currentDateLabel || "—"}
        quoteNo={proposal.proposal_number || proposal.ckyc.proposal_id}
        brandTheme="gc"
      />
    </div>
  );
}
