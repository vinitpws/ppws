"use client";

import React from "react";
import { GlassyBlueAddonBadgesRow } from "@/components/policy/bajaj/steps/bajaj-active-rider-badges";
import {
  formatPedDisplayRemarks,
  getMemberNonStpSummary,
} from "@/components/policy/bajaj/bajaj-ped.utils";
import {
  computeBajajAge,
  formatBajajDatePartsDmy,
  getBajajMemberFullName,
} from "@/components/policy/bajaj/bajaj-proposal.utils";
import { extractActiveRiders } from "@/components/policy/bajaj/bajaj-rider.utils";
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
import type { BajajStep4MemberValues } from "@/types/bajaj-proposal";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HeartPulse,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";

function maskSensitive(val: string, showFull: boolean): string {
  if (!val) return "—";
  if (showFull || val.length <= 4) return val;
  return `${"•".repeat(val.length - 4)}${val.slice(-4)}`;
}

function formatWaitingPeriodLabel(val: unknown): string {
  if (val === null || val === undefined) return "";
  const str = String(val).trim();
  if (!str || str === "—") return "";
  if (/^\d+$/.test(str)) return `${str} Months`;
  return str;
}

export interface Step9MemberCardProps {
  member: BajajStep4MemberValues;
  rawMember?: Record<string, any>;
  index: number;
  proposerMobile?: string;
  subProductName?: string;
  pedWaitingPeriod?: string | number | null;
  specificDiseaseWaiting?: string | number | null;
  showSensitive: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onPreview: (url: string, title: string) => void;
}

export function Step9MemberCard({
  member: m,
  rawMember = {},
  index: idx,
  proposerMobile = "",
  subProductName = "",
  pedWaitingPeriod,
  specificDiseaseWaiting,
  showSensitive,
  isExpanded,
  onToggleExpand,
  onPreview,
}: Step9MemberCardProps) {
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
      (m.dob?.year ? `${m.dob.year}-${m.dob.month}-${m.dob.day}` : "")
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
    : extractActiveRiders(m, rawMember, [], subProductName);

  const nomineeDob = m.nominee_dob?.day
    ? formatBajajDatePartsDmy(m.nominee_dob)
    : "";

  const pedSummary = getMemberNonStpSummary(m, rawMember);
  const hasPedDeclarations =
    pedSummary.items.length > 0 || pedSummary.isNonStp;

  const resolvedPedWait = formatWaitingPeriodLabel(
    pedWaitingPeriod ??
      rawMember?.ped_waiting_period ??
      (m as any)?.bajaj_json_members?.ped_waiting_period
  );
  const resolvedSpecificWait = formatWaitingPeriodLabel(
    specificDiseaseWaiting ??
      rawMember?.specific_disease_waiting_period ??
      (m as any)?.bajaj_json_members?.specific_disease_waiting_period
  );

  return (
    <div className="rounded-2xl border border-[#0277BD]/25 bg-[var(--surface)] overflow-hidden shadow-2xs">
      {/* Member Accordion Header */}
      <button
        type="button"
        onClick={onToggleExpand}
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
              {hasPedDeclarations ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 sm:px-2.5 py-0.5 text-[10.5px] sm:text-[11px] font-bold text-[#B76E12] dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-300">
                  <Stethoscope className="h-3 w-3" />
                  PED Declared ({pedSummary.declaredCount || 1})
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 sm:px-2.5 py-0.5 text-[10.5px] sm:text-[11px] font-semibold text-[#16845B] dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  No PED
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
              {memberPremium > 0 ? "Member Premium" : "BMI"}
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

          {/* Active Riders */}
          {!m.is_proposer_only && riderBadges.length > 0 && (
            <GlassyBlueAddonBadgesRow badges={riderBadges} />
          )}

          {/* Pre-Existing Diseases (PED) & Medical Declarations Section */}
          <div
            className={`rounded-xl border p-3.5 space-y-3 ${
              hasPedDeclarations
                ? "border-amber-200 bg-amber-50/70 dark:border-amber-800/60 dark:bg-amber-950/20"
                : "border-[var(--border-light)] bg-[var(--surface)]"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider ${
                  hasPedDeclarations
                    ? "text-[#B76E12] dark:text-amber-300"
                    : "text-[var(--text-primary)]"
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                    hasPedDeclarations
                      ? "bg-amber-100 text-[#B76E12] dark:bg-amber-900/50 dark:text-amber-300"
                      : "bg-[#EAF3FA] text-[#0277BD] dark:bg-sky-950/40 dark:text-sky-300"
                  }`}
                >
                  <Stethoscope className="h-3.5 w-3.5" />
                </span>
                Pre-Existing Diseases (PED) &amp; Medical Declarations
              </span>

              <div className="flex flex-wrap items-center gap-1.5">
                {resolvedPedWait && (
                  <span className="inline-flex items-center rounded-full border border-[#BFDBFE] bg-[#EAF3FA] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#01579B] dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300">
                    PED Waiting: {resolvedPedWait}
                  </span>
                )}
                {resolvedSpecificWait && (
                  <span className="inline-flex items-center rounded-full border border-[#BFDBFE] bg-[#EAF3FA] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#01579B] dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300">
                    Specific Waiting: {resolvedSpecificWait}
                  </span>
                )}
              </div>
            </div>

            {pedSummary.items.length > 0 ? (
              <div className="space-y-2">
                {pedSummary.items.map((item) => {
                  const formattedRemarks = formatPedDisplayRemarks(item.remarks);
                  return (
                    <div
                      key={item.id}
                      className="rounded-lg border border-amber-200/80 bg-[var(--surface)] px-3 py-2.5 text-xs space-y-2 dark:border-amber-800/40"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-[var(--text-primary)]">
                          {item.shortLabel}
                        </span>
                        <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-[#B76E12] dark:border-amber-800/60 dark:bg-amber-900/50 dark:text-amber-300">
                          Declared: Yes
                        </span>
                      </div>

                      {item.conditions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {item.conditions.map((cond) => (
                            <span
                              key={cond.code}
                              className="inline-flex items-center gap-1.5 rounded-full border border-[#BFDBFE] bg-[#EAF3FA] px-2.5 py-0.5 text-[11px] font-semibold text-[#01579B] dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300"
                            >
                              <span className="rounded bg-[#0277BD] px-1.5 py-0.2 font-mono text-[10px] font-bold text-white">
                                {cond.code}
                              </span>
                              <span>{cond.label}</span>
                            </span>
                          ))}
                        </div>
                      )}

                      {formattedRemarks && (
                        <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                          Remarks:{" "}
                          <span className="font-medium text-[var(--text-primary)]">
                            {formattedRemarks}
                          </span>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : pedSummary.isNonStp ? (
              <div className="rounded-lg border border-amber-200/80 bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[#B76E12] dark:border-amber-800/40 dark:text-amber-300">
                Pre-Existing Disease Declared (Underwriting Review)
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-lg border border-[var(--border-light)] bg-[var(--background)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)]">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#16845B]" />
                <span>
                  No Pre-Existing Diseases or Medical Conditions Declared
                </span>
              </div>
            )}
          </div>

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
                onPreview={(url, title) => onPreview(url, title)}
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
                onPreview={(url, title) => onPreview(url, title)}
              />

              <GcDocumentPreviewCard
                brand="bajaj"
                title="PAN Card"
                badge="PAN"
                iconType="card"
                numberLabel="PAN NO"
                numberValue={
                  m.pan_no ? maskSensitive(m.pan_no, showSensitive) : "—"
                }
                copyLabel="PAN Number"
                imageUrl={m.pan_url}
                onPreview={(url, title) => onPreview(url, title)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
