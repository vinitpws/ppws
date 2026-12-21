import { calculateExternalMedicalAidAmount } from "@/utils/external-medical-aid";
import type { BajajDateParts, BajajStep4MemberValues } from "@/types/bajaj-proposal";

export const BAJAJ_PLAN9_COMPULSORY_RIDERS = [
  "addon35",
  "addon25",
  "costOfPrescribedExternalMedicalAid1",
  "costOfPrescribedExternalMedicalAid",
  "consumablesPlus",
  "healthLimitless",
  "addon24",
] as const;

export const BAJAJ_PLAN9_COMPULSORY_SET = new Set<string>(
  BAJAJ_PLAN9_COMPULSORY_RIDERS
);

export const BAJAJ_GLOBAL_COVER_PCT_OPTIONS = [
  { label: "10% SI", value: "10" },
  { label: "20% SI", value: "20" },
  { label: "30% SI", value: "30" },
  { label: "40% SI", value: "40" },
  { label: "50% SI", value: "50" },
];

export const BAJAJ_INSTA_SHIELD_CONDITIONS = [
  { key: "asthma", label: "Asthma" },
  { key: "diabetes", label: "Diabetes" },
  { key: "hypertension", label: "Hypertension" },
  { key: "cholesterol", label: "Cholesterol" },
  { key: "obesity", label: "Obesity" },
  { key: "hypothyroidism", label: "Hypothyroidism" },
] as const;

export function isCompulsoryPlan9Rider(
  flagKey: string,
  isPlanNine: boolean
): boolean {
  if (!isPlanNine) return false;
  return BAJAJ_PLAN9_COMPULSORY_SET.has(flagKey);
}

/**
 * Checks whether member age is eligible for InstaShield (3 months to 55 years).
 * Returns true when age is OVER 55 or ineligible (e.g. > 55 or < 3 months).
 */
export function isMemberAgeOver55(member: {
  dob?: BajajDateParts;
}): boolean {
  const dob = member.dob;
  if (!dob?.day || !dob?.month || !dob?.year) return false;
  const d = Number(dob.day);
  const m = Number(dob.month);
  const y = Number(dob.year);
  if (!d || !m || !y) return false;

  const birth = new Date(y, m - 1, d);
  const today = new Date();
  let age = today.getFullYear() - y;
  const mDiff = today.getMonth() + 1 - m;
  if (mDiff < 0 || (mDiff === 0 && today.getDate() < d)) age--;

  if (age > 55) return true;
  // Check < 91 days (~3 months)
  const diffDays = Math.floor(
    (today.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24)
  );
  return diffDays >= 0 && diffDays < 91;
}

export function applyPlan9CompulsoryRidersToFlags(
  flags: Record<string, string>,
  isPlanNine: boolean,
  sumInsured?: string
): Record<string, string> {
  if (!isPlanNine) return flags;
  const aidAmount = calculateExternalMedicalAidAmount(sumInsured);
  return {
    ...flags,
    addon35: "1000000",
    addon25: "Y",
    costOfPrescribedExternalMedicalAid1: "Y",
    costOfPrescribedExternalMedicalAid: aidAmount,
    consumablesPlus: "Y",
    healthLimitless: "Y",
    addon24: "Y",
  };
}

export function applyPlan9CompulsoryRidersToMember(
  member: BajajStep4MemberValues,
  isPlanNine: boolean,
  floaterSi?: string
): BajajStep4MemberValues {
  if (!isPlanNine || member.is_proposer_only) return member;
  const effectiveSi = floaterSi || member.sum_insured;
  return {
    ...member,
    rider_flags: applyPlan9CompulsoryRidersToFlags(
      member.rider_flags || {},
      true,
      effectiveSi
    ),
  };
}

export interface ActiveRiderBadge {
  key: string;
  label: string;
  value?: string;
}

const IGNORED_RIDER_KEYS = new Set<string>([
  "asthma",
  "diabetes",
  "hypertension",
  "cholesterol",
  "obesity",
  "hypothyroidism",
  "noneOfTheAbove",
  "consumable",
  "voluntary_aggregate_deductible",
  "voluntary_co_pay",
  "super_cumulative_bonus_options",
  "cumulative_bonus_options",
  "procedure_wise_sub_limit",
  "double_sum_insured_benefit",
  "costOfPrescribedExternalMedicalAid1",
  "addon25",
  "addon135",
]);

const RIDER_LABEL_MAP: Record<string, string> = {
  addon35: "Air Ambulance Cover",
  costOfPrescribedExternalMedicalAid: "External Medical Aid",
  consumablesPlus: "Consumables Plus",
  healthLimitless: "Health Limitless",
  addon24: "Major Illness & Accident Multiplier",
  addon23: "Critical Illness & Hospital Cash",
  globalCover: "Global Cover",
  instaShield: "Insta Shield",
  ageShield: "Age Shield",
  internationalCover: "International Cover",
  stepUpBenefit: "Step Up Benefit",
  nRInsure: "NRInsure",
  smartTenure: "Smart Tenure",
};

function formatBadgeValue(key: string, val: unknown): string | undefined {
  const s = String(val ?? "").trim();
  if (!s || s === "Y" || s === "YES" || s === "N" || s === "NO" || s === "0") {
    return undefined;
  }
  if (key === "globalCover" && /^\d+$/.test(s)) {
    return `${s}% SI`;
  }
  const num = Number(s.replace(/[₹,\s]/g, ""));
  if (Number.isFinite(num) && num > 0) {
    return `₹${num.toLocaleString("en-IN")}`;
  }
  return s;
}

export function extractActiveRiders(
  combinedMember: any,
  origCustomerMember?: any,
  ridersCatalog: Array<{ name: string; flagKey: string }> = [],
  subPlanOrPlan = ""
): ActiveRiderBadge[] {
  const isPlan9 = /\bplan\s*9\b|\bmhcp\s*9\b/i.test(subPlanOrPlan);

  const sources = [
    origCustomerMember?.bajaj_json_members?.riders,
    origCustomerMember?.bajaj_json?.riders,
    origCustomerMember?.riders,
    combinedMember?.bajaj_json_members?.riders,
    combinedMember?.bajaj_json?.riders,
    combinedMember?.riders,
    combinedMember?.rider_flags,
    combinedMember?.raw_riders,
  ];

  const merged: Record<string, any> = {};
  for (const src of sources) {
    if (src && typeof src === "object" && !Array.isArray(src)) {
      Object.assign(merged, src);
    }
  }

  // Also check member root fields if matching known rider keys
  for (const k of Object.keys(RIDER_LABEL_MAP)) {
    if (combinedMember?.[k] !== undefined && merged[k] === undefined) {
      merged[k] = combinedMember[k];
    }
  }

  // Handle Plan 9 compulsory aid value from costOfPrescribedExternalMedicalAid1 + amount
  if (
    String(merged.costOfPrescribedExternalMedicalAid1 || "").toUpperCase() ===
      "Y" &&
    !merged.costOfPrescribedExternalMedicalAid
  ) {
    merged.costOfPrescribedExternalMedicalAid =
      combinedMember?.sum_insured
        ? calculateExternalMedicalAidAmount(combinedMember.sum_insured)
        : "Included";
  }

  // Handle Air Ambulance alias addon25 <-> addon35
  if (
    String(merged.addon25 || "").toUpperCase() === "Y" &&
    !merged.addon35
  ) {
    merged.addon35 = "1000000";
  }

  const catalogLabelMap: Record<string, string> = {};
  for (const c of ridersCatalog) {
    if (c.flagKey && c.name) catalogLabelMap[c.flagKey] = c.name;
  }

  const badges: ActiveRiderBadge[] = [];
  const seenKeys = new Set<string>();

  for (const [key, rawVal] of Object.entries(merged)) {
    if (IGNORED_RIDER_KEYS.has(key)) continue;
    if (isPlan9 && key === "addon23") continue;

    const strVal = String(rawVal ?? "").trim();
    const upper = strVal.toUpperCase();
    const isActive =
      Boolean(strVal) &&
      upper !== "N" &&
      upper !== "NO" &&
      upper !== "FALSE" &&
      strVal !== "0" &&
      upper !== "NA";

    if (!isActive || seenKeys.has(key)) continue;
    seenKeys.add(key);

    const label = RIDER_LABEL_MAP[key] || catalogLabelMap[key] || key;
    const value = formatBadgeValue(key, strVal);
    badges.push({ key, label, value });
  }

  return badges.sort((a, b) => a.label.localeCompare(b.label));
}
