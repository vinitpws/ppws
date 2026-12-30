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

function toBajajOptionalYN(val?: string): string {
  const upper = String(val ?? "").trim().toUpperCase();
  if (upper === "Y" || upper === "YES" || upper === "TRUE") return "Y";
  return "";
}

function resolveQuickMedicalConditionFlags(
  member: BajajQuickMemberForm | undefined,
  policyFlags: Record<string, string>,
  policyMedical: BajajQuickFormValues["medical_conditions"],
  instaShieldEnabled: boolean
) {
  if (!instaShieldEnabled) {
    return {
      asthma: "N",
      cholesterol: "N",
      hypertension: "N",
      diabetes: "N",
      obesity: "N",
      hypothyroidism: "N",
      noneOfTheAbove: "Yes",
    };
  }
  const mc = member?.medical_conditions ?? policyMedical;
  const legacyCond = member?.insta_shield_conditions;
  const condFromFlags = {
    asthma:
      mc?.asthma ??
      (String(legacyCond?.asthma ?? policyFlags.asthma ?? "").toUpperCase() ===
        "Y"),
    cholesterol:
      mc?.cholesterol ??
      (String(
        legacyCond?.cholesterol ?? policyFlags.cholesterol ?? ""
      ).toUpperCase() === "Y"),
    hypertension:
      mc?.hypertension ??
      (String(
        legacyCond?.hypertension ?? policyFlags.hypertension ?? ""
      ).toUpperCase() === "Y"),
    diabetes:
      mc?.diabetes ??
      (String(
        legacyCond?.diabetes ?? policyFlags.diabetes ?? ""
      ).toUpperCase() === "Y"),
    obesity:
      mc?.obesity ??
      (String(legacyCond?.obesity ?? policyFlags.obesity ?? "").toUpperCase() ===
        "Y"),
    hypothyroidism:
      mc?.hypothyroidism ??
      (String(
        legacyCond?.hypothyroidism ?? policyFlags.hypothyroidism ?? ""
      ).toUpperCase() === "Y"),
  };
  const hasAny = Object.values(condFromFlags).some(Boolean);
  return {
    asthma: condFromFlags.asthma ? "Y" : "N",
    cholesterol: condFromFlags.cholesterol ? "Y" : "N",
    hypertension: condFromFlags.hypertension ? "Y" : "N",
    diabetes: condFromFlags.diabetes ? "Y" : "N",
    obesity: condFromFlags.obesity ? "Y" : "N",
    hypothyroidism: condFromFlags.hypothyroidism ? "Y" : "N",
    noneOfTheAbove: !hasAny ? "Yes" : "No",
  };
}

function buildBajajQuickFloaterMemberRidersMap(
  member: BajajQuickMemberForm,
  values: BajajQuickFormValues,
  allowInstaShield = true
): Record<string, string> {
  const flags = { ...(values.rider_flags || {}), ...(member.rider_flags || {}) };
  const instaRaw = member.instaShield ?? flags.instaShield ?? "N";
  const instaOn = allowInstaShield && String(instaRaw).toUpperCase() === "Y";
  const med = resolveQuickMedicalConditionFlags(
    member,
    flags,
    values.medical_conditions,
    instaOn
  );
  return {
    instaShield: instaOn ? "Y" : "N",
    asthma: med.asthma,
    cholesterol: med.cholesterol,
    hypertension: med.hypertension,
    diabetes: med.diabetes,
    obesity: med.obesity,
    hypothyroidism: med.hypothyroidism,
    noneOfTheAbove: med.noneOfTheAbove,
  };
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
  effectiveSi?: string | number | null,
  isFamily = true,
  memberOverride?: BajajQuickMemberForm
): Record<string, string> {
  const flags = {
    ...(values.rider_flags || {}),
    ...(memberOverride?.rider_flags || {}),
  };
  const airAmbApiAmount = ridersList?.find(
    (r) => r.flagKey === "addon25"
  )?.sum_insured;

  const isAirAmbulanceOn = flags.addon25 !== "N" && flags.addon135 !== "N";
  const extAidPayload = buildExternalMedicalAidPayload(
    isPlanNine,
    effectiveSi ?? values.sum_insured
  );

  const policyRiders: Record<string, string> = {
    addon23: values.addon23 === "Y" || flags.addon23 === "Y" ? "Y" : "N",
    addon24: values.addon24 === "N" || flags.addon24 === "N" ? "N" : "Y",
    addon25: "N",
    globalCover:
      flags.globalCover === "Y"
        ? values.rider_amounts?.globalCover || "Y"
        : flags.globalCover && flags.globalCover !== "N"
          ? flags.globalCover
          : "",
    memaddflag: isFamily ? "Y" : "N",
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
    smartTenure:
      flags.smartTenure === "Y"
        ? "Y"
        : flags.smartTenure && flags.smartTenure !== "N"
          ? flags.smartTenure
          : "",
    stepUpBenefit: flags.stepUpBenefit === "Y" ? "Y" : "N",
  };

  if (isFamily) {
    return policyRiders;
  }

  const instaOn =
    String(
      memberOverride?.instaShield ?? flags.instaShield ?? "N"
    ).toUpperCase() === "Y";
  const med = resolveQuickMedicalConditionFlags(
    memberOverride,
    flags,
    values.medical_conditions,
    instaOn
  );

  return {
    addon23: policyRiders.addon23,
    addon24: policyRiders.addon24,
    addon25: policyRiders.addon25,
    globalCover: policyRiders.globalCover,
    memaddflag: "N",
    asthma: med.asthma,
    cholesterol: med.cholesterol,
    hypertension: med.hypertension,
    diabetes: med.diabetes,
    obesity: med.obesity,
    hypothyroidism: med.hypothyroidism,
    addon35: policyRiders.addon35,
    addon135: policyRiders.addon135,
    ageShield: policyRiders.ageShield,
    consumablesPlus: policyRiders.consumablesPlus,
    costOfPrescribedExternalMedicalAid:
      policyRiders.costOfPrescribedExternalMedicalAid,
    costOfPrescribedExternalMedicalAid1:
      policyRiders.costOfPrescribedExternalMedicalAid1,
    healthLimitless: policyRiders.healthLimitless,
    nRInsure: policyRiders.nRInsure,
    smartTenure: policyRiders.smartTenure,
    stepUpBenefit: policyRiders.stepUpBenefit,
    instaShield: instaOn ? "Y" : "N",
    noneOfTheAbove: med.noneOfTheAbove,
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
      (isFamily ? "8457" : "8456")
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
    primarySi,
    isFamily
  );

  const pedPeriod = values.ped_waiting_period || "36";
  const preHosp = values.pre_hospitalization_expense || "60";
  const postHosp = values.post_hospitalization_expense || "90";
  const specDisease = values.specific_disease_waiting_period || "12";

  const consumableYN = toBajajOptionalYN(values.consumable);
  const voluntaryCoPay = toBajajOptionalVal(values.voluntary_co_pay);
  const voluntaryDeductible = toBajajOptionalVal(values.deductible);
  const cumulativeBonus = toBajajCumulativeBonus(
    values.cumulative_bonus_options
  );
  const superCumulativeBonus = toBajajOptionalVal(
    values.super_cumulative_bonus
  );
  const procSubLimitYN = toBajajOptionalYN(values.procedure_wise_sub_limit);
  const doubleSiYN = toBajajOptionalYN(values.double_sum_insured_benefit);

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
    ...(plan9Meta ? { plan_9: plan9Meta } : {}),
    riders: ridersObject,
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
    const isProposerOnly =
      normalizedRel === "PROPOSER" ||
      (!hasSelfCover && (idx === 0 || normalizedRel === "SELF"));
    const memberIsSelfCover: "Y" | "N" = isProposerOnly ? "N" : "Y";
    const memberIsProposer: "Y" | "N" = isProposerOnly ? "Y" : "N";

    const resolvedDobStr =
      (m.dob || "").trim() || generateRandomDobFromAge(m.age);
    const resolvedAgeNum =
      String(m.age ?? "").trim() !== ""
        ? toNumericValue(m.age)
        : toNumericValue(ageFromDob(resolvedDobStr));
    const allowInstaShield = !isProposerOnly && resolvedAgeNum <= 55;

    const memberRiders = isFamily
      ? buildBajajQuickFloaterMemberRidersMap(m, values, allowInstaShield)
      : buildBajajRidersMap(
          values,
          options?.ridersList,
          isPlan9,
          resolvedSi,
          false,
          m
        );

    const rawMemberName = (m.name || `MEMBER ${idx + 1}`).trim().toUpperCase();
    const nameParts = rawMemberName.split(/\s+/).filter(Boolean);
    const firstName = nameParts[0] || `MEMBER`;
    const lastName =
      nameParts.length > 1 ? nameParts.slice(1).join(" ") : String(idx + 1);

    const memberBajajJson = isFamily
      ? {
          isselfcover: memberIsSelfCover,
          selfcoveredflag: memberIsSelfCover,
          is_proposer: memberIsProposer,
          riders: memberRiders,
        }
      : {
          roomRent: values.roomRent || "Actual",
          ped_waiting_period: pedPeriod,
          pre_hospitalization: preHosp,
          pre_hospitalization_expense: preHosp,
          post_hospitalization: postHosp,
          post_hospitalization_expense: postHosp,
          specific_disease_waiting: specDisease,
          specific_disease_waiting_period: specDisease,
          isselfcover: memberIsSelfCover,
          selfcoveredflag: memberIsSelfCover,
          is_proposer: memberIsProposer,
          ...(plan9Meta ? { plan_9: plan9Meta } : {}),
          riders: memberRiders,
        };

    return {
      first_name: firstName,
      last_name: lastName,
      name: rawMemberName,
      dob: formatDobIso(resolvedDobStr),
      age: resolvedAgeNum,
      gender: (m.gender || inferBajajGenderValue(normalizedRel)).toUpperCase(),
      ...(isFamily ? { marital_status: hasSpouse ? "M" : "S" } : {}),
      relation: normalizedRel,
      is_head: idx === 0,
      sum_insured: String(resolvedSi),
      isselfcover: memberIsSelfCover,
      is_proposer: memberIsProposer,
      member_id: idx + 1,
      ...(m.height ? { height: m.height } : {}),
      ...(m.weight ? { weight: m.weight } : {}),
      ...(m.bmi ? { bmi: m.bmi } : {}),
      riders: memberRiders,
      ...(!isFamily && plan9Meta ? { plan_9: plan9Meta } : {}),
      bajaj_json: memberBajajJson,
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
  delete cleanPrevious.bajaj_json;
  delete cleanPrevious.bajaj_json_members;
  delete cleanPrevious.plan_9;
  delete cleanPrevious.riders;

  return {
    ...cleanPrevious,
    company_type: "BAJAJ",
    business_type: businessTypeCode,
    product_code: productCode,
    policy_period: policyPeriod,
    plan: planLabel,
    sub_plan: subPlanLabel,
    zone: resolvedZone,
    pin_code: String(values.pincode || "").trim(),
    duration: durationNum,
    family_type: config.familyType,
    ...(isFamily ? { marital_status: hasSpouse ? "M" : "S" } : {}),
    insurance_company_uuid: values.company_uuid,
    product_category_uuid: values.category_uuid,
    product_uuid: values.product_uuid,
    sub_product_uuid: values.sub_product_uuid,
    sub_product_type: planLabel,
    isselfcover: isSelfCoverFlag,
    selfcoveredflag: isSelfCoverFlag,
    is_proposer: isProposerFlag,
    gross_income: Number(values.gross_income) || 50000,
    city: values.city || previousPayload?.city || "",
    state: values.state || previousPayload?.state || "",
    installment: values.payment_frequency || "FULL",
    ...(isFamily
      ? {
          sum_insured: String(toNumericValue(values.sum_insured)),
          bajaj_json: bajajJsonPayload,
          bajaj_json_members: bajajJsonMembersPayload,
          riders: ridersObject,
          ...(plan9Meta ? { plan_9: plan9Meta } : {}),
        }
      : {}),
    members: membersPayload,
  };
}
