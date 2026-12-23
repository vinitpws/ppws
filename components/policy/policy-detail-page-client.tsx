"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormLoadingOverlay } from "@/components/ui/form-primitives";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import { StatusDropdownCell } from "@/components/policy/status-dropdown-cell";
import {
  CancelPolicyDialog,
  type CancelPolicySubmitValues,
} from "@/components/policy/cancel-policy-dialog";
import {
  copyPolicyText,
  formatPolicyAmount,
  formatPolicyDateEnIn,
  getPolicyStageBadge,
  isPolicyTerminallyCancelled,
} from "@/helpers/policy.helper";
import { parseGcProposalViewStep } from "@/components/policy/gc/gc-proposal.utils";
import { parseBajajProposalViewStep } from "@/components/policy/bajaj/bajaj-proposal.utils";
import { useQuotationMeQuery } from "@/queries/quotation/quotation.queries";
import {
  useClonePolicyMutation,
  useDeactivePolicyMutation,
  usePolicyByIdQuery,
} from "@/queries/policy/policy.queries";
import type { PolicyActiveStatus, PolicyStatusAction } from "@/types/policy";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  Copy,
  CopyPlus,
  Download,
  Mail,
  Phone,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";

function InfoRow({
  label,
  value,
  mono = false,
  onCopy,
}: {
  label: string;
  value?: string | null;
  mono?: boolean;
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
            mono
              ? "font-mono text-xs font-semibold text-[var(--text-primary)] break-all"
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

export function PolicyDetailPageClient({ policyId }: { policyId: string }) {
  const router = useRouter();
  const detailQuery = usePolicyByIdQuery(policyId);
  const meQuery = useQuotationMeQuery();
  const deactiveMutation = useDeactivePolicyMutation();
  const cloneMutation = useClonePolicyMutation();

  const [pendingStatusNext, setPendingStatusNext] =
    useState<PolicyActiveStatus | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cloneConfirmOpen, setCloneConfirmOpen] = useState(false);

  const policy = detailQuery.data;
  const userRoles = meQuery.data?.user_roles ?? [];
  const canManageStatus =
    userRoles.includes("ADMIN") || userRoles.includes("SUPER_ADMIN");

  if (detailQuery.isError) {
    return (
      <div className="p-6">
        <Card className="border border-[var(--border)] bg-[var(--surface)]">
          <CardContent className="py-12 text-center space-y-3">
            <p className="text-sm font-semibold text-[var(--error)]">
              {(detailQuery.error as Error)?.message ||
                "Unable to load policy details."}
            </p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => router.push("/admin/policy")}
            >
              Back to Policy Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const stage = getPolicyStageBadge(policy?.current_status);
  const primaryCode =
    policy?.policy_number ||
    (policy?.unique_code && policy.unique_code !== "—" ? policy.unique_code : "");
  const isCancelled = policy ? isPolicyTerminallyCancelled(policy) : false;

  const handleStatusSelect = (
    _p: any,
    nextStatus: PolicyStatusAction
  ) => {
    if (nextStatus === "CANCELLED") {
      setCancelOpen(true);
      return;
    }
    if (policy && nextStatus !== policy.status) {
      setPendingStatusNext(nextStatus);
    }
  };

  const handleConfirmToggle = async () => {
    if (!policy || !pendingStatusNext) return;
    try {
      await deactiveMutation.mutateAsync({
        uuid: policy.uuid,
        status: pendingStatusNext,
      });
      toast.success("Policy status updated successfully");
      setPendingStatusNext(null);
      void detailQuery.refetch();
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to update policy status."
      );
    }
  };

  const handleConfirmCancel = async (values: CancelPolicySubmitValues) => {
    if (!policy) return;
    try {
      await deactiveMutation.mutateAsync({
        uuid: policy.uuid,
        status: "CANCELLED",
        cancelDetails: values,
      });
      toast.success("Policy status updated successfully");
      setCancelOpen(false);
      void detailQuery.refetch();
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to cancel policy."
      );
    }
  };

  const handleConfirmClone = async () => {
    if (!policy) return;
    try {
      await cloneMutation.mutateAsync(policy.uuid);
      toast.success("Policy cloned successfully.");
      setCloneConfirmOpen(false);
    } catch (err: any) {
      toast.error(err?.message || "Failed to clone policy.");
    }
  };

  const companyStepperUrl = (() => {
    if (!policy) return null;
    if (
      policy.company_type !== "BAJAJ" &&
      policy.company_type !== "GENERALI_CENTRAL"
    ) {
      return null;
    }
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
              Math.min(policy.is_manual ? 5 : 4, Number(rawStep) || 1)
            );
      return `/admin/policy/renew/gc/${policy.uuid}?step=${renewStep}${
        policy.is_manual ? "&manual=true" : ""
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
  })();

  return (
    <div className="relative flex flex-col min-h-full">
      <FormLoadingOverlay
        visible={detailQuery.isLoading}
        message="Loading policy details..."
      />

      <PageHeader
        title={primaryCode || policy?.full_name || "Policy Details"}
        description={
          policy
            ? `${policy.full_name} • ${policy.company_name}`
            : "Inspect customer, coverage, premium, and cancellation details."
        }
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Policy Dashboard", href: "/admin/policy" },
          { label: primaryCode || "Details" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => router.push("/admin/policy")}
              className="gap-1.5"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Policies
            </Button>

            {policy?.pdf_url && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  window.open(policy.pdf_url, "_blank", "noopener,noreferrer")
                }
                className="gap-1.5"
              >
                <Download className="h-4 w-4" />
                Download PDF
              </Button>
            )}

            {policy && (
              <Button
                type="button"
                variant="teal"
                size="sm"
                isLoading={cloneMutation.isPending}
                onClick={() => setCloneConfirmOpen(true)}
                className="gap-1.5 font-semibold"
              >
                <CopyPlus className="h-4 w-4" />
                Clone Policy
              </Button>
            )}

            {companyStepperUrl && (
              <Link href={companyStepperUrl}>
                <Button
                  type="button"
                  variant="teal"
                  size="sm"
                  className="gap-1.5 font-semibold"
                >
                  Open Stepper
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            )}
          </div>
        }
      />

      {policy && (
        <div className="p-3.5 sm:p-5 2xl:p-6 space-y-4">
          {/* Status Strip */}
          <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
            <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <TagBadge tone={stage.tone} dot>
                  {stage.label}
                </TagBadge>
                {policy.business_type && (
                  <TagBadge tone="blue">{policy.business_type}</TagBadge>
                )}
                {policy.payment_mode && (
                  <TagBadge tone="teal">{policy.payment_mode}</TagBadge>
                )}
                {policy.source && (
                  <TagBadge tone="neutral">{policy.source}</TagBadge>
                )}
              </div>

              <StatusDropdownCell
                policy={policy}
                isBusy={deactiveMutation.isPending}
                canManageStatus={canManageStatus}
                onSelectStatus={handleStatusSelect}
              />
            </CardContent>
          </Card>

          {isCancelled &&
            (policy.cancel_reason ||
              policy.remaining_premium ||
              policy.cancel_date) && (
              <Card className="border border-red-200 bg-red-50/70 dark:border-red-900/50 dark:bg-red-950/30 shadow-2xs">
                <CardHeader className="border-b border-red-200/70 dark:border-red-900/40 px-4 py-3">
                  <CardTitle className="text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-300">
                    Cancellation Summary
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase text-red-600/80 dark:text-red-300/80">
                      Cancellation Reason
                    </p>
                    <p className="mt-1 text-xs font-medium text-[var(--text-primary)]">
                      {policy.cancel_reason || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase text-red-600/80 dark:text-red-300/80">
                      Remaining Premium
                    </p>
                    <p className="mt-1 text-xs font-bold text-[var(--text-primary)] tabular-nums">
                      {formatPolicyAmount(policy.remaining_premium)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase text-red-600/80 dark:text-red-300/80">
                      Cancellation Date
                    </p>
                    <p className="mt-1 text-xs font-medium text-[var(--text-primary)]">
                      {formatPolicyDateEnIn(policy.cancel_date)}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Customer & Contact */}
            <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
              <CardHeader className="border-b border-[var(--border-light)] px-4 py-3">
                <CardTitle className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  <ShieldCheck className="h-4 w-4 text-[var(--teal)]" />
                  Policyholder &amp; Contact
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <InfoRow label="Customer Name" value={policy.full_name} />
                <InfoRow
                  label="Mobile Number"
                  value={policy.mobile}
                  mono
                  onCopy={() => void copyPolicyText(policy.mobile, "Mobile number")}
                />
                <InfoRow
                  label="Email Address"
                  value={policy.email || "—"}
                  onCopy={
                    policy.email
                      ? () => void copyPolicyText(policy.email, "Email")
                      : undefined
                  }
                />
                <InfoRow
                  label="Policy Number"
                  value={primaryCode || "Not Generated"}
                  mono={Boolean(primaryCode)}
                  onCopy={
                    primaryCode
                      ? () => void copyPolicyText(primaryCode, "Policy number")
                      : undefined
                  }
                />
                {policy.proposal_number && (
                  <InfoRow
                    label="Proposal #"
                    value={policy.proposal_number}
                    mono
                    onCopy={() =>
                      void copyPolicyText(
                        policy.proposal_number,
                        "Proposal number"
                      )
                    }
                  />
                )}
              </CardContent>
            </Card>

            {/* Coverage & Premium */}
            <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
              <CardHeader className="border-b border-[var(--border-light)] px-4 py-3">
                <CardTitle className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  <Building2 className="h-4 w-4 text-[var(--primary)]" />
                  Coverage &amp; Premium
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <InfoRow label="Insurer" value={policy.company_name} />
                <InfoRow
                  label="Category"
                  value={policy.product_category_name || "—"}
                />
                <InfoRow label="Product" value={policy.product_name || "—"} />
                <InfoRow
                  label="Sub Product"
                  value={policy.sub_product_name || "—"}
                />
                <InfoRow
                  label="Sum Insured"
                  value={formatPolicyAmount(policy.sum_insured)}
                />
                <InfoRow
                  label="Base Premium"
                  value={formatPolicyAmount(policy.base_premium)}
                />
                <InfoRow
                  label="GST / Tax"
                  value={formatPolicyAmount(policy.gst_amount)}
                />
                <InfoRow
                  label="Total Premium"
                  value={formatPolicyAmount(policy.total_premium)}
                />
              </CardContent>
            </Card>

            {/* Dates & Assignment */}
            <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
              <CardHeader className="border-b border-[var(--border-light)] px-4 py-3">
                <CardTitle className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  <Calendar className="h-4 w-4 text-[var(--teal)]" />
                  Dates &amp; Assignment
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-3">
                <div>
                  <InfoRow
                    label="Login Date"
                    value={formatPolicyDateEnIn(
                      policy.login_date || policy.created_at
                    )}
                  />
                  <InfoRow
                    label="Policy Start"
                    value={formatPolicyDateEnIn(policy.policy_start_date)}
                  />
                  <InfoRow
                    label="Policy End"
                    value={formatPolicyDateEnIn(policy.policy_end_date)}
                  />
                  <InfoRow
                    label="Duration"
                    value={policy.duration || "—"}
                  />
                  <InfoRow
                    label="Risk Manager"
                    value={policy.rm_name || "Not Assigned"}
                  />
                  <InfoRow
                    label="Entry Mode"
                    value={policy.is_manual ? "Manual Policy" : "Digital Proposal"}
                  />
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border-light)]">
                  {policy.mobile && policy.mobile !== "—" && (
                    <a
                      href={`tel:${policy.mobile}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--teal)]/50"
                    >
                      <Phone className="h-3.5 w-3.5 text-[var(--teal)]" />
                      Call
                    </a>
                  )}
                  {policy.email && (
                    <a
                      href={`mailto:${policy.email}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--primary)]/50"
                    >
                      <Mail className="h-3.5 w-3.5 text-[var(--primary)]" />
                      Email
                    </a>
                  )}
                  {policy.rm_name && (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)]">
                      <UserCheck className="h-3.5 w-3.5 text-[var(--teal)]" />
                      {policy.rm_name}
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingStatusNext)}
        onOpenChange={(open) => !open && setPendingStatusNext(null)}
        title={
          pendingStatusNext === "DEACTIVE"
            ? "Deactivate Policy?"
            : "Activate Policy?"
        }
        description={`Are you sure you want to ${
          pendingStatusNext === "DEACTIVE" ? "deactivate" : "activate"
        } policy ${primaryCode || ""}?`}
        confirmText={
          pendingStatusNext === "DEACTIVE"
            ? "Yes, Deactivate"
            : "Yes, Activate"
        }
        cancelText="No, Cancel"
        variant={pendingStatusNext === "DEACTIVE" ? "danger" : "info"}
        isLoading={deactiveMutation.isPending}
        onConfirm={handleConfirmToggle}
      />

      <CancelPolicyDialog
        policy={policy ?? null}
        open={cancelOpen}
        isSubmitting={deactiveMutation.isPending}
        onOpenChange={setCancelOpen}
        onConfirm={handleConfirmCancel}
      />

      <ConfirmDialog
        open={cloneConfirmOpen}
        onOpenChange={setCloneConfirmOpen}
        title="Clone Policy?"
        description={`Create a cloned copy of policy ${primaryCode || ""} for ${policy?.full_name || "this customer"}?`}
        confirmText="Yes, Clone Policy"
        cancelText="No, Cancel"
        variant="info"
        isLoading={cloneMutation.isPending}
        onConfirm={handleConfirmClone}
      />
    </div>
  );
}
