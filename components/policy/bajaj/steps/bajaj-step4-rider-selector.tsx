"use client";

import React, { useMemo } from "react";
import { AppSelect } from "@/components/ui/app-select";
import { ActiveRiderBadgesRow } from "@/components/policy/bajaj/steps/bajaj-active-rider-badges";
import {
  BAJAJ_GLOBAL_COVER_PCT_OPTIONS,
  BAJAJ_INSTA_SHIELD_CONDITIONS,
  extractActiveRiders,
  isCompulsoryPlan9Rider,
  isMemberAgeOver55,
} from "@/components/policy/bajaj/bajaj-rider.utils";
import {
  formatExternalMedicalAidDisplay,
  isHiddenBajajUiRider,
} from "@/utils/external-medical-aid";
import type { BajajRiderOption } from "@/types/quick-quotation";
import type {
  BajajDateParts,
  BajajMemberMedicalConditions,
} from "@/types/bajaj-proposal";
import { CheckCircle2, HeartPulse, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const RIDER_SUBTITLE_MAP: Record<string, string> = {
  ageShield: "Locks entry age for premium calculation",
  consumablesPlus: "Coverage for non-medical consumable items",
  healthLimitless: "Unlimited restoration of sum insured",
  instaShield: "Coverage for pre-existing medical conditions",
  internationalCover: "Emergency medical coverage abroad",
  addon24: "Multiplies sum insured on major illness or accident",
  nRInsure: "Non-Resident Indian medical coverage",
  stepUpBenefit: "Cumulative bonus multiplier per claim-free year",
  addon23: "Lump sum cash benefit for hospital & critical illness",
};

interface BajajStep4RiderSelectorProps {
  ridersList: BajajRiderOption[];
  riderFlags: Record<string, string>;
  medicalConditions: BajajMemberMedicalConditions;
  isPlanNine: boolean;
  subProductName: string;
  sumInsured: string;
  memberDob?: BajajDateParts;
  allMembersForAgeCheck?: Array<{ dob?: BajajDateParts; is_proposer_only?: boolean }>;
  onChangeFlags: (nextFlags: Record<string, string>) => void;
  onChangeMedicalConditions: (next: BajajMemberMedicalConditions) => void;
  title?: string;
  subtitle?: string;
  excludeInstaShield?: boolean;
  onlyInstaShield?: boolean;
}

export function BajajStep4RiderSelector({
  ridersList,
  riderFlags,
  medicalConditions,
  isPlanNine,
  subProductName,
  sumInsured,
  memberDob,
  allMembersForAgeCheck,
  onChangeFlags,
  onChangeMedicalConditions,
  title = "Riders & Add-on Covers",
  subtitle,
  excludeInstaShield = false,
  onlyInstaShield = false,
}: BajajStep4RiderSelectorProps) {
  const isInstaRiderItem = (r: BajajRiderOption) =>
    r.flagKey === "instaShield" || r.name.toLowerCase().includes("insta");

  const sortedRiders = useMemo(
    () =>
      ridersList
        .filter((r) => {
          if (isHiddenBajajUiRider(r)) return false;
          if (excludeInstaShield && isInstaRiderItem(r)) return false;
          if (onlyInstaShield && !isInstaRiderItem(r)) return false;
          return true;
        })
        .sort((a, b) => a.name.localeCompare(b.name)),
    [excludeInstaShield, onlyInstaShield, ridersList]
  );

  const activeBadges = useMemo(() => {
    const filteredFlags = onlyInstaShield
      ? { instaShield: riderFlags.instaShield || "N" }
      : excludeInstaShield
        ? Object.fromEntries(
            Object.entries(riderFlags).filter(([k]) => k !== "instaShield")
          )
        : riderFlags;
    return extractActiveRiders(
      { rider_flags: filteredFlags, sum_insured: sumInsured },
      undefined,
      sortedRiders,
      subProductName
    );
  }, [
    excludeInstaShield,
    onlyInstaShield,
    riderFlags,
    sortedRiders,
    subProductName,
    sumInsured,
  ]);

  const isInstaShieldAgeRestricted = useMemo(() => {
    if (allMembersForAgeCheck && allMembersForAgeCheck.length > 0) {
      return allMembersForAgeCheck.some(
        (m) => !m.is_proposer_only && isMemberAgeOver55({ dob: m.dob })
      );
    }
    return isMemberAgeOver55({ dob: memberDob });
  }, [allMembersForAgeCheck, memberDob]);

  const handleToggleRider = (rider: BajajRiderOption) => {
    const key = rider.flagKey;
    if (isCompulsoryPlan9Rider(key, isPlanNine)) return;

    const currentRaw = String(riderFlags[key] ?? "").trim();
    const isCurrentlyOn =
      Boolean(currentRaw) &&
      currentRaw.toUpperCase() !== "N" &&
      currentRaw.toUpperCase() !== "NO" &&
      currentRaw !== "0";

    if (key === "instaShield" && !isCurrentlyOn && isInstaShieldAgeRestricted) {
      toast.error("Age must be between 3 months to 55 years to select this rider");
      return;
    }

    if (key === "globalCover") {
      onChangeFlags({
        ...riderFlags,
        globalCover: isCurrentlyOn ? "N" : "10",
      });
      return;
    }

    if (key === "addon35" || key === "addon25") {
      onChangeFlags({
        ...riderFlags,
        addon35: isCurrentlyOn ? "N" : "1000000",
        addon25: isCurrentlyOn ? "N" : "Y",
      });
      return;
    }

    onChangeFlags({
      ...riderFlags,
      [key]: isCurrentlyOn ? "N" : "Y",
    });
  };

  const isInstaShieldActive =
    String(riderFlags.instaShield ?? "").toUpperCase() === "Y";

  const handleToggleCondition = (
    key: (typeof BAJAJ_INSTA_SHIELD_CONDITIONS)[number]["key"]
  ) => {
    const nextVal = !medicalConditions[key];
    const nextState: BajajMemberMedicalConditions = {
      ...medicalConditions,
      [key]: nextVal,
      noneOfTheAbove: false,
    };
    const anySelected = BAJAJ_INSTA_SHIELD_CONDITIONS.some((c) => nextState[c.key]);
    onChangeMedicalConditions({
      ...nextState,
      noneOfTheAbove: !anySelected,
    });
  };

  const handleSelectNoneConditions = () => {
    onChangeMedicalConditions({
      asthma: false,
      diabetes: false,
      hypertension: false,
      cholesterol: false,
      obesity: false,
      hypothyroidism: false,
      noneOfTheAbove: true,
    });
  };

  if (sortedRiders.length === 0) return null;

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <HeartPulse className="h-4 w-4 text-[#0277BD]" />
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#0277BD] dark:text-sky-300">
            {title}
          </h4>
        </div>
        {subtitle && (
          <span className="text-[11px] font-medium text-[var(--text-secondary)]">
            {subtitle}
          </span>
        )}
      </div>

      {/* 4-Column Uniform Single-Line Rider Cards */}
      <div
        className={cn(
          "grid gap-3",
          onlyInstaShield
            ? "grid-cols-1 sm:grid-cols-2"
            : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
        )}
      >
        {sortedRiders.map((rider) => {
          const key = rider.flagKey;
          const isCompulsory = isCompulsoryPlan9Rider(key, isPlanNine);
          const rawVal = String(riderFlags[key] ?? "").trim();
          const isOn =
            isCompulsory ||
            (Boolean(rawVal) &&
              rawVal.toUpperCase() !== "N" &&
              rawVal.toUpperCase() !== "NO" &&
              rawVal !== "0");
          const isAgeBlocked = key === "instaShield" && !isOn && isInstaShieldAgeRestricted;

          let cardSubtitle = rider.description || RIDER_SUBTITLE_MAP[key] || "";
          if (key === "addon35" || key === "addon25") {
            cardSubtitle = isOn
              ? "₹10,00,000 Air Ambulance Cover"
              : "Emergency air ambulance transport cover";
          } else if (
            key === "costOfPrescribedExternalMedicalAid1" ||
            key === "costOfPrescribedExternalMedicalAid"
          ) {
            cardSubtitle = formatExternalMedicalAidDisplay(
              sumInsured,
              riderFlags.costOfPrescribedExternalMedicalAid
            );
          }

          return (
            <div
              key={rider.uuid}
              role="button"
              tabIndex={isCompulsory ? -1 : 0}
              onClick={() => handleToggleRider(rider)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleToggleRider(rider);
                }
              }}
              className={cn(
                "rounded-xl border px-3 py-2.5 transition-all flex flex-col justify-center gap-2 select-none min-h-[54px]",
                isCompulsory
                  ? "bg-[#EAF3FA]/85 border-[#0277BD] shadow-2xs cursor-not-allowed dark:bg-sky-950/55 dark:border-sky-600"
                  : isAgeBlocked
                    ? "bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed dark:bg-slate-900/50 dark:border-slate-700"
                    : isOn
                      ? "bg-[#EAF3FA]/75 border-[#0277BD] shadow-2xs cursor-pointer dark:bg-sky-950/40 dark:border-sky-700"
                      : "bg-[var(--surface)] border-[var(--border)] hover:border-[#BFDBFE] cursor-pointer"
              )}
            >
              <div className="flex items-center justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      title={rider.name}
                      className="truncate text-xs font-bold text-[var(--text-primary)]"
                    >
                      {rider.name}
                    </span>
                    {isCompulsory && (
                      <span className="shrink-0 rounded bg-[#0277BD] px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white">
                        Included
                      </span>
                    )}
                  </div>
                  {cardSubtitle && (
                    <p
                      title={cardSubtitle}
                      className="truncate text-[10.5px] font-medium text-[var(--text-secondary)] mt-0.5"
                    >
                      {cardSubtitle}
                    </p>
                  )}
                </div>

                {/* Toggle Switch */}
                <div
                  aria-hidden="true"
                  className={cn(
                    "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
                    isOn
                      ? "bg-[#0277BD]"
                      : "bg-slate-300 dark:bg-slate-700",
                    isCompulsory && "opacity-90"
                  )}
                >
                  <span
                    className={cn(
                      "inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform",
                      isOn ? "translate-x-4.5" : "translate-x-0.5"
                    )}
                  />
                </div>
              </div>

              {/* Special Control for globalCover */}
              {key === "globalCover" && isOn && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                  className="pt-1"
                >
                  <AppSelect
                    size="sm"
                    options={BAJAJ_GLOBAL_COVER_PCT_OPTIONS}
                    value={
                      ["10", "20", "30", "40", "50"].includes(rawVal)
                        ? rawVal
                        : "10"
                    }
                    onChange={(val) =>
                      onChangeFlags({
                        ...riderFlags,
                        globalCover: val || "10",
                      })
                    }
                    searchable={false}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Special Sub-Menu for InstaShield (when Active) */}
      {isInstaShieldActive && (
        <div className="rounded-xl border border-[#0277BD]/30 bg-[#EAF3FA]/65 p-3.5 sm:p-4 space-y-3 dark:border-sky-800/60 dark:bg-sky-950/30">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#0277BD] dark:text-sky-300">
              <ShieldCheck className="h-4 w-4" />
              Insta Shield Medical Declaration
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {BAJAJ_INSTA_SHIELD_CONDITIONS.map((cond) => {
              const active = Boolean(medicalConditions[cond.key]);
              return (
                <button
                  key={cond.key}
                  type="button"
                  onClick={() => handleToggleCondition(cond.key)}
                  className={cn(
                    "flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer",
                    active
                      ? "border-[#0277BD] bg-white text-[#0277BD] shadow-2xs dark:border-sky-600 dark:bg-sky-950/60 dark:text-sky-200"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:border-[#BFDBFE]"
                  )}
                >
                  <span>{cond.label}</span>
                  <span
                    className={cn(
                      "h-4 w-4 rounded-full border flex items-center justify-center",
                      active
                        ? "border-[#0277BD] bg-[#0277BD] text-white"
                        : "border-slate-300 dark:border-slate-600"
                    )}
                  >
                    {active && <CheckCircle2 className="h-3 w-3" />}
                  </span>
                </button>
              );
            })}

            {/* 7th Card: None of the Above */}
            <button
              type="button"
              onClick={handleSelectNoneConditions}
              className={cn(
                "flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors cursor-pointer",
                medicalConditions.noneOfTheAbove
                  ? "border-emerald-500 bg-emerald-50 text-[#16845B] shadow-2xs dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "border-emerald-200 bg-[var(--surface)] text-emerald-700 hover:bg-emerald-50/50 dark:border-emerald-900/50 dark:text-emerald-400"
              )}
            >
              <span>None of the Above</span>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-[#16845B] dark:bg-emerald-900/50 dark:text-emerald-300">
                Clear Conditions
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Active Riders & Covers Summary Strip */}
      <div className="pt-3.5 border-t border-[var(--border-light)]">
        <ActiveRiderBadgesRow
          badges={activeBadges}
          title="Active Riders & Covers Summary"
        />
      </div>
    </div>
  );
}
