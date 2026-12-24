import { getZoneCodeValue } from "@/utils/zone.utils";
import { buildExternalMedicalAidPayload } from "@/utils/external-medical-aid";
import {
  ageFromDob,
  formatDobIso,
  generateRandomDobFromAge,
  toNumericValue,
} from "@/helpers/quotation.helper";
import type {
  BajajFamilyType,
  BajajQuickFormValues,
  BajajQuickMemberForm,
  BajajRiderOption,
} from "@/types/quick-quotation";

export type BajajPlanVariant = "PLAN_1" | "PLAN_2" | "PLAN_9";

export interface BajajPayloadBuildOptions {
  subProductName?: string;
  productCode?: string;
  subProductRaw?: Record<string, any>;
  ridersList?: BajajRiderOption[];
}

export interface BajajVariantConfig {
  planVariant: BajajPlanVariant;
  familyType: BajajFamilyType;
}

export function normalizeBajajRelationValue(relation?: string): string {
  const upper = String(relation ?? "").trim().toUpperCase();
  if (upper === "SPOU") return "SPOUSE";
  if (upper === "DAUG") return "DAUGHTER";
  if (upper === "FATH") return "FATHER";
  if (upper === "MOTH") return "MOTHER";
  return upper;
}

export function isBajajSpouseRelationValue(relation?: string): boolean {
  const upper = normalizeBajajRelationValue(relation);
  return upper === "SPOUSE" || upper === "WIFE" || upper === "HUSBAND";
}

export function inferBajajGenderValue(relation?: string): "M" | "F" {
  const upper = normalizeBajajRelationValue(relation);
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

export function getOrderedMembersSelfFirst(
  members: BajajQuickMemberForm[] = []
): BajajQuickMemberForm[] {
  const selfIdx = members.findIndex(
    (m) => normalizeBajajRelationValue(m.relation) === "SELF"
  );
  if (selfIdx <= 0) return members;
  return [members[selfIdx], ...members.filter((_, i) => i !== selfIdx)];
}

export function detectBajajPlanVariant(
  subProductName?: string,
  subProductRaw?: Record<string, any>
): BajajPlanVariant {
  const candidate = String(
    subProductRaw?.plan || subProductRaw?.sub_product_type || subProductName || ""
  )
    .trim()
    .toUpperCase();

  if (/\bPLAN\s*1\b/.test(candidate) || /^1$/.test(candidate)) {
    return "PLAN_1";
  }
  if (/\bPLAN\s*2\b/.test(candidate) || /^2$/.test(candidate)) {
    return "PLAN_2";
  }
  return "PLAN_9";
}

function toBajajYN(val?: string, defaultVal: "Y" | "N" = "N"): "Y" | "N" {
  const upper = String(val ?? "").trim().toUpperCase();
  if (!upper) return defaultVal;
  if (upper === "Y" || upper === "YES" || upper === "TRUE") return "Y";
  if (upper === "N" || upper === "NO" || upper === "FALSE") return "N";
  return defaultVal;
}

function toBajajOptionalVal(val?: string): string {
  const trimmed = String(val ?? "").trim();
  const upper = trimmed.toUpperCase();
  if (
    !trimmed ||
    upper === "0" ||
    upper === "NOT APPLICABLE" ||
    upper === "NA"
  ) {
    return "";
  }
  return trimmed;
}

function toBajajCumulativeBonus(val?: string): string {
  const trimmed = String(val ?? "").trim();
  const upper = trimmed.toUpperCase();
  if (!trimmed || upper === "NOT APPLICABLE" || upper === "NA") {
    return "NA";
  }
  return trimmed;
}

function resolveDefaultPlanLabels(
  planVariant: BajajPlanVariant,
  subProductName?: string,
  subProductRaw?: Record<string, any>
): { planLabel: string; subPlanLabel: string } {
  const fallbackNumber =
    planVariant === "PLAN_1" ? "1" : planVariant === "PLAN_2" ? "2" : "9";
  const rawCandidate = String(
    subProductRaw?.plan ||
      subProductRaw?.sub_product_type ||
      subProductName ||
      `Plan ${fallbackNumber}`
  ).trim();
  const planMatch = /plan\s*(\d+)/i.exec(rawCandidate);
  const planLabel = planMatch
    ? `Plan ${planMatch[1]}`
    : rawCandidate || `Plan ${fallbackNumber}`;
  const subPlanLabel = String(
    subProductRaw?.sub_plan ||
      (planLabel.toUpperCase().startsWith("MHCP")
        ? planLabel
        : `MHCP ${planLabel}`)
  ).trim();

  return { planLabel, subPlanLabel };
}

function buildBajajRidersMap(
  values: BajajQuickFormValues,
  ridersList?: BajajRiderOption[],
  isPlanNine = true,
  effectiveSi?: string | number | null
): Record<string, string> {
  const flags = values.rider_flags || {};
  const airAmbApiAmount = ridersList?.find(
    (r) => r.flagKey === "addon25"
  )?.sum_insured;

  const isAirAmbulanceOn = flags.addon25 !== "N" && flags.addon135 !== "N";
  const extAidPayload = buildExternalMedicalAidPayload(
    isPlanNine,
    effectiveSi ?? values.sum_insured
  );

  return {
    addon23: values.addon23 === "Y" || flags.addon23 === "Y" ? "Y" : "N",
    addon24: values.addon24 === "N" || flags.addon24 === "N" ? "N" : "Y",
    addon25: "N",
    globalCover:
      flags.globalCover === "Y"
        ? values.rider_amounts?.globalCover || "Y"
        : flags.globalCover || "",
    memaddflag: "Y",
    asthma: flags.asthma === "Y" ? "Y" : "N",
    cholesterol: flags.cholesterol === "Y" ? "Y" : "N",
    hypertension: flags.hypertension === "Y" ? "Y" : "N",
    diabetes: flags.diabetes === "Y" ? "Y" : "N",
    obesity: flags.obesity === "Y" ? "Y" : "N",
    addon35: isAirAmbulanceOn
      ? values.rider_amounts?.addon25 ||
        values.rider_amounts?.addon35 ||
        airAmbApiAmount ||
        "1000000"
      : "",
    addon135: isAirAmbulanceOn ? "Y" : "N",
    ageShield: flags.ageShield === "Y" ? "Y" : "N",
    consumablesPlus: flags.consumablesPlus === "N" ? "N" : "Y",
    costOfPrescribedExternalMedicalAid:
      extAidPayload.costOfPrescribedExternalMedicalAid,
    costOfPrescribedExternalMedicalAid1:
      extAidPayload.costOfPrescribedExternalMedicalAid1,
    healthLimitless: flags.healthLimitless === "N" ? "N" : "Y",
    nRInsure: flags.nRInsure === "Y" ? "Y" : "N",
    smartTenure: flags.smartTenure === "Y" ? "Y" : flags.smartTenure || "",
    stepUpBenefit: flags.stepUpBenefit === "Y" ? "Y" : "N",
    instaShield: flags.instaShield === "Y" ? "Y" : "N",
    noneOfTheAbove: flags.noneOfTheAbove || "Yes",
  };
}

/**
 * Shared parameterized core for Bajaj Quick Quotation payload builders
 * across Plan 1 / Plan 2 / Plan 9 and Floater (FAMILY) / Individual variants.
 */
export function buildBajajVariantPayload(
  values: BajajQuickFormValues,
  config: BajajVariantConfig,
  previousPayload?: Record<string, any> | null,
  options?: BajajPayloadBuildOptions
): Record<string, any> {
  const isFamily = config.familyType === "FAMILY";
  const isPlan9 = config.planVariant === "PLAN_9";
  const orderedMembers = getOrderedMembersSelfFirst(values.members);

  const hasSpouse = orderedMembers.some((m) =>
    isBajajSpouseRelationValue(m.relation)
  );
  const memberHasSelf = orderedMembers.some(
    (m) => normalizeBajajRelationValue(m.relation) === "SELF"
  );
  const hasSelfCover =
    values.selfcoveredflag !== undefined
      ? values.selfcoveredflag === true ||
        String(values.selfcoveredflag).toUpperCase() === "Y"
      : memberHasSelf;
  const isSelfCoverFlag: "Y" | "N" = hasSelfCover ? "Y" : "N";
  const isProposerFlag: "Y" | "N" = hasSelfCover ? "N" : "Y";

  const subProductRaw = options?.subProductRaw;
  const { planLabel, subPlanLabel } = resolveDefaultPlanLabels(
    config.planVariant,
    options?.subProductName,
    subProductRaw
  );
  const productCode = String(
    options?.productCode ||
      subProductRaw?.product_code ||
      previousPayload?.product_code ||
      "8457"
  ).trim();

  const durationNum = toNumericValue(values.duration) || 1;
  const policyPeriod = String(
    subProductRaw?.policy_period || durationNum * 1200
  );

  const primarySi = isFamily
    ? values.sum_insured
    : orderedMembers[0]?.sum_insured || values.sum_insured;
  const ridersObject = buildBajajRidersMap(
    values,
    options?.ridersList,
    isPlan9,
    primarySi
  );

  const pedPeriod = values.ped_waiting_period || "36";
  const preHosp = values.pre_hospitalization_expense || "60";
  const postHosp = values.post_hospitalization_expense || "90";
  const specDisease = values.specific_disease_waiting_period || "12";

  const consumableYN = toBajajYN(values.consumable, "N");
  const voluntaryCoPay = toBajajOptionalVal(values.voluntary_co_pay);
  const voluntaryDeductible = toBajajOptionalVal(values.deductible);
  const cumulativeBonus = toBajajCumulativeBonus(
    values.cumulative_bonus_options
  );
  const superCumulativeBonus = toBajajOptionalVal(
    values.super_cumulative_bonus
  );
  const procSubLimitYN = toBajajYN(values.procedure_wise_sub_limit, "N");
  const doubleSiYN = toBajajYN(values.double_sum_insured_benefit, "N");

  const plan9Meta: Record<string, string> | undefined = isPlan9
    ? {
        consumable: consumableYN,
        voluntary_co_pay: voluntaryCoPay,
        cumulative_bonus_options: cumulativeBonus,
        procedure_wise_sub_limit: procSubLimitYN,
        double_sum_insured_benefit: doubleSiYN,
        super_cumulative_bonus_options: superCumulativeBonus,
        voluntary_aggregate_deductible: voluntaryDeductible,
      }
    : undefined;

  const bajajJsonPayload: Record<string, any> = {
    roomRent: values.roomRent || "Actual",
    ped_waiting_period: pedPeriod,
    pre_hospitalization: preHosp,
    pre_hospitalization_expense: preHosp,
    post_hospitalization: postHosp,
    post_hospitalization_expense: postHosp,
    specific_disease_waiting: specDisease,
    specific_disease_waiting_period: specDisease,
    isselfcover: isSelfCoverFlag,
    selfcoveredflag: isSelfCoverFlag,
    is_proposer: isProposerFlag,
    riders: ridersObject,
    ...(plan9Meta
      ? {
          voluntary_co_pay: voluntaryCoPay,
          voluntary_aggregate_deductible: voluntaryDeductible,
          consumable: consumableYN,
          super_cumulative_bonus_options: superCumulativeBonus,
          cumulative_bonus_options: cumulativeBonus,
          procedure_wise_sub_limit: procSubLimitYN,
          double_sum_insured_benefit: doubleSiYN,
          plan_9: plan9Meta,
        }
      : {}),
  };

  const bajajJsonMembersPayload: Record<string, any> = {
    ...bajajJsonPayload,
    ...ridersObject,
  };

  const membersPayload = orderedMembers.map((m, idx) => {
    const resolvedSi = toNumericValue(
      isFamily ? values.sum_insured : m.sum_insured
    );
    const normalizedRel = normalizeBajajRelationValue(m.relation);
    const memberIsSelfCover: "Y" | "N" = hasSelfCover ? "Y" : "N";
    const memberIsProposer: "Y" | "N" =
      !hasSelfCover && (idx === 0 || normalizedRel === "SELF") ? "Y" : "N";

    const memberRiders = isFamily
      ? ridersObject
      : buildBajajRidersMap(values, options?.ridersList, isPlan9, resolvedSi);

    const resolvedDobStr =
      (m.dob || "").trim() || generateRandomDobFromAge(m.age);
    const resolvedAgeNum =
      String(m.age ?? "").trim() !== ""
        ? toNumericValue(m.age)
        : toNumericValue(ageFromDob(resolvedDobStr));

    return {
      dob: formatDobIso(resolvedDobStr),
      sum_insured: String(resolvedSi),
      relation: normalizedRel,
      isselfcover: memberIsSelfCover,
      is_proposer: memberIsProposer,
      member_id: idx + 1,
      name: (m.name || `MEMBER ${idx + 1}`).toUpperCase(),
      age: resolvedAgeNum,
      gender: (m.gender || inferBajajGenderValue(normalizedRel)).toUpperCase(),
      is_head: idx === 0,
      ...(m.height ? { height: m.height } : {}),
      ...(m.weight ? { weight: m.weight } : {}),
      ...(m.bmi ? { bmi: m.bmi } : {}),
      riders: memberRiders,
      ...(plan9Meta ? { plan_9: plan9Meta } : {}),
      bajaj_json: {
        ...bajajJsonPayload,
        riders: memberRiders,
      },
    };
  });

  const resolvedZone =
    getZoneCodeValue(values.zone) ||
    values.zone ||
    previousPayload?.zone ||
    "1";

  const businessTypeCode =
    values.business_type === "PORTABILITY" ? "PORT" : "NEW";

  const cleanPrevious = { ...(previousPayload || {}) };
  delete cleanPrevious.pincode;
  if (!isPlan9) {
    delete cleanPrevious.plan_9;
  }

  return {
    ...cleanPrevious,
    company_type: "BAJAJ",
    business_type: businessTypeCode,
    product_code: productCode,
    policy_period: policyPeriod,
    plan: planLabel,
    sub_plan: subPlanLabel,
    zone: resolvedZone,
    duration: durationNum,
    family_type: config.familyType,
    marital_status: hasSpouse ? "M" : "S",
    pin_code: String(values.pincode || "").trim(),
    insurance_company_uuid: values.company_uuid,
    product_category_uuid: values.category_uuid,
    product_uuid: values.product_uuid,
    sub_product_uuid: values.sub_product_uuid,
    sub_product_type: planLabel,
    isselfcover: isSelfCoverFlag,
    selfcoveredflag: isSelfCoverFlag,
    is_proposer: isProposerFlag,
    city: values.city || previousPayload?.city || "",
    state: values.state || previousPayload?.state || "",
    installment: values.payment_frequency || "FULL",
    sum_insured: isFamily
      ? String(toNumericValue(values.sum_insured))
      : String(membersPayload[0]?.sum_insured || "0"),
    bajaj_json: bajajJsonPayload,
    bajaj_json_members: bajajJsonMembersPayload,
    riders: ridersObject,
    ...(plan9Meta ? { plan_9: plan9Meta } : {}),
    members: membersPayload,
  };
}
