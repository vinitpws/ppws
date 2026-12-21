"use client";

import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PreviewFieldBox } from "@/components/ui/preview-primitives";
import { cn } from "@/lib/utils";
import type { QuotationItem, QuotationMember } from "@/types/quotation";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  HeartPulse,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";

export interface CompanyPalette {
  name: "BAJAJ" | "GC";
  bannerBg: string;
  bannerGradient: string;
  bannerInnerBg: string;
  buttonBg: string;
  buttonHoverBg: string;
  softBg: string;
  softBorder: string;
  accentText: string;
  pillBorder: string;
  pillBg: string;
  pillText: string;
}

export function getQuotationCompanyPalette(isBajaj: boolean): CompanyPalette {
  if (isBajaj) {
    return {
      name: "BAJAJ",
      bannerBg: "bg-[#205F99]",
      bannerGradient:
        "bg-gradient-to-br from-[#2369A8] via-[#1D568C] to-[#143E68]",
      bannerInnerBg: "bg-[#174875]",
      buttonBg: "bg-[#205F99] hover:bg-[#174875] text-white border-[#205F99]",
      buttonHoverBg: "hover:bg-[#174875]",
      softBg: "bg-[#EAF3FA] dark:bg-sky-950/35",
      softBorder: "border-[#BFDBFE] dark:border-sky-800/60",
      accentText: "text-[#205F99] dark:text-sky-300",
      pillBorder: "border-[#93C5FD] dark:border-sky-700/60",
      pillBg: "bg-[#EFF6FF] dark:bg-sky-950/50",
      pillText: "text-[#1D4ED8] dark:text-sky-300",
    };
  }
  return {
    name: "GC",
    bannerBg: "bg-[#C83E4D]",
    bannerGradient:
      "bg-gradient-to-br from-[#CF4554] via-[#B73342] to-[#8C202D]",
    bannerInnerBg: "bg-[#A32937]",
    buttonBg: "bg-[#C83E4D] hover:bg-[#A32937] text-white border-[#C83E4D]",
    buttonHoverBg: "hover:bg-[#A32937]",
    softBg: "bg-[#FDF2F4] dark:bg-rose-950/35",
    softBorder: "border-[#FECDD3] dark:border-rose-800/60",
    accentText: "text-[#C83E4D] dark:text-rose-300",
    pillBorder: "border-[#FDA4AF] dark:border-rose-700/60",
    pillBg: "bg-[#FFF1F2] dark:bg-rose-950/50",
    pillText: "text-[#BE123C] dark:text-rose-300",
  };
}

export function formatInr(value?: string): string {
  if (!value || value === "N/A" || value === "—") return "N/A";
  const cleaned = value.replace(/[₹,\s]/g, "");
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num <= 0) return value;
  return `₹${num.toLocaleString("en-IN")}`;
}

export function formatMemberDob(dob?: string): string {
  if (!dob || dob === "—") return "—";
  const ddMmYyyy = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dob.trim());
  if (ddMmYyyy) {
    const day = Number(ddMmYyyy[1]);
    const month = Number(ddMmYyyy[2]) - 1;
    const year = Number(ddMmYyyy[3]);
    const parsed = new Date(year, month, day);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    }
  }
  const parsed = new Date(dob);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }
  return dob;
}

function getBmiMeta(bmiStr?: string): {
  value: string;
  label: string;
  badgeClass: string;
} | null {
  if (!bmiStr) return null;
  const num = Number(bmiStr);
  if (!Number.isFinite(num) || num <= 0) return null;
  const formatted = num.toFixed(2);
  if (num < 18.5) {
    return {
      value: formatted,
      label: "Underweight",
      badgeClass: "border-amber-200 bg-amber-50 text-amber-700",
    };
  }
  if (num < 25) {
    return {
      value: formatted,
      label: "Normal Weight",
      badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
    };
  }
  if (num < 30) {
    return {
      value: formatted,
      label: "Overweight",
      badgeClass: "border-amber-200 bg-amber-50 text-amber-700",
    };
  }
  return {
    value: formatted,
    label: "Obese",
    badgeClass: "border-rose-200 bg-rose-50 text-rose-700",
  };
}

function formatGenderLabel(g?: string): string {
  if (!g) return "";
  const upper = g.trim().toUpperCase();
  if (upper === "M" || upper === "MALE") return "Male";
  if (upper === "F" || upper === "FEMALE") return "Female";
  return g;
}

function formatRelationLabel(rel?: string): string {
  if (!rel) return "MEMBER";
  const upper = rel.trim().toUpperCase();
  if (upper === "SPOU") return "SPOUSE";
  return upper;
}

function CompanySectionCard({
  title,
  subtitle,
  icon: Icon,
  palette,
  rightSlot,
  children,
}: {
  title: string;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
  palette: CompanyPalette;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs",
        palette.name === "BAJAJ" ? "border-t-4 border-t-[#205F99]" : "border-t-4 border-t-[#C83E4D]"
      )}
    >
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5",
          palette.softBg
        )}
      >
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <span
            className={cn(
              "flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-2xs",
              palette.bannerBg
            )}
          >
            <Icon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h3 className={cn("text-sm sm:text-[15px] font-bold tracking-tight", palette.accentText)}>
              {title}
            </h3>
            {subtitle && (
              <p className="text-[11px] sm:text-xs text-[var(--text-secondary)] truncate">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {rightSlot && (
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
            {rightSlot}
          </div>
        )}
      </div>
      <div className="p-3.5 sm:p-4 2xl:p-5">{children}</div>
    </section>
  );
}

function getMemberInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function MemberDetailCard({
  member,
  index,
  planVariant,
  palette,
}: {
  member: QuotationMember;
  index: number;
  planVariant: string;
  palette: CompanyPalette;
}) {
  const bmiMeta = getBmiMeta(member.bmi);
  const genderLabel = formatGenderLabel(member.gender);
  const initials = getMemberInitials(member.name);

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-[var(--border)] border-l-4 bg-[var(--surface)] shadow-2xs",
        palette.name === "BAJAJ" ? "border-l-[#205F99]" : "border-l-[#C83E4D]"
      )}
    >
      {/* Structured Member Header Band */}
      <div
        className={cn(
          "flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 border-b border-[var(--border)] px-3.5 py-3 sm:px-5 sm:py-3.5",
          palette.softBg
        )}
      >
        <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="relative shrink-0">
            <span
              className={cn(
                "inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl text-xs font-bold text-white shadow-2xs",
                palette.bannerBg
              )}
            >
              {initials}
            </span>
            <span className="absolute -bottom-1 -right-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full border border-[var(--surface)] bg-slate-800 px-1 text-[9px] font-semibold text-white">
              #{index + 1}
            </span>
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span
                className={cn(
                  "inline-flex items-center rounded-lg border bg-[var(--surface)] px-2.5 py-0.5 sm:px-3 sm:py-1 shadow-2xs max-w-full",
                  palette.softBorder
                )}
              >
                <h4
                  className={cn(
                    "text-xs sm:text-sm 2xl:text-[15px] font-bold tracking-wide truncate",
                    palette.accentText
                  )}
                >
                  {member.name}
                </h4>
              </span>
              <span
                className={cn(
                  "rounded-full px-2 sm:px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white shadow-2xs",
                  palette.bannerBg
                )}
              >
                {formatRelationLabel(member.relation)}
              </span>
              {member.is_head && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-primary)]">
                  <ShieldCheck className="h-3 w-3 text-[var(--text-secondary)]" />
                  Family Head
                </span>
              )}
              {member.is_proposer && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-primary)]">
                  <UserCheck className="h-3 w-3 text-[var(--text-secondary)]" />
                  Proposer
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] text-[var(--text-secondary)]">
              {(genderLabel || member.age) && (
                <span>
                  {[genderLabel, member.age ? `${member.age} yrs` : ""]
                    .filter(Boolean)
                    .join(" • ")}
                </span>
              )}
              {member.active_riders.length > 0 && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium bg-[var(--surface)]",
                    palette.pillBorder,
                    palette.pillText
                  )}
                >
                  {member.active_riders.length} Active{" "}
                  {member.active_riders.length === 1 ? "Rider" : "Riders"}
                </span>
              )}
              {member.medical_declarations.clean &&
                member.medical_declarations.conditions.length === 0 && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-[var(--surface)] px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:border-emerald-800/60 dark:text-emerald-300">
                    Clean Medical
                  </span>
                )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
          {member.premium ? (
            <div
              className={cn(
                "w-full sm:w-auto flex sm:block items-center justify-between rounded-lg border bg-[var(--surface)] px-3 py-1.5 sm:px-3.5 text-left sm:text-right",
                palette.softBorder
              )}
            >
              <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                Member Premium
              </p>
              <p className={cn("text-sm font-bold tabular-nums", palette.accentText)}>
                {formatInr(member.premium)}
              </p>
            </div>
          ) : (
            <div
              className={cn(
                "w-full sm:w-auto flex sm:block items-center justify-between rounded-lg border bg-[var(--surface)] px-3 py-1.5 sm:px-3.5 text-left sm:text-right",
                palette.softBorder
              )}
            >
              <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                Cover Amount
              </p>
              <p className={cn("text-sm font-bold tabular-nums", palette.accentText)}>
                {formatInr(member.sum_insured)}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Card Body */}
      <div className="p-3.5 sm:p-4 2xl:p-5 space-y-3.5 sm:space-y-4">

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 pb-3 border-b border-[var(--border)]/70">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Date of Birth
          </p>
          <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
            {formatMemberDob(member.dob)}
          </p>
        </div>

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Sum Insured
          </p>
          <p className="mt-1 text-sm font-semibold text-[var(--text-primary)] tabular-nums">
            {formatInr(member.sum_insured)}
          </p>
        </div>

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Plan Variant
          </p>
          <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
            {planVariant || "Standard"}
          </p>
        </div>

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            BMI &amp; Category
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-[var(--text-primary)] tabular-nums">
              {bmiMeta ? bmiMeta.value : member.bmi || "—"}
            </span>
            {bmiMeta && (
              <span
                className={cn(
                  "rounded-full border px-2 py-0.5 text-[11px] font-medium",
                  bmiMeta.badgeClass
                )}
              >
                {bmiMeta.label}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Secondary Vitals & Habits Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Height
          </p>
          <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
            {member.height ? `${member.height} cm` : "—"}
          </p>
        </div>

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Weight
          </p>
          <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
            {member.weight ? `${member.weight} kg` : "—"}
          </p>
        </div>

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Smoker
          </p>
          <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
            {member.smoking ? (
              <>
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <span className="text-amber-700">Yes</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span className="text-emerald-700">No</span>
              </>
            )}
          </div>
        </div>

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Tobacco
          </p>
          <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
            {member.tobacco ? (
              <>
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <span className="text-amber-700">Yes</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span className="text-emerald-700">No</span>
              </>
            )}
          </div>
        </div>

        {(member.occupation || member.gross_income) && (
          <>
            {member.occupation && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Occupation
                </p>
                <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">
                  {member.occupation}
                </p>
              </div>
            )}
            {member.gross_income && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Gross Income
                </p>
                <p className="mt-1 text-sm font-medium text-[var(--text-primary)] tabular-nums">
                  {formatInr(member.gross_income)}
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Active Member Riders & Add-ons */}
      {member.active_riders.length > 0 && (
        <div className="pt-3 border-t border-[var(--border)]/70 space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            <ShieldCheck className={cn("h-3.5 w-3.5", palette.accentText)} />
            <span>Active Member Riders &amp; Add-Ons ({member.active_riders.length})</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {member.active_riders.map((rider) => (
              <span
                key={rider.key}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium",
                  palette.pillBorder,
                  palette.pillBg,
                  palette.pillText
                )}
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {rider.label}
                  {rider.valueText ? ` : ${rider.valueText}` : ""}
                </span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Health & Pre-Existing Conditions Declaration */}
      <div className="pt-3 border-t border-[var(--border)]/70 space-y-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          <HeartPulse className="h-3.5 w-3.5 text-emerald-600" />
          <span>Health &amp; Pre-Existing Conditions Declaration</span>
        </div>

        {member.medical_declarations.clean &&
        member.medical_declarations.conditions.length === 0 ? (
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>
              No Pre-Existing Medical Conditions Declared (Clean Medical Declaration)
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {member.medical_declarations.conditions.map((cond) => (
              <span
                key={cond}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800"
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{cond}</span>
              </span>
            ))}
          </div>
        )}

        {member.ped_details && (
          <p className="text-xs text-[var(--text-secondary)] pt-1">
            <span className="font-medium text-[var(--text-primary)]">Notes: </span>
            {member.ped_details}
          </p>
        )}
      </div>
      </div>
    </div>
  );
}

export function QuotationDetailSections({
  quotation,
  createdByName,
}: {
  quotation: QuotationItem;
  createdByName: string;
}) {
  const [ridersOpen, setRidersOpen] = useState(true);
  const [pedOpen, setPedOpen] = useState(true);
  const [mobileTab, setMobileTab] = useState<
    "all" | "overview" | "members" | "addons"
  >("all");
  const palette = getQuotationCompanyPalette(quotation.is_bajaj);

  const planVariantLabel =
    quotation.sub_product_name && quotation.sub_product_name !== "—"
      ? quotation.sub_product_name
      : quotation.plan_name;

  const bf = quotation.bajaj_features;
  const hasBajajFeatures = Boolean(
    bf &&
      (bf.roomRent ||
        bf.pedWaitingPeriod ||
        bf.specificDiseaseWaiting ||
        bf.preHospitalization ||
        bf.postHospitalization ||
        bf.cumulativeBonus)
  );
  const hasAddons =
    hasBajajFeatures || quotation.riders.length > 0 || Boolean(quotation.ped_notes);

  const showOverview = mobileTab === "all" || mobileTab === "overview";
  const showMembers = mobileTab === "all" || mobileTab === "members";
  const showAddons = mobileTab === "all" || mobileTab === "addons";

  const mobileTabs: {
    key: "all" | "overview" | "members" | "addons";
    label: string;
  }[] = [
    { key: "all", label: "All" },
    { key: "overview", label: "Overview" },
    { key: "members", label: `Members (${quotation.members.length})` },
    ...(hasAddons ? [{ key: "addons" as const, label: "Features" }] : []),
  ];

  return (
    <div className="space-y-4 sm:space-y-5 2xl:space-y-6">
      {/* Single-Row Fitted Mobile Segmented Switcher */}
      <div className="grid lg:hidden grid-flow-col auto-cols-fr gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 shadow-2xs">
        {mobileTabs.map((tab) => {
          const active = mobileTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setMobileTab(tab.key)}
              className={cn(
                "min-h-[34px] rounded-lg px-2 py-1.5 text-[11.5px] font-semibold text-center truncate transition-all cursor-pointer",
                active
                  ? cn("text-white shadow-xs", palette.bannerBg)
                  : "text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Proposer & Plan Cards */}
      <div
        className={cn(
          "grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 2xl:gap-6",
          !showOverview && "hidden lg:grid"
        )}
      >
        <CompanySectionCard
          title="Proposer & Customer Info"
          subtitle="Applicant contact & policy attribution details"
          icon={UserCheck}
          palette={palette}
        >
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            <PreviewFieldBox
              label="Customer Full Name"
              value={quotation.full_name}
              spanFull
            />
            <PreviewFieldBox label="Mobile Number">
              <span className="font-mono tabular-nums">
                {quotation.mobile || "—"}
              </span>
            </PreviewFieldBox>
            <PreviewFieldBox label="Alternate Mobile">
              <span className="font-mono tabular-nums">
                {quotation.alternate_mobile || "—"}
              </span>
            </PreviewFieldBox>
            <PreviewFieldBox
              label="Email Address"
              value={quotation.email}
              spanFull
            />
            <PreviewFieldBox
              label="Policy Type"
              value={quotation.policy_type || "INDIVIDUAL / FAMILY"}
            />
            <PreviewFieldBox
              label="Marital Status"
              value={
                quotation.marital_status === "M"
                  ? "MARRIED"
                  : quotation.marital_status === "S"
                    ? "SINGLE"
                    : quotation.marital_status || "—"
              }
            />
            <PreviewFieldBox label="Pincode">
              <span className="font-mono tabular-nums">
                {quotation.pincode || "—"}
              </span>
            </PreviewFieldBox>
            <PreviewFieldBox label="Created By" value={createdByName} />
          </div>
        </CompanySectionCard>

        <CompanySectionCard
          title="Plan & Premium Breakdown"
          subtitle="Company plan configuration & premium summary"
          icon={Building2}
          palette={palette}
        >
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            <PreviewFieldBox label="Insurance Company" spanFull>
              <span
                className={cn(
                  "inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-semibold",
                  palette.pillBorder,
                  palette.pillBg,
                  palette.pillText
                )}
              >
                <span
                  className={cn(
                    "h-2 w-2 shrink-0 rounded-full",
                    quotation.is_bajaj ? "bg-[#205F99]" : "bg-[#C83E4D]"
                  )}
                />
                <span>{quotation.company_name}</span>
              </span>
            </PreviewFieldBox>

            <PreviewFieldBox
              label="Product Name"
              value={quotation.product_name || "N/A"}
              spanFull
            />

            <PreviewFieldBox
              label="Product Category"
              value={quotation.product_category_name || "HEALTH"}
            />
            <PreviewFieldBox
              label="Plan / Sub Product"
              value={planVariantLabel}
            />
            <PreviewFieldBox label="Sum Insured">
              <span className="text-sm font-bold tabular-nums text-[var(--text-primary)]">
                {formatInr(quotation.sum_insured)}
              </span>
            </PreviewFieldBox>
            <PreviewFieldBox
              label="Tenure / Duration"
              value={quotation.duration}
            />
            {quotation.bajaj_qno && (
              <PreviewFieldBox label="Bajaj Quote No." spanFull>
                <span className="font-mono text-xs font-semibold tracking-wide">
                  {quotation.bajaj_qno}
                </span>
              </PreviewFieldBox>
            )}
            {quotation.payment_frequency && (
              <PreviewFieldBox
                label="Payment Frequency"
                value={quotation.payment_frequency}
              />
            )}
            {quotation.business_type && (
              <PreviewFieldBox
                label="Business Type"
                value={quotation.business_type}
              />
            )}
            <PreviewFieldBox
              label="Platform"
              value={quotation.quotation_platform || "WEB"}
            />

            <div
              className={cn(
                "col-span-full rounded-xl border px-3.5 py-3 shadow-2xs",
                palette.softBg,
                palette.softBorder
              )}
            >
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Total Payable Premium
              </p>
              <div className="mt-1 flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "text-lg sm:text-xl font-bold tabular-nums",
                    palette.accentText
                  )}
                >
                  {formatInr(quotation.total_premium)}
                </span>
                {quotation.status_flag && (
                  <span className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                    Stage: {quotation.status_flag}
                  </span>
                )}
              </div>
            </div>
          </div>
        </CompanySectionCard>
      </div>

      {/* Bajaj Policy Coverage Limits (when available) */}
      {hasBajajFeatures && bf && (
        <div className={cn(!showAddons && "hidden lg:block")}>
          <CompanySectionCard
            title="Policy Features & Waiting Periods"
            subtitle="Configured coverage rules and waiting period options"
            icon={FileText}
            palette={palette}
          >
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
              {bf.roomRent && <PreviewFieldBox label="Room Rent" value={bf.roomRent} />}
              {bf.pedWaitingPeriod && (
                <PreviewFieldBox
                  label="PED Waiting"
                  value={`${bf.pedWaitingPeriod} Months`}
                />
              )}
              {bf.specificDiseaseWaiting && (
                <PreviewFieldBox
                  label="Specific Disease Wait"
                  value={`${bf.specificDiseaseWaiting} Months`}
                />
              )}
              {bf.preHospitalization && (
                <PreviewFieldBox
                  label="Pre-Hospitalization"
                  value={`${bf.preHospitalization} Days`}
                />
              )}
              {bf.postHospitalization && (
                <PreviewFieldBox
                  label="Post-Hospitalization"
                  value={`${bf.postHospitalization} Days`}
                />
              )}
              {bf.cumulativeBonus && (
                <PreviewFieldBox
                  label="Cumulative Bonus"
                  value={bf.cumulativeBonus}
                />
              )}
            </div>
          </CompanySectionCard>
        </div>
      )}

      {/* Insured Members Section */}
      <div className={cn(!showMembers && "hidden lg:block")}>
        <CompanySectionCard
          title="Insured Family Members"
          subtitle="Member demographics, vitals, BMI, active riders & medical declarations"
          icon={Users}
          palette={palette}
          rightSlot={
            <>
              <span
                className={cn(
                  "rounded-full border bg-[var(--surface)] px-2.5 sm:px-3 py-0.5 sm:py-1 text-[11px] sm:text-xs font-semibold",
                  palette.pillBorder,
                  palette.pillText
                )}
              >
                {quotation.members.length}{" "}
                {quotation.members.length === 1 ? "Member" : "Members"} Covered
              </span>
              {planVariantLabel && planVariantLabel !== "—" && (
                <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 sm:px-3 py-0.5 sm:py-1 text-[11px] sm:text-xs font-medium text-[var(--text-secondary)]">
                  Plan: {planVariantLabel}
                </span>
              )}
            </>
          }
        >
          {quotation.members.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)] py-6 text-center">
              No member records attached to this quotation yet.
            </p>
          ) : (
            <div className="space-y-3.5 sm:space-y-4">
              {quotation.members.map((member, idx) => (
                <MemberDetailCard
                  key={member.id || idx}
                  member={member}
                  index={idx}
                  planVariant={planVariantLabel}
                  palette={palette}
                />
              ))}
            </div>
          )}
        </CompanySectionCard>
      </div>

      {/* Policy-level Riders & PED Expandables (when populated) */}
      {(quotation.riders.length > 0 || Boolean(quotation.ped_notes)) && (
        <div
          className={cn(
            "grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 2xl:gap-6",
            !showAddons && "hidden lg:grid"
          )}
        >
          {quotation.riders.length > 0 && (
            <Card className="border-[var(--border)] bg-[var(--surface)] shadow-xs overflow-hidden">
              <button
                type="button"
                onClick={() => setRidersOpen((v) => !v)}
                className={cn(
                  "w-full flex items-center justify-between px-4 py-3 sm:px-5 sm:py-3.5 border-b border-[var(--border)] text-left transition-colors",
                  palette.softBg
                )}
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck className={cn("h-4 w-4", palette.accentText)} />
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    Quotation-Level Riders ({quotation.riders.length})
                  </h3>
                </div>
                {ridersOpen ? (
                  <ChevronUp className="h-4 w-4 text-[var(--text-secondary)]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[var(--text-secondary)]" />
                )}
              </button>
              {ridersOpen && (
                <CardContent className="p-3.5 sm:p-4 2xl:p-5 flex flex-wrap gap-2">
                  {quotation.riders.map((rider) => (
                    <span
                      key={rider.id}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium",
                        palette.pillBorder,
                        palette.pillBg,
                        palette.pillText
                      )}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {rider.name}
                        {rider.sum_insured ? ` : ${formatInr(rider.sum_insured)}` : ""}
                      </span>
                    </span>
                  ))}
                </CardContent>
              )}
            </Card>
          )}

          {Boolean(quotation.ped_notes) && (
            <Card className="border-[var(--border)] bg-[var(--surface)] shadow-xs overflow-hidden">
              <button
                type="button"
                onClick={() => setPedOpen((v) => !v)}
                className="w-full flex items-center justify-between px-4 py-3 sm:px-5 sm:py-3.5 border-b border-[var(--border)] bg-[var(--surface-soft)]/50 text-left hover:bg-[var(--surface-soft)] transition-colors"
              >
                <div className="flex items-center gap-2">
                  <HeartPulse className={cn("h-4 w-4", palette.accentText)} />
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    Pre-Existing Disease (PED) Notes
                  </h3>
                </div>
                {pedOpen ? (
                  <ChevronUp className="h-4 w-4 text-[var(--text-secondary)]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[var(--text-secondary)]" />
                )}
              </button>
              {pedOpen && (
                <CardContent className="p-3.5 sm:p-4 2xl:p-5">
                  <PreviewFieldBox
                    label="Medical & Underwriting Remarks"
                    value={quotation.ped_notes}
                  />
                </CardContent>
              )}
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

export function QuotationDetailSkeleton() {
  return (
    <div className="p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5 2xl:space-y-6">
      <Skeleton className="h-36 sm:h-40 w-full rounded-2xl" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <Skeleton className="h-64 sm:h-72 w-full rounded-2xl" />
        <Skeleton className="h-64 sm:h-72 w-full rounded-2xl" />
      </div>
      <Skeleton className="h-56 sm:h-64 w-full rounded-2xl" />
    </div>
  );
}
