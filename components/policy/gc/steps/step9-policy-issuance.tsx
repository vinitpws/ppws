"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import { formatDatePartsToDdMmYyyy } from "@/components/policy/gc/gc-proposal.utils";
import { PolicyCreationFailedView } from "@/components/policy/gc/policy-creation-failed-view";
import {
  hasActiveRetryCooldown,
  useRetryCooldown,
} from "@/hooks/use-retry-cooldown";
import { GcFilePreviewDialog } from "@/components/policy/gc/steps/gc-file-upload-field";
import { GcFirecrackerCelebration } from "@/components/policy/gc/steps/policy-details/gc-firecracker-celebration";
import { GcPolicyAnimatedLogo } from "@/components/policy/gc/steps/policy-details/gc-policy-animated-logo";
import { GcPolicyMembersSection } from "@/components/policy/gc/steps/policy-details/gc-policy-members-section";
import { GcPolicyPaymentAndAddressSection } from "@/components/policy/gc/steps/policy-details/gc-policy-payment-card";
import { GcPaymentProofModal } from "@/components/policy/gc/steps/policy-details/gc-payment-proof-modal";
import {
  DetailField,
  formatReadableDate,
  genderLabel,
  inr,
  maritalLabel,
} from "@/components/policy/gc/steps/policy-details/gc-policy-shared";
import {
  copyPolicyText,
  extractFibeEsStatus,
  getPaymentGatewayStatusTone,
  resolvePaymentGatewayStatus,
} from "@/helpers/policy.helper";
import {
  downloadGcPolicyPdf,
  useGcIssuePolicyMutation,
} from "@/queries/policy/gc-proposal.queries";
import type {
  GcPolicyIssuanceResult,
  GcProposalRecord,
} from "@/types/gc-proposal";
import {
  ArrowLeft,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  IndianRupee,
  PartyPopper,
  Shield,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";

interface Step9PolicyIssuanceProps {
  proposal: GcProposalRecord;
  isProposalLoading?: boolean;
  step9ResetKey?: number;
  onIssued: (result: GcPolicyIssuanceResult) => void;
}

const INVALID_POLICY_NUMBERS = new Set(["", "ISSUED", "PENDING", "NULL", "NONE", "N/A"]);

function hasRealPolicyNumber(val?: string | null): boolean {
  const normalized = String(val || "").trim().toUpperCase();
  return !INVALID_POLICY_NUMBERS.has(normalized);
}

export function Step9PolicyIssuance({
  proposal,
  isProposalLoading = false,
  step9ResetKey = 0,
  onIssued,
}: Step9PolicyIssuanceProps) {
  const issueMutation = useGcIssuePolicyMutation(proposal.policy_uuid);
  const autoTriggeredRef = useRef(false);
  const celebratedRef = useRef(false);
  const cooldownKey = `gc_step9_retry_cooldown_${proposal.policy_uuid}`;
  const {
    remainingSeconds,
    isCoolingDown,
    startCooldown,
    clearCooldown,
  } = useRetryCooldown(cooldownKey, 30);

  const [issueError, setIssueError] = useState("");
  const [copied, setCopied] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [celebrationKey, setCelebrationKey] = useState(0);
  const [proofOpen, setProofOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<{
    url: string;
    title: string;
  } | null>(null);

  useEffect(() => {
    autoTriggeredRef.current = false;
  }, [step9ResetKey]);

  const issuance = proposal.issuance;
  const raw = proposal.raw || {};
  const policyNumber = hasRealPolicyNumber(issuance?.policy_number)
    ? String(issuance?.policy_number).trim()
    : hasRealPolicyNumber(raw?.policy_number)
      ? String(raw.policy_number).trim()
      : hasRealPolicyNumber(proposal.step41?.policy_number)
        ? String(proposal.step41.policy_number).trim()
        : "";

  const triggerIssuance = useCallback(
    async (options?: { fromRetry?: boolean }) => {
      const fromRetry = Boolean(options?.fromRetry);
      setIssueError("");
      try {
        const result = await issueMutation.mutateAsync();
        const issuedNo = hasRealPolicyNumber(result.policy_number)
          ? String(result.policy_number).trim()
          : "";

        if (!issuedNo) {
          const msg =
            result.message ||
            "Policy number could not be generated. Please retry.";
          setIssueError(msg);
          toast.error(msg);
          if (fromRetry) {
            startCooldown();
          }
          return;
        }

        clearCooldown();
        onIssued({ ...result, policy_number: issuedNo });
        toast.success(`Policy ${issuedNo} issued successfully!`);
      } catch (err: any) {
        const msg = err?.message || "Failed to issue policy with insurer.";
        setIssueError(msg);
        toast.error(msg);
        if (fromRetry) {
          startCooldown();
        }
      }
    },
    [clearCooldown, issueMutation, onIssued, startCooldown]
  );

  useEffect(() => {
    if (isProposalLoading) return;
    if (
      !policyNumber &&
      !proposal.is_existing_policy &&
      !autoTriggeredRef.current &&
      !hasActiveRetryCooldown(cooldownKey)
    ) {
      autoTriggeredRef.current = true;
      void triggerIssuance({ fromRetry: false });
    }
  }, [
    cooldownKey,
    isProposalLoading,
    policyNumber,
    proposal.is_existing_policy,
    triggerIssuance,
  ]);

  // Trigger firecracker burst once policy number is ready
  useEffect(() => {
    if (policyNumber && !issueMutation.isPending && !celebratedRef.current) {
      celebratedRef.current = true;
      setCelebrationKey((k) => k + 1);
    }
  }, [policyNumber, issueMutation.isPending]);

  const handleCopyPolicyNumber = async () => {
    if (!policyNumber) return;
    const ok = await copyPolicyText(policyNumber, "Policy number");
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }
  };

  const handleDownloadPdf = async () => {
    try {
      setDownloadingPdf(true);
      await downloadGcPolicyPdf(
        proposal.policy_uuid,
        issuance?.policy_pdf_url || raw?.policy_pdf || raw?.policy_upload
      );
    } catch (err: any) {
      toast.error(err?.message || "Unable to download policy PDF.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  const {
    step1,
    step2,
    step3,
    step41,
    members,
    premium_breakdown,
    payment_receipt,
  } = proposal;

  const totalPayableAmount =
    Number(
      raw?.total_payable_premium ??
      raw?.payment_amount ??
      issuance?.premium ??
      premium_breakdown?.final_premium ??
      (step41.premium_amount || raw?.basic_premium || 0)
    ) || 0;

  const basicPremiumAmount =
    Number(raw?.basic_premium ?? premium_breakdown?.base_premium ?? 0) || 0;

  const insuredMembers = useMemo(
    () => members.filter((m) => !m.is_proposer_only),
    [members]
  );

  const displaySumInsured = useMemo(() => {
    const firstSi = Number(insuredMembers[0]?.sum_insured || 0);
    if (step1.plan_type === "INDIVIDUAL" && insuredMembers.length > 1) {
      return insuredMembers.reduce(
        (acc, m) => acc + (Number(m.sum_insured || 0) || 0),
        0
      );
    }
    return firstSi;
  }, [insuredMembers, step1.plan_type]);

  const startDateDisplay = formatReadableDate(
    issuance?.start_date ||
    raw?.start_date ||
    (step41.start_date?.year ? formatDatePartsToDdMmYyyy(step41.start_date) : "")
  );
  const endDateDisplay = formatReadableDate(
    issuance?.end_date ||
    raw?.end_date ||
    (step41.end_date?.year ? formatDatePartsToDdMmYyyy(step41.end_date) : "")
  );
  const loginDateDisplay = formatReadableDate(
    raw?.login_date ||
    issuance?.issued_at ||
    (step41.login_date?.year ? formatDatePartsToDdMmYyyy(step41.login_date) : "")
  );

  const paymentScreenshotUrl =
    step41.payment_screenshot_url || String(raw?.payment_file_path || "").trim();
  const transactionId =
    step41.transaction_id ||
    payment_receipt?.transaction_id ||
    String(raw?.transaction_id || "").trim();
  const paymentMode = String(
    raw?.payment_type ||
    step41.payment_type ||
    payment_receipt?.payment_mode ||
    "PAYU"
  ).toUpperCase();
  const fibeEsStatus = extractFibeEsStatus(
    raw,
    step41,
    payment_receipt as Record<string, any> | undefined,
    proposal as Record<string, any>
  );
  const paymentStatus = resolvePaymentGatewayStatus(
    paymentMode,
    raw?.payment_status || proposal.payment_status,
    "SUCCESS",
    fibeEsStatus
  );
  const paymentStatusTone = getPaymentGatewayStatusTone(paymentStatus);
  const paymentAmount =
    Number(
      raw?.payment_amount ??
      payment_receipt?.amount ??
      step41.premium_amount ??
      totalPayableAmount
    ) || 0;
  const paymentDate = formatReadableDate(
    raw?.payment_date || payment_receipt?.paid_at
  );

  const policyholderName =
    issuance?.client_name ||
    String(raw?.customer_name || "").trim() ||
    [step1.first_name, step1.middle_name, step1.last_name]
      .filter(Boolean)
      .join(" ");

  const groupLabel =
    [raw?.group_name || step1.group_name, raw?.group_code || step1.group_code]
      .filter(Boolean)
      .join(" • ") || "—";

  const ippType = String(raw?.ipp_type || "").toUpperCase();
  const stepStatus = String(raw?.step_status || "COMPLETED").toUpperCase();
  const policyStatus = String(raw?.status || "ACTIVE").toUpperCase();

  const isIssuingPolicy =
    issueMutation.isPending || Boolean(isProposalLoading && !policyNumber);

  const rawSyncMessage = String(
    raw?.pending_proposal_reason || raw?.message || raw?.error || ""
  ).trim();
  const hasSyncIssue = Boolean(
    !policyNumber &&
      rawSyncMessage &&
      /(sync|pending|fail|error|unable|not generated)/i.test(rawSyncMessage)
  );
  const policyCreatedButNoNumber = Boolean(
    !isIssuingPolicy &&
      !issueError &&
      !policyNumber &&
      !proposal.is_existing_policy
  );
  const effectiveApiError =
    issueError ||
    (hasSyncIssue
      ? rawSyncMessage
      : policyCreatedButNoNumber
        ? "Policy number could not be generated. Please retry."
        : "");

  return (
    <div className="space-y-4 sm:space-y-5">
      <GcFirecrackerCelebration triggerKey={celebrationKey} />

      <BrandLoaderOverlay
        open={isIssuingPolicy}
        text="Generating Generali Central Policy..."
        subtext="Finalizing policy issuance and certificate with insurer"
      />

      {isIssuingPolicy ? (
        <Card className="border-[var(--border)] border-t-4 border-t-[#C83E4D] bg-[var(--surface)] shadow-sm">
          <CardContent className="p-8 sm:p-12 text-center space-y-2">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Issuing Generali Central Policy...
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Please wait while we confirm policy issuance and generate your certificate.
            </p>
          </CardContent>
        </Card>
      ) : effectiveApiError ? (
        <PolicyCreationFailedView
          error={effectiveApiError}
          onRetry={
            !proposal.is_existing_policy
              ? () => void triggerIssuance({ fromRetry: true })
              : undefined
          }
          isRetrying={issueMutation.isPending}
          isCoolingDown={isCoolingDown}
          remainingSeconds={remainingSeconds}
        />
      ) : (
        <>
          {/* 1. Clean Centered Success Hero Banner + Animated Logo + Policy Number */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          >
          <Card className="border-[var(--border)] border-t-4 border-t-[#C83E4D] bg-[var(--surface)] shadow-sm overflow-hidden">
            <div className="relative border-b border-[var(--border)] bg-[var(--surface)] px-4 py-5 sm:px-6 sm:py-7">
              <div className="flex justify-end mb-2 sm:mb-0 sm:block">
                <button
                  type="button"
                  onClick={() => setCelebrationKey((k) => k + 1)}
                  className="sm:absolute sm:right-4 sm:top-4 inline-flex items-center gap-1.5 rounded-full border border-[#C83E4D]/30 bg-[#FDF2F4] px-3 py-1 sm:py-1.5 text-[11px] font-semibold text-[#C83E4D] transition hover:bg-[#FDE8EB] cursor-pointer dark:border-rose-800/60 dark:bg-rose-950/35 dark:text-rose-300"
                  title="Replay Firecracker Celebration"
                >
                  <PartyPopper className="h-3.5 w-3.5" />
                  Celebrate
                </button>
              </div>

              <div className="mx-auto flex max-w-2xl flex-col items-center text-center space-y-3.5 sm:space-y-4">
                <GcPolicyAnimatedLogo />

                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C83E4D]/25 bg-[#FDF2F4] px-2.5 sm:px-3 py-0.5 text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wider text-[#A32937] dark:border-rose-800/60 dark:bg-rose-950/35 dark:text-rose-300">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#C83E4D] dark:text-rose-300" />
                    <span className="truncate">
                      {step3.company_name || "GENERALI CENTRAL INSURANCE COMPANY"}
                    </span>
                  </span>
                  <h1 className="text-xl sm:text-2xl 2xl:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                    Policy Created Successfully!
                  </h1>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                    {step3.product_name}
                    {step3.sub_product_name ? ` — ${step3.sub_product_name}` : ""}
                    {step1.plan_type ? ` • ${step1.plan_type} PLAN` : ""}
                  </p>
                </div>

                {/* Centered Policy Number Box */}
                <div className="w-full max-w-md rounded-2xl border border-[#C83E4D]/30 bg-[#FDF2F4]/70 px-3.5 py-3 sm:px-5 sm:py-4 dark:border-rose-800/60 dark:bg-rose-950/25">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#A32937] dark:text-rose-300">
                    Policy Number
                  </p>
                  <div className="mt-1.5 flex items-center justify-center gap-2 sm:gap-2.5">
                    <span className="font-mono text-base sm:text-xl 2xl:text-2xl font-extrabold tracking-wide text-[var(--text-primary)] break-all">
                      {policyNumber || "PENDING"}
                    </span>
                    {policyNumber && (
                      <button
                        type="button"
                        onClick={() => void handleCopyPolicyNumber()}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#C83E4D]/30 bg-[var(--surface)] text-[#C83E4D] transition hover:bg-[#FDE8EB] cursor-pointer dark:border-rose-800/60 dark:text-rose-300"
                        title="Copy Policy Number"
                      >
                        {copied ? (
                          <Check className="h-4 w-4 text-[var(--success)]" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {/* Status Badges */}
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <TagBadge tone="success">{stepStatus}</TagBadge>
                  <TagBadge tone="error">{policyStatus}</TagBadge>
                  {ippType && <TagBadge tone="neutral">{ippType}</TagBadge>}
                  {proposal.ckyc_verified && (
                    <TagBadge tone="teal">CKYC Verified</TagBadge>
                  )}
                  {proposal.is_non_stp && (
                    <TagBadge tone="warning">Non-STP Policy</TagBadge>
                  )}
                </div>
              </div>
            </div>

            {/* 2. Amount, Sum Insured, Period & Payment Highlight Grid */}
            <CardContent className="p-3.5 sm:p-5 2xl:p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.08, ease: "easeOut" }}
                  className="rounded-2xl border border-[#C83E4D]/25 bg-[#FDF2F4]/70 p-3.5 sm:p-4 transition-transform duration-200 hover:-translate-y-0.5 dark:border-rose-800/50 dark:bg-rose-950/25"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#A32937] dark:text-rose-300">
                      Total Payable Premium
                    </span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#C83E4D] text-white">
                      <IndianRupee className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-2 text-xl sm:text-2xl font-extrabold text-[#A32937] dark:text-rose-300 tabular-nums">
                    {inr(totalPayableAmount)}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    Basic Premium: {inr(basicPremiumAmount || totalPayableAmount)}
                  </p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.14, ease: "easeOut" }}
                  className="rounded-2xl border border-[#C83E4D]/20 bg-[var(--background)] p-3.5 sm:p-4 transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      Sum Insured
                    </span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
                      <Shield className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-2 text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] tabular-nums">
                    {inr(displaySumInsured, "—")}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    {step1.plan_type || "FLOATER"} • {insuredMembers.length}{" "}
                    {insuredMembers.length === 1 ? "Member" : "Members"} Covered
                  </p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.2, ease: "easeOut" }}
                  className="rounded-2xl border border-[#C83E4D]/20 bg-[var(--background)] p-3.5 sm:p-4 transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      Policy Period
                    </span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
                      <Calendar className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-bold text-[var(--text-primary)]">
                    {startDateDisplay} — {endDateDisplay}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    Term: {step3.policy_term || "1"}{" "}
                    {Number(step3.policy_term) === 1 ? "Year" : "Years"} • Login:{" "}
                    {loginDateDisplay}
                  </p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.26, ease: "easeOut" }}
                  className="rounded-2xl border border-[#C83E4D]/20 bg-[var(--background)] p-3.5 sm:p-4 transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      Payment ({paymentMode})
                    </span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
                      <CreditCard className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <TagBadge tone={paymentStatusTone}>
                      {paymentStatus}
                    </TagBadge>
                    <span className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
                      {inr(paymentAmount)}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--text-secondary)] truncate font-mono">
                    Txn: {transactionId || "—"}
                  </p>
                </motion.div>
              </div>
            </CardContent>
          </Card>
          </motion.div>

          {/* 3. Proposer & Plan Overview */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.16, ease: "easeOut" }}
          >
          <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
            <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5">
              <CardTitle className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
                  <UserCheck className="h-4 w-4" />
                </span>
                Proposer &amp; Plan Details
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3.5 sm:p-5 grid grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3.5 sm:gap-4">
              <DetailField label="Policyholder Name" value={policyholderName} />
              <DetailField label="Mobile Number" value={step1.mobile} mono />
              <DetailField label="Email Address" value={step1.email} />
              <DetailField label="Gender" value={genderLabel(step1.gender)} />
              <DetailField
                label="Marital Status"
                value={maritalLabel(step1.marital_status)}
              />
              <DetailField
                label="Business / Client"
                value={`${step1.business_type} • ${step1.client_status}`}
              />
              <DetailField label="Product" value={step3.product_name} />
              <DetailField
                label="Sub-Product"
                value={step3.sub_product_name || "—"}
              />
              <DetailField
                label="Co-Pay"
                value={
                  String(raw?.is_copay || step3.copay || "N") === "0"
                    ? "No Co-pay"
                    : String(raw?.is_copay || step3.copay || "N")
                }
              />
              <DetailField
                label="Agency"
                value={step3.agency_name || raw?.agency_name || "—"}
              />
              <DetailField
                label="Risk Manager"
                value={step1.rm_name || raw?.risk_manager || "—"}
              />
              <DetailField label="Group" value={groupLabel} />
            </CardContent>
          </Card>
          </motion.div>

          {/* 4. Address & Payment Proof Verification */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.22, ease: "easeOut" }}
          >
            <GcPolicyPaymentAndAddressSection
              step2={step2}
              step41={step41}
              raw={raw}
              paymentMode={paymentMode}
              paymentStatus={paymentStatus}
              paymentAmount={paymentAmount}
              transactionId={transactionId}
              paymentDate={paymentDate}
              paymentScreenshotUrl={paymentScreenshotUrl}
              onPreview={(url, title) => setPreviewDoc({ url, title })}
              onOpenPaymentProof={() => setProofOpen(true)}
            />
          </motion.div>

          {/* 5. Insured Members Section */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.28, ease: "easeOut" }}
          >
            <GcPolicyMembersSection
              members={members}
              raw={raw}
              planType={step1.plan_type}
              primaryMobile={step1.mobile}
              displaySumInsured={displaySumInsured}
              onPreview={(url, title) => setPreviewDoc({ url, title })}
            />
          </motion.div>

          {/* 6. Footer Navigation & PDF Download Bar */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.34, ease: "easeOut" }}
          >
          <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
            <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)] min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="font-bold text-[var(--text-primary)] truncate">
                    <Building2 className="inline h-3.5 w-3.5 mr-1 text-[#C83E4D]" />
                    {step3.company_name || "GENERALI CENTRAL INSURANCE COMPANY"}
                  </p>
                  <p className="text-[11px] truncate">
                    {policyNumber
                      ? `Policy ${policyNumber} is recorded and active.`
                      : "Policy is recorded and active."}
                  </p>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto shrink-0">
                <Link href="/admin/policy" className="w-full sm:w-auto">
                  <Button type="button" variant="outline" className="w-full sm:w-auto gap-1.5">
                    <ArrowLeft className="h-4 w-4" />
                    Back to Policy Dashboard
                  </Button>
                </Link>

                <Button
                  type="button"
                  isLoading={downloadingPdf}
                  onClick={() => void handleDownloadPdf()}
                  className="w-full sm:w-auto gap-2 bg-[#C83E4D] text-white hover:bg-[#A32937]"
                >
                  <Download className="h-4 w-4" />
                  View / Download Policy PDF
                </Button>
              </div>
            </CardContent>
          </Card>
          </motion.div>
        </>
      )}

      <GcFilePreviewDialog
        preview={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />

      <GcPaymentProofModal
        open={proofOpen}
        onOpenChange={setProofOpen}
        proposal={proposal}
      />
    </div>
  );
}
