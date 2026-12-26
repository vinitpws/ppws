"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import { BajajFilePreviewDialog } from "@/components/policy/bajaj/steps/bajaj-file-upload-field";
import { GlassyBlueAddonBadgesRow } from "@/components/policy/bajaj/steps/bajaj-active-rider-badges";
import { BajajMemberNonStpSummaryBox } from "@/components/policy/bajaj/steps/bajaj-nonstp-summary-box";
import { extractActiveRiders } from "@/components/policy/bajaj/bajaj-rider.utils";
import {
  computeBajajAge,
  formatBajajDatePartsDmy,
  getBajajMemberFullName,
} from "@/components/policy/bajaj/bajaj-proposal.utils";
import { GcFirecrackerCelebration } from "@/components/policy/gc/steps/policy-details/gc-firecracker-celebration";
import { PolicyAnimatedLogo } from "@/components/policy/gc/steps/policy-details/gc-policy-animated-logo";
import { GcDocumentPreviewCard } from "@/components/policy/gc/steps/policy-details/gc-document-preview-card";
import {
  GcPaymentGatewayBadge,
  GcPaymentProofModal,
} from "@/components/policy/gc/steps/policy-details/gc-payment-proof-modal";
import {
  DetailField,
  formatAadhaarDisplay,
  formatReadableDate,
  genderLabel,
  getMemberInitials,
  inr,
  maritalLabel,
} from "@/components/policy/gc/steps/policy-details/gc-policy-shared";
import {
  checkBajajScrutinyStatus,
  fetchBajajPolicyPdf,
} from "@/queries/policy/bajaj-proposal.queries";
import { getRiskManagerNameByUuid } from "@/queries/policy/policy.queries";
import { isValidUuid } from "@/lib/regex";
import { copyPolicyText } from "@/helpers/policy.helper";
import type {
  BajajProposalRecord,
  BajajScrutinyStatus,
} from "@/types/bajaj-proposal";
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  CreditCard,
  Download,
  HeartPulse,
  History,
  IndianRupee,
  Loader2,
  MapPin,
  PartyPopper,
  ReceiptText,
  RefreshCw,
  Shield,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";

interface BajajStep9PolicySummaryProps {
  proposal: BajajProposalRecord;
  onRefreshProposal: () => Promise<void>;
  onBackToPolicies: () => void;
}

function maskSensitive(val: string, showFull: boolean): string {
  if (!val) return "—";
  if (showFull || val.length <= 4) return val;
  return `${"•".repeat(val.length - 4)}${val.slice(-4)}`;
}

function parseRawResponse(raw: unknown): Record<string, any> {
  if (!raw) return {};
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  return typeof raw === "object" ? (raw as Record<string, any>) : {};
}

export function BajajStep9PolicySummary({
  proposal,
  onRefreshProposal,
  onBackToPolicies,
}: BajajStep9PolicySummaryProps) {
  const celebratedRef = useRef(false);
  const [scrutiny, setScrutiny] = useState<BajajScrutinyStatus | null>(null);
  const [checkingScrutiny, setCheckingScrutiny] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [celebrationKey, setCelebrationKey] = useState(0);
  const [proofOpen, setProofOpen] = useState(false);
  const [showSensitive, setShowSensitive] = useState(false);
  const [collapsedMembers, setCollapsedMembers] = useState<
    Record<string, boolean>
  >({});
  const [previewDoc, setPreviewDoc] = useState<{
    url: string;
    title: string;
  } | null>(null);

  const raw = proposal.raw || {};
  const parsedResponse = useMemo(() => parseRawResponse(raw.response), [raw.response]);
  const policyDtls = parsedResponse?.policydtls || raw.policydtls || {};
  const genPrem =
    parsedResponse?.genpremdtlsres ||
    parsedResponse?.genpremdtls ||
    raw.genpremdtls ||
    {};
  const bajajPolicyJson = raw.bajaj_json_policy || {};
  const prevPolicyJson = raw.previous_policy_json || {};

  const rawPolicyNumber = String(
    proposal.policy_number ||
      raw.policy_number ||
      policyDtls?.policyno ||
      raw.pPolicyRef ||
      raw.referenceno ||
      ""
  ).trim();

  const resolvedPolicyNumber =
    scrutiny?.isApproved && scrutiny.approvedPolicyNumber
      ? scrutiny.approvedPolicyNumber
      : rawPolicyNumber;

  const isUnderwriterReferral =
    Boolean(resolvedPolicyNumber) &&
    resolvedPolicyNumber.startsWith("54") &&
    !scrutiny?.isApproved;

  const isCancelled =
    String(raw.ipp_type || "").trim().toUpperCase() === "CANCELLED";
  const isDeactive =
    String(raw.status || "").trim().toUpperCase() === "DEACTIVE";

  // Trigger firecracker burst once an active policy number is ready
  useEffect(() => {
    if (
      resolvedPolicyNumber &&
      !isUnderwriterReferral &&
      !isCancelled &&
      !celebratedRef.current
    ) {
      celebratedRef.current = true;
      setCelebrationKey((k) => k + 1);
    }
  }, [resolvedPolicyNumber, isUnderwriterReferral, isCancelled]);

  const fetchScrutiny = useCallback(async () => {
    if (!rawPolicyNumber || !rawPolicyNumber.startsWith("54")) return;
    try {
      setCheckingScrutiny(true);
      const res = await checkBajajScrutinyStatus({
        p_req_id: proposal.bajaj_qno || proposal.step3.bajaj_qno || "",
        p_scrutiny_number: String(
          raw.scrutiny_number || raw.p_scrutiny_number || ""
        ),
        p_policy_ref: rawPolicyNumber,
      });
      setScrutiny(res);
    } catch (err: any) {
      toast.error(err?.message || "Unable to fetch scrutiny status.");
    } finally {
      setCheckingScrutiny(false);
    }
  }, [proposal.bajaj_qno, proposal.step3.bajaj_qno, raw, rawPolicyNumber]);

  useEffect(() => {
    if (rawPolicyNumber.startsWith("54")) {
      void fetchScrutiny();
    }
  }, [rawPolicyNumber, fetchScrutiny]);

  const handleDownloadPdf = async () => {
    if (!resolvedPolicyNumber) return;
    try {
      setPdfBusy(true);
      const res = await fetchBajajPolicyPdf({
        policyNumber: resolvedPolicyNumber,
        policyUuid: proposal.policy_uuid,
        existingUrl: proposal.policy_pdf_url,
      });
      const a = document.createElement("a");
      a.href = res.url;
      a.download = `Bajaj_Policy_${resolvedPolicyNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err: any) {
      toast.error(err?.message || "Policy PDF is not available yet.");
    } finally {
      setPdfBusy(false);
    }
  };

  const handleCopy = async (val: string, label: string) => {
    const ok = await copyPolicyText(val, label);
    if (ok) {
      setCopiedKey(label);
      setTimeout(() => setCopiedKey(null), 1500);
    }
  };

  if (!rawPolicyNumber) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
      >
        <Card className="border-rose-200 bg-[var(--surface)] shadow-xs dark:border-rose-900/50">
          <CardContent className="p-6 sm:p-10 text-center space-y-4">
            <AlertTriangle className="mx-auto h-10 w-10 text-[#C83E4D]" />
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Something went wrong — Please contact IT support team
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Policy number was not returned for this Bajaj proposal.
            </p>
            <div className="flex justify-center gap-2 pt-2">
              <Button variant="outline" onClick={onBackToPolicies}>
                Back to Policy Dashboard
              </Button>
              <Button
                onClick={() => void onRefreshProposal()}
                className="bg-gradient-to-r from-[#0277BD] to-[#01579B] text-white hover:from-[#0266A4] hover:to-[#014C86]"
              >
                <RefreshCw className="mr-1.5 h-4 w-4" />
                Refresh
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  const proposerName =
    String(raw.customer_name || "").trim() ||
    [
      proposal.step1.first_name,
      proposal.step1.middle_name,
      proposal.step1.last_name,
    ]
      .filter(Boolean)
      .join(" ");

  const proposerEmail =
    proposal.step1.company_email || String(raw.email_address || "").trim();
  const proposerMobile =
    proposal.step1.mobile || String(raw.mobile_number || "").trim();

  const homeLine1 = [
    proposal.step2.home_flat_no || raw.flat_no,
    proposal.step2.home_area || raw.area,
    proposal.step2.home_landmark || raw.nearby_landmark,
  ]
    .filter(Boolean)
    .join(", ");
  const homeLine2 = [
    proposal.step2.home_city || raw.city,
    proposal.step2.home_state || raw.state,
    proposal.step2.home_pincode || raw.pincode,
  ]
    .filter(Boolean)
    .join(", ");

  const workLine1 = [
    proposal.step2.work_flat_no || raw.work_flat_no,
    proposal.step2.work_area || raw.work_area,
    proposal.step2.work_landmark || raw.work_nearby_landmark,
  ]
    .filter(Boolean)
    .join(", ");
  const workLine2 = [
    proposal.step2.work_city || raw.work_city,
    proposal.step2.work_state || raw.work_state,
    proposal.step2.work_pincode || raw.work_pincode,
  ]
    .filter(Boolean)
    .join(", ");

  const basePremium =
    proposal.step5_data?.basePremium ||
    Number(genPrem?.basepremium || raw.basic_premium || 0) ||
    0;
  const loadingAmount =
    proposal.step5_data?.loadingAmount ||
    Number(genPrem?.loadingamt || raw.loading || 0) ||
    0;
  const payableAmount =
    proposal.step5_data?.finalPremium ||
    Number(
      genPrem?.finalpremium ||
        genPrem?.totalpremium ||
        raw.total_payable_premium ||
        raw.payment_amount ||
        raw.basic_premium ||
        0
    ) ||
    0;

  const termStart =
    String(policyDtls?.termstartdate || raw.start_date || "").trim() ||
    (proposal.step41.start_date.day
      ? formatBajajDatePartsDmy(proposal.step41.start_date)
      : "");
  const termEnd =
    String(policyDtls?.termenddate || raw.end_date || "").trim() ||
    (proposal.step41.end_date.day
      ? formatBajajDatePartsDmy(proposal.step41.end_date)
      : "");

  const startDateDisplay = formatReadableDate(termStart);
  const endDateDisplay = formatReadableDate(termEnd);
  const loginDateDisplay = formatReadableDate(
    raw.login_date ||
      raw.created_at ||
      (proposal.step41.login_date.day
        ? formatBajajDatePartsDmy(proposal.step41.login_date)
        : "")
  );

  const insuredMembers = proposal.members.filter((m) => !m.is_proposer_only);
  const totalMembersSumInsured = insuredMembers.reduce(
    (sum, m) => sum + (Number(m.sum_insured) || 0),
    0
  );
  const displaySumInsured =
    String(proposal.step1.plan_type || raw.plan_type || "")
      .toUpperCase()
      .includes("FAMILY")
      ? Number(insuredMembers[0]?.sum_insured) || totalMembersSumInsured
      : totalMembersSumInsured;

  const paymentMode = String(
    raw.payment_type || proposal.step41.payment_type || "BAGIC"
  ).toUpperCase();
  const paymentAmount =
    Number(
      raw.payment_amount ||
        proposal.step41.premium_amount ||
        payableAmount
    ) || 0;
  const rawTransactionId = String(
    raw.transaction_id ||
      proposal.step41.transaction_id ||
      proposal.bajaj_qno ||
      ""
  ).trim();
  const transactionId =
    rawTransactionId && !isValidUuid(rawTransactionId) ? rawTransactionId : "";

  const rawDirectRm = String(
    (typeof raw.risk_manager === "string"
      ? raw.risk_manager
      : raw.risk_manager?.name) ||
      raw.risk_manager_name ||
      proposal.step1.risk_manager_name ||
      ""
  ).trim();
  const directRiskManager =
    rawDirectRm && !isValidUuid(rawDirectRm) ? rawDirectRm : "";
  const rmUuidForLookup = String(
    raw.risk_manager_uuid || proposal.step1.risk_manager_uuid || ""
  ).trim();
  const rmLookupQuery = useQuery({
    queryKey: ["leader", "risk-manager-detail", rmUuidForLookup],
    enabled: Boolean(!directRiskManager && rmUuidForLookup),
    staleTime: 10 * 60 * 1000,
    retry: false,
    queryFn: () => getRiskManagerNameByUuid(rmUuidForLookup),
  });
  const rawRmLookup = String(rmLookupQuery.data || "").trim();
  const resolvedRiskManager =
    directRiskManager ||
    (rawRmLookup && !isValidUuid(rawRmLookup) ? rawRmLookup : "") ||
    "";
  const paymentDateDisplay = formatReadableDate(raw.payment_date);
  const paymentScreenshotUrl = String(
    proposal.step41.payment_screenshot_url || raw.payment_file_path || ""
  ).trim();

  const prevPolicyNo = String(
    proposal.step3.portability.previousPolicyNumber ||
      prevPolicyJson?.previousPolicyNumber ||
      bajajPolicyJson?.previousPolicyNumber ||
      ""
  ).trim();
  const prevInsurer = String(
    proposal.step3.portability.insurerName ||
      prevPolicyJson?.insurerName ||
      bajajPolicyJson?.insurerName ||
      ""
  ).trim();
  const prevStart = String(
    proposal.step3.portability.previousPolicyStartDate ||
      prevPolicyJson?.previousPolicyStartDate ||
      bajajPolicyJson?.previousPolicyStartDate ||
      ""
  ).trim();
  const prevEnd = String(
    proposal.step3.portability.previousPolicyExpiryDate ||
      prevPolicyJson?.previousPolicyExpiryDate ||
      bajajPolicyJson?.previousPolicyExpiryDate ||
      ""
  ).trim();
  const prevSumInsured = String(
    proposal.step3.portability.sumInsuredInPreviousPolicy ||
      prevPolicyJson?.sumInsuredInPreviousPolicy ||
      bajajPolicyJson?.sumInsuredInPreviousPolicy ||
      ""
  ).trim();
  const prevBonus = String(
    proposal.step3.portability.cumulativeBonusInPreviousPolicy ||
      prevPolicyJson?.cumulativeBonusInPreviousPolicy ||
      bajajPolicyJson?.cumulativeBonusInPreviousPolicy ||
      ""
  ).trim();
  const prevClaims = String(
    proposal.step3.portability.noOfClaims ||
      prevPolicyJson?.noOfClaims ||
      bajajPolicyJson?.noOfClaims ||
      ""
  ).trim();
  const prevReason = String(
    proposal.step3.portability.reasons_for_porting ||
      prevPolicyJson?.reasons_for_porting ||
      bajajPolicyJson?.reasons_for_porting ||
      ""
  ).trim();

  const hasPortabilityInfo = Boolean(
    prevPolicyNo ||
      String(proposal.step1.business_type || raw.business_type || "")
        .toUpperCase()
        .includes("PORT")
  );

  const policyPdfNote =
    proposal.policy_pdf_url && !proposal.policy_pdf_url.startsWith("http")
      ? proposal.policy_pdf_url
      : "";

  const companyName = String(
    raw.insurance_company_name ||
      proposal.step3.company_name ||
      "BAJAJ GENERAL INSURANCE COMPANY"
  ).trim();

  const stepStatus = String(raw.step_status || "COMPLETED").toUpperCase();
  const policyStatus = String(raw.status || "ACTIVE").toUpperCase();
  const ippType = String(raw.ipp_type || "").toUpperCase();
  const groupLabel =
    [raw.group_name || proposal.step1.group_name, raw.group_code || proposal.step1.group_code]
      .filter(Boolean)
      .join(" • ") || "—";

  return (
    <div className="space-y-4 sm:space-y-5">
      <GcFirecrackerCelebration triggerKey={celebrationKey} />

      {/* 1. Centered Hero Banner (Scrutiny or Policy Ready) + Animated Logo + Highlight Grid */}
      {isUnderwriterReferral ? (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        >
          <Card className="border-amber-300 border-t-4 border-t-amber-500 bg-[var(--surface)] shadow-sm dark:border-amber-800/60">
            <CardHeader className="border-b border-[var(--border)] bg-amber-50/50 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 dark:bg-amber-950/20">
              <div className="flex items-center gap-2.5">
                <Clock className="h-5 w-5 text-amber-600" />
                <div>
                  <CardTitle className="text-base font-bold text-amber-900 dark:text-amber-300">
                    Underwriter Scrutiny Tracking
                  </CardTitle>
                  <p className="text-xs text-amber-700 dark:text-amber-400">
                    Reference #{resolvedPolicyNumber} is under Bajaj underwriter scrutiny
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={checkingScrutiny}
                onClick={() => void fetchScrutiny()}
                className="gap-1.5 border-amber-300 text-amber-800 hover:bg-amber-100"
              >
                {checkingScrutiny ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                Refresh / Check Scrutiny
              </Button>
            </CardHeader>
            <CardContent className="p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <p className="text-[var(--text-muted)]">Primary Status</p>
                <p className="font-bold text-amber-700 dark:text-amber-300">
                  {scrutiny?.primaryStatus || "Checking..."}
                </p>
              </div>
              <div>
                <p className="text-[var(--text-muted)]">Secondary Status</p>
                <p className="font-semibold">{scrutiny?.secondaryStatus || "—"}</p>
              </div>
              <div>
                <p className="text-[var(--text-muted)]">Stage</p>
                <p className="font-semibold">{scrutiny?.stage || "—"}</p>
              </div>
              <div>
                <p className="text-[var(--text-muted)]">Start / End Date</p>
                <p className="font-mono font-semibold">
                  {scrutiny?.startDate || "—"} → {scrutiny?.endDate || "—"}
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        >
          <Card
            className={`border-[var(--border)] border-t-4 bg-[var(--surface)] shadow-sm overflow-hidden ${
              isCancelled ? "border-t-[#C83E4D]" : "border-t-[#0277BD]"
            }`}
          >
            <div className="relative border-b border-[var(--border)] bg-[var(--surface)] px-4 py-5 sm:px-6 sm:py-7">
              {!isCancelled && (
                <div className="flex justify-end mb-2 sm:mb-0 sm:block">
                  <button
                    type="button"
                    onClick={() => setCelebrationKey((k) => k + 1)}
                    className="sm:absolute sm:right-4 sm:top-4 inline-flex items-center gap-1.5 rounded-full border border-[#0277BD]/30 bg-[#EAF3FA] px-3 py-1 sm:py-1.5 text-[11px] font-semibold text-[#0277BD] transition hover:bg-[#DCECF8] cursor-pointer dark:border-sky-800/60 dark:bg-sky-950/35 dark:text-sky-300"
                    title="Replay Firecracker Celebration"
                  >
                    <PartyPopper className="h-3.5 w-3.5" />
                    Celebrate
                  </button>
                </div>
              )}

              <div className="mx-auto flex max-w-2xl flex-col items-center text-center space-y-3.5 sm:space-y-4">
                <PolicyAnimatedLogo
                  accentColor={isCancelled ? "#C83E4D" : "#0277BD"}
                  scallopColor={isCancelled ? "#FADCE0" : "#BAE6FD"}
                  logoSrc="/icons/BAJAJ.jpeg"
                  logoAlt="Bajaj General"
                  isCancelled={isCancelled}
                />

                <div className="space-y-1.5">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 sm:px-3 py-0.5 text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wider ${
                      isCancelled
                        ? "border-[#C83E4D]/25 bg-[#FDF2F4] text-[#A32937] dark:border-rose-800/60 dark:bg-rose-950/35 dark:text-rose-300"
                        : "border-[#0277BD]/25 bg-[#EAF3FA] text-[#01579B] dark:border-sky-800/60 dark:bg-sky-950/35 dark:text-sky-300"
                    }`}
                  >
                    {isCancelled ? (
                      <Ban className="h-3.5 w-3.5 shrink-0 text-[#C83E4D]" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#0277BD] dark:text-sky-300" />
                    )}
                    <span className="truncate">{companyName}</span>
                  </span>
                  <h1 className="text-xl sm:text-2xl 2xl:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                    {isCancelled
                      ? "Policy Cancelled"
                      : "Policy Created Successfully!"}
                  </h1>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                    {String(raw.product_name || proposal.step3.product_name || "")}
                    {raw.sub_product_name || proposal.step3.sub_product_name
                      ? ` — ${raw.sub_product_name || proposal.step3.sub_product_name}`
                      : ""}
                    {proposal.step1.plan_type || raw.plan_type
                      ? ` • ${proposal.step1.plan_type || raw.plan_type} PLAN`
                      : ""}
                  </p>
                </div>

                {/* Centered Policy Number Box */}
                <div
                  className={`w-full max-w-md rounded-2xl border px-3.5 py-3 sm:px-5 sm:py-4 ${
                    isCancelled
                      ? "border-[#C83E4D]/30 bg-[#FDF2F4]/70 dark:border-rose-800/60 dark:bg-rose-950/25"
                      : "border-[#0277BD]/30 bg-[#EAF3FA]/70 dark:border-sky-800/60 dark:bg-sky-950/25"
                  }`}
                >
                  <p
                    className={`text-[10px] font-bold uppercase tracking-[0.2em] ${
                      isCancelled
                        ? "text-[#A32937] dark:text-rose-300"
                        : "text-[#01579B] dark:text-sky-300"
                    }`}
                  >
                    Policy Number
                  </p>
                  <div className="mt-1.5 flex items-center justify-center gap-2 sm:gap-2.5">
                    <span className="font-mono text-base sm:text-xl 2xl:text-2xl font-extrabold tracking-wide text-[var(--text-primary)] break-all">
                      {resolvedPolicyNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopy(resolvedPolicyNumber, "Policy Number")
                      }
                      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border bg-[var(--surface)] transition cursor-pointer ${
                        isCancelled
                          ? "border-[#C83E4D]/30 text-[#C83E4D] hover:bg-[#FDE8EB] dark:border-rose-800/60 dark:text-rose-300"
                          : "border-[#0277BD]/30 text-[#0277BD] hover:bg-[#DCECF8] dark:border-sky-800/60 dark:text-sky-300"
                      }`}
                      title="Copy Policy Number"
                    >
                      {copiedKey === "Policy Number" ? (
                        <Check className="h-4 w-4 text-[var(--success)]" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Status Badges */}
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <TagBadge tone="success">{stepStatus}</TagBadge>
                  <TagBadge tone={isDeactive ? "error" : "blue"}>
                    {policyStatus}
                  </TagBadge>
                  {ippType && (
                    <TagBadge tone={isCancelled ? "error" : "neutral"}>
                      {ippType}
                    </TagBadge>
                  )}
                  {proposal.is_kyc_done && (
                    <TagBadge tone="teal">CKYC Verified</TagBadge>
                  )}
                  {raw.policy_create_by && (
                    <TagBadge tone="neutral">{String(raw.policy_create_by)}</TagBadge>
                  )}
                </div>

                {policyPdfNote && (
                  <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                    Note: {policyPdfNote}
                  </p>
                )}
              </div>
            </div>

            {/* 2. Amount, Sum Insured, Period & Payment Highlight Grid */}
            <CardContent className="p-3.5 sm:p-5 2xl:p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.08, ease: "easeOut" }}
                  className="rounded-2xl border border-[#0277BD]/25 bg-[#EAF3FA]/70 p-3.5 sm:p-4 transition-transform duration-200 hover:-translate-y-0.5 dark:border-sky-800/50 dark:bg-sky-950/25"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#01579B] dark:text-sky-300">
                      Total Payable Premium
                    </span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0277BD] text-white">
                      <IndianRupee className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-2 text-xl sm:text-2xl font-extrabold text-[#01579B] dark:text-sky-300 tabular-nums">
                    {inr(payableAmount)}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    Basic Premium: {inr(basePremium || payableAmount)}
                    {loadingAmount > 0 ? ` • Loading: ${inr(loadingAmount)}` : ""}
                  </p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.14, ease: "easeOut" }}
                  className="rounded-2xl border border-[#0277BD]/20 bg-[var(--background)] p-3.5 sm:p-4 transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      Sum Insured
                    </span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF3FA] text-[#0277BD] dark:bg-sky-950/40 dark:text-sky-300">
                      <Shield className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-2 text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] tabular-nums">
                    {inr(displaySumInsured, "—")}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    {proposal.step1.plan_type || raw.plan_type || "FAMILY"} •{" "}
                    {insuredMembers.length}{" "}
                    {insuredMembers.length === 1 ? "Member" : "Members"} Covered
                  </p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.2, ease: "easeOut" }}
                  className="rounded-2xl border border-[#0277BD]/20 bg-[var(--background)] p-3.5 sm:p-4 transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      Policy Period
                    </span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF3FA] text-[#0277BD] dark:bg-sky-950/40 dark:text-sky-300">
                      <Calendar className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-bold text-[var(--text-primary)]">
                    {startDateDisplay} — {endDateDisplay}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    Term: {proposal.step3.pre_installment || raw.pre_installment || "1"}{" "}
                    {Number(proposal.step3.pre_installment || raw.pre_installment || 1) === 1
                      ? "Year"
                      : "Years"}{" "}
                    • Login: {loginDateDisplay}
                  </p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.26, ease: "easeOut" }}
                  className="rounded-2xl border border-[#0277BD]/20 bg-[var(--background)] p-3.5 sm:p-4 transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      Payment ({paymentMode})
                    </span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF3FA] text-[#0277BD] dark:bg-sky-950/40 dark:text-sky-300">
                      <CreditCard className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <TagBadge
                      tone={
                        proposal.payment_status === "SUCCESS"
                          ? "success"
                          : proposal.payment_status === "FAILED"
                            ? "error"
                            : "warning"
                      }
                    >
                      {proposal.payment_status}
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
      )}

      {/* Cancellation Banner (shown when ipp_type === CANCELLED) */}
      {isCancelled && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.12, ease: "easeOut" }}
        >
          <Card className="border-rose-200 border-l-4 border-l-[#C83E4D] bg-rose-50/50 shadow-2xs dark:border-rose-900/50 dark:bg-rose-950/20">
            <CardHeader className="border-b border-rose-200/70 px-4 py-3 dark:border-rose-900/40">
              <CardTitle className="flex items-center gap-2 text-sm font-bold text-[#C83E4D]">
                <Ban className="h-4 w-4" />
                Policy Cancellation Details
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <DetailField label="Cancel Reason" value={raw.cancel_reason || "—"} />
              <DetailField
                label="Cancel Date"
                value={raw.cancel_date ? formatReadableDate(raw.cancel_date) : "—"}
              />
              <div>
                <p className="text-[11px] font-medium text-[var(--text-muted)]">
                  Remaining / Refundable Premium
                </p>
                <p className="mt-0.5 text-xs font-bold text-[#C83E4D] tabular-nums">
                  {raw.remaining_premium !== undefined &&
                  raw.remaining_premium !== null
                    ? inr(raw.remaining_premium)
                    : "—"}
                </p>
              </div>
              <DetailField
                label="Cancel Document Ref"
                value={raw.cancel_doc_file || "—"}
                mono
              />
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* 3. Proposer & Plan Overview (GC Step 9 6-column Grid) */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.16, ease: "easeOut" }}
      >
        <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
          <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5">
            <CardTitle className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EAF3FA] text-[#0277BD] dark:bg-sky-950/40 dark:text-sky-300">
                <UserCheck className="h-4 w-4" />
              </span>
              Proposer &amp; Plan Details
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3.5 sm:p-5 grid grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3.5 sm:gap-4">
            <DetailField label="Policyholder Name" value={proposerName} />
            <DetailField label="Mobile Number" value={proposerMobile} mono />
            <DetailField label="Email Address" value={proposerEmail} />
            <DetailField
              label="Gender"
              value={genderLabel(proposal.step1.gender || raw.gender)}
            />
            <DetailField
              label="Marital Status"
              value={maritalLabel(proposal.step1.marital_status || raw.marital_status)}
            />
            <DetailField
              label="Business / Client"
              value={`${proposal.step1.business_type || raw.business_type || "—"} • ${proposal.step1.client_status || raw.client_status || "—"}`}
            />
            <DetailField
              label="Product"
              value={String(raw.product_name || proposal.step3.product_name || "—")}
            />
            <DetailField
              label="Sub-Product"
              value={String(
                raw.sub_product_name || proposal.step3.sub_product_name || "—"
              )}
            />
            <DetailField
              label="Zone / Room Rent"
              value={`${proposal.step2.zone_label || (bajajPolicyJson?.zone ? `Zone ${bajajPolicyJson.zone}` : "—")} • ${proposal.step3.roomRent || bajajPolicyJson?.roomRent || "—"}`}
            />
            <DetailField
              label="PED / Specific Wait"
              value={`${proposal.step3.ped_waiting_period || bajajPolicyJson?.ped_waiting_period || "36"}M / ${proposal.step3.specific_disease_waiting || bajajPolicyJson?.specific_disease_waiting_period || "12"}M`}
            />
            <DetailField
              label="Risk Manager"
              value={resolvedRiskManager || "—"}
            />
            <DetailField label="Group" value={groupLabel} />
          </CardContent>
        </Card>
      </motion.div>

      {/* 4. Residential & Work Address (5 cols) + Payment Details & Proof (7 cols) — Exact GC Step 9 Layout */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.22, ease: "easeOut" }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5"
      >
        {/* Address Card */}
        <Card className="lg:col-span-5 border-[var(--border)] bg-[var(--surface)] shadow-2xs">
          <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5">
            <CardTitle className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EAF3FA] text-[#0277BD] dark:bg-sky-950/40 dark:text-sky-300">
                <MapPin className="h-4 w-4" />
              </span>
              Residential &amp; Work Address
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3.5 sm:p-5 space-y-3.5 sm:space-y-4">
            <div className="rounded-xl border border-[#0277BD]/20 bg-[#EAF3FA]/40 p-3.5 space-y-1 dark:border-sky-800/40 dark:bg-sky-950/15">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0277BD] dark:text-sky-300">
                Residential Address
              </p>
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                {homeLine1 || "—"}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                {homeLine2 || "—"}
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border-light)] bg-[var(--background)] p-3.5 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Work Address
              </p>
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                {workLine1 || "—"}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                {workLine2 || "—"}
              </p>
            </div>

            {(proposal.step2.reference_name ||
              proposal.step2.reference_mobile_number ||
              raw.reference_name ||
              raw.reference_number) && (
              <div className="rounded-xl border border-[var(--border-light)] bg-[var(--background)] p-3.5 grid grid-cols-2 gap-3">
                <DetailField
                  label="Reference Name"
                  value={proposal.step2.reference_name || raw.reference_name}
                />
                <DetailField
                  label="Reference Mobile"
                  value={
                    proposal.step2.reference_mobile_number ||
                    raw.reference_number
                  }
                  mono
                />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Payment & Payment Proof Card */}
        <Card className="lg:col-span-7 border-[var(--border)] bg-[var(--surface)] shadow-2xs">
          <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5 flex flex-wrap flex-row items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EAF3FA] text-[#0277BD] dark:bg-sky-950/40 dark:text-sky-300">
                <CreditCard className="h-4 w-4" />
              </span>
              Payment Details
            </CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <GcPaymentGatewayBadge paymentType={paymentMode} brand="bajaj" />
              <TagBadge
                tone={
                  proposal.payment_status === "SUCCESS"
                    ? "success"
                    : proposal.payment_status === "FAILED"
                      ? "error"
                      : "warning"
                }
              >
                <CheckCircle2 className="h-3 w-3 mr-1" />
                {proposal.payment_status}
              </TagBadge>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setProofOpen(true)}
                className="h-7 gap-1.5 border-[#0277BD]/35 bg-[#EAF3FA] px-2.5 text-[11px] font-bold text-[#0277BD] hover:bg-[#DCECF8] dark:border-sky-800/60 dark:bg-sky-950/35 dark:text-sky-300"
              >
                <ReceiptText className="h-3 w-3" />
                Payment Proof
              </Button>
            </div>
          </CardHeader>

          <CardContent className="p-3.5 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
            {/* Payment Details Grid */}
            <div className="md:col-span-7 rounded-xl border border-[var(--border-light)] bg-[var(--background)] p-4 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-light)]">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Paid Amount
                  </p>
                  <p className="mt-0.5 text-2xl font-extrabold text-[#01579B] dark:text-sky-300 tabular-nums">
                    {inr(paymentAmount)}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0277BD]/25 bg-[#EAF3FA] px-3 py-1 text-xs font-bold text-[#01579B] dark:border-sky-800/60 dark:bg-sky-950/35 dark:text-sky-300">
                  <ReceiptText className="h-3.5 w-3.5" />
                  {paymentMode}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="col-span-2">
                  <p className="text-[11px] font-medium text-[var(--text-muted)]">
                    Transaction ID
                  </p>
                  <div className="mt-1 flex items-center justify-between gap-2 rounded-lg border border-[var(--border-light)] bg-[var(--surface)] px-2.5 py-1.5">
                    <span className="font-mono text-xs font-bold text-[var(--text-primary)] truncate">
                      {transactionId || "—"}
                    </span>
                    {transactionId && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopy(transactionId, "Transaction ID")
                        }
                        className="shrink-0 rounded p-1 text-[var(--text-muted)] hover:bg-[var(--background)] hover:text-[#0277BD] cursor-pointer"
                        title="Copy Transaction ID"
                      >
                        {copiedKey === "Transaction ID" ? (
                          <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>

                <DetailField label="Payment Date" value={paymentDateDisplay} />
                <DetailField label="Payment Status" value={proposal.payment_status} />

                {paymentMode === "FIBE" && (
                  <>
                    <DetailField
                      label="Fibe Order ID"
                      value={raw.fibe_order_id}
                      mono
                    />
                    <DetailField
                      label="Fibe Loan ID"
                      value={proposal.step41.customer_ref_id || raw.fibe_loan_id}
                      mono
                    />
                    <DetailField
                      label="EMI / Tenure"
                      value={
                        proposal.step41.emi_amount || raw.fibe_emi_amount
                          ? `${inr(proposal.step41.emi_amount || raw.fibe_emi_amount)} × ${proposal.step41.emi_tenure || raw.fibe_emi_tenure || "—"}m`
                          : "—"
                      }
                    />
                    <DetailField
                      label="Down Payment"
                      value={
                        proposal.step41.downpayment_amount ||
                        raw.fibe_downpayment_amount
                          ? inr(
                              proposal.step41.downpayment_amount ||
                                raw.fibe_downpayment_amount
                            )
                          : "—"
                      }
                    />
                  </>
                )}
              </div>
            </div>

            {/* Visual Payment Proof Card */}
            <div className="md:col-span-5 flex flex-col">
              <GcDocumentPreviewCard
                brand="bajaj"
                title="Payment Proof"
                badge={paymentMode}
                iconType="check"
                numberLabel="TXN ID"
                numberValue={transactionId || "—"}
                copyLabel="Transaction ID"
                imageUrl={paymentScreenshotUrl}
                onPreview={(url, title) => setPreviewDoc({ url, title })}
              />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Previous Policy / Portability Details (when PORT) */}
      {hasPortabilityInfo && (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.25, ease: "easeOut" }}
        >
          <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
            <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5">
              <CardTitle className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EAF3FA] text-[#0277BD] dark:bg-sky-950/40 dark:text-sky-300">
                  <History className="h-4 w-4" />
                </span>
                Previous Policy / Portability Details
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3.5 sm:p-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4 text-xs">
              <DetailField
                label="Previous Policy No"
                value={prevPolicyNo || "—"}
                mono
              />
              <DetailField label="Previous Insurer" value={prevInsurer || "—"} />
              <DetailField
                label="Previous Period"
                value={`${prevStart || "—"} → ${prevEnd || "—"}`}
                mono
              />
              <DetailField
                label="Previous Sum Insured"
                value={prevSumInsured ? inr(prevSumInsured) : "—"}
              />
              <DetailField
                label="Cumulative Bonus"
                value={prevBonus ? inr(prevBonus) : "₹0.00"}
              />
              <DetailField
                label="Claims / Reason"
                value={`${prevClaims || "0"} Claims • ${prevReason || "—"}`}
              />
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* 5. Insured Members Section (Exact GC Step 9 Collapsible Accordion + 3-Col KYC Cards) */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.28, ease: "easeOut" }}
      >
        <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs overflow-hidden">
          <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5 flex flex-wrap flex-row items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              <Users className="h-4 w-4 text-[#0277BD] shrink-0" />
              Insured Members ({proposal.members.length})
            </CardTitle>
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-[#01579B] dark:text-sky-300 tabular-nums">
                Sum Insured: {inr(displaySumInsured, "—")}{" "}
                <span className="font-semibold">
                  {String(proposal.step1.plan_type || raw.plan_type || "")
                    .toUpperCase()
                    .includes("FAMILY")
                    ? "floater"
                    : "each"}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setShowSensitive((s) => !s)}
                className="text-xs font-semibold text-[#0277BD] hover:underline cursor-pointer dark:text-sky-300"
              >
                {showSensitive ? "Mask KYC IDs" : "Show Full Aadhaar/PAN"}
              </button>
            </div>
          </CardHeader>

          <CardContent className="p-3 sm:p-5 space-y-3 sm:space-y-4">
            {proposal.members.map((m, idx) => {
              const rawMember =
                proposal.raw?.members?.find(
                  (rm: any) =>
                    rm?.uuid === m.uuid || rm?.client_member_uuid === m.uuid
                ) ||
                (Array.isArray(raw.members) ? raw.members[idx] || {} : {});

              const fullName =
                getBajajMemberFullName(m) ||
                String(rawMember?.member_name || `Member ${idx + 1}`).toUpperCase();
              const hMeters = Number(m.height) / 100;
              const bmi =
                hMeters > 0 && Number(m.weight) > 0
                  ? (Number(m.weight) / (hMeters * hMeters)).toFixed(1)
                  : "—";
              const age = computeBajajAge(m.dob);
              const readableDob = formatReadableDate(
                rawMember?.date_of_birth ||
                  (m.dob?.year
                    ? `${m.dob.year}-${m.dob.month}-${m.dob.day}`
                    : "")
              );
              const memberPhone = String(
                m.mobile_number ||
                  rawMember?.mobile_number ||
                  (idx === 0 ? proposerMobile : "") ||
                  ""
              ).trim();
              const loadingPct = Number(rawMember?.premium_loading ?? 0);
              const memberPremium = Number(m.premium || rawMember?.premium || 0);
              const kycDocCount = [
                m.aadhaar_front_url,
                m.aadhaar_back_url,
                m.pan_url,
              ].filter(Boolean).length;
              const riderBadges = m.is_proposer_only
                ? []
                : extractActiveRiders(
                    m,
                    rawMember,
                    [],
                    proposal.step3.sub_product_name
                  );
              const nomineeDob = m.nominee_dob?.day
                ? formatBajajDatePartsDmy(m.nominee_dob)
                : "";
              const isExpanded = !collapsedMembers[m.id];

              return (
                <div
                  key={m.id}
                  className="rounded-2xl border border-[#0277BD]/25 bg-[var(--surface)] overflow-hidden shadow-2xs"
                >
                  {/* Member Accordion Header */}
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsedMembers((prev) => ({
                        ...prev,
                        [m.id]: !prev[m.id],
                      }))
                    }
                    className="w-full px-3.5 py-3 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 text-left transition-colors hover:bg-[#EAF3FA]/40 cursor-pointer dark:hover:bg-sky-950/15"
                  >
                    <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                      <span className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FA] text-xs sm:text-sm font-extrabold text-[#0277BD] border border-[#0277BD]/20 dark:bg-sky-950/40 dark:text-sky-300">
                        {getMemberInitials(fullName)}
                      </span>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                          <span className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] uppercase">
                            {fullName}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF3FA] border border-[#0277BD]/25 px-2 sm:px-2.5 py-0.5 text-[10.5px] sm:text-[11px] font-bold text-[#01579B] dark:bg-sky-950/35 dark:text-sky-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#0277BD]" />
                            {m.is_head || idx === 0
                              ? "Primary"
                              : m.relation || "Member"}
                          </span>
                          {kycDocCount > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--background)] px-2 sm:px-2.5 py-0.5 text-[10.5px] sm:text-[11px] font-semibold text-[var(--text-secondary)]">
                              <CheckCircle2 className="h-3 w-3 text-[#0277BD]" />
                              {kycDocCount} {kycDocCount === 1 ? "Doc" : "Docs"}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] sm:text-xs text-[var(--text-secondary)]">
                          {genderLabel(m.gender)} • DOB: {readableDob} (
                          {age && age !== "—" ? `${age} Yrs` : "—"})
                          {memberPhone ? ` • Ph: ${memberPhone}` : ""} •{" "}
                          {maritalLabel(m.marital_status)}
                        </p>
                      </div>
                    </div>

                    <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-4 sm:gap-5 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-[var(--border-light)] sm:ml-auto shrink-0">
                      <div className="text-left sm:text-right">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                          BMI
                        </p>
                        <p className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] tabular-nums">
                          {memberPremium > 0 ? inr(memberPremium) : bmi}
                        </p>
                      </div>

                      <div className="text-left sm:text-right">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                          Sum Insured
                        </p>
                        <p className="text-xs sm:text-sm font-extrabold text-[#01579B] dark:text-sky-300 tabular-nums">
                          {inr(m.sum_insured, "—")}
                        </p>
                      </div>

                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--text-secondary)]">
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </span>
                    </div>
                  </button>

                  {/* Expandable Member Body */}
                  {isExpanded && (
                    <div className="border-t border-[var(--border-light)] bg-[var(--background)]/50 px-3.5 py-3.5 sm:px-5 sm:py-4 space-y-4">
                      {/* Member Health & Occupation Strip */}
                      <div className="rounded-xl border border-[var(--border-light)] bg-[var(--surface)] p-3 sm:p-3.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                        <DetailField label="Relation" value={m.relation || "—"} />
                        <DetailField
                          label="Height / Weight"
                          value={`${m.height || "—"} cm / ${m.weight || "—"} kg`}
                        />
                        <DetailField label="Occupation" value={m.occupation} />
                        <DetailField
                          label="Loading %"
                          value={loadingPct > 0 ? `${loadingPct}%` : "0%"}
                        />
                        <DetailField
                          label="Smoke / Tobacco"
                          value={`${m.smoking === "Y" ? "YES" : "NO"} / ${m.tobacco === "Y" ? "YES" : "NO"}`}
                        />
                        <DetailField
                          label="Gross Income"
                          value={m.gross_income ? inr(m.gross_income) : "—"}
                        />
                      </div>

                      {/* Nominee Details */}
                      {m.nominee_name && (
                        <div className="rounded-xl border border-[var(--border-light)] bg-[var(--surface)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-bold text-[var(--text-secondary)]">
                            <HeartPulse className="h-3.5 w-3.5 text-[#0277BD]" />
                            Nominee Details:
                          </span>
                          <span className="font-semibold text-[var(--text-primary)]">
                            {m.nominee_name} ({m.nominee_relation || "—"}
                            {nomineeDob ? ` • DOB: ${nomineeDob}` : ""})
                          </span>
                        </div>
                      )}

                      {/* Active Riders & Non-STP Summary */}
                      {!m.is_proposer_only && (
                        <div className="space-y-2">
                          <GlassyBlueAddonBadgesRow badges={riderBadges} />
                          <BajajMemberNonStpSummaryBox member={m} />
                        </div>
                      )}

                      {/* KYC Documents & Verification Section (3-Column Visual Cards) */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#EAF3FA] text-[#0277BD] dark:bg-sky-950/40 dark:text-sky-300">
                              <ShieldCheck className="h-3.5 w-3.5" />
                            </span>
                            KYC Documents &amp; Verification
                          </span>
                          <span className="text-xs font-bold text-[#0277BD] dark:text-sky-300">
                            {kycDocCount} Verified{" "}
                            {kycDocCount === 1 ? "Image" : "Images"}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                          <GcDocumentPreviewCard
                            brand="bajaj"
                            title="Aadhaar Card (Front)"
                            badge="FRONT"
                            iconType="check"
                            numberLabel="AADHAAR NO"
                            numberValue={
                              m.aadhaar_no
                                ? showSensitive
                                  ? formatAadhaarDisplay(m.aadhaar_no)
                                  : maskSensitive(m.aadhaar_no, false)
                                : "—"
                            }
                            copyLabel="Aadhaar Number"
                            imageUrl={m.aadhaar_front_url}
                            onPreview={(url, title) => setPreviewDoc({ url, title })}
                          />

                          <GcDocumentPreviewCard
                            brand="bajaj"
                            title="Aadhaar Card (Back)"
                            badge="BACK"
                            iconType="check"
                            numberLabel="AADHAAR NO"
                            numberValue={
                              m.aadhaar_no
                                ? showSensitive
                                  ? formatAadhaarDisplay(m.aadhaar_no)
                                  : maskSensitive(m.aadhaar_no, false)
                                : "—"
                            }
                            copyLabel="Aadhaar Number"
                            imageUrl={m.aadhaar_back_url}
                            onPreview={(url, title) => setPreviewDoc({ url, title })}
                          />

                          <GcDocumentPreviewCard
                            brand="bajaj"
                            title="PAN Card"
                            badge="PAN"
                            iconType="card"
                            numberLabel="PAN NO"
                            numberValue={
                              m.pan_no
                                ? maskSensitive(m.pan_no, showSensitive)
                                : "—"
                            }
                            copyLabel="PAN Number"
                            imageUrl={m.pan_url}
                            onPreview={(url, title) => setPreviewDoc({ url, title })}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      </motion.div>

      {/* 6. Footer Navigation & PDF Download Bar (Exact GC Step 9 Layout) */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.34, ease: "easeOut" }}
      >
        <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
          <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)] min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF3FA] text-[#0277BD] dark:bg-sky-950/40 dark:text-sky-300">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="font-bold text-[var(--text-primary)] truncate">
                  <Building2 className="inline h-3.5 w-3.5 mr-1 text-[#0277BD]" />
                  {companyName}
                </p>
                <p className="text-[11px] truncate">
                  Policy {resolvedPolicyNumber} is recorded and{" "}
                  {isCancelled ? "cancelled" : isDeactive ? "deactivated" : "active"}.
                </p>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={onBackToPolicies}
                className="w-full sm:w-auto gap-1.5"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Policy Dashboard
              </Button>

              <Button
                type="button"
                disabled={pdfBusy}
                onClick={() => void handleDownloadPdf()}
                className="w-full sm:w-auto gap-2 bg-[#0277BD] text-white hover:bg-[#01579B]"
              >
                {pdfBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                Download Policy PDF
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <BajajFilePreviewDialog
        preview={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />

      <GcPaymentProofModal
        open={proofOpen}
        onOpenChange={setProofOpen}
        bajajProposal={proposal}
        brand="bajaj"
        riskManagerName={resolvedRiskManager || undefined}
      />
    </div>
  );
}
