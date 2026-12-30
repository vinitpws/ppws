import {
  computeDefaultPolicyDates,
  dobFromAge,
} from "@/helpers/quotation.helper";
import { getZoneCodeValue } from "@/utils/zone.utils";
import { BAJAJ_PRODUCT_CODES } from "@/components/quotation/full/bajaj/bajaj-full.constants";
import type {
  BajajFullFormValues,
  BajajFullMemberForm,
  BajajFullPreviewSessionState,
  BajajMedicalConditions,
} from "@/types/full-quotation";

export function createDefaultMedicalConditions(): BajajMedicalConditions {
  return {
    asthma: false,
    cholesterol: false,
    hypertension: false,
    diabetes: false,
    obesity: false,
    hypothyroidism: false,
    noneOfTheAbove: true,
  };
}

export function normalizeBajajFullRelation(relation?: string): string {
  const upper = String(relation ?? "").trim().toUpperCase();
  if (upper === "SPOU") return "SPOUSE";
  if (upper === "DAUG") return "DAUGHTER";
  if (upper === "FATH") return "FATHER";
  if (upper === "MOTH") return "MOTHER";
  if (upper === "GRANDSON") return "GRAND-SON";
  if (upper === "GRANDDAUGHTER") return "GRAND-DAUGHTER";
  return upper;
}

export function inferBajajFullGender(relation?: string): "M" | "F" {
  const upper = normalizeBajajFullRelation(relation);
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

export function createDefaultMember(
  index: number,
  sumInsured = "",
  overrides?: Partial<BajajFullMemberForm>
): BajajFullMemberForm {
  const relation =
    overrides?.relation ||
    (index === 0 ? "SELF" : index === 1 ? "SPOUSE" : "SON");
  const normalizedRel = normalizeBajajFullRelation(relation);

  return {
    id: index + 1,
    first_name: "",
    middle_name: "",
    last_name: "",
    dob: "",
    age: "",
    gender:
      normalizedRel === "SPOUSE"
        ? "F"
        : normalizedRel === "SON"
          ? "M"
          : normalizedRel === "DAUGHTER"
            ? "F"
            : index === 0
              ? "M"
              : inferBajajFullGender(normalizedRel),
    marital_status: normalizedRel === "SPOUSE" ? "M" : "",
    relation: normalizedRel,
    occupation_code: "",
    monthly_income: "",
    height: "",
    weight: "",
    bmi: "",
    is_head: index === 0,
    is_proposer: false,
    mobile: "",
    alternate_mobile: "",
    email: "",
    is_smoking: false,
    is_tobacco: false,
    sum_insured: sumInsured,
    selected_riders: [],
    rider_flags: {},
    medical_conditions: createDefaultMedicalConditions(),
    ...overrides,
  };
}

export function createPredefinedBajajFullFormData(options?: {
  lockCategory?: boolean;
}): BajajFullFormValues {
  const defaultDates = computeDefaultPolicyDates(1);
  return {
    company_uuid: "",
    company_logo: "",
    category_uuid: "",
    lockCategory: Boolean(options?.lockCategory),
    business_type: "NEW",
    family_type: "FAMILY",
    product_uuid: "",
    product_code: BAJAJ_PRODUCT_CODES.FAMILY,
    sub_product_uuid: "",
    plan: "Plan 9",
    sub_plan: "MHCP Plan 9",
    pin_code: "",
    city: "",
    state: "",
    zone: "",
    duration: "1",
    policy_period: "1200",
    policy_start_date: defaultDates.policy_start_date,
    policy_end_date: defaultDates.policy_end_date,
    payment_frequency: "FULL",
    sum_insured: "",
    selfcoveredflag: true,
    ped_waiting_period: "36",
    pre_hospitalization: "60",
    post_hospitalization: "90",
    specific_disease_waiting: "12",
    voluntary_co_pay: "",
    voluntary_aggregate_deductible: "0",
    consumable: "No",
    super_cumulative_bonus: "Not Applicable",
    cumulative_bonus_options: "Not Applicable",
    procedure_wise_sub_limit: "No",
    double_sum_insured_benefit: "No",
    roomRent: "Actual",
    selected_riders: [],
    rider_flags: {},
    rider_amounts: {
      addon25: "1000000",
      addon35: "1000000",
      costOfPrescribedExternalMedicalAid: "200000",
    },
    medical_conditions: createDefaultMedicalConditions(),
    members: [createDefaultMember(0)],
  };
}

export function detectIsPlan1(
  subProductName?: string,
  subProductRaw?: Record<string, any>
): boolean {
  const candidate = String(
    subProductRaw?.plan || subProductRaw?.sub_product_type || subProductName || ""
  )
    .trim()
    .toUpperCase();
  return /\bPLAN\s*1\b/.test(candidate) || /^1$/.test(candidate);
}

export function detectIsPlan9(
  subProductName?: string,
  subProductRaw?: Record<string, any>
): boolean {
  if (detectIsPlan1(subProductName, subProductRaw)) return false;
  const candidate = String(
    subProductRaw?.plan || subProductRaw?.sub_product_type || subProductName || ""
  )
    .trim()
    .toUpperCase();
  return (
    /\bPLAN\s*9\b/.test(candidate) ||
    candidate.includes("MHCP") ||
    candidate.includes("SUPREME") ||
    candidate === "" ||
    /^9$/.test(candidate)
  );
}

export function buildFormDataForEdit(
  session: BajajFullPreviewSessionState
): BajajFullFormValues {
  const fd = session.formData;
  return {
    ...fd,
    business_type: fd.business_type === "PORT" ? "PORT" : "NEW",
    zone: getZoneCodeValue(fd.zone) || fd.zone,
    payment_frequency: fd.payment_frequency || "FULL",
    medical_conditions:
      fd.medical_conditions || createDefaultMedicalConditions(),
    members: (fd.members || []).map((m, idx) => {
      const normalizedRel = normalizeBajajFullRelation(m.relation);
      return {
        ...m,
        id: m.id || idx + 1,
        relation: normalizedRel,
        dob: (m.dob || dobFromAge(m.age)).replace(/\//g, "-"),
        gender: m.gender || inferBajajFullGender(normalizedRel),
        selected_riders: m.selected_riders || [],
        rider_flags: m.rider_flags || {},
        medical_conditions:
          m.medical_conditions || createDefaultMedicalConditions(),
      };
    }),
  };
}
