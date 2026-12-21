import { z } from "zod";
import type { AppSelectOption } from "@/components/ui/app-select";
import {
  ageFromDob,
  ageInDaysFromDob,
  getNumericSumInsured,
  parseStrictDob,
  toNumericValue,
} from "@/helpers/quotation.helper";
import { isExternalMedicalAidRider } from "@/utils/external-medical-aid";
import {
  REGEX_PATTERNS,
  isValidAlphaName,
  isValidDecimalNumber,
  isValidEmail,
  isValidIndianMobile,
  sanitizeDigits,
} from "@/lib/regex";
import {
  BAJAJ_FULL_LIMITS,
  DEFAULT_FORCED_RIDERS,
  RELATION_OPTIONS,
} from "@/components/quotation/full/bajaj/bajaj-full.constants";
import { normalizeBajajFullRelation } from "@/components/quotation/full/bajaj/bajaj-full.initial";
import type {
  BajajFullFormValues,
  BajajFullMemberForm,
  BajajFullParsedQuote,
} from "@/types/full-quotation";
import type { BajajRiderOption } from "@/types/quick-quotation";

const MULTI_ALLOWED_RELATIONS = new Set([
  "SON",
  "DAUGHTER",
  "BROTHER",
  "SISTER",
]);

const RELATION_LABEL_MAP: Record<string, string> = {
  PROPOSER: "Proposer",
  SELF: "Self",
  SPOUSE: "Spouse",
  SON: "Son",
  DAUGHTER: "Daughter",
  FATHER: "Father",
  MOTHER: "Mother",
  BROTHER: "Brother",
  SISTER: "Sister",
  FATHER_IN_LAW: "Father-in-Law",
  MOTHER_IN_LAW: "Mother-in-Law",
  "GRAND-SON": "Grandson",
  "GRAND-DAUGHTER": "Granddaughter",
  UNCLE: "Uncle",
  AUNT: "Aunt",
};

export function isBajajSpouseRelation(relation?: string): boolean {
  const upper = normalizeBajajFullRelation(relation);
  return upper === "SPOUSE" || upper === "WIFE" || upper === "HUSBAND";
}

export function isBajajChildRelation(relation?: string): boolean {
  const upper = normalizeBajajFullRelation(relation);
  return (
    upper === "SON" ||
    upper === "DAUGHTER" ||
    upper === "GRAND-SON" ||
    upper === "GRAND-DAUGHTER" ||
    upper === "CHILD"
  );
}

export function isBajajParentRelation(relation?: string): boolean {
  const upper = normalizeBajajFullRelation(relation);
  return (
    upper === "FATHER" ||
    upper === "MOTHER" ||
    upper === "FATHER_IN_LAW" ||
    upper === "MOTHER_IN_LAW"
  );
}

export function isLockedDefaultBajajFullRider(
  rider: BajajRiderOption,
  isPlanNine = true
): boolean {
  if (isExternalMedicalAidRider(rider)) {
    return isPlanNine;
  }
  const n = (rider.name || "").toLowerCase();
  const k = rider.flagKey || "";
  if (
    DEFAULT_FORCED_RIDERS.includes(k as (typeof DEFAULT_FORCED_RIDERS)[number])
  ) {
    return true;
  }
  return (
    n.includes("air ambulance") ||
    n.includes("consumable") ||
    n.includes("health limitless") ||
    n.includes("major illness")
  );
}

export function syncBajajFullAddonFlags(
  selectedRiderIds: string[],
  riders: BajajRiderOption[],
  existingFlags: Record<string, string> = {}
): Record<string, string> {
  const nextFlags: Record<string, string> = { ...existingFlags };
  riders.forEach((rider) => {
    const isSelected = selectedRiderIds.includes(rider.uuid);
    nextFlags[rider.flagKey] = isSelected ? rider.sum_insured || "Y" : "N";
  });
  return nextFlags;
}

export function getNextAllowedBajajFullRelation(
  members: BajajFullMemberForm[] = [],
  selfCovered = true
): string {
  const used = new Set(
    members.map((m) => normalizeBajajFullRelation(m.relation))
  );
  const childCount = members.filter((m) =>
    isBajajChildRelation(m.relation)
  ).length;

  if (selfCovered && !used.has("SELF")) return "SELF";
  if (!selfCovered && !used.has("PROPOSER")) return "PROPOSER";
  if (!used.has("SPOUSE")) return "SPOUSE";
  if (childCount < BAJAJ_FULL_LIMITS.MAX_CHILDREN) return "SON";
  if (!used.has("FATHER")) return "FATHER";
  if (!used.has("MOTHER")) return "MOTHER";
  return "BROTHER";
}

export function getAllowedRelationOptionsForBajajFullMember(
  memberIndex: number,
  members: BajajFullMemberForm[],
  selfCovered: boolean
): AppSelectOption[] {
  const otherMembers = members.filter((_, i) => i !== memberIndex);
  const usedUnique = new Set<string>(
    otherMembers
      .map((m) => normalizeBajajFullRelation(m.relation))
      .filter((r) => r && !MULTI_ALLOWED_RELATIONS.has(r))
  );
  const otherDirectChildCount = otherMembers.filter((m) => {
    const r = normalizeBajajFullRelation(m.relation);
    return r === "SON" || r === "DAUGHTER";
  }).length;

  const baseOptions: AppSelectOption[] = selfCovered
    ? RELATION_OPTIONS
    : [{ label: "Proposer (Not Insured)", value: "PROPOSER" }, ...RELATION_OPTIONS];

  return baseOptions
    .filter((opt) => (selfCovered ? opt.value !== "PROPOSER" : true))
    .map((opt) => {
      const val = normalizeBajajFullRelation(opt.value);
      const isDirectChild = val === "SON" || val === "DAUGHTER";
      const disabled =
        usedUnique.has(val) ||
        (isDirectChild &&
          otherDirectChildCount >= BAJAJ_FULL_LIMITS.MAX_CHILDREN);
      return { ...opt, disabled };
    });
}

export function extractBajajFullPremiums(pq?: BajajFullParsedQuote | null) {
  return {
    basePremium: Number(pq?.basePremium) || 0,
    loadingAmount: Number(pq?.loadingAmount) || 0,
    discountAmount: Number(pq?.discountAmount) || 0,
    netPremium: Number(pq?.netPremium) || 0,
    taxAmount: Number(pq?.taxAmount) || 0,
    finalPremium: Number(pq?.finalPremium || pq?.totalPremium) || 0,
  };
}

export function BajajFormValidation(
  values: BajajFullFormValues,
  options?: {
    sumInsuredOptions?: AppSelectOption[];
  }
): Record<string, string> {
  const sumInsuredOptions = options?.sumInsuredOptions ?? [];

  const memberSchema = z.object({
    id: z.number(),
    first_name: z.string(),
    middle_name: z.string().optional().default(""),
    last_name: z.string(),
    dob: z.string(),
    age: z.string().optional().default(""),
    gender: z.string(),
    marital_status: z.string().optional().default(""),
    relation: z.string().trim().min(1, "Relation is required"),
    occupation_code: z.string().optional().default(""),
    monthly_income: z.string().optional().default(""),
    height: z.string().optional().default(""),
    weight: z.string().optional().default(""),
    is_head: z.boolean(),
    is_proposer: z.boolean(),
    mobile: z.string().optional().default(""),
    alternate_mobile: z.string().optional().default(""),
    email: z.string().optional().default(""),
    is_smoking: z.boolean(),
    is_tobacco: z.boolean(),
    sum_insured: z.string().optional().default(""),
  });

  const schema = z
    .object({
      company_uuid: z.string().optional().default(""),
      category_uuid: z
        .string()
        .trim()
        .min(1, "Product category is required"),
      business_type: z.enum(["NEW", "PORT"], {
        message: "Business type is required",
      }),
      family_type: z.enum(["FAMILY", "INDIVIDUAL"], {
        message: "Family type is required",
      }),
      product_uuid: z.string().trim().min(1, "Product is required"),
      sub_product_uuid: z.string().trim().min(1, "Sub product is required"),
      plan: z.string().trim().min(1, "Plan is required"),
      sub_plan: z.string().trim().min(1, "Sub plan is required"),
      pin_code: z
        .string()
        .trim()
        .regex(REGEX_PATTERNS.PINCODE, "Enter a valid 6-digit pincode"),
      city: z.string().trim().min(1, "City is required from pincode lookup"),
      state: z.string().trim().min(1, "State is required from pincode lookup"),
      zone: z.string().trim().min(1, "Zone is required from pincode lookup"),
      duration: z
        .string()
        .trim()
        .refine((v) => Number(v) >= 1, "Policy duration is required"),
      sum_insured: z.string().optional().default(""),
      selfcoveredflag: z.boolean(),
      members: z
        .array(memberSchema)
        .min(1, "At least one member is required")
        .max(
          BAJAJ_FULL_LIMITS.MAX_MEMBERS,
          `Maximum ${BAJAJ_FULL_LIMITS.MAX_MEMBERS} members are allowed per quotation`
        ),
    })
    .superRefine((data, ctx) => {
      // 1. Floater Sum Insured & minimum member count (2 if Self Covered, 3 if Proposer-only)
      if (data.family_type === "FAMILY") {
        const outerSi = getNumericSumInsured(
          data.sum_insured,
          sumInsuredOptions
        );
        if (!data.sum_insured.trim() || outerSi <= 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["sum_insured"],
            message: "Family Sum Insured is required",
          });
        }

        const minMembersRequired = data.selfcoveredflag ? 2 : 3;
        if (data.members.length < minMembersRequired) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members"],
            message: data.selfcoveredflag
              ? "Floater plan requires at least 2 members when Self is covered"
              : "Floater plan requires at least 3 members (Proposer + 2 insured members) when Self is not covered",
          });
        }
      }

      // 2. Self Covered vs Proposer rules
      if (data.selfcoveredflag) {
        const hasSelf = data.members.some(
          (m) => normalizeBajajFullRelation(m.relation) === "SELF"
        );
        if (!hasSelf) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members"],
            message: "At least one SELF member is required when Self Covered is enabled",
          });
        }
        data.members.forEach((m, idx) => {
          if (normalizeBajajFullRelation(m.relation) === "PROPOSER") {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "relation"],
              message: "PROPOSER relation is only allowed when Self Covered is turned off",
            });
          }
        });
      } else {
        const hasProposerOrHead = data.members.some(
          (m) =>
            normalizeBajajFullRelation(m.relation) === "PROPOSER" ||
            m.is_proposer ||
            m.is_head
        );
        if (!hasProposerOrHead) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members"],
            message: "Mark a Proposer or Head of Family when Self is not covered",
          });
        }
      }

      // 3. Head of family check
      const headCount = data.members.filter((m) => m.is_head).length;
      if (headCount === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["members"],
          message: "At least one member must be marked as Head of Family",
        });
      }

      // 4. Relation uniqueness: only BROTHER, SISTER, DAUGHTER, SON can repeat
      const seenRelations = new Map<string, number>();
      data.members.forEach((m, idx) => {
        const rel = normalizeBajajFullRelation(m.relation);
        if (!rel) return;
        if (!MULTI_ALLOWED_RELATIONS.has(rel)) {
          if (seenRelations.has(rel)) {
            const readable = RELATION_LABEL_MAP[rel] || rel;
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "relation"],
              message: `Only one ${readable} can be added`,
            });
          } else {
            seenRelations.set(rel, idx);
          }
        }
      });

      const directChildCount = data.members.filter((m) => {
        const rel = normalizeBajajFullRelation(m.relation);
        return rel === "SON" || rel === "DAUGHTER";
      }).length;
      if (directChildCount > BAJAJ_FULL_LIMITS.MAX_CHILDREN) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["members"],
          message: `Maximum ${BAJAJ_FULL_LIMITS.MAX_CHILDREN} dependent children (Son/Daughter) are allowed`,
        });
      }

      // Locate Self (or head) for dependent age & Individual SI checks
      const selfIdx = data.members.findIndex(
        (m) => normalizeBajajFullRelation(m.relation) === "SELF"
      );
      const selfMember = selfIdx >= 0 ? data.members[selfIdx] : undefined;
      const spouseMember = data.members.find((m) =>
        isBajajSpouseRelation(m.relation)
      );
      const selfBirth = selfMember ? parseStrictDob(selfMember.dob) : null;
      const spouseBirth = spouseMember
        ? parseStrictDob(spouseMember.dob)
        : null;

      const primarySiMember =
        selfMember || data.members.find((m) => m.is_head) || data.members[0];
      const selfSI = getNumericSumInsured(
        primarySiMember?.sum_insured,
        sumInsuredOptions
      );

      // 5. Per-member field validations
      data.members.forEach((m, idx) => {
        const rel = normalizeBajajFullRelation(m.relation);
        const isProposerOnly = rel === "PROPOSER";

        // First name (required alphabetic)
        const fn = m.first_name.trim();
        if (!fn || fn.length < 2) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "first_name"],
            message: "First name is required (min 2 letters)",
          });
        } else if (!isValidAlphaName(fn)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "first_name"],
            message: "First name must contain letters only",
          });
        }

        // Optional middle name (alphabetic when present)
        const mn = m.middle_name.trim();
        if (mn && !isValidAlphaName(mn)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "middle_name"],
            message: "Middle name must contain letters only",
          });
        }

        // Last name (required alphabetic)
        const ln = m.last_name.trim();
        if (!ln || ln.length < 2) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "last_name"],
            message: "Last name is required (min 2 letters)",
          });
        } else if (!isValidAlphaName(ln)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "last_name"],
            message: "Last name must contain letters only",
          });
        }

        // Gender
        if (m.gender !== "M" && m.gender !== "F") {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "gender"],
            message: "Gender is required",
          });
        }

        // Marital Status (required for Head / Proposer / Self / Spouse)
        if (
          (m.is_head || m.is_proposer || rel === "SELF" || rel === "SPOUSE") &&
          !m.marital_status
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "marital_status"],
            message: "Marital status is required",
          });
        }

        // DOB & Age rules
        const dobTrimmed = m.dob.trim();
        const parsedDob = parseStrictDob(dobTrimmed);
        if (!dobTrimmed) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "dob"],
            message: "Date of Birth is required",
          });
        } else if (!parsedDob) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "dob"],
            message: "Enter a valid past Date of Birth (DD-MM-YYYY)",
          });
        } else {
          const derivedAge = Number(ageFromDob(dobTrimmed));
          const ageDays = ageInDaysFromDob(dobTrimmed);

          if (isBajajChildRelation(rel)) {
            if (
              ageDays === null ||
              ageDays < BAJAJ_FULL_LIMITS.CHILD_MIN_DAYS
            ) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["members", idx, "dob"],
                message: "Child must be at least 3 months (91 days) old",
              });
            } else if (
              Number.isNaN(derivedAge) ||
              derivedAge > BAJAJ_FULL_LIMITS.CHILD_MAX_AGE
            ) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["members", idx, "dob"],
                message: `Child age must be ${BAJAJ_FULL_LIMITS.CHILD_MAX_AGE} years or less`,
              });
            } else if (
              (selfBirth && parsedDob <= selfBirth) ||
              (spouseBirth && parsedDob <= spouseBirth)
            ) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["members", idx, "dob"],
                message: "Child must be younger than Self/Spouse",
              });
            }
          } else if (isBajajParentRelation(rel)) {
            if (
              Number.isNaN(derivedAge) ||
              derivedAge < BAJAJ_FULL_LIMITS.ADULT_MIN_AGE ||
              derivedAge > BAJAJ_FULL_LIMITS.ADULT_MAX_AGE
            ) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["members", idx, "dob"],
                message: "Parent age must be between 18 and 99 years",
              });
            } else if (selfBirth && parsedDob >= selfBirth) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["members", idx, "dob"],
                message: "Parent must be older than Self",
              });
            }
          } else if (
            Number.isNaN(derivedAge) ||
            derivedAge < BAJAJ_FULL_LIMITS.ADULT_MIN_AGE ||
            derivedAge > BAJAJ_FULL_LIMITS.ADULT_MAX_AGE
          ) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "dob"],
              message: "Adult age must be between 18 and 99 years",
            });
          }
        }

        // Occupation & Monthly Income
        if (!isProposerOnly && !m.occupation_code.trim()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "occupation_code"],
            message: "Occupation is required",
          });
        }

        const incomeTrimmed = m.monthly_income.trim();
        const incomeNum = toNumericValue(incomeTrimmed);
        if ((m.is_head || m.is_proposer || !isBajajChildRelation(rel)) && !incomeTrimmed) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "monthly_income"],
            message: "Monthly income is required",
          });
        } else if (incomeTrimmed && (!isValidDecimalNumber(incomeTrimmed) || incomeNum < 0)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "monthly_income"],
            message: "Enter a valid monthly income",
          });
        }

        // Height & Weight for insured members
        if (!isProposerOnly) {
          const h = Number.parseFloat(m.height);
          if (!m.height.trim() || Number.isNaN(h) || h < 30 || h > 260) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "height"],
              message: "Enter valid height in cm (30–260)",
            });
          }

          const w = Number.parseFloat(m.weight);
          if (!m.weight.trim() || Number.isNaN(w) || w < 2 || w > 300) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "weight"],
              message: "Enter valid weight in kg (2–300)",
            });
          }
        }

        // Mobile & Alternate Mobile for Head / Proposer
        const cleanMobile = sanitizeDigits(m.mobile);
        if (m.is_head || m.is_proposer) {
          if (!isValidIndianMobile(cleanMobile)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "mobile"],
              message: "Enter a valid 10-digit Indian mobile (starts with 6-9)",
            });
          }
        } else if (cleanMobile && !isValidIndianMobile(cleanMobile)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "mobile"],
            message: "Mobile must be a valid 10-digit Indian number",
          });
        }

        const cleanAlt = sanitizeDigits(m.alternate_mobile);
        if (cleanAlt && !isValidIndianMobile(cleanAlt)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "alternate_mobile"],
            message: "Alternate mobile must be a valid 10-digit Indian number",
          });
        }

        if (m.email.trim() && !isValidEmail(m.email)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "email"],
            message: "Enter a valid email address",
          });
        }

        // Individual Sum Insured rules (required + Dependent SI <= Self SI)
        if (data.family_type === "INDIVIDUAL" && !isProposerOnly) {
          const depSI = getNumericSumInsured(m.sum_insured, sumInsuredOptions);
          if (!m.sum_insured.trim() || depSI <= 0) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "sum_insured"],
              message: "Member Sum Insured is required",
            });
          } else if (
            selfSI > 0 &&
            primarySiMember &&
            idx !== data.members.indexOf(primarySiMember as any) &&
            depSI > selfSI
          ) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "sum_insured"],
              message: "Dependent SI cannot exceed Self SI",
            });
          }
        }
      });
    });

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
