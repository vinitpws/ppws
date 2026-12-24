import { z } from "zod";
import type { AppSelectOption } from "@/components/ui/app-select";
import {
  getNumericSumInsured,
  validateMemberRelationDuplicates,
} from "@/helpers/quotation.helper";
import { REGEX_PATTERNS, isValidAlphaName } from "@/lib/regex";
import type { GCQuickFormValues, GCQuickMemberForm } from "@/types/quick-quotation";
import {
  buildGcFloaterPayload,
  buildGcIndividualPayload,
  type GcPayloadBuildOptions,
} from "./payloads";

export const GC_DURATION_OPTIONS: AppSelectOption[] = [
  { label: "1 Year", value: "1" },
  { label: "2 Years", value: "2" },
  { label: "3 Years", value: "3" },
];

export const GC_ZONE_OPTIONS: AppSelectOption[] = [
  { label: "Zone 1 (Metro / Tier-A)", value: "Zone1" },
  { label: "Zone 2 (Rest of India)", value: "Zone2" },
];

export const GC_FREQUENCY_OPTIONS: AppSelectOption[] = [
  { label: "Full Payment (0% Loading)", value: "FULL" },
  { label: "Yearly (0% Loading)", value: "YEARLY" },
  { label: "Half-Yearly (+3% Loading)", value: "HALF_YEARLY" },
  { label: "Quarterly (+5% Loading)", value: "QUARTERLY" },
  { label: "Monthly (+6% Loading)", value: "MONTHLY" },
];

export const GC_RELATION_OPTIONS: AppSelectOption[] = [
  { label: "Self", value: "SELF" },
  { label: "Spouse", value: "SPOU" },
  { label: "Son", value: "SON" },
  { label: "Daughter", value: "DAUG" },
  { label: "Father", value: "FATH" },
  { label: "Mother", value: "MOTH" },
];

export const GC_VARISHTHA_RELATION_OPTIONS: AppSelectOption[] = [
  { label: "Self", value: "SELF" },
  { label: "Spouse", value: "SPOU" },
];

export const GC_GENDER_OPTIONS: AppSelectOption[] = [
  { label: "Male", value: "M" },
  { label: "Female", value: "F" },
];

export const GC_AGE_BAND_OPTIONS: AppSelectOption[] = [
  { label: "0-17 Years", value: "0-17" },
  { label: "18-25 Years", value: "18-25" },
  { label: "26-30 Years", value: "26-30" },
  { label: "31-35 Years", value: "31-35" },
  { label: "36-40 Years", value: "36-40" },
  { label: "41-45 Years", value: "41-45" },
  { label: "46-50 Years", value: "46-50" },
  { label: "51-55 Years", value: "51-55" },
  { label: "56-60 Years", value: "56-60" },
  { label: "61-65 Years", value: "61-65" },
  { label: "66-70 Years", value: "66-70" },
  { label: "71-75 Years", value: "71-75" },
  { label: "76-80 Years", value: "76-80" },
  { label: "81-85 Years", value: "81-85" },
  { label: "86-90 Years", value: "86-90" },
  { label: "91-95 Years", value: "91-95" },
  { label: "96-100 Years", value: "96-100" },
];

export const GC_VARISHTHA_SELF_AGE_BAND_OPTIONS: AppSelectOption[] = [
  { label: "60-65 Years", value: "60-65" },
  { label: "66-70 Years", value: "66-70" },
  { label: "71-75 Years", value: "71-75" },
  { label: "76-80 Years", value: "76-80" },
  { label: "81-85 Years", value: "81-85" },
  { label: "86-90 Years", value: "86-90" },
  { label: "91-95 Years", value: "91-95" },
  { label: "96-100 Years", value: "96-100" },
];

const GC_REGULAR_RELATIONS = new Set([
  "SELF",
  "SPOU",
  "SON",
  "DAUG",
  "FATH",
  "MOTH",
]);
const GC_VARISHTHA_RELATIONS = new Set(["SELF", "SPOU"]);
const GC_CHILD_RELATIONS = new Set(["SON", "DAUG"]);
const GC_ADULT_RELATIONS = new Set(["SELF", "SPOU", "FATH", "MOTH"]);
const GC_CHILD_ALLOWED_AGE_BANDS = new Set(["0-17", "0-18", "18-25"]);
const GC_UNDER_18_AGE_BANDS = new Set(["0-17", "0-18"]);
const GC_VARISHTHA_SELF_AGE_BANDS = new Set([
  "60-65",
  "61-65",
  "66-70",
  "71-75",
  "76-80",
  "81-85",
  "86-90",
  "91-95",
  "96-100",
]);

export function isVarishthaProductName(productName?: string): boolean {
  const upper = (productName || "").trim().toUpperCase();
  return upper.includes("VARISHTHA") || upper.includes("VARISHTA");
}

export function isGcChildRelation(relation?: string): boolean {
  return GC_CHILD_RELATIONS.has((relation || "").trim().toUpperCase());
}

export function isGcAdultRelation(relation?: string): boolean {
  return GC_ADULT_RELATIONS.has((relation || "").trim().toUpperCase());
}

export function isValidChildAgeBand(ageBand?: string): boolean {
  return GC_CHILD_ALLOWED_AGE_BANDS.has((ageBand || "").trim());
}

export function isUnder18AgeBand(ageBand?: string): boolean {
  return GC_UNDER_18_AGE_BANDS.has((ageBand || "").trim());
}

export function isValidVarishthaSelfAgeBand(ageBand?: string): boolean {
  return GC_VARISHTHA_SELF_AGE_BANDS.has((ageBand || "").trim());
}

export function isValidAgeBandForMember(
  relation: string,
  ageBand: string,
  isVarishthaBima = false
): boolean {
  const trimmed = (ageBand || "").trim();
  if (!trimmed) return true;
  const rel = (relation || "").trim().toUpperCase();

  if (isVarishthaBima && rel === "SELF") {
    return isValidVarishthaSelfAgeBand(trimmed);
  }
  if (isGcChildRelation(rel)) {
    return isValidChildAgeBand(trimmed);
  }
  if (isGcAdultRelation(rel)) {
    return !isUnder18AgeBand(trimmed);
  }
  return true;
}

export function getAllowedGcRelationOptions(
  isVarishthaBima = false
): AppSelectOption[] {
  return isVarishthaBima ? GC_VARISHTHA_RELATION_OPTIONS : GC_RELATION_OPTIONS;
}

export function getAllowedGcAgeBandOptions(
  relation: string,
  isVarishthaBima = false
): AppSelectOption[] {
  const rel = (relation || "").trim().toUpperCase();
  if (isVarishthaBima && rel === "SELF") {
    return GC_VARISHTHA_SELF_AGE_BAND_OPTIONS;
  }
  if (isGcChildRelation(rel)) {
    return GC_AGE_BAND_OPTIONS.filter((opt) => isValidChildAgeBand(opt.value));
  }
  if (isGcAdultRelation(rel)) {
    return GC_AGE_BAND_OPTIONS.filter((opt) => !isUnder18AgeBand(opt.value));
  }
  return GC_AGE_BAND_OPTIONS;
}

export function inferGenderFromRelation(relation?: string): "M" | "F" {
  const upper = (relation || "").trim().toUpperCase();
  if (upper === "SPOU" || upper === "DAUG" || upper === "MOTH" || upper === "MIL") {
    return "F";
  }
  return "M";
}

export function createEmptyGcMember(
  index: number,
  sumInsured = "",
  relationOverride?: string
): GCQuickMemberForm {
  const relation =
    relationOverride ?? (index === 0 ? "SELF" : index === 1 ? "SPOU" : "SON");
  return {
    id: `gc_mem_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 6)}`,
    name: "",
    age: "",
    sum_insured: sumInsured,
    relation,
    gender: inferGenderFromRelation(relation),
  };
}

export function ageToDobString(ageStr: string): string {
  const ageNum = Number(ageStr);
  const safeAge = Number.isFinite(ageNum) && ageNum >= 0 ? Math.floor(ageNum) : 25;
  const now = new Date();
  const birthYear = now.getFullYear() - safeAge;
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${birthYear}`;
}

export interface ValidateGcQuickOptions {
  isVarishthaBima?: boolean;
  selectedProductName?: string;
}

export function createGcQuickValidationSchema(
  sumInsuredOptions: AppSelectOption[] = [],
  options: ValidateGcQuickOptions = {}
) {
  const isVarishtha = Boolean(
    options.isVarishthaBima ||
      isVarishthaProductName(options.selectedProductName)
  );
  const allowedRelations = isVarishtha
    ? GC_VARISHTHA_RELATIONS
    : GC_REGULAR_RELATIONS;

  const memberSchema = z.object({
    id: z.string(),
    name: z.string().optional().default(""),
    age: z.string().trim().min(1, "Age band is required"),
    relation: z
      .string()
      .trim()
      .refine((v) => Boolean(v) && v !== "__", "Relation is required"),
    gender: z.enum(["M", "F"]),
    sum_insured: z.string().optional().default(""),
  });

  const baseSchema = z.object({
    family_type: z
      .string()
      .refine((val) => val === "INDIVIDUAL" || val === "FLOATER", {
        message: "Family type is required",
      }),
    company_uuid: z.string().trim().min(1, "Insurance company is required"),
    main_product: z.string().trim().min(1, "Main product is required"),
    product_type: z.string().trim().min(1, "Product type is required"),
    cover_type: z.string().trim().min(1, "Cover type is required"),
    pincode: z
      .string()
      .trim()
      .regex(REGEX_PATTERNS.INDIAN_PINCODE, "Enter a valid 6-digit pincode"),
    duration: z.enum(["1", "2", "3"], {
      message: "Duration is required",
    }),
    family_sum_insured: z.string().optional().default(""),
    include_names: z.boolean(),
    members: z
      .array(memberSchema)
      .min(1, "At least one member is required"),
  });

  return z.custom<GCQuickFormValues>().superRefine((rawData, ctx) => {
    const baseParsed = baseSchema.safeParse(rawData);
    if (!baseParsed.success) {
      for (const issue of baseParsed.error.issues) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: issue.path,
          message: issue.message,
        });
      }
    }

    const data: GCQuickFormValues = baseParsed.success
      ? (baseParsed.data as GCQuickFormValues)
      : {
          ...rawData,
          family_sum_insured: rawData?.family_sum_insured || "",
          include_names: Boolean(rawData?.include_names),
          members: Array.isArray(rawData?.members) ? rawData.members : [],
        };

    // 1. Family Type & Member Count Rules
    if (data.family_type === "FLOATER" && data.members.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["members"],
        message: "At least 2 members are required for Floater family type",
      });
    }

    if (isVarishtha && data.members.length > 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["members"],
        message:
          "Maximum 2 members (Self & Spouse) are allowed for FG Varishtha Bima",
      });
    }

    // 2. Floater Sum Insured validation (must exist in sumInsuredOptions when loaded)
    if (data.family_type === "FLOATER") {
      const floaterSi = (
        data.family_sum_insured ||
        data.members[0]?.sum_insured ||
        ""
      ).trim();
      const isValidSiOption =
        Boolean(floaterSi) &&
        floaterSi !== "__" &&
        (sumInsuredOptions.length === 0 ||
          sumInsuredOptions.some((opt) => opt.value === floaterSi)) &&
        getNumericSumInsured(floaterSi, sumInsuredOptions) > 0;

      if (!isValidSiOption) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["family_sum_insured"],
          message: "Sum insured is required",
        });
      }
    }

    // 3. Duplicate unique relation check (only SON & DAUG can repeat)
    validateMemberRelationDuplicates(data.members, ctx);

    // 4. Require SELF when Floater or multiple members exist
    const hasSelf = data.members.some(
      (m) => (m.relation || "").trim().toUpperCase() === "SELF"
    );
    if (
      data.members.length > 0 &&
      (data.family_type === "FLOATER" || data.members.length > 1) &&
      !hasSelf
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["members"],
        message:
          "At least one Self member is required for Floater or multi-member quotes",
      });
    }

    const selfIndex = data.members.findIndex(
      (m) => (m.relation || "").trim().toUpperCase() === "SELF"
    );
    const selfSI =
      selfIndex >= 0
        ? getNumericSumInsured(
            data.members[selfIndex]?.sum_insured,
            sumInsuredOptions
          )
        : 0;

    // 5. Per-member Name, Relation, Age Band, and Individual Sum Insured rules
    data.members.forEach((m, idx) => {
      const rel = (m.relation || "").trim().toUpperCase();
      const ageBand = (m.age || "").trim();

      // Name validation when include_names is enabled
      if (data.include_names) {
        const trimmed = (m.name || "").trim();
        if (trimmed.length < 3) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "name"],
            message: "Name must be at least 3 characters",
          });
        } else if (!isValidAlphaName(trimmed)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "name"],
            message: "Only letters and spaces are allowed",
          });
        }
      }

      // Allowed relation per product
      if (rel && rel !== "__" && !allowedRelations.has(rel)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["members", idx, "relation"],
          message: isVarishtha
            ? "Only Self and Spouse are allowed for FG Varishtha Bima"
            : "Selected relation is not allowed for this product",
        });
      }

      // Age band eligibility by relation and product
      if (ageBand) {
        if (isGcChildRelation(rel) && !isValidChildAgeBand(ageBand)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "age"],
            message: "Child age band must be 25 years or below",
          });
        } else if (isGcAdultRelation(rel) && isUnder18AgeBand(ageBand)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "age"],
            message: "Adult member age band must be 18+",
          });
        }

        if (
          isVarishtha &&
          rel === "SELF" &&
          !isValidVarishthaSelfAgeBand(ageBand)
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "age"],
            message: "Self age band must be 60+ for Varishtha Bima",
          });
        }
      }

      // Individual sum insured validation
      if (data.family_type === "INDIVIDUAL") {
        const memberSi = (m.sum_insured || "").trim();
        const depSI = getNumericSumInsured(memberSi, sumInsuredOptions);
        const isValidMemberSiOption =
          Boolean(memberSi) &&
          memberSi !== "__" &&
          (sumInsuredOptions.length === 0 ||
            sumInsuredOptions.some((opt) => opt.value === memberSi)) &&
          depSI > 0;

        if (!isValidMemberSiOption) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "sum_insured"],
            message: "Sum insured is required",
          });
        } else if (
          selfIndex >= 0 &&
          selfSI > 0 &&
          rel !== "SELF" &&
          idx !== selfIndex &&
          depSI > selfSI
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "sum_insured"],
            message: "Dependent Sum Insured cannot exceed Self Sum Insured",
          });
        }
      }
    });
  });
}

export const QuotationFormValidation = createGcQuickValidationSchema();

export function validateGcQuickForm(
  values: GCQuickFormValues,
  sumInsuredOptions: AppSelectOption[] = [],
  options: ValidateGcQuickOptions = {}
): Record<string, string> {
  const errors: Record<string, string> = {};
  const schema = createGcQuickValidationSchema(sumInsuredOptions, options);

  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const pathKey = issue.path.join(".") || "form";
      if (!errors[pathKey]) errors[pathKey] = issue.message;
    }
  }

  return errors;
}

export { buildGcFloaterPayload, buildGcIndividualPayload };

export function buildGcQuickPayload(
  values: GCQuickFormValues,
  coverTypeName = "",
  previousPayload?: Record<string, any> | null,
  options?: GcPayloadBuildOptions
): Record<string, any> {
  if (values.family_type === "INDIVIDUAL") {
    return buildGcIndividualPayload(
      values,
      coverTypeName,
      previousPayload,
      options
    );
  }
  return buildGcFloaterPayload(
    values,
    coverTypeName,
    previousPayload,
    options
  );
}
