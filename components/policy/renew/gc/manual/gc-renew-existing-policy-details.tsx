"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import { GcFilePreviewDialog } from "@/components/policy/gc/steps/gc-file-upload-field";
import { GcPolicyMembersSection } from "@/components/policy/gc/steps/policy-details/gc-policy-members-section";
import { GcPolicyPaymentAndAddressSection } from "@/components/policy/gc/steps/policy-details/gc-policy-payment-card";
import { GcPaymentProofModal } from "@/components/policy/gc/steps/policy-details/gc-payment-proof-modal";
import { formatDatePartsToIso } from "@/components/policy/gc/gc-proposal.utils";
import {
  DetailField,
  formatReadableDate,
  inr,
} from "@/components/policy/gc/steps/policy-details/gc-policy-shared";
import { downloadGcPolicyPdf } from "@/queries/policy/gc-proposal.queries";
import type { GcProposalRecord } from "@/types/gc-proposal";
import type { GcRenewManualStep, GcRenewStep41Values } from "@/types/gc-renew";
import {
  CheckCircle2,
  Download,
  Edit3,
  FileText,
  Home,
  LayoutDashboard,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";

interface GcRenewExistingPolicyDetailsProps {
  policyUuid: string;
  quotationData: Record<string, any>;
  proposal: GcProposalRecord;
  step41: GcRenewStep41Values;
  policyPDF?: string;
  onJumpToStep: (step: GcRenewManualStep) => void;
}

/**
 * Manual Renewal Step 5: Complete editable policy summary with jumpToStep buttons
 * across Proposer, Address, Plan, Members, and Payment / Policy Dates.
 */
export function GcRenewExistingPolicyDetails({
  policyUuid,
  quotationData,
  proposal,
  step41,
  policyPDF,
  onJumpToStep,
}: GcRenewExistingPolicyDetailsProps) {
  const router = useRouter();
  const [previewDoc, setPreviewDoc] = useState<{
    url: string;
    title: string;
  } | null>(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const policyNo =
    step41.policy_number ||
    String(
      quotationData?.policy_number ||
        quotationData?.new_policy_number ||
        policyUuid ||
        ""
    ).trim();

  const resolvedPdfUrl =
    policyPDF ||
    String(
      quotationData?.policy_pdf ||
        quotationData?.pdf_url ||
        quotationData?.policy_upload ||
        ""
    ).trim();

  const handleDownloadPdf = async () => {
    if (resolvedPdfUrl) {
      window.open(resolvedPdfUrl, "_blank", "noopener,noreferrer");
      return;
    }
    try {
      setIsDownloadingPdf(true);
      await downloadGcPolicyPdf(policyUuid, policyNo);
      toast.success("Policy PDF downloaded.");
    } catch (err: any) {
      toast.error(err?.message || "Policy PDF is not available yet.");
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Top Celebration Banner */}
      <Card className="overflow-hidden border-[#F3C8CE] bg-gradient-to-br from-[#FDF2F4] via-[var(--surface)] to-[var(--surface)] shadow-2xs dark:border-rose-900/50 dark:from-rose-950/30">
        <CardContent className="p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
                  Manual Renewal Policy Saved
                </h2>
                <TagBadge tone="success">Completed</TagBadge>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-[var(--text-muted)]">
                Policy Number:{" "}
                <strong className="text-[#C83E4D] dark:text-rose-300">
                  {policyNo || "—"}
                </strong>
                {" • "}
                Total Paid:{" "}
                <strong className="text-[var(--text-primary)]">
                  {inr(step41.premium_amount || step41.basic_premium)}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={handleDownloadPdf}
              isLoading={isDownloadingPdf}
              className="border-[#C83E4D]/40 text-[#C83E4D] hover:bg-[#FDF2F4] dark:text-rose-300"
            >
              <Download className="h-4 w-4" />
              {resolvedPdfUrl ? "Open Policy PDF" : "Download PDF"}
            </Button>

            <Button
              type="button"
              onClick={() => router.push("/admin/policy")}
              className="bg-[#C83E4D] hover:bg-[#A32937] text-white"
            >
              <LayoutDashboard className="h-4 w-4" />
              Policy Dashboard
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Step 1 Proposer & Step 3 Plan Quick Summary with Edit Jump Buttons */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
          <CardHeader className="border-b border-[var(--border)] px-4 py-3 flex flex-row items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
                <UserCheck className="h-4 w-4" />
              </span>
              Proposer Details
            </CardTitle>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onJumpToStep(1)}
              className="h-8 text-xs border-[#C83E4D]/40 text-[#C83E4D] hover:bg-[#FDF2F4] dark:text-rose-300"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Step 1
            </Button>
          </CardHeader>
          <CardContent className="p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <DetailField
              label="Proposer Name"
              value={[
                proposal.step1.first_name,
                proposal.step1.middle_name,
                proposal.step1.last_name,
              ]
                .filter(Boolean)
                .join(" ")}
            />
            <DetailField label="Mobile" value={proposal.step1.mobile} />
            <DetailField label="Email" value={proposal.step1.email} />
            <DetailField label="Plan Type" value={proposal.step1.plan_type} />
            <DetailField label="Group" value={proposal.step1.group_name} />
            <DetailField label="RM Name" value={proposal.step1.rm_name} />
          </CardContent>
        </Card>

        <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
          <CardHeader className="border-b border-[var(--border)] px-4 py-3 flex flex-row items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
                <ShieldCheck className="h-4 w-4" />
              </span>
              Plan & Policy Schedule
            </CardTitle>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onJumpToStep(3)}
                className="h-8 text-xs border-[#C83E4D]/40 text-[#C83E4D] hover:bg-[#FDF2F4] dark:text-rose-300"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Plan
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onJumpToStep("4.1")}
                className="h-8 text-xs border-[#C83E4D]/40 text-[#C83E4D] hover:bg-[#FDF2F4] dark:text-rose-300"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Policy / Payment
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <DetailField
              label="Sub Plan"
              value={proposal.step3.sub_product_name || proposal.step3.sub_product_uuid}
            />
            <DetailField
              label="Tenure"
              value={
                proposal.step3.policy_term
                  ? `${proposal.step3.policy_term} Year(s)`
                  : "—"
              }
            />
            <DetailField label="Payment Mode" value={step41.payment_type} />
            <DetailField
              label="Start Date"
              value={formatReadableDate(formatDatePartsToIso(step41.start_date))}
            />
            <DetailField
              label="End Date"
              value={formatReadableDate(formatDatePartsToIso(step41.end_date))}
            />
            <DetailField
              label="Login Date"
              value={formatReadableDate(formatDatePartsToIso(step41.login_date))}
            />
          </CardContent>
        </Card>
      </div>

      {/* Step 4 Members with Edit Button */}
      <div className="space-y-2">
        <div className="flex items-center justify-end">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => onJumpToStep(4)}
            className="h-8 text-xs border-[#C83E4D]/40 text-[#C83E4D] hover:bg-[#FDF2F4] dark:text-rose-300"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit Members & KYC (Step 4)
          </Button>
        </div>
        <GcPolicyMembersSection
          members={proposal.members}
          raw={quotationData}
          planType={proposal.step1.plan_type}
          primaryMobile={proposal.step1.mobile}
          displaySumInsured={
            Number(
              proposal.members[0]?.sum_insured || quotationData?.sum_insured || 0
            ) || 0
          }
          onPreview={(url, title) => setPreviewDoc({ url, title })}
        />
      </div>

      {/* Step 2 Address & Step 4.1 Payment Section with Edit Buttons */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => onJumpToStep(2)}
            className="h-8 text-xs border-[#C83E4D]/40 text-[#C83E4D] hover:bg-[#FDF2F4] dark:text-rose-300"
          >
            <Home className="h-3.5 w-3.5" />
            Edit Address (Step 2)
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => onJumpToStep("4.1")}
            className="h-8 text-xs border-[#C83E4D]/40 text-[#C83E4D] hover:bg-[#FDF2F4] dark:text-rose-300"
          >
            <FileText className="h-3.5 w-3.5" />
            Edit Payment (Step 4.1)
          </Button>
        </div>

        <GcPolicyPaymentAndAddressSection
          step2={proposal.step2}
          step41={step41}
          raw={quotationData}
          paymentMode={step41.payment_type || "PAYU"}
          paymentStatus="SUCCESS"
          paymentAmount={
            Number(step41.premium_amount || step41.basic_premium || 0) || 0
          }
          transactionId={step41.transaction_id || "—"}
          paymentDate={String(quotationData?.payment_date || "")}
          paymentScreenshotUrl={step41.payment_screenshot_url || ""}
          onPreview={(url, title) => setPreviewDoc({ url, title })}
          onOpenPaymentProof={() => setPaymentModalOpen(true)}
        />
      </div>

      <GcFilePreviewDialog
        preview={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />

      <GcPaymentProofModal
        open={paymentModalOpen}
        onOpenChange={setPaymentModalOpen}
        proposal={proposal}
        policyUuid={policyUuid}
      />
    </div>
  );
}
