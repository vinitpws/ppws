import type { AppSelectOption } from "@/components/ui/app-select";
import type {
  BajajQuickFormValues,
  BajajQuickMemberForm,
} from "@/types/quick-quotation";

export const BAJAJ_BUSINESS_TYPES: AppSelectOption[] = [
  { label: "New Business", value: "NEW BUSINESS" },
  { label: "Rollover", value: "ROLLOVER" },
  { label: "Portability", value: "PORTABILITY" },
];

export const BAJAJ_RELATION_OPTIONS: AppSelectOption[] = [
  { label: "Self", value: "SELF" },
  { label: "Spouse", value: "SPOU" },
  { label: "Son", value: "SON" },
  { label: "Daughter", value: "DAUG" },
  { label: "Father", value: "FATH" },
  { label: "Mother", value: "MOTH" },
];

export const BAJAJ_DURATION_OPTIONS: AppSelectOption[] = [
  { label: "1 Year", value: "1" },
  { label: "2 Years", value: "2" },
  { label: "3 Years", value: "3" },
  { label: "4 Years", value: "4" },
  { label: "5 Years", value: "5" },
];

export function ageFromDob(dob: string): string {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dob.trim());
  if (!m) return "";
  const birth = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  if (isNaN(birth.getTime())) return "";
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const diff = now.getMonth() - birth.getMonth();
  if (diff < 0 || (diff === 0 && now.getDate() < birth.getDate())) age--;
  return age >= 0 ? String(age) : "";
}

export function dobFromAge(ageStr: string): string {
  const n = Number(ageStr);
  if (!Number.isFinite(n) || n < 0) return "01/01/1995";
  const yr = new Date().getFullYear() - Math.floor(n);
  return `01/01/${yr}`;
}

export function createEmptyBajajMember(
  index: number,
  sumInsured = ""
): BajajQuickMemberForm {
  const defaultAge = index === 0 ? "30" : index === 1 ? "28" : "6";
  return {
    id: `bj_mem_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 6)}`,
    name: `MEMBER ${index + 1}`,
    age: defaultAge,
    dob: dobFromAge(defaultAge),
    gender: index === 1 ? "F" : "M",
    relation: index === 0 ? "SELF" : index === 1 ? "SPOU" : "SON",
    sum_insured: sumInsured,
  };
}

function inferBajajGender(relation?: string): "M" | "F" {
  const upper = (relation || "").trim().toUpperCase();
  if (upper === "SPOU" || upper === "DAUG" || upper === "MOTH") return "F";
  return "M";
}

function toNumericValue(val: unknown): number {
  const num = Number(String(val ?? "").replace(/[₹,\s]/g, ""));
  return Number.isFinite(num) ? num : 0;
}

export function BajajQuickValidation(
  values: BajajQuickFormValues
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!values.business_type) errors.business_type = "Business type is required";
  if (!values.product_uuid) errors.product_uuid = "Product is required";
  if (!values.sub_product_uuid) errors.sub_product_uuid = "Sub product is required";
  if (!/^\d{6}$/.test(values.pincode.trim())) {
    errors.pincode = "Enter a valid 6-digit pincode";
  }
  if (!values.duration) errors.duration = "Duration is required";
  if (values.family_type === "FAMILY" && !values.sum_insured) {
    errors.sum_insured = "Sum insured is required";
  }

  if (!values.members || values.members.length === 0) {
    errors.members = "Add at least 1 insured member";
  } else {
    values.members.forEach((m, idx) => {
      const ageNum = Number(m.age);
      if (!m.age || isNaN(ageNum) || ageNum < 0 || ageNum > 100) {
        errors[`members.${idx}.age`] = "Valid age (0 - 100) is required";
      }
      if (!m.relation) {
        errors[`members.${idx}.relation`] = "Relation is required";
      }
      if (values.family_type === "INDIVIDUAL" && !m.sum_insured) {
        errors[`members.${idx}.sum_insured`] = "Member sum insured is required";
      }
    });
  }

  return errors;
}

export function buildQuickQuotationPayload(
  values: BajajQuickFormValues,
  previousPayload?: Record<string, any> | null
): Record<string, any> {
  const isFamily = values.family_type === "FAMILY";
  const hasSpouse = values.members.some(
    (m) => m.relation.toUpperCase() === "SPOU"
  );

  const ridersObject: Record<string, string> = {
    ...(values.rider_flags || {}),
  };

  const membersPayload = values.members.map((m, idx) => {
    const resolvedSi = toNumericValue(
      isFamily ? values.sum_insured : m.sum_insured
    );

    return {
      member_id: idx + 1,
      name: (m.name || `MEMBER ${idx + 1}`).toUpperCase(),
      age: toNumericValue(m.age),
      dob: m.dob || dobFromAge(m.age),
      gender: (m.gender || inferBajajGender(m.relation)).toUpperCase(),
      relation: m.relation.toUpperCase(),
      sum_insured: resolvedSi,
      is_head: idx === 0,
      riders: ridersObject,
    };
  });

  return {
    ...(previousPayload || {}),
    company_type: "BAJAJ",
    insurance_company_uuid: values.company_uuid,
    product_category_uuid: values.category_uuid,
    product_uuid: values.product_uuid,
    sub_product_uuid: values.sub_product_uuid,
    business_type: values.business_type,
    type: values.family_type,
    family_type: values.family_type,
    marital_status: hasSpouse ? "M" : "S",
    pincode: toNumericValue(values.pincode),
    city: values.city || previousPayload?.city || "",
    state: values.state || previousPayload?.state || "",
    zone: values.zone || previousPayload?.zone || "Zone 1",
    duration: toNumericValue(values.duration),
    sum_insured: isFamily
      ? toNumericValue(values.sum_insured)
      : membersPayload[0]?.sum_insured || 0,
    riders: ridersObject,
    members: membersPayload,
  };
}
