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

export function isBajajChildRelation(relation?: string): boolean {
  const upper = normalizeBajajRelation(relation);
  return (
    upper === "SON" ||
    upper === "DAUGHTER" ||
    upper === "GRAND-SON" ||
    upper === "GRAND-DAUGHTER"
  );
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
}) {
  const includeNames = Boolean(options?.includeNames);
  const sumInsuredOptions = options?.sumInsuredOptions ?? [];
  const currentYear = new Date().getFullYear();

  const memberSchema = z.object({
    id: z.string(),
    name: z.string().optional().default(""),
    age: z.string().optional().default(""),
    dob: z.string().optional().default(""),
    gender: z.enum(["M", "F"]),
    relation: z
      .string()
      .trim()
      .refine((v) => Boolean(v) && v !== "__", "Relation is required"),
    sum_insured: z.string().optional().default(""),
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
        .min(1, "Category is required"),
      business_type: z.enum(["NEW BUSINESS", "PORTABILITY"], {
        message: "Business type is required",
      }),
      family_type: z.enum(["FAMILY", "INDIVIDUAL"], {
        message: "Family type is required",
      }),
      product_uuid: z.string().trim().min(1, "Product is required"),
      sub_product_uuid: z.string().trim().min(1, "Sub product is required"),
      pincode: z
        .string()
        .trim()
        .regex(REGEX_PATTERNS.PINCODE, "Enter a valid 6-digit pincode"),
      duration: z
        .string()
        .trim()
        .refine(
          (val) => Number(val) >= 1,
          "Policy term is required"
        ),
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
      // 1. Floater vs Individual Sum Insured & Member Counts
      if (data.family_type === "FAMILY") {
        if (!data.sum_insured || data.sum_insured.trim() === "__") {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["sum_insured"],
            message: "Sum insured is required",
          });
        }
        if (data.members.length < 2) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members"],
            message: "At least 2 members are required for Floater family type",
          });
        }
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
      if (data.family_type === "FAMILY" && !hasAdult) {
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
        selfIndex >= 0 ? data.members[selfIndex] : data.members[0];
      const selfSI = getNumericSumInsured(
        headMember?.sum_insured,
        sumInsuredOptions
      );

      const selfMember = selfIndex >= 0 ? data.members[selfIndex] : undefined;
      const spouseMember = data.members.find((m) =>
        isBajajSpouseRelation(m.relation)
      );
      const selfBirth = selfMember ? parseStrictDob(selfMember.dob) : null;
      const spouseBirth = spouseMember ? parseStrictDob(spouseMember.dob) : null;

      // 3. Per-member field & cross-field age/name/SI rules
      data.members.forEach((m, idx) => {
        const rel = normalizeBajajRelation(m.relation);

        // Name check when includeNames is enabled
        if (includeNames) {
          const trimmedName = (m.name || "").trim();
          if (trimmedName.length < 3) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "name"],
              message: "Member name must be at least 3 characters",
            });
          } else if (!isValidAlphaName(trimmedName)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "name"],
              message: "Member name must contain letters and spaces only",
            });
          }
        }

        // Strict DOB range & calendar validity check
        const dobTrimmed = (m.dob || "").trim();
        const dobMatch = REGEX_PATTERNS.DATE_DMY_FLEX.exec(dobTrimmed);

        if (!dobTrimmed) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "dob"],
            message: "Date of Birth is required",
          });
        } else if (!dobMatch) {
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
              message: "Enter a valid past Date of Birth (DD/MM/YYYY)",
            });
          } else {
            const derivedAge = Number(ageFromDob(dobTrimmed));
            const ageDays = ageInDaysFromDob(dobTrimmed);

            if (isBajajChildRelation(rel)) {
              if (ageDays === null || ageDays < BAJAJ_CHILD_MIN_DAYS) {
                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  path: ["members", idx, "dob"],
                  message: "Son/Daughter must be at least 3 months (91 days) old",
                });
              } else if (isNaN(derivedAge) || derivedAge > BAJAJ_CHILD_MAX_AGE) {
                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  path: ["members", idx, "dob"],
                  message: `Son/Daughter age must not exceed ${BAJAJ_CHILD_MAX_AGE} years`,
                });
              } else if (
                (selfBirth && birthDate <= selfBirth) ||
                (spouseBirth && birthDate <= spouseBirth)
              ) {
                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  path: ["members", idx, "dob"],
                  message: "Child must be younger than Self/Spouse",
                });
              }
            } else if (isBajajParentRelation(rel)) {
              if (
                isNaN(derivedAge) ||
                derivedAge < BAJAJ_ADULT_MIN_AGE ||
                derivedAge > BAJAJ_ADULT_MAX_AGE
              ) {
                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  path: ["members", idx, "dob"],
                  message: "Parent age must be between 18 and 99 years",
                });
              } else if (selfBirth && birthDate >= selfBirth) {
                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  path: ["members", idx, "dob"],
                  message: "Father/Mother must be older than Self",
                });
              }
            } else if (
              isNaN(derivedAge) ||
              derivedAge < BAJAJ_ADULT_MIN_AGE ||
              derivedAge > BAJAJ_ADULT_MAX_AGE
            ) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["members", idx, "dob"],
                message: "Self/Spouse age must be between 18 and 99 years",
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
              message: "Member sum insured is required",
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
      return {
        ...m,
        id: m.id || `bj_edit_${idx}_${Date.now()}`,
        relation: normalizedRel,
        dob: (m.dob || dobFromAge(m.age)).replace(/\//g, "-"),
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
