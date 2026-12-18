import { z } from "zod";
import type { AppSelectOption } from "@/components/ui/app-select";
import type { GCQuickFormValues, GCQuickMemberForm } from "@/types/quick-quotation";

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
  values: GCQuickFormValues
): Record<string, string> {
  const errors: Record<string, string> = {};

  const baseSchema = z.object({
    family_type: z.enum(["INDIVIDUAL", "FLOATER"]),
    main_product: z.string().min(1, "Product category is required"),
    product_type: z.string().min(1, "Product name is required"),
    cover_type: z.string().min(1, "Sub product / cover type is required"),
    pincode: z.string().regex(/^\d{6}$/, "Enter a valid 6-digit pincode"),
    duration: z.enum(["1", "2", "3"]),
  });

  const parsed = baseSchema.safeParse(values);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const pathKey = issue.path.join(".");
      if (!errors[pathKey]) errors[pathKey] = issue.message;
    }
  }

  if (values.family_type === "FLOATER" && !values.family_sum_insured) {
    errors.family_sum_insured = "Total coverage amount is required";
  }

  if (!values.members || values.members.length === 0) {
    errors.members = "Add at least 1 insured member";
  } else {
    values.members.forEach((m, idx) => {
      if (values.include_names && m.name.trim().length < 3) {
        errors[`members.${idx}.name`] = "Member name must be at least 3 characters";
      }
      if (!m.age || !m.age.trim()) {
        errors[`members.${idx}.age`] = "Age band is required";
      }
      if (!m.relation) {
        errors[`members.${idx}.relation`] = "Relation is required";
      }
      if (values.family_type === "INDIVIDUAL" && !m.sum_insured) {
        errors[`members.${idx}.sum_insured`] = "Sum insured is required";
      }
    });
  }

  return errors;
}

function normalizePlainAmount(raw: unknown): string {
  const str = String(raw ?? "").trim();
  const stripped = str.replace(/[₹,\s]/g, "");
  const asNum = Number(stripped);
  if (Number.isFinite(asNum) && asNum > 0) {
    return String(Math.round(asNum));
  }
  const upper = str.toUpperCase();
  const m = /(\d+(?:\.\d+)?)/.exec(upper);
  if (m) {
    const val = Number(m[1]);
    if (upper.includes("CR")) return String(Math.round(val * 10000000));
    if (upper.includes("LAC") || upper.includes("LAKH")) {
      return String(Math.round(val * 100000));
    }
  }
  return stripped;
}

export function buildGcQuickPayload(
  values: GCQuickFormValues,
  coverTypeName = "",
  previousPayload?: Record<string, any> | null,
  options?: { isVarishthaBima?: boolean; includeZone?: boolean }
): Record<string, any> {
  const isFloater = values.family_type === "FLOATER";
  const policyType = isFloater ? "FAMILY" : "INDIVIDUAL";
  const hasSpouse = values.members.some(
    (m) => m.relation.toUpperCase() === "SPOU"
  );
  const resolvedCoverType = coverTypeName.trim().toUpperCase();

  const membersPayload = values.members.map((m) => {
    const resolvedSi = normalizePlainAmount(
      isFloater ? values.family_sum_insured : m.sum_insured
    );

    return {
      ...(values.include_names && m.name.trim()
        ? { name: m.name.trim().toUpperCase() }
        : {}),
      age_band: m.age.trim(),
      gender: (m.gender || inferGenderFromRelation(m.relation)).toUpperCase(),
      cover_type: resolvedCoverType || m.relation.toUpperCase(),
      sum_insured: resolvedSi,
      relation: m.relation.toUpperCase(),
    };
  });

  const basePayload: Record<string, any> = {
    ...(previousPayload || {}),
    pin_code: values.pincode.trim(),
    company_type: "GENERALI_CENTRAL",
    duration: Number(values.duration) || 1,
    installment: values.payment_frequency || "FULL",
    family_type: policyType,
    marital_status: hasSpouse ? "M" : "S",
    sub_product_uuid: values.cover_type,
    members: membersPayload,
  };

  if (options?.includeZone || previousPayload?.zone) {
    basePayload.zone = values.zone || "Zone1";
  }

  if (options?.isVarishthaBima) {
    basePayload.is_copay = values.is_copay;
    basePayload.medical_loading = values.medical_loading;
  }

  return basePayload;
}
