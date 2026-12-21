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
  { label: "Father-in-Law", value: "FIL" },
  { label: "Mother-in-Law", value: "MIL" },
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
  { label: "81+ Years", value: "81+" },
];

export function inferGenderFromRelation(relation?: string): "M" | "F" {
  const upper = (relation || "").trim().toUpperCase();
  if (upper === "SPOU" || upper === "DAUG" || upper === "MOTH" || upper === "MIL") {
    return "F";
  }
  return "M";
}

export function createEmptyGcMember(index: number, sumInsured = ""): GCQuickMemberForm {
  const relation = index === 0 ? "SELF" : index === 1 ? "SPOU" : "SON";
  return {
    id: `gc_mem_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 6)}`,
    name: `Member ${index + 1}`,
    age: index === 0 ? "26-30" : index === 1 ? "18-25" : "0-17",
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

export function validateGcQuickForm(
  values: GCQuickFormValues,
  sumInsuredOptions: AppSelectOption[] = []
): Record<string, string> {
  const errors: Record<string, string> = {};

  const memberSchema = z.object({
    id: z.string(),
    name: z.string().optional().default(""),
    age: z
      .string()
      .trim()
      .min(1, "Age band is required"),
    relation: z
      .string()
      .trim()
      .refine((v) => Boolean(v) && v !== "__", "Relation is required"),
    gender: z.enum(["M", "F"]),
    sum_insured: z.string().optional().default(""),
  });

  const schema = z
    .object({
      family_type: z.enum(["INDIVIDUAL", "FLOATER"]),
      main_product: z.string().min(1, "Product category is required"),
      product_type: z.string().min(1, "Product name is required"),
      cover_type: z.string().min(1, "Sub product / cover type is required"),
      pincode: z.string().regex(REGEX_PATTERNS.PINCODE, "Enter a valid 6-digit pincode"),
      duration: z.enum(["1", "2", "3", "4", "5"]),
      family_sum_insured: z.string().optional().default(""),
      include_names: z.boolean(),
      members: z
        .array(memberSchema)
        .min(1, "Add at least 1 insured member"),
    })
    .superRefine((data, ctx) => {
      if (
        data.family_type === "FLOATER" &&
        (!data.family_sum_insured || data.family_sum_insured === "__")
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["family_sum_insured"],
          message: "Total coverage amount is required",
        });
      }

      validateMemberRelationDuplicates(data.members, ctx);

      const selfIndex = data.members.findIndex(
        (m) => m.relation.toUpperCase() === "SELF"
      );
      const headMember =
        selfIndex >= 0 ? data.members[selfIndex] : data.members[0];
      const selfSI = getNumericSumInsured(
        headMember?.sum_insured,
        sumInsuredOptions
      );

      data.members.forEach((m, idx) => {
        if (data.include_names) {
          const trimmed = (m.name || "").trim();
          if (trimmed.length < 3) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "name"],
              message: "Member name must be at least 3 characters",
            });
          } else if (!isValidAlphaName(trimmed)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "name"],
              message: "Member name must contain letters and spaces only",
            });
          }
        }

        if (data.family_type === "INDIVIDUAL") {
          const depSI = getNumericSumInsured(m.sum_insured, sumInsuredOptions);
          if (!m.sum_insured || m.sum_insured === "__" || depSI <= 0) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["members", idx, "sum_insured"],
              message: "Sum insured is required",
            });
          } else if (
            selfSI > 0 &&
            m.relation.toUpperCase() !== "SELF" &&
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
