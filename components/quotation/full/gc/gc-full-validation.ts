import * as z from "zod";
import type { AppSelectOption } from "@/components/ui/app-select";
import {
  getNumericSumInsured,
  parseStrictDob,
} from "@/helpers/quotation.helper";
import {
  REGEX_PATTERNS,
  isValidAlphaName,
  isValidPhone10,
  sanitizeDigits,
} from "@/lib/regex";
import type {
  GcFullFormValues,
  GcFullMemberForm,
  GcRelationCode,
} from "@/types/full-quotation";

export interface GcRelationOption {
  value: GcRelationCode;
  label: string;
}

export const GC_RELATION_OPTIONS: readonly GcRelationOption[] = [
  { value: "PROPOSER", label: "PROPOSER" },
  { value: "SELF", label: "SELF" },
  { value: "SPOU", label: "SPOUSE" },
  { value: "SON", label: "SON" },
  { value: "DAUG", label: "DAUGHTER" },
  { value: "FATH", label: "FATHER" },
  { value: "MOTH", label: "MOTHER" },
];

export const GC_VARISHTHA_RELATION_OPTIONS: readonly GcRelationOption[] = [
  { value: "SELF", label: "SELF" },
  { value: "SPOU", label: "SPOUSE" },
];

export const GC_RELATION_LABEL_MAP: Record<GcRelationCode, string> = {
  PROPOSER: "PROPOSER",
  SELF: "SELF",
  SPOU: "SPOUSE",
  SON: "SON",
  DAUG: "DAUGHTER",
  FATH: "FATHER",
  MOTH: "MOTHER",
};

export const GC_MARITAL_STATUS_OPTIONS: AppSelectOption[] = [
  { label: "Single", value: "S" },
  { label: "Married", value: "M" },
  { label: "Divorced", value: "D" },
  { label: "Widowed", value: "W" },
];

export const GC_FULL_GENDER_OPTIONS: AppSelectOption[] = [
  { label: "Male", value: "M" },
  { label: "Female", value: "F" },
];

export const GC_FULL_DURATION_OPTIONS: AppSelectOption[] = [
  { label: "1 Year", value: "1" },
  { label: "2 Years", value: "2" },
  { label: "3 Years", value: "3" },
];

export const GC_FULL_CHILD_MAX_AGE = 30;

const MULTI_ALLOWED_GC_RELATIONS = new Set<string>(["SON", "DAUG"]);
const CHILD_GC_RELATIONS = new Set<string>(["SON", "DAUG"]);

export const isGcChildRelation = (relation?: string): boolean =>
  CHILD_GC_RELATIONS.has((relation ?? "").trim().toUpperCase());

export const calculateGcAgeFromDate = (dob?: Date | null): number | null => {
  if (!(dob instanceof Date) || Number.isNaN(dob.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age;
};

export function createEmptyGcFullMember(
  index: number,
  sumInsured = "",
  overrides?: Partial<GcFullMemberForm>
): GcFullMemberForm {
  const relation: GcRelationCode =
    index === 0 ? "SELF" : index === 1 ? "SPOU" : "SON";

  return {
    id: index + 1,
    first_name: "",
    middle_name: "",
    last_name: "",
    gender: relation === "SPOU" ? "F" : "",
    birth_date: "",
    relation,
    sum_insured: sumInsured,
    marital_status: relation === "SPOU" ? "M" : "",
    mobile: "",
    alternate_mobile: "",
    email: "",
    height: "",
    weight: "",
    is_head: index === 0,
    is_proposer: false,
    is_smoke: false,
    is_tobacco: false,
    ...overrides,
  };
}

export interface GcMemberRelationCheckInput {
  relation: string;
  birth_date: Date | null;
  sum_insured: string;
  is_head: boolean;
  is_proposer?: boolean;
}

export const validateGcRelations = (
  data: {
    family_type: "Individual" | "Floater";
    isSelfCovered?: boolean;
    sumInsuredOptions?: Array<{ label: string; value: string; sum_insured?: number }>;
    members: GcMemberRelationCheckInput[];
  },
  ctx: z.RefinementCtx
): void => {
  // 1. Duplicate Relation Check (only SON & DAUG can repeat)
  const seen = new Map<string, number>();
  data.members.forEach((member, index) => {
    const code = (member.relation ?? "").trim().toUpperCase();
    if (!code) return;

    if (!MULTI_ALLOWED_GC_RELATIONS.has(code)) {
      if (seen.has(code)) {
        const label = GC_RELATION_LABEL_MAP[code as GcRelationCode] ?? code;
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Only one ${label} can be added`,
          path: ["members", index, "relation"],
        });
      } else {
        seen.set(code, index);
      }
    }

    // 2. Child Age Limit (<= 30 for SON / DAUG)
    if (isGcChildRelation(code)) {
      const age = calculateGcAgeFromDate(member.birth_date);
      if (age !== null && age > GC_FULL_CHILD_MAX_AGE) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Child age must be 30 years or less",
          path: ["members", index, "birth_date"],
        });
      }
    }
  });

  // 3. Self Covered vs Proposer Check
  const isSelfCovered = data.isSelfCovered ?? true;
  if (isSelfCovered) {
    const hasSelf = data.members.some(
      (m) => m.relation.trim().toUpperCase() === "SELF"
    );
    if (!hasSelf) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Self member is required when Self Covered is selected",
        path: ["members"],
      });
    }
    data.members.forEach((m, index) => {
      if (m.relation.trim().toUpperCase() === "PROPOSER") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "PROPOSER relation is only allowed when Self Covered is unchecked",
          path: ["members", index, "relation"],
        });
      }
    });
  } else {
    const hasProposer = data.members.some(
      (m) =>
        m.relation.trim().toUpperCase() === "PROPOSER" ||
        Boolean(m.is_proposer) ||
        m.is_head
    );
    if (!hasProposer) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Select a Proposer when Self is not covered",
        path: ["members"],
      });
    }

    if (data.family_type === "Floater") {
      const insuredCount = data.members.filter(
        (m) => m.relation.trim().toUpperCase() !== "PROPOSER"
      ).length;
      if (insuredCount < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "At least 2 insured members (excluding Proposer) are required for Floater plan",
          path: ["members"],
        });
      }
    }
  }

  // 4. Individual Plan: Dependent SI cannot exceed Self SI
  if (data.family_type === "Individual" && data.sumInsuredOptions?.length) {
    const getSI = (val: string) =>
      getNumericSumInsured(val, data.sumInsuredOptions);

    const selfMember =
      data.members.find((m) => m.relation.trim().toUpperCase() === "SELF") ||
      data.members.find((m) => m.is_head);
    const selfSI = selfMember ? getSI(selfMember.sum_insured) : 0;

    if (selfSI > 0) {
      data.members.forEach((member, index) => {
        if (member === selfMember) return;
        if (member.relation.trim().toUpperCase() === "PROPOSER") return;
        const depSI = getSI(member.sum_insured);
        if (depSI > selfSI) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Dependent Sum Insured cannot exceed Self",
            path: ["members", index, "sum_insured"],
          });
        }
      });
    }
  }
};

export function validateGcFullForm(
  values: GcFullFormValues,
  sumInsuredOptions: AppSelectOption[] = []
): Record<string, string> {
  const memberSchema = z.object({
    id: z.number(),
    first_name: z.string(),
    middle_name: z.string().optional().default(""),
    last_name: z.string(),
    gender: z.string(),
    birth_date: z.string(),
    relation: z.string().trim().min(1, "Relation is required"),
    sum_insured: z.string().optional().default(""),
    marital_status: z.string().optional().default(""),
    mobile: z.string().optional().default(""),
    alternate_mobile: z.string().optional().default(""),
    email: z.string().optional().default(""),
    height: z.string().optional().default(""),
    weight: z.string().optional().default(""),
    is_head: z.boolean(),
    is_proposer: z.boolean(),
    is_smoke: z.boolean(),
    is_tobacco: z.boolean(),
  });

  const schema = z
    .object({
      company_uuid: z.string().optional().default(""),
      family_type: z.enum(["Individual", "Floater"]),
      category_uuid: z.string().trim().min(1, "Product category is required"),
      product_uuid: z.string().trim().min(1, "Product name is required"),
      sub_product_uuid: z.string().trim().min(1, "Sub product name is required"),
      pincode: z
        .string()
        .trim()
        .regex(REGEX_PATTERNS.PINCODE, "Pincode must be a valid 6-digit number"),
      duration: z.string().trim().min(1, "Duration is required"),
      family_sum_insured: z.string().optional().default(""),
      isSelfCovered: z.boolean(),
      members: z
        .array(memberSchema)
        .min(1, "At least one family member is required"),
    })
    .superRefine((data, ctx) => {
      if (data.family_type === "Floater") {
        if (!data.family_sum_insured.trim()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["family_sum_insured"],
            message: "Family sum insured is required",
          });
        }
        if (data.members.length < 2) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members"],
            message: "At least 2 members are required for Floater plan",
          });
        }
      }

      const relationInputs: GcMemberRelationCheckInput[] = data.members.map(
        (m, idx) => {
          const parsedDob = parseStrictDob(m.birth_date);
          const rel = m.relation.trim().toUpperCase();
          const isProposerOnly = rel === "PROPOSER";

          if (!m.first_name.trim() || m.first_name.trim().length < 2) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "first_name"],
              message: "First name is required",
            });
          } else if (!isValidAlphaName(m.first_name)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "first_name"],
              message: "First name must contain letters only",
            });
          }

          if (!m.last_name.trim() || m.last_name.trim().length < 2) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "last_name"],
              message: "Last name is required",
            });
          } else if (!isValidAlphaName(m.last_name)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "last_name"],
              message: "Last name must contain letters only",
            });
          }

          if (!m.gender) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "gender"],
              message: "Gender is required",
            });
          }

          if (!m.birth_date.trim()) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "birth_date"],
              message: "Birth date is required",
            });
          } else if (!parsedDob) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "birth_date"],
              message: "Enter valid past date (DD-MM-YYYY)",
            });
          }

          if ((m.is_head || m.is_proposer) && !m.marital_status) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "marital_status"],
              message: "Marital status is required",
            });
          }

          const cleanMobile = sanitizeDigits(m.mobile);
          if ((m.is_head || m.is_proposer || idx === 0) && !isValidPhone10(cleanMobile)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "mobile"],
              message: "Enter a valid 10-digit mobile number",
            });
          } else if (cleanMobile && !isValidPhone10(cleanMobile)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "mobile"],
              message: "Mobile number must be 10 digits",
            });
          }

          const cleanAlt = sanitizeDigits(m.alternate_mobile);
          if (cleanAlt && !isValidPhone10(cleanAlt)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "alternate_mobile"],
              message: "Alternate mobile must be 10 digits",
            });
          }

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

          if (data.family_type === "Individual" && !isProposerOnly) {
            const memberSi = getNumericSumInsured(m.sum_insured, sumInsuredOptions);
            if (!m.sum_insured.trim() || memberSi <= 0) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["members", idx, "sum_insured"],
                message: "Member sum insured is required",
              });
            }
          }

          return {
            relation: m.relation,
            birth_date: parsedDob,
            sum_insured: m.sum_insured,
            is_head: m.is_head,
            is_proposer: m.is_proposer,
          };
        }
      );

      validateGcRelations(
        {
          family_type: data.family_type,
          isSelfCovered: data.isSelfCovered,
          sumInsuredOptions,
          members: relationInputs,
        },
        ctx
      );
    });

  const parsed = schema.safeParse(values);
  const errors: Record<string, string> = {};
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const pathKey = issue.path.join(".") || "form";
      if (!errors[pathKey]) errors[pathKey] = issue.message;
    }
  }
  return errors;
}
