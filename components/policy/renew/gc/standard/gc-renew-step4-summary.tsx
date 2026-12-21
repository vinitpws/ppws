"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import { GcFilePreviewDialog } from "@/components/policy/gc/steps/gc-file-upload-field";
import { GcFirecrackerCelebration } from "@/components/policy/gc/steps/policy-details/gc-firecracker-celebration";
import { GcPolicyAnimatedLogo } from "@/components/policy/gc/steps/policy-details/gc-policy-animated-logo";
import { GcPolicyMembersSection } from "@/components/policy/gc/steps/policy-details/gc-policy-members-section";
import { GcPolicyPaymentAndAddressSection } from "@/components/policy/gc/steps/policy-details/gc-policy-payment-card";
import { GcPaymentProofModal } from "@/components/policy/gc/steps/policy-details/gc-payment-proof-modal";
import {
  DetailField,
  formatReadableDate,
  inr,
} from "@/components/policy/gc/steps/policy-details/gc-policy-shared";
import { copyPolicyText } from "@/helpers/policy.helper";
import { downloadGcPolicyPdf } from "@/queries/policy/gc-proposal.queries";
import {
  getGcRenewDetailsApi,
  renewGcPolicyApi,
} from "@/queries/policy/gc-renew.queries";
import type { GcRenewStandardData } from "@/types/gc-renew";
import type { GcProposalRecord } from "@/types/gc-proposal";
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  PartyPopper,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";

interface GcRenewStep4SummaryProps {
  policyUuid: string;
  proposal: GcProposalRecord;
  standardData: GcRenewStandardData;
  policyPDF: string;
  onMergedDetails: (nextRecord: GcProposalRecord, nextPdf: string) => void;
}

export function GcRenewStep4Summary({
  policyUuid,
  proposal,
  standardData,
  policyPDF,
  onMergedDetails,
}: GcRenewStep4SummaryProps) {
  const fetchedOnMountRef = useRef(false);
  const celebratedRef = useRef(false);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [celebrationKey, setCelebrationKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const [proofOpen, setProofOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<{
    url: string;
    title: string;
  } | null>(null);

  const onMergedRef = useRef(onMergedDetails);
  onMergedRef.current = onMergedDetails;

  const policyNumber =
    standardData.new_policy_number ||
    proposal.issuance?.policy_number ||
    String(proposal.raw?.policy_number || "").trim();

  // Trigger celebratory confetti once renewed policy number is available
  useEffect(() => {
    if (policyNumber && !celebratedRef.current) {
      celebratedRef.current = true;
      setCelebrationKey((k) => k + 1);
    }
  }, [policyNumber]);

  const hydrateFromDetails = useCallback(async () => {
    if (!policyUuid) return;
    setIsRefreshing(true);
    try {
      const details = await getGcRenewDetailsApi(policyUuid);
      onMergedRef.current(details.record, details.policyPDF || policyPDF);
    } catch {
      // Keep cached details on transient error
    } finally {
      setIsRefreshing(false);
    }
  }, [policyUuid, policyPDF]);

  useEffect(() => {
    if (fetchedOnMountRef.current) return;
    fetchedOnMountRef.current = true;
    void hydrateFromDetails();
  }, [hydrateFromDetails]);

  const handleCheckPolicyStatus = async () => {
    setIsRefreshing(true);
    try {
      await renewGcPolicyApi({
        step: "4",
        company_name: "GENERALI_CENTRAL",
        company_type: "GENERALI_CENTRAL",
        policy_uuid: policyUuid,
        policy_number: standardData.old_policy_number,
      }).catch(() => null);
      const details = await getGcRenewDetailsApi(policyUuid);
      onMergedRef.current(details.record, details.policyPDF || policyPDF);
      toast.success("Renewal policy status refreshed.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to refresh renewal status.");
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleCopyPolicyNo = async () => {
    if (!policyNumber) return;
    const ok = await copyPolicyText(policyNumber, "Policy number");
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      await downloadGcPolicyPdf(
        policyUuid,
        policyPDF || proposal.issuance?.policy_pdf_url
      );
    } catch (err: any) {
      toast.error(err?.message || "Policy PDF not available yet.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  const raw = proposal.raw || {};
  const totalPremium =
    Number(
      standardData.total_payable_premium ||
        proposal.issuance?.premium ||
        raw?.total_payable_premium ||
        raw?.basic_premium ||
        0
    ) || 0;
  const displaySumInsured =
    Number(proposal.members[0]?.sum_insured || raw?.sum_insured || 0) || 0;

  return (
    <div className="space-y-4 sm:space-y-5 relative">
      <BrandLoaderOverlay open={isRefreshing} text="Refreshing Policy Summary..." />

      {celebrationKey > 0 && (
        <GcFirecrackerCelebration triggerKey={celebrationKey} />
      )}

      {/* Hero Policy Summary Banner */}
      <Card className="overflow-hidden border-[var(--border)] bg-[var(--surface)] shadow-2xs">
        <div className="bg-gradient-to-r from-[#FDF2F4] via-white to-emerald-50/60 px-5 py-6 sm:px-8 dark:from-rose-950/35 dark:via-slate-900 dark:to-emerald-950/20">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex items-start sm:items-center gap-4">
              <GcPolicyAnimatedLogo />
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <TagBadge tone="success">
                    <PartyPopper className="h-3 w-3 mr-1" />
                    Renewal Policy Issued
                  </TagBadge>
                  <TagBadge tone="error">Generali Central</TagBadge>
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold text-[var(--text-primary)]">
                  {`${proposal.step1.first_name} ${proposal.step1.last_name}`.trim() ||
                    "Renewed Policyholder"}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <span>New Policy No:</span>
                  <button
                    type="button"
                    onClick={() => void handleCopyPolicyNo()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#C83E4D]/30 bg-white px-2.5 py-1 font-mono font-bold text-[#A32937] hover:bg-[#FDF2F4] dark:bg-slate-900 dark:text-rose-300 cursor-pointer"
                  >
                    <span>{policyNumber || "Processing..."}</span>
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleCheckPolicyStatus()}
                isLoading={isRefreshing}
                className="gap-1.5"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Check Policy Status
              </Button>
              <Button
                type="button"
                variant="crimson"
                size="sm"
                onClick={() => void handleDownloadPdf()}
                isLoading={downloadingPdf}
                className="gap-1.5"
              >
                <Download className="h-3.5 w-3.5" />
                Download Policy PDF
              </Button>
            </div>
          </div>
        </div>

        <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 p-4 sm:p-6 border-t border-[var(--border)]">
          <DetailField
            label="Previous Policy"
            value={standardData.old_policy_number || raw?.old_policy_number || "—"}
          />
          <DetailField
            label="Renewal Start Date"
            value={formatReadableDate(
              proposal.issuance?.start_date || raw?.start_date
            )}
          />
          <DetailField
            label="Renewal End Date"
            value={formatReadableDate(
              proposal.issuance?.end_date || raw?.end_date || standardData.end_date
            )}
          />
          <DetailField
            label="Total Payable Premium"
            value={inr(totalPremium)}
          />
        </CardContent>
      </Card>

      {/* Address & Payment Card */}
      <GcPolicyPaymentAndAddressSection
        step2={proposal.step2}
        step41={proposal.step41}
        raw={raw}
        paymentMode={proposal.payment_receipt?.payment_mode || proposal.step41.payment_type || "PAYU"}
        paymentStatus={proposal.payment_status || "SUCCESS"}
        paymentAmount={totalPremium}
        transactionId={proposal.payment_receipt?.transaction_id || proposal.step41.transaction_id || "—"}
        paymentDate={proposal.payment_receipt?.paid_at || String(raw?.payment_date || "")}
        paymentScreenshotUrl={proposal.step41.payment_screenshot_url || ""}
        onPreview={(url, title) => setPreviewDoc({ url, title })}
        onOpenPaymentProof={() => setProofOpen(true)}
      />

      {/* Members Section */}
      <GcPolicyMembersSection
        members={proposal.members}
        raw={raw}
        planType={proposal.step1.plan_type}
        primaryMobile={proposal.step1.mobile || standardData.mobile_number}
        displaySumInsured={displaySumInsured}
        onPreview={(url, title) => setPreviewDoc({ url, title })}
      />

      {/* Navigation Back to Policy List */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <Link href="/admin/policy">
          <Button type="button" variant="outline" className="gap-1.5">
            <ArrowLeft className="h-4 w-4" />
            Back to Policy Dashboard
          </Button>
        </Link>
        <Link href="/admin/policy/renew">
          <Button type="button" variant="teal" className="gap-1.5">
            <ShieldCheck className="h-4 w-4" />
            Start Another Renewal
          </Button>
        </Link>
      </div>

      <GcPaymentProofModal
        open={proofOpen}
        onOpenChange={setProofOpen}
        proposal={proposal}
        policyUuid={policyUuid}
      />

      <GcFilePreviewDialog
        preview={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
}
