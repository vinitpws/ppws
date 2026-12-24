import { z } from "zod";
import type { AppSelectOption } from "@/components/ui/app-select";
import { formatZoneDisplay, getZoneCodeValue } from "@/utils/zone.utils";
import { REGEX_PATTERNS, isValidAlphaName } from "@/lib/regex";
import {
  ageFromDob,
  ageInDaysFromDob,
  computeBmi,
  computeDefaultPolicyDates,
  dobFromAge,
  formatDateDDMMYYYY,
  generateRandomDobFromAge,
  getNumericSumInsured,
  parseStrictDob,
  validateMemberRelationDuplicates,
} from "@/helpers/quotation.helper";
import {
  buildBajajPlanNineFamilyPayload,
  buildBajajPlanNineIndividualPayload,
  buildBajajPlanOneFamilyPayload,
  buildBajajPlanOneIndividualPayload,
  buildBajajPlanTwoFamilyPayload,
  buildBajajPlanTwoIndividualPayload,
  detectBajajPlanVariant,
  type BajajPayloadBuildOptions,
  type BajajPlanVariant,
} from "./payloads";
import type {
  BajajPreviewSessionState,
  BajajQuickFormValues,
  BajajQuickMemberForm,
  BajajRiderOption,
  ParsedBajajQuickQuote,
} from "@/types/quick-quotation";

export const BAJAJ_BUSINESS_TYPES: AppSelectOption[] = [
  { label: "New", value: "NEW BUSINESS" },
  { label: "Port", value: "PORTABILITY" },
];

export const BAJAJ_RELATION_OPTIONS: AppSelectOption[] = [
  { label: "Self", value: "SELF" },
  { label: "Spouse", value: "SPOUSE" },
  { label: "Son", value: "SON" },
  { label: "Daughter", value: "DAUGHTER" },
  { label: "Father", value: "FATHER" },
  { label: "Mother", value: "MOTHER" },
  { label: "Brother", value: "BROTHER" },
  { label: "Sister", value: "SISTER" },
  { label: "Father-in-Law", value: "FATHER_IN_LAW" },
  { label: "Mother-in-Law", value: "MOTHER_IN_LAW" },
  { label: "Grandson", value: "GRAND-SON" },
  { label: "Granddaughter", value: "GRAND-DAUGHTER" },
  { label: "Uncle", value: "UNCLE" },
  { label: "Aunt", value: "AUNT" },
];

export const RELATION_OPTIONS = BAJAJ_RELATION_OPTIONS;

export const BAJAJ_DURATION_OPTIONS: AppSelectOption[] = [
  { label: "1 Year", value: "1" },
  { label: "2 Years", value: "2" },
  { label: "3 Years", value: "3" },
  { label: "4 Years", value: "4" },
  { label: "5 Years", value: "5" },
];

export const BAJAJ_PAYMENT_FREQUENCIES: Array<{
  label: string;
  value: NonNullable<BajajQuickFormValues["payment_frequency"]>;
  badge?: string;
}> = [
  { label: "One-time", value: "FULL", badge: "Standard" },
  { label: "Yearly", value: "YEARLY" },
  { label: "Half-Yearly", value: "HALF_YEARLY" },
  { label: "Quarterly", value: "QUARTERLY" },
  { label: "Monthly", value: "MONTHLY" },
];

export const BAJAJ_PED_WAITING_OPTIONS: AppSelectOption[] = [
  { label: "12 Months", value: "12" },
  { label: "24 Months", value: "24" },
  { label: "36 Months", value: "36" },
  { label: "48 Months", value: "48" },
];

export const BAJAJ_PRE_HOSP_OPTIONS: AppSelectOption[] = [
  { label: "30 Days", value: "30" },
  { label: "60 Days", value: "60" },
  { label: "90 Days", value: "90" },
];

export const BAJAJ_POST_HOSP_OPTIONS: AppSelectOption[] = [
  { label: "60 Days", value: "60" },
  { label: "90 Days", value: "90" },
  { label: "120 Days", value: "120" },
  { label: "180 Days", value: "180" },
];

export const BAJAJ_SPECIFIC_DISEASE_OPTIONS: AppSelectOption[] = [
  { label: "12 Months", value: "12" },
  { label: "24 Months", value: "24" },
  { label: "36 Months", value: "36" },
];

export const BAJAJ_DEDUCTIBLE_OPTIONS: AppSelectOption[] = [
  { label: "Not Applicable", value: "0" },
  { label: "₹10,000", value: "10000" },
  { label: "₹25,000", value: "25000" },
  { label: "₹50,000", value: "50000" },
  { label: "₹1,00,000", value: "100000" },
  { label: "₹2,00,000", value: "200000" },
  { label: "₹3,00,000", value: "300000" },
];

export const BAJAJ_YES_NO_OPTIONS: AppSelectOption[] = [
  { label: "No", value: "No" },
  { label: "Yes", value: "Yes" },
];

export const BAJAJ_SUPER_CB_OPTIONS: AppSelectOption[] = [
  { label: "Not Applicable", value: "Not Applicable" },
  { label: "50% per year up to 100%", value: "50%" },
  { label: "100% per year up to 200%", value: "100%" },
  { label: "Up to 500%", value: "500%" },
];

export const BAJAJ_CB_OPTIONS: AppSelectOption[] = [
  { label: "Not Applicable", value: "Not Applicable" },
  { label: "20% per year up to 100%", value: "20%" },
  { label: "50% per year up to 100%", value: "50%" },
  { label: "100% per year up to 200%", value: "100%" },
];

export const BAJAJ_AIR_AMBULANCE_AMOUNTS: AppSelectOption[] = [
  { label: "₹1,00,000", value: "100000" },
  { label: "₹2,50,000", value: "250000" },
  { label: "₹5,00,000", value: "500000" },
  { label: "₹10,00,000", value: "1000000" },
];

export const BAJAJ_COPAY_OPTIONS: AppSelectOption[] = [
  { label: "0% Co-Pay", value: "0%" },
  { label: "10% Co-Pay", value: "10%" },
  { label: "20% Co-Pay", value: "20%" },
];

export const BAJAJ_MAX_MEMBERS = 6;
export const BAJAJ_MAX_CHILDREN = 4;
export const BAJAJ_CHILD_MIN_DAYS = 91;
export const BAJAJ_CHILD_MAX_AGE = 30;
export const BAJAJ_ADULT_MIN_AGE = 18;
export const BAJAJ_ADULT_MAX_AGE = 99;
export const BAJAJ_AGE_RESTRICTED_RIDER_MAX_AGE = 55;

export function normalizeBajajZone(zone?: string): string {
  const formatted = formatZoneDisplay(zone);
  return formatted || "Zone A (1)";
}

export {
  ageFromDob,
  ageInDaysFromDob,
  computeBmi,
  computeDefaultPolicyDates,
  dobFromAge,
  formatDateDDMMYYYY,
  generateRandomDobFromAge,
  getNumericSumInsured,
  parseStrictDob,
  validateMemberRelationDuplicates,
};

export function normalizeBajajRelation(relation?: string): string {
  const upper = String(relation ?? "").trim().toUpperCase();
  if (upper === "SPOU") return "SPOUSE";
  if (upper === "DAUG") return "DAUGHTER";
  if (upper === "FATH") return "FATHER";
  if (upper === "MOTH") return "MOTHER";
  return upper;
}

export function isBajajSpouseRelation(relation?: string): boolean {
  const upper = normalizeBajajRelation(relation);
  return upper === "SPOUSE" || upper === "WIFE" || upper === "HUSBAND";
}

export function isChildRelation(relation?: string): boolean {
  const norm = String(relation ?? "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z]/g, "");
  return (
    norm === "SON" ||
    norm === "DAUGHTER" ||
    norm === "DAUG" ||
    norm === "GRANDSON" ||
    norm === "GRANDDAUGHTER" ||
    norm === "CHILD"
  );
}

export const isBajajChildRelation = isChildRelation;

/**
 * Calculates age in completed years from a DOB string or day/month/year parts.
 */
export function calculateAgeFromDob(
  dobOrDay: string | number,
  monthArg?: string | number,
  yearArg?: string | number
): number | null {
  if (monthArg !== undefined && yearArg !== undefined) {
    const day = Number(dobOrDay);
    const month = Number(monthArg);
    const year = Number(yearArg);
    if (
      !Number.isInteger(day) ||
      !Number.isInteger(month) ||
      !Number.isInteger(year) ||
      day < 1 ||
      day > 31 ||
      month < 1 ||
      month > 12 ||
      year < 1900 ||
      year > new Date().getFullYear()
    ) {
      return null;
    }
    const testDate = new Date(year, month - 1, day);
    if (
      testDate.getFullYear() !== year ||
      testDate.getMonth() !== month - 1 ||
      testDate.getDate() !== day
    ) {
      return null;
    }
    const today = new Date();
    let age = today.getFullYear() - year;
    const mDiff = today.getMonth() - (month - 1);
    if (mDiff < 0 || (mDiff === 0 && today.getDate() < day)) {
      age--;
    }
    return age >= 0 ? age : null;
  }

  const raw = String(dobOrDay ?? "").trim();
  if (!raw) return null;
  const isoMatch = /^(\d{4})[-\/](\d{2})[-\/](\d{2})$/.exec(raw);
  const dmy = isoMatch
    ? `${isoMatch[3]}-${isoMatch[2]}-${isoMatch[1]}`
    : raw;
  const derived = ageFromDob(dmy);
  if (derived === "") return null;
  const n = Number(derived);
  return Number.isFinite(n) ? n : null;
}

export function isMemberAgeOver55(
  memberOrAge:
    | number
    | string
    | Pick<BajajQuickMemberForm, "age" | "dob" | "dob_day" | "dob_month" | "dob_year">
): boolean {
  if (typeof memberOrAge === "number" || typeof memberOrAge === "string") {
    const n = Number(memberOrAge);
    return Number.isFinite(n) && n > BAJAJ_AGE_RESTRICTED_RIDER_MAX_AGE;
  }
  const dobAge = memberOrAge.dob
    ? calculateAgeFromDob(memberOrAge.dob)
    : memberOrAge.dob_day && memberOrAge.dob_month && memberOrAge.dob_year
      ? calculateAgeFromDob(
          memberOrAge.dob_day,
          memberOrAge.dob_month,
          memberOrAge.dob_year
        )
      : null;
  const resolved =
    dobAge !== null ? dobAge : Number(memberOrAge.age ?? "");
  return (
    Number.isFinite(resolved) &&
    resolved > BAJAJ_AGE_RESTRICTED_RIDER_MAX_AGE
  );
}

export function getDerivedMaritalStatus(
  members: Array<{ relation?: string }> = []
): "M" | "S" {
  return members.some((m) => isBajajSpouseRelation(m.relation)) ? "M" : "S";
}

export function resolveSelfCoveredFlag(values: {
  selfcoveredflag?: "Y" | "N" | boolean;
  members?: Array<{ relation?: string }>;
}): boolean {
  if (values.selfcoveredflag !== undefined) {
    return (
      values.selfcoveredflag === true ||
      String(values.selfcoveredflag).trim().toUpperCase() === "Y"
    );
  }
  if (values.members && values.members.length > 0) {
    return values.members.some(
      (m) => normalizeBajajRelation(m.relation) === "SELF"
    );
  }
  return true;
}

export function isBajajParentRelation(relation?: string): boolean {
  const upper = normalizeBajajRelation(relation);
  return (
    upper === "FATHER" ||
    upper === "MOTHER" ||
    upper === "FATHER_IN_LAW" ||
    upper === "MOTHER_IN_LAW"
  );
}

export function getOrderedBajajMembers(
  members: BajajQuickMemberForm[] = []
): BajajQuickMemberForm[] {
  const selfIdx = members.findIndex(
    (m) => normalizeBajajRelation(m.relation) === "SELF"
  );
  if (selfIdx <= 0) return members;
  return [members[selfIdx], ...members.filter((_, i) => i !== selfIdx)];
}

export function getNextAllowedBajajRelation(
  members: BajajQuickMemberForm[] = []
): string {
  const used = new Set(members.map((m) => normalizeBajajRelation(m.relation)));
  const childCount = members.filter((m) => isBajajChildRelation(m.relation)).length;

  if (!used.has("SELF")) return "SELF";
  if (!used.has("SPOUSE")) return "SPOUSE";
  if (childCount < BAJAJ_MAX_CHILDREN) return "SON";
  if (!used.has("FATHER")) return "FATHER";
  if (!used.has("MOTHER")) return "MOTHER";
  return "SON";
}

export function getAllowedRelationOptionsForMember(
  memberIndex: number,
  members: BajajQuickMemberForm[]
): AppSelectOption[] {
  const otherMembers = members.filter((_, i) => i !== memberIndex);
  const usedUnique = new Set<string>(
    otherMembers
      .map((m) => normalizeBajajRelation(m.relation))
      .filter(
        (r) =>
          r === "SELF" ||
          r === "SPOUSE" ||
          r === "FATHER" ||
          r === "MOTHER" ||
          r === "FATHER_IN_LAW" ||
          r === "MOTHER_IN_LAW"
      )
  );
  const otherChildCount = otherMembers.filter((m) => {
    const r = normalizeBajajRelation(m.relation);
    return r === "SON" || r === "DAUGHTER";
  }).length;

  return BAJAJ_RELATION_OPTIONS.map((opt) => {
    const val = normalizeBajajRelation(opt.value);
    const isDirectChild = val === "SON" || val === "DAUGHTER";
    const disabled =
      usedUnique.has(val) ||
      (isDirectChild && otherChildCount >= BAJAJ_MAX_CHILDREN);
    return { ...opt, disabled };
  });
}

export function createEmptyBajajMember(
  index: number,
  sumInsured = "",
  existingMembers: BajajQuickMemberForm[] = []
): BajajQuickMemberForm {
  const relation =
    existingMembers.length > 0
      ? getNextAllowedBajajRelation(existingMembers)
      : index === 0
        ? "SELF"
        : index === 1
          ? "SPOUSE"
          : "SON";
  return {
    id: `bj_mem_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 6)}`,
    name: `MEMBER ${index + 1}`,
    age: "",
    dob: "",
    gender: inferBajajGender(relation),
    relation,
    sum_insured: sumInsured,
    height: "",
    weight: "",
    bmi: "",
  };
}

export function inferBajajGender(relation?: string): "M" | "F" {
  const upper = normalizeBajajRelation(relation);
  if (
    upper === "SPOUSE" ||
    upper === "DAUGHTER" ||
    upper === "MOTHER" ||
    upper === "SISTER" ||
    upper === "MOTHER_IN_LAW" ||
    upper === "GRAND-DAUGHTER" ||
    upper === "AUNT"
  ) {
    return "F";
  }
  return "M";
}

export function isLockedDefaultBajajRider(rider: BajajRiderOption): boolean {
  const n = (rider.name || "").toLowerCase();
  const k = rider.flagKey || "";
  return (
    k === "addon25" ||
    k === "consumablesPlus" ||
    k === "costOfPrescribedExternalMedicalAid1" ||
    k === "healthLimitless" ||
    k === "addon24" ||
    n.includes("air ambulance") ||
    n.includes("consumable") ||
    n.includes("external medical") ||
    n.includes("health limitless") ||
    n.includes("major illness")
  );
}

/**
 * Syncs addon23, addon24, and addon25 alongside dynamic rider flags when riders are toggled
 * or loaded from `/quotation/riders`.
 */
export function syncBajajAddonFlags(
  selectedRiderIds: string[],
  riders: BajajRiderOption[],
  existingFlags: Record<string, string> = {}
): {
  rider_flags: Record<string, string>;
  addon23: string;
  addon24: string;
  addon25: string;
} {
  const nextFlags: Record<string, string> = { ...existingFlags };

  riders.forEach((rider) => {
    const isSelected = selectedRiderIds.includes(rider.uuid);
    nextFlags[rider.flagKey] = isSelected ? rider.sum_insured || "Y" : "N";
  });

  return {
    rider_flags: nextFlags,
    addon23: nextFlags.addon23 || "N",
    addon24: nextFlags.addon24 || "N",
    addon25: nextFlags.addon25 || "N",
  };
}

export function extractBajajPremiums(pq: ParsedBajajQuickQuote) {
  return {
    basePremium: Number(pq?.basePremium) || 0,
    loadingAmount: Number(pq?.loadingAmount) || 0,
    discountAmount: Number(pq?.discountAmount) || 0,
    netPremium: Number(pq?.netPremium) || 0,
    taxAmount: Number(pq?.taxAmount) || 0,
    finalPremium: Number(pq?.finalPremium || pq?.totalPremium) || 0,
  };
}

export function createBajajQuickSchema(options?: {
  includeNames?: boolean;
  sumInsuredOptions?: AppSelectOption[];
  subProductName?: string;
  subProductRaw?: Record<string, any>;
}) {
  const includeNames = Boolean(options?.includeNames);
  const sumInsuredOptions = options?.sumInsuredOptions ?? [];
  const currentYear = new Date().getFullYear();
  const planVariant = detectBajajPlanVariant(
    options?.subProductName,
    options?.subProductRaw
  );
  const maxDuration =
    planVariant === "PLAN_1" || planVariant === "PLAN_2" ? 3 : 5;

  const memberSchema = z.object({
    id: z.string(),
    name: z.string().optional().default(""),
    member_name: z.string().optional(),
    age: z.union([z.string(), z.number()]).optional().default(""),
    dob: z.string().optional().default(""),
    dob_day: z.string().optional(),
    dob_month: z.string().optional(),
    dob_year: z.string().optional(),
    gender: z.enum(["M", "F"]).optional().default("M"),
    relation: z
      .string()
      .trim()
      .refine((v) => Boolean(v) && v !== "__", "Relation is required"),
    sum_insured: z.string().optional().default(""),
    is_head: z.boolean().optional(),
    riders: z.array(z.string()).optional(),
    instaShield: z.enum(["Y", "N"]).optional(),
    insta_shield_conditions: z.record(z.string(), z.any()).nullable().optional(),
    height: z.string().optional(),
    weight: z.string().optional(),
    bmi: z.string().optional(),
  });

  return z
    .object({
      company_uuid: z.string().optional().default(""),
      category_uuid: z
        .string()
        .trim()
        .min(1, "Product category is required"),
      business_type: z.enum(
        ["NEW BUSINESS", "PORTABILITY", "NEW", "PORT"],
        { message: "Business type is required" }
      ),
      family_type: z.enum(["FAMILY", "INDIVIDUAL"], {
        message: "Family type is required",
      }),
      product_uuid: z.string().trim().min(1, "Product is required"),
      sub_product_uuid: z
        .string()
        .trim()
        .min(1, "Sub product cover is required"),
      pincode: z.string().optional().default(""),
      pin_code: z.string().optional(),
      duration: z
        .union([z.string(), z.number()])
        .refine(
          (val) => Number(val) >= 1 && Number.isInteger(Number(val)),
          "Policy term is required"
        )
        .refine(
          (val) => Number(val) <= maxDuration,
          `Tenure cannot exceed ${maxDuration} years for this plan`
        ),
      policy_period: z.string().optional(),
      selfcoveredflag: z.union([z.enum(["Y", "N"]), z.boolean()]).optional(),
      sum_insured: z.string().optional().default(""),
      include_names: z.boolean().optional(),
      members: z
        .array(memberSchema)
        .min(1, "At least one member is required")
        .max(
          BAJAJ_MAX_MEMBERS,
          `Maximum ${BAJAJ_MAX_MEMBERS} members are allowed per quotation`
        ),
    })
    .superRefine((data, ctx) => {
      // 0. Pincode & Policy Period validation
      const rawPin = String(data.pincode || data.pin_code || "").trim();
      if (!rawPin) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["pincode"],
          message: "Pincode is required",
        });
      } else if (!/^\d+$/.test(rawPin)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["pincode"],
          message: "Pincode must contain only numbers",
        });
      } else if (rawPin.length !== 6) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["pincode"],
          message: "Pincode must be 6 digits",
        });
      } else if (!REGEX_PATTERNS.INDIAN_PINCODE.test(rawPin)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["pincode"],
          message: "Enter a valid 6-digit Indian pincode",
        });
      }

      if (data.policy_period !== undefined) {
        const expectedPeriod = String((Number(data.duration) || 1) * 1200);
        if (String(data.policy_period).trim() !== expectedPeriod) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["duration"],
            message: `Policy period must match duration (${expectedPeriod})`,
          });
        }
      }

      // 1. Self Covered & Floater vs Individual Sum Insured & Member Counts
      const isSelfCovered = resolveSelfCoveredFlag({
        selfcoveredflag: data.selfcoveredflag,
        members: data.members,
      });

      if (data.family_type === "FAMILY") {
        if (!data.sum_insured || data.sum_insured.trim() === "__") {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["sum_insured"],
            message: "Please select Sum Insured",
          });
        }
        if (isSelfCovered && data.members.length < 2) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members"],
            message: "At least 2 members are required for Floater family type",
          });
        } else if (!isSelfCovered && data.members.length < 3) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members"],
            message:
              "At least 3 members are required when Self Cover is not selected for Floater family type",
          });
        }
      }

      const hasSelfMember = data.members.some(
        (m) => normalizeBajajRelation(m.relation) === "SELF"
      );
      if (isSelfCovered && !hasSelfMember) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["members"],
          message:
            "At least one member must have Self relation when Self Cover is selected",
        });
      }

      // 2. Duplicate relation enforcement + adult/child count rules
      validateMemberRelationDuplicates(data.members, ctx);

      const childCount = data.members.filter((m) => {
        const r = normalizeBajajRelation(m.relation);
        return r === "SON" || r === "DAUGHTER";
      }).length;
      if (childCount > BAJAJ_MAX_CHILDREN) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["members"],
          message: `Maximum ${BAJAJ_MAX_CHILDREN} dependent children (Son/Daughter) are allowed`,
        });
      }

      const hasAdult = data.members.some((m) => {
        const r = normalizeBajajRelation(m.relation);
        return r === "SELF" || isBajajSpouseRelation(r);
      });
      if (data.family_type === "FAMILY" && isSelfCovered && !hasAdult) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["members"],
          message:
            "Family Floater requires at least Self or Spouse as an adult proposer",
        });
      }

      // Locate Self (or head) SI for Individual dependent cap check
      const selfIndex = data.members.findIndex(
        (m) => normalizeBajajRelation(m.relation) === "SELF"
      );
      const headMember =
        selfIndex >= 0
          ? data.members[selfIndex]
          : data.members.find((m) => m.is_head) || data.members[0];
      const selfSI = getNumericSumInsured(
        headMember?.sum_insured,
        sumInsuredOptions
      );

      const selfMember = selfIndex >= 0 ? data.members[selfIndex] : undefined;
      const spouseMember = data.members.find((m) =>
        isBajajSpouseRelation(m.relation)
      );
      const selfBirth = selfMember?.dob ? parseStrictDob(selfMember.dob) : null;
      const spouseBirth = spouseMember?.dob
        ? parseStrictDob(spouseMember.dob)
        : null;

      const ADULT_REQUIRED_RELATIONS = new Set([
        "SELF",
        "SPOUSE",
        "FATHER",
        "MOTHER",
        "FATHERINLAW",
        "MOTHERINLAW",
      ]);

      // 3. Per-member field & cross-field age/name/SI rules
      data.members.forEach((m, idx) => {
        const rel = normalizeBajajRelation(m.relation);
        const relNorm = rel.replace(/[^A-Z]/g, "");

        // Name check when includeNames is enabled
        if (includeNames) {
          const trimmedName = String(m.member_name ?? m.name ?? "").trim();
          if (trimmedName.length < 3) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "name"],
              message: "Name must be at least 3 characters",
            });
            if (m.member_name !== undefined) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["members", idx, "member_name"],
                message: "Name must be at least 3 characters",
              });
            }
          } else if (!isValidAlphaName(trimmedName)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "name"],
              message: "Numbers and special characters are not allowed",
            });
            if (m.member_name !== undefined) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["members", idx, "member_name"],
                message: "Numbers and special characters are not allowed",
              });
            }
          }
        }

        // Age & DOB check (accepts dob, dob_day+dob_month+dob_year, or numeric age 0..120)
        const dobTrimmed = (m.dob || "").trim();
        const hasSplitDob = Boolean(
          m.dob_day?.trim() || m.dob_month?.trim() || m.dob_year?.trim()
        );
        const rawAgeStr = String(m.age ?? "").trim();
        const hasRawAge = rawAgeStr !== "";

        let resolvedAge: number | null = null;
        let resolvedBirthDate: Date | null = null;

        if (dobTrimmed) {
          const dobMatch = REGEX_PATTERNS.DATE_DMY_FLEX.exec(dobTrimmed);
          if (!dobMatch) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "dob"],
              message: "Use DD-MM-YYYY format",
            });
          } else {
            const day = Number(dobMatch[1]);
            const month = Number(dobMatch[2]);
            const year = Number(dobMatch[3]);
            const outOfRange =
              day < 1 ||
              day > 31 ||
              month < 1 ||
              month > 12 ||
              year < 1900 ||
              year > currentYear;

            const birthDate = outOfRange ? null : parseStrictDob(dobTrimmed);
            if (!birthDate) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["members", idx, "dob"],
                message: "Invalid date",
              });
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["members", idx, "dob_day"],
                message: "Invalid date",
              });
            } else {
              resolvedBirthDate = birthDate;
              resolvedAge = calculateAgeFromDob(dobTrimmed);
            }
          }
        } else if (hasSplitDob) {
          const splitAge = calculateAgeFromDob(
            m.dob_day || "",
            m.dob_month || "",
            m.dob_year || ""
          );
          if (splitAge === null) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "dob_day"],
              message: "Invalid date",
            });
          } else {
            resolvedAge = splitAge;
          }
        } else if (hasRawAge) {
          const numericAge = Number(rawAgeStr);
          if (!Number.isFinite(numericAge) || numericAge < 0 || numericAge > 120) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "age"],
              message: "Please select a valid age",
            });
          } else {
            resolvedAge = numericAge;
          }
        } else {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "dob"],
            message: "Date of Birth is required",
          });
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "age"],
            message: "Age is required",
          });
        }

        if (resolvedAge !== null) {
          if (resolvedAge < 0 || resolvedAge > 120) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "age"],
              message: "Please select a valid age",
            });
          } else if (isChildRelation(rel)) {
            const ageDays = dobTrimmed ? ageInDaysFromDob(dobTrimmed) : null;
            if (ageDays !== null && ageDays < BAJAJ_CHILD_MIN_DAYS) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["members", idx, "dob"],
                message: "Son/Daughter must be at least 3 months (91 days) old",
              });
            } else if (resolvedAge > BAJAJ_CHILD_MAX_AGE) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["members", idx, "age"],
                message: "Child age must be less than 30",
              });
              if (dobTrimmed) {
                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  path: ["members", idx, "dob"],
                  message: "Child age must be less than 30",
                });
              }
            } else if (
              resolvedBirthDate &&
              ((selfBirth && resolvedBirthDate <= selfBirth) ||
                (spouseBirth && resolvedBirthDate <= spouseBirth))
            ) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["members", idx, "dob"],
                message: "Child must be younger than Self/Spouse",
              });
            }
          } else if (ADULT_REQUIRED_RELATIONS.has(relNorm)) {
            if (resolvedAge < BAJAJ_ADULT_MIN_AGE) {
              const msg = isBajajParentRelation(rel)
                ? "Parent age must be between 18 and 99 years"
                : "Adult member must be at least 18 years old";
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["members", idx, "age"],
                message: msg,
              });
              if (dobTrimmed) {
                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  path: ["members", idx, "dob"],
                  message: msg,
                });
              }
            } else if (
              isBajajParentRelation(rel) &&
              resolvedBirthDate &&
              selfBirth &&
              resolvedBirthDate >= selfBirth
            ) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["members", idx, "dob"],
                message: "Father/Mother must be older than Self",
              });
            }
          }
        }

        // Individual Sum Insured rules (required + Dependent SI <= Self SI)
        if (data.family_type === "INDIVIDUAL") {
          const depSI = getNumericSumInsured(m.sum_insured, sumInsuredOptions);
          if (!m.sum_insured || m.sum_insured.trim() === "__" || depSI <= 0) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "sum_insured"],
              message: "Please select Sum Insured",
            });
          } else if (
            selfSI > 0 &&
            rel !== "SELF" &&
            idx !== selfIndex &&
            depSI > selfSI
          ) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "sum_insured"],
              message: "Dependent SI cannot be more than Self",
            });
          }
        }
      });
    });
}

export function BajajQuickValidation(
  values: BajajQuickFormValues,
  options?: {
    includeNames?: boolean;
    sumInsuredOptions?: AppSelectOption[];
    subProductName?: string;
    subProductRaw?: Record<string, any>;
  }
): Record<string, string> {
  const schema = createBajajQuickSchema(options);
  const parsed = schema.safeParse(values);
  const errors: Record<string, string> = {};

  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const pathKey = issue.path.join(".") || "form";
      if (!errors[pathKey]) {
        errors[pathKey] = issue.message;
      }
    }
  }

  return errors;
}

export function buildBajajEditFormData(
  session: BajajPreviewSessionState
): BajajQuickFormValues {
  const fd = session.formData;
  return {
    ...fd,
    business_type:
      fd.business_type === "PORTABILITY" ? "PORTABILITY" : "NEW BUSINESS",
    payment_frequency: fd.payment_frequency || "FULL",
    zone: getZoneCodeValue(fd.zone) || fd.zone,
    members: (fd.members || []).map((m, idx) => {
      const normalizedRel = normalizeBajajRelation(m.relation);
      const resolvedDob = (
        m.dob ||
        generateRandomDobFromAge(m.age) ||
        dobFromAge(m.age)
      ).replace(/\//g, "-");
      return {
        ...m,
        id: m.id || `bj_edit_${idx}_${Date.now()}`,
        relation: normalizedRel,
        dob: resolvedDob,
        age: m.age || ageFromDob(resolvedDob),
        gender: m.gender || inferBajajGender(normalizedRel),
      };
    }),
  };
}

export {
  buildBajajPlanNineFamilyPayload,
  buildBajajPlanNineIndividualPayload,
  buildBajajPlanOneFamilyPayload,
  buildBajajPlanOneIndividualPayload,
  buildBajajPlanTwoFamilyPayload,
  buildBajajPlanTwoIndividualPayload,
};

type BajajPayloadBuilderFn = (
  values: BajajQuickFormValues,
  previousPayload?: Record<string, any> | null,
  options?: BajajPayloadBuildOptions
) => Record<string, any>;

const BAJAJ_PAYLOAD_BUILDERS: Record<
  BajajPlanVariant,
  { FAMILY: BajajPayloadBuilderFn; INDIVIDUAL: BajajPayloadBuilderFn }
> = {
  PLAN_1: {
    FAMILY: buildBajajPlanOneFamilyPayload,
    INDIVIDUAL: buildBajajPlanOneIndividualPayload,
  },
  PLAN_2: {
    FAMILY: buildBajajPlanTwoFamilyPayload,
    INDIVIDUAL: buildBajajPlanTwoIndividualPayload,
  },
  PLAN_9: {
    FAMILY: buildBajajPlanNineFamilyPayload,
    INDIVIDUAL: buildBajajPlanNineIndividualPayload,
  },
};

export function buildQuickQuotationPayload(
  values: BajajQuickFormValues,
  previousPayload?: Record<string, any> | null,
  options?: BajajPayloadBuildOptions
): Record<string, any> {
  const variant = detectBajajPlanVariant(
    options?.subProductName,
    options?.subProductRaw
  );
  const builder =
    values.family_type === "INDIVIDUAL"
      ? BAJAJ_PAYLOAD_BUILDERS[variant].INDIVIDUAL
      : BAJAJ_PAYLOAD_BUILDERS[variant].FAMILY;

  return builder(values, previousPayload, options);
}
