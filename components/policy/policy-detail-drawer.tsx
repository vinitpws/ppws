"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import { StatusDropdownCell } from "@/components/policy/status-dropdown-cell";
import {
  copyPolicyText,
  formatPolicyAmount,
  formatPolicyDateEnIn,
  getPolicyDisplayCode,
  getPolicyStageBadge,
  isPolicyTerminallyCancelled,
} from "@/helpers/policy.helper";
import { sanitizeNonUuidText } from "@/lib/regex";
import { parseGcProposalViewStep } from "@/components/policy/gc/gc-proposal.utils";
import { parseBajajProposalViewStep } from "@/components/policy/bajaj/bajaj-proposal.utils";
import { GcPaymentProofModal } from "@/components/policy/gc/steps/policy-details/gc-payment-proof-modal";
import type { PolicyItem, PolicyStatusAction } from "@/types/policy";
import {
  ArrowRight,
  Building2,
  Calendar,
  Copy,
  CopyPlus,
  Download,
  Mail,
  Phone,
  ReceiptText,
  ShieldCheck,
  UserCheck,
} from "lucide-react";

interface PolicyDetailDrawerProps {
  policy: PolicyItem | null;
  open: boolean;
  canManageStatus?: boolean;
  onOpenChange: (open: boolean) => void;
  onRequestStatusToggle: (
    policy: PolicyItem,
    nextStatus: PolicyStatusAction
  ) => void;
  onRequestClone: (policy: PolicyItem) => void;
  onDownloadPdf: (policy: PolicyItem) => void;
  isCloning?: boolean;
}

function DetailRow({
  label,
  value,
  mono = false,
  breakAll = false,
  onCopy,
}: {
  label: string;
  value?: string | null;
  mono?: boolean;
  breakAll?: boolean;
  onCopy?: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-2 border-b border-[var(--border-light)] last:border-b-0">
      <span className="text-xs text-[var(--text-secondary)] shrink-0">
        {label}
      </span>
      <div className="flex items-center gap-1.5 text-right min-w-0">
        <span
          className={
            mono || breakAll
              ? `${mono ? "font-mono font-semibold" : "font-medium"} text-xs text-[var(--text-primary)] break-all`
              : "text-xs font-medium text-[var(--text-primary)] break-words"
          }
        >
          {value || "—"}
        </span>
        {onCopy && value && value !== "—" && (
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[var(--text-muted)] hover:bg-[var(--section-teal)] hover:text-[var(--teal-dark)] cursor-pointer"
            title={`Copy ${label}`}
          >
            <Copy className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  );
}

export function PolicyDetailDrawer({
  policy,
  open,
  canManageStatus = false,
  onOpenChange,
  onRequestStatusToggle,
  onRequestClone,
  onDownloadPdf,
  isCloning = false,
}: PolicyDetailDrawerProps) {
  const [proofOpen, setProofOpen] = useState(false);

  if (!policy) return null;

  const stage = getPolicyStageBadge(policy.current_status);
  const primaryCode = getPolicyDisplayCode(policy);
  const cleanProposalNo = sanitizeNonUuidText(policy.proposal_number);
  const cleanRmName = sanitizeNonUuidText(policy.rm_name);
  const headerTitle = primaryCode || policy.full_name;

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent side="right" size="lg">
        <DrawerHeader className="px-4 py-4 sm:px-6 sm:py-5">
          <div className="flex flex-wrap items-center gap-2 pr-8">
            <DrawerTitle className="font-mono text-sm sm:text-base break-all">
              {headerTitle}
            </DrawerTitle>
            <TagBadge tone={stage.tone} dot>
              {stage.label}
            </TagBadge>
            <TagBadge
              tone={policy.status === "ACTIVE" ? "success" : "error"}
              dot
            >
              {policy.status}
            </TagBadge>
          </div>
          <DrawerDescription className="truncate">
            {policy.full_name} • {policy.company_name}
          </DrawerDescription>
        </DrawerHeader>

        <DrawerBody className="px-4 py-4 sm:px-6 sm:py-5 space-y-3.5 sm:space-y-4">
          {/* Customer & Contact */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 sm:p-4 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--teal)]" />
              Policyholder &amp; Contact
            </h3>
            <div>
              <DetailRow label="Customer Name" value={policy.full_name} />
              <DetailRow
                label="Mobile Number"
                value={policy.mobile}
                mono
                onCopy={() => void copyPolicyText(policy.mobile, "Mobile number")}
              />
              <DetailRow
                label="Email Address"
                value={policy.email || "—"}
                breakAll
                onCopy={
                  policy.email
                    ? () => void copyPolicyText(policy.email, "Email")
                    : undefined
                }
              />
              <DetailRow
                label="Policy Number"
                value={primaryCode || "Not Generated"}
                mono={Boolean(primaryCode)}
                onCopy={
                  primaryCode
                    ? () => void copyPolicyText(primaryCode, "Policy number")
                    : undefined
                }
              />
              {cleanProposalNo && (
                <DetailRow
                  label="Proposal #"
                  value={cleanProposalNo}
                  mono
                  onCopy={() =>
                    void copyPolicyText(cleanProposalNo, "Proposal number")
                  }
                />
              )}
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <StatusDropdownCell
                  policy={policy}
                  canManageStatus={canManageStatus}
                  onSelectStatus={onRequestStatusToggle}
                />
                {isPolicyTerminallyCancelled(policy) && (policy.cancel_reason || policy.cancel_date) && (
                  <span className="text-[11px] font-medium text-red-700 dark:text-red-300">
                    {policy.cancel_date ? `Cancelled on ${formatPolicyDateEnIn(policy.cancel_date)}` : "Cancelled"}
                  </span>
                )}
              </div>

              {isPolicyTerminallyCancelled(policy) &&
                (policy.cancel_reason || policy.remaining_premium || policy.cancel_date) && (
                  <div className="mt-3 rounded-xl border border-red-200 bg-red-50/70 p-3 dark:border-red-900/50 dark:bg-red-950/30 space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-red-700 dark:text-red-300">
                      Cancellation Summary
                    </p>
                    {policy.cancel_reason && (
                      <DetailRow label="Reason" value={policy.cancel_reason} />
                    )}
                    {policy.remaining_premium && (
                      <DetailRow
                        label="Remaining Premium"
                        value={formatPolicyAmount(policy.remaining_premium)}
                      />
                    )}
                    {policy.cancel_date && (
                      <DetailRow
                        label="Cancel Date"
                        value={formatPolicyDateEnIn(policy.cancel_date)}
                      />
                    )}
                  </div>
                )}
            </div>
          </div>

          {/* Product & Insurer */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:p-4 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-[var(--primary)]" />
              Coverage &amp; Premium Breakdown
            </h3>
            <div>
              <DetailRow label="Insurer" value={policy.company_name} />
              <DetailRow
                label="Category"
                value={policy.product_category_name || "—"}
              />
              <DetailRow label="Product" value={policy.product_name || "—"} />
              <DetailRow
                label="Sub Product"
                value={policy.sub_product_name || "—"}
              />
              <DetailRow
                label="Sum Insured"
                value={formatPolicyAmount(policy.sum_insured)}
              />
              <DetailRow
                label="Base Premium"
                value={formatPolicyAmount(policy.base_premium)}
              />
              <DetailRow
                label="GST / Tax"
                value={formatPolicyAmount(policy.gst_amount)}
              />
              <DetailRow
                label="Total Premium"
                value={formatPolicyAmount(policy.total_premium)}
              />
              <DetailRow label="Duration" value={policy.duration || "—"} />
            </div>
          </div>

          {/* Dates & Ownership */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:p-4 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[var(--teal)]" />
              Dates &amp; Assignment
            </h3>
            <div>
              <DetailRow
                label="Created Date"
                value={formatPolicyDateEnIn(policy.created_at)}
              />
              <DetailRow
                label="Policy Start"
                value={formatPolicyDateEnIn(policy.policy_start_date)}
              />
              <DetailRow
                label="Policy End"
                value={formatPolicyDateEnIn(policy.policy_end_date)}
              />
              <DetailRow
                label="Risk Manager"
                value={cleanRmName || "Not Assigned"}
              />
              <DetailRow
                label="Entry Mode"
                value={policy.is_manual ? "Manual Policy" : "Digital Proposal"}
              />
            </div>
          </div>

          {/* Quick Contact Links */}
          <div className="flex flex-wrap gap-2">
            {policy.mobile && policy.mobile !== "—" && (
              <a
                href={`tel:${policy.mobile}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--teal)]/50 hover:bg-[var(--section-teal)]"
              >
                <Phone className="h-3.5 w-3.5 text-[var(--teal)]" />
                Call Customer
              </a>
            )}
            {policy.email && (
              <a
                href={`mailto:${policy.email}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--primary)]/50 hover:bg-[var(--section-blue)]"
              >
                <Mail className="h-3.5 w-3.5 text-[var(--primary)]" />
                Send Email
              </a>
            )}
            {cleanRmName && cleanRmName !== "—" && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-xs text-[var(--text-secondary)]">
                <UserCheck className="h-3.5 w-3.5 text-[var(--teal)]" />
                RM: {cleanRmName}
              </span>
            )}
          </div>
        </DrawerBody>

        <DrawerFooter className="px-4 py-3 sm:px-6 sm:py-4 flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {canManageStatus && !isPolicyTerminallyCancelled(policy) ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                onRequestStatusToggle(
                  policy,
                  policy.status === "ACTIVE" ? "DEACTIVE" : "ACTIVE"
                )
              }
              className="w-full sm:w-auto justify-center"
            >
              {policy.status === "ACTIVE"
                ? "Deactivate Policy"
                : "Activate Policy"}
            </Button>
          ) : (
            <div />
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 w-full sm:w-auto">
            {(policy.company_type === "GENERALI_CENTRAL" ||
              policy.company_type === "BAJAJ") &&
              (Boolean(policy.policy_number) ||
                policy.current_status === "COMPLETED" ||
                Boolean(policy.payment_mode)) && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setProofOpen(true)}
                  className={
                    policy.company_type === "BAJAJ"
                      ? "flex-1 sm:flex-initial gap-1.5 border-[#0277BD]/35 bg-[#EAF3FA] text-[#0277BD] hover:bg-[#DCECF8] dark:border-sky-800/60 dark:bg-sky-950/35 dark:text-sky-300"
                      : "flex-1 sm:flex-initial gap-1.5 border-[#C83E4D]/35 bg-[#FDF2F4] text-[#C83E4D] hover:bg-[#FDE8EB] dark:border-rose-800/60 dark:bg-rose-950/35 dark:text-rose-300"
                  }
                >
                  <ReceiptText className="h-3.5 w-3.5" />
                  Payment Proof
                </Button>
              )}
            {(policy.company_type === "GENERALI_CENTRAL" ||
              policy.company_type === "BAJAJ") && (
                <Link
                  href={(() => {
                    const isBajaj = policy.company_type === "BAJAJ";
                    const isGcRenew =
                      !isBajaj &&
                      (policy.business_type || "").toLowerCase().includes("renew");

                    if (isGcRenew) {
                      const rawStep = String(policy.step || "").trim();
                      const renewStep = policy.policy_number
                        ? policy.is_manual
                          ? 5
                          : 4
                        : rawStep === "4.1" && policy.is_manual
                          ? "4.1"
                          : Math.max(
                            1,
                            Math.min(
                              policy.is_manual ? 5 : 4,
                              Number(rawStep) || 1
                            )
                          );
                      return `/admin/policy/renew/gc/${policy.uuid}?step=${renewStep}${policy.is_manual ? "&manual=true" : ""
                        }`;
                    }

                    const basePath = isBajaj
                      ? `/admin/bajaj-proposal/${policy.uuid}`
                      : policy.is_manual
                        ? `/admin/generali-central-manual/${policy.uuid}`
                        : `/admin/generali-central-proposal/${policy.uuid}`;
                    const step = policy.policy_number
                      ? 9
                      : isBajaj
                        ? parseBajajProposalViewStep(policy.step)
                        : parseGcProposalViewStep(policy.step);
                    return step ? `${basePath}?step=${step}` : basePath;
                  })()}
                  className="flex-1 sm:flex-initial"
                >
                  <Button
                    type="button"
                    size="sm"
                    className={
                      policy.company_type === "BAJAJ"
                        ? "w-full sm:w-auto gap-1.5 bg-[#0B7AC0] text-white hover:bg-[#085A91]"
                        : "w-full sm:w-auto gap-1.5 bg-[#C83E4D] text-white hover:bg-[#A32937]"
                    }
                  >
                    {policy.policy_number
                      ? "View Policy Stepper"
                      : policy.is_manual
                        ? "Resume Manual"
                        : "Resume Proposal"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              )}
            {policy.pdf_url && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => onDownloadPdf(policy)}
                className="flex-1 sm:flex-initial gap-1.5"
              >
                <Download className="h-3.5 w-3.5" />
                PDF
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              isLoading={isCloning}
              onClick={() => onRequestClone(policy)}
              className="flex-1 sm:flex-initial gap-1.5 bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]"
            >
              <CopyPlus className="h-3.5 w-3.5" />
              Clone Policy
            </Button>
          </div>
        </DrawerFooter>
      </DrawerContent>

      <GcPaymentProofModal
        open={proofOpen}
        onOpenChange={setProofOpen}
        policyUuid={policy.uuid}
        brand={policy.company_type === "BAJAJ" ? "bajaj" : "gc"}
        riskManagerName={policy.rm_name}
      />
    </Drawer>
  );
}
