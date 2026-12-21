"use client";

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import {
  computeAgeFromDateParts,
  formatDatePartsToDdMmYyyy,
} from "@/components/policy/gc/gc-proposal.utils";
import { GcDocumentPreviewCard } from "@/components/policy/gc/steps/policy-details/gc-document-preview-card";
import {
  DetailField,
  formatAadhaarDisplay,
  formatReadableDate,
  genderLabel,
  getMemberInitials,
  inr,
  maritalLabel,
} from "@/components/policy/gc/steps/policy-details/gc-policy-shared";
import type { GcStep4MemberValues } from "@/types/gc-proposal";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HeartPulse,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";

interface GcPolicyMembersSectionProps {
  members: GcStep4MemberValues[];
  raw: Record<string, any>;
  planType: string;
  primaryMobile: string;
  displaySumInsured: number;
  onPreview: (url: string, title: string) => void;
}

export function GcPolicyMembersSection({
  members,
  raw,
  planType,
  primaryMobile,
  displaySumInsured,
  onPreview,
}: GcPolicyMembersSectionProps) {
  const [collapsedMembers, setCollapsedMembers] = useState<
    Record<string, boolean>
  >({});

  return (
    <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs overflow-hidden">
      <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5 flex flex-wrap flex-row items-center justify-between gap-2">
        <CardTitle className="flex items-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
          <Users className="h-4 w-4 text-[#C83E4D] shrink-0" />
          Insured Members ({members.length})
        </CardTitle>
        <span className="text-xs font-bold text-[#A32937] dark:text-rose-300 tabular-nums">
          Sum Insured: {inr(displaySumInsured, "—")}{" "}
          <span className="font-semibold">
            {planType === "FAMILY" || planType === "FLOATER"
              ? "floater"
              : "each"}
          </span>
        </span>
      </CardHeader>

      <CardContent className="p-3 sm:p-5 space-y-3 sm:space-y-4">
        {members.map((m, idx) => {
          const rawMember = Array.isArray(raw?.members)
            ? raw.members[idx] || {}
            : {};
          const fullName =
            [m.first_name, m.middle_name, m.last_name]
              .filter(Boolean)
              .join(" ") ||
            String(
              rawMember?.member_name || `Member ${idx + 1}`
            ).toUpperCase();
          const age = computeAgeFromDateParts(m.dob);
          const readableDob = formatReadableDate(
            rawMember?.date_of_birth ||
              (m.dob?.year
                ? `${m.dob.year}-${m.dob.month}-${m.dob.day}`
                : "")
          );
          const memberPhone = String(
            rawMember?.mobile_number || (idx === 0 ? primaryMobile : "") || ""
          ).trim();
          const loadingPct = Number(
            m.ped_details?.premium_loading ??
              rawMember?.premium_loading ??
              0
          );
          const memberPremium = Number(m.premium ?? rawMember?.premium ?? 0);
          const kycDocCount = [
            m.aadhaar_front_url,
            m.aadhaar_back_url,
            m.pan_url,
          ].filter(Boolean).length;
          const pedDiseases = (m.ped_details?.diseases || []).filter(
            (d) => d.disease_name || d.disease_url
          );
          const hasPed = Boolean(
            pedDiseases.length > 0 || m.ped_details?.ratingSheetFile_url
          );
          const isExpanded = !collapsedMembers[m.id];

          return (
            <div
              key={m.id}
              className="rounded-2xl border border-[#C83E4D]/25 bg-[var(--surface)] overflow-hidden shadow-2xs"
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
                className="w-full px-3.5 py-3 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 text-left transition-colors hover:bg-[#FDF2F4]/40 cursor-pointer dark:hover:bg-rose-950/15"
              >
                <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                  <span className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF2F4] text-xs sm:text-sm font-extrabold text-[#C83E4D] border border-[#C83E4D]/20 dark:bg-rose-950/40 dark:text-rose-300">
                    {getMemberInitials(fullName)}
                  </span>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] uppercase">
                        {fullName}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF2F4] border border-[#C83E4D]/25 px-2 sm:px-2.5 py-0.5 text-[10.5px] sm:text-[11px] font-bold text-[#A32937] dark:bg-rose-950/35 dark:text-rose-300">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#C83E4D]" />
                        {rawMember?.is_head || idx === 0
                          ? "Primary"
                          : m.relation || "Member"}
                      </span>
                      {kycDocCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--background)] px-2 sm:px-2.5 py-0.5 text-[10.5px] sm:text-[11px] font-semibold text-[var(--text-secondary)]">
                          <CheckCircle2 className="h-3 w-3 text-[#C83E4D]" />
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
                      Member Premium
                    </p>
                    <p className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] tabular-nums">
                      {memberPremium > 0 ? inr(memberPremium) : "—"}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Sum Insured
                    </p>
                    <p className="text-xs sm:text-sm font-extrabold text-[#A32937] dark:text-rose-300 tabular-nums">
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
                      value={`${m.is_smoking || "NO"} / ${m.is_tobacco || "NO"}`}
                    />
                    <DetailField
                      label="Gross Income"
                      value={m.gross_income ? inr(m.gross_income) : "—"}
                    />
                  </div>

                  {m.nominees.length > 0 && (
                    <div className="rounded-xl border border-[var(--border-light)] bg-[var(--surface)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold text-[var(--text-secondary)]">
                        <HeartPulse className="h-3.5 w-3.5 text-[#C83E4D]" />
                        Nominee Details:
                      </span>
                      <div className="flex flex-wrap gap-3 font-semibold text-[var(--text-primary)]">
                        {m.nominees.map((n) => (
                          <span key={n.id}>
                            {n.nominee_name} ({n.nominee_relation} • DOB:{" "}
                            {formatDatePartsToDdMmYyyy(n.nominee_dob) || "—"})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* KYC Documents & Verification Section (3-Column Visual Cards) */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
                          <ShieldCheck className="h-3.5 w-3.5" />
                        </span>
                        KYC Documents &amp; Verification
                      </span>
                      <span className="text-xs font-bold text-[#C83E4D] dark:text-rose-300">
                        {kycDocCount} Verified{" "}
                        {kycDocCount === 1 ? "Image" : "Images"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                      <GcDocumentPreviewCard
                        title="Aadhaar Card (Front)"
                        badge="FRONT"
                        iconType="check"
                        numberLabel="AADHAAR NO"
                        numberValue={formatAadhaarDisplay(m.aadhaar_number)}
                        copyLabel="Aadhaar Number"
                        imageUrl={m.aadhaar_front_url}
                        onPreview={onPreview}
                      />

                      <GcDocumentPreviewCard
                        title="Aadhaar Card (Back)"
                        badge="BACK"
                        iconType="check"
                        numberLabel="AADHAAR NO"
                        numberValue={formatAadhaarDisplay(m.aadhaar_number)}
                        copyLabel="Aadhaar Number"
                        imageUrl={m.aadhaar_back_url}
                        onPreview={onPreview}
                      />

                      <GcDocumentPreviewCard
                        title="PAN Card"
                        badge="PAN"
                        iconType="card"
                        numberLabel="PAN NO"
                        numberValue={m.pan_number || "—"}
                        copyLabel="PAN Number"
                        imageUrl={m.pan_url}
                        onPreview={onPreview}
                      />
                    </div>
                  </div>

                  {/* PED & Rating Sheet Section */}
                  {hasPed && m.ped_details && (
                    <div className="space-y-3 pt-2 border-t border-[var(--border-light)]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#A32937] dark:text-rose-300">
                          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
                            <Stethoscope className="h-3.5 w-3.5" />
                          </span>
                          PED &amp; Rating Sheet Verification
                        </span>
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          {m.ped_details.exclusionReason && (
                            <TagBadge tone="warning">
                              Exclusion: {m.ped_details.exclusionReason}
                            </TagBadge>
                          )}
                          {m.ped_details.exclusionTenure && (
                            <TagBadge tone="neutral">
                              Tenure: {m.ped_details.exclusionTenure}
                            </TagBadge>
                          )}
                          {loadingPct > 0 && (
                            <TagBadge tone="error">
                              Loading: {loadingPct}%
                            </TagBadge>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                        {pedDiseases.map((d) => (
                          <GcDocumentPreviewCard
                            key={d.id}
                            title={
                              d.disease_name
                                ? `PED: ${d.disease_name}`
                                : "Disease Report"
                            }
                            badge={
                              d.ped_tenure ? `${d.ped_tenure} YRS` : "REPORT"
                            }
                            iconType="doc"
                            numberLabel="DISEASE"
                            numberValue={
                              d.disease_name
                                ? `${d.disease_name}${
                                    d.ped_tenure ? ` (${d.ped_tenure} yrs)` : ""
                                  }`
                                : "—"
                            }
                            imageUrl={d.disease_url}
                            onPreview={onPreview}
                          />
                        ))}

                        {m.ped_details.ratingSheetFile_url && (
                          <GcDocumentPreviewCard
                            title="Rating Sheet"
                            badge={loadingPct > 0 ? `${loadingPct}%` : "SHEET"}
                            iconType="doc"
                            numberLabel="EXCLUSION"
                            numberValue={
                              m.ped_details.exclusionReason ||
                              "Rating Sheet Uploaded"
                            }
                            imageUrl={m.ped_details.ratingSheetFile_url}
                            onPreview={onPreview}
                          />
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
