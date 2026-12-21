"use client";

import React, { useCallback, useEffect, useState } from "react";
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
import {
  checkBajajScrutinyStatus,
  fetchBajajPolicyPdf,
} from "@/queries/policy/bajaj-proposal.queries";
import { formatCurrency } from "@/lib/formatters/currency";
import { copyPolicyText } from "@/helpers/policy.helper";
import type {
  BajajProposalRecord,
  BajajScrutinyStatus,
} from "@/types/bajaj-proposal";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Eye,
  FileText,
  Loader2,
  RefreshCw,
  ShieldCheck,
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

export function BajajStep9PolicySummary({
  proposal,
  onRefreshProposal,
  onBackToPolicies,
}: BajajStep9PolicySummaryProps) {
  const [scrutiny, setScrutiny] = useState<BajajScrutinyStatus | null>(null);
  const [checkingScrutiny, setCheckingScrutiny] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showSensitive, setShowSensitive] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<{
    url: string;
    title: string;
  } | null>(null);

  const rawPolicyNumber = String(
    proposal.policy_number ||
      proposal.raw?.policy_number ||
      proposal.raw?.policydtls?.policyno ||
      proposal.raw?.pPolicyRef ||
      proposal.raw?.referenceno ||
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

  const fetchScrutiny = useCallback(async () => {
    if (!rawPolicyNumber || !rawPolicyNumber.startsWith("54")) return;
    try {
      setCheckingScrutiny(true);
      const res = await checkBajajScrutinyStatus({
        p_req_id: proposal.bajaj_qno || proposal.step3.bajaj_qno || "",
        p_scrutiny_number: String(
          proposal.raw?.scrutiny_number || proposal.raw?.p_scrutiny_number || ""
        ),
        p_policy_ref: rawPolicyNumber,
      });
      setScrutiny(res);
    } catch (err: any) {
      toast.error(err?.message || "Unable to fetch scrutiny status.");
    } finally {
      setCheckingScrutiny(false);
    }
  }, [proposal.bajaj_qno, proposal.raw, proposal.step3.bajaj_qno, rawPolicyNumber]);

  useEffect(() => {
    if (rawPolicyNumber.startsWith("54")) {
      void fetchScrutiny();
    }
  }, [rawPolicyNumber, fetchScrutiny]);

  const handleFetchPdf = async (mode: "preview" | "download") => {
    if (!resolvedPolicyNumber) return;
    try {
      setPdfBusy(true);
      const res = await fetchBajajPolicyPdf({
        policyNumber: resolvedPolicyNumber,
        policyUuid: proposal.policy_uuid,
        existingUrl: proposal.policy_pdf_url,
      });
      if (mode === "preview") {
        window.open(res.url, "_blank", "noopener,noreferrer");
      } else {
        const a = document.createElement("a");
        a.href = res.url;
        a.download = `Bajaj_Policy_${resolvedPolicyNumber}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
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
      <Card className="border-rose-200 bg-[var(--surface)] shadow-xs dark:border-rose-900/50">
        <CardContent className="p-6 sm:p-10 text-center space-y-4">
          <AlertTriangle className="mx-auto h-10 w-10 text-[#C83E4D]" />
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            Something went wrong — Please contact IT support team
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Policy number was not returned for this Bajaj proposal.
          </p>
          <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-xs font-mono">
            <span>Policy UUID: {proposal.policy_uuid}</span>
            <button
              type="button"
              onClick={() => void handleCopy(proposal.policy_uuid, "Policy UUID")}
              className="text-[#0277BD] cursor-pointer"
            >
              {copiedKey === "Policy UUID" ? (
                <Check className="h-3.5 w-3.5 text-[var(--success)]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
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
    );
  }

  const proposerName = [
    proposal.step1.first_name,
    proposal.step1.middle_name,
    proposal.step1.last_name,
  ]
    .filter(Boolean)
    .join(" ");

  const payableAmount =
    proposal.step5_data?.finalPremium ||
    Number(proposal.raw?.total_payable_premium || proposal.raw?.basic_premium || 0) ||
    0;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header / Scrutiny or Policy Ready Card */}
      {isUnderwriterReferral ? (
        <Card className="border-amber-300 border-t-4 border-t-amber-500 bg-[var(--surface)] shadow-xs dark:border-amber-800/60">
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
      ) : (
        <Card className="overflow-hidden border-[#BFDBFE] bg-[var(--surface)] shadow-xs dark:border-sky-900/50">
          <CardContent className="bg-gradient-to-br from-[#0277BD] via-[#0266A4] to-[#01579B] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-white">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white">
                <CheckCircle2 className="h-6 w-6 text-[#FACC15]" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-extrabold text-white">
                    Bajaj Policy Issued
                  </h2>
                  <span className="rounded-full bg-[#16845B] px-2.5 py-0.5 text-[11px] font-bold text-white">
                    Active
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-sky-100">
                  <span>Policy No:</span>
                  <strong className="font-mono text-sm text-white">
                    {resolvedPolicyNumber}
                  </strong>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy(resolvedPolicyNumber, "Policy Number")
                    }
                    className="text-white hover:underline cursor-pointer"
                  >
                    {copiedKey === "Policy Number" ? (
                      <Check className="h-3.5 w-3.5 text-[#FACC15]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                disabled={pdfBusy}
                onClick={() => void handleFetchPdf("preview")}
                className="gap-1.5 bg-white/15 text-white hover:bg-white/25 border border-white/25"
              >
                <Eye className="h-4 w-4" />
                Preview PDF
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={pdfBusy}
                onClick={() => void handleFetchPdf("download")}
                className="gap-1.5 bg-white text-[#0277BD] hover:bg-[#EAF3FA] font-bold"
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
      )}

      {/* Policy, Proposer & Payment Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
          <CardHeader className="border-b border-[var(--border)] px-4 py-3">
            <CardTitle className="flex items-center gap-2 text-sm font-bold">
              <ShieldCheck className="h-4 w-4 text-[#0277BD]" />
              Policy Details
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Sub-Product</span>
              <span className="font-semibold">
                {proposal.step3.sub_product_name || "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Plan / Business</span>
              <span className="font-semibold">
                {proposal.step1.plan_type} • {proposal.step1.business_type}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Tenure</span>
              <span className="font-semibold">
                {proposal.step3.pre_installment} Year(s)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Quotation No</span>
              <span className="font-mono font-semibold">
                {proposal.bajaj_qno || "—"}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
          <CardHeader className="border-b border-[var(--border)] px-4 py-3">
            <CardTitle className="flex items-center gap-2 text-sm font-bold">
              <FileText className="h-4 w-4 text-[#0277BD]" />
              Proposer &amp; Address
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-2 text-xs">
            <p className="font-bold text-[var(--text-primary)]">{proposerName || "—"}</p>
            <p className="text-[var(--text-secondary)]">
              +91 {proposal.step1.mobile} • {proposal.step1.company_email}
            </p>
            <p className="text-[var(--text-secondary)]">
              {[
                proposal.step2.home_flat_no,
                proposal.step2.home_area,
                proposal.step2.home_city,
                proposal.step2.home_state,
                proposal.step2.home_pincode,
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
          </CardContent>
        </Card>

        <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
          <CardHeader className="border-b border-[var(--border)] px-4 py-3">
            <CardTitle className="text-sm font-bold text-[#0277BD] dark:text-sky-300">
              Payment Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Paid Amount</span>
              <span className="font-bold text-[var(--success)] tabular-nums">
                {formatCurrency(payableAmount, "INR", "en-IN", "₹0.00")}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Mode</span>
              <span className="font-semibold">
                {String(proposal.raw?.payment_type || proposal.step41.payment_type || "BAGIC")}
              </span>
            </div>
            {proposal.step41.payment_screenshot_url && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setPreviewDoc({
                    url: proposal.step41.payment_screenshot_url,
                    title: "Payment Screenshot",
                  })
                }
                className="mt-2 h-7 text-xs gap-1 w-full"
              >
                <Eye className="h-3.5 w-3.5" />
                View Payment Screenshot
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Insured Member Cards */}
      <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
        <CardHeader className="border-b border-[var(--border)] px-4 py-3 flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-sm font-bold">
            <Users className="h-4 w-4 text-[#0277BD]" />
            Insured Members ({proposal.members.length})
          </CardTitle>
          <button
            type="button"
            onClick={() => setShowSensitive((s) => !s)}
            className="text-xs font-semibold text-[#0277BD] hover:underline cursor-pointer dark:text-sky-300"
          >
            {showSensitive ? "Mask KYC IDs" : "Show Full Aadhaar/PAN"}
          </button>
        </CardHeader>
        <CardContent className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {proposal.members.map((m) => {
            const hMeters = Number(m.height) / 100;
            const bmi =
              hMeters > 0 && Number(m.weight) > 0
                ? (Number(m.weight) / (hMeters * hMeters)).toFixed(1)
                : "—";
            const riderBadges = m.is_proposer_only
              ? []
              : extractActiveRiders(
                  m,
                  proposal.raw?.members?.find(
                    (rm: any) =>
                      rm?.uuid === m.uuid ||
                      rm?.client_member_uuid === m.uuid
                  ),
                  [],
                  proposal.step3.sub_product_name
                );
            return (
              <div
                key={m.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3.5 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[var(--text-primary)]">
                    {getBajajMemberFullName(m)} ({m.relation})
                  </span>
                  <TagBadge tone="blue">BMI: {bmi}</TagBadge>
                </div>
                <p className="text-[var(--text-secondary)]">
                  DOB: {formatBajajDatePartsDmy(m.dob)} ({computeBajajAge(m.dob)} yrs) •{" "}
                  {m.height}cm / {m.weight}kg
                </p>
                <p className="text-[var(--text-secondary)]">
                  Nominee: {m.nominee_name || "—"} ({m.nominee_relation || "—"})
                </p>
                {(m.aadhaar_no || m.pan_no) && (
                  <p className="font-mono text-[11px] text-[var(--text-primary)]">
                    Aadhaar: {maskSensitive(m.aadhaar_no, showSensitive)} • PAN:{" "}
                    {maskSensitive(m.pan_no, showSensitive)}
                  </p>
                )}
                {!m.is_proposer_only && (
                  <>
                    <GlassyBlueAddonBadgesRow badges={riderBadges} />
                    <BajajMemberNonStpSummaryBox member={m} />
                  </>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Bottom Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onBackToPolicies}
          className="gap-1.5"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Policy Dashboard
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={() => void onRefreshProposal()}
          className="gap-1.5 border-[#BFDBFE] text-[#0277BD] hover:bg-[#EAF3FA] dark:border-sky-800/60 dark:text-sky-300"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh Summary
        </Button>
      </div>

      <BajajFilePreviewDialog
        preview={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
}
