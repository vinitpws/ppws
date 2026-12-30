import {
  ageFromDob,
  computeBmi,
  getNumericSumInsured,
  toNumericValue,
} from "@/helpers/quotation.helper";

function formatBajajFullDobDDMMYYYY(dob: string): string {
  const trimmed = String(dob ?? "").trim();
  const isoMatch = /^(\d{4})[-\/](\d{2})[-\/](\d{2})$/.exec(trimmed);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }
  const dmyMatch = /^(\d{2})[-\/](\d{2})[-\/](\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    return `${dmyMatch[1]}/${dmyMatch[2]}/${dmyMatch[3]}`;
  }
  return trimmed.replace(/-/g, "/");
}
import {
  getZoneCodeValue,
  processPincodeWithSelection,
  type ParsedPincodeData,
  type PincodeApiResponse,
} from "@/utils/zone.utils";
import { buildExternalMedicalAidPayload } from "@/utils/external-medical-aid";
import {
  resolveOccupationCode,
  resolveOccupationLabel,
} from "@/components/policy/bajaj/bajaj-proposal.utils";
import { BAJAJ_PRODUCT_CODES } from "@/components/quotation/full/bajaj/bajaj-full.constants";
import {
  detectIsPlan1,
  normalizeBajajFullRelation,
} from "@/components/quotation/full/bajaj/bajaj-full.initial";
import { isBajajSpouseRelation } from "@/components/quotation/full/bajaj/bajaj-full.validation";
import type {
  BajajFullFormValues,
  BajajFullMemberForm,
  BajajMedicalConditions,
  BajajOccupationOption,
} from "@/types/full-quotation";
import type { BajajRiderOption } from "@/types/quick-quotation";

export type BajajFullPlanVariant = "PLAN_1" | "PLAN_9";

export interface BajajFullPayloadOptions {
  subProductName?: string;
  productCode?: string;
  subProductRaw?: Record<string, any>;
  ridersList?: BajajRiderOption[];
  occupationsList?: BajajOccupationOption[];
  sumInsuredOptions?: Array<{ label: string; value: string }>;
  previousPayload?: Record<string, any> | null;
}

/**
 * Processes Bajaj pincode API response into city, state, zone code ("1"/"2"/"3"), and post offices.
 */
export function processPincodeResponse(
  apiData: PincodeApiResponse | null | undefined,
  selectedPostOfficeIndex = 0
): ParsedPincodeData | null {
  return processPincodeWithSelection(apiData, selectedPostOfficeIndex);
}

/**
 * Orders members with `SELF` first, or `is_head` first when Self is not covered.
 */
export function getOrderedMembers(
  members: BajajFullMemberForm[] = []
): BajajFullMemberForm[] {
  const selfIdx = members.findIndex(
    (m) => normalizeBajajFullRelation(m.relation) === "SELF"
  );
  if (selfIdx > 0) {
    return [members[selfIdx], ...members.filter((_, i) => i !== selfIdx)];
  }
  if (selfIdx === 0) return members;

  const headIdx = members.findIndex((m) => m.is_head);
  if (headIdx > 0) {
    return [members[headIdx], ...members.filter((_, i) => i !== headIdx)];
  }
  return members;
}

/**
 * Automatically sets `marital_status = "M"` on both Self and Spouse when Spouse is added/selected.
 */
export function applyMarriedStatusForSelfSpouse(
  members: BajajFullMemberForm[],
  changedIndex: number,
  nextRelation: string
): BajajFullMemberForm[] {
  const rel = normalizeBajajFullRelation(nextRelation);
  const next = [...members];

  if (isBajajSpouseRelation(rel)) {
    next[changedIndex] = {
      ...next[changedIndex],
      marital_status: next[changedIndex].marital_status || "M",
    };
    const selfIdx = next.findIndex(
      (m, i) => i !== changedIndex && normalizeBajajFullRelation(m.relation) === "SELF"
    );
    if (selfIdx >= 0 && !next[selfIdx].marital_status) {
      next[selfIdx] = { ...next[selfIdx], marital_status: "M" };
    }
  } else if (rel === "SELF") {
    const hasSpouse = next.some(
      (m, i) => i !== changedIndex && isBajajSpouseRelation(m.relation)
    );
    if (hasSpouse && !next[changedIndex].marital_status) {
      next[changedIndex] = { ...next[changedIndex], marital_status: "M" };
    }
  }

  return next;
}

function toBajajOptionalYN(val?: string): string {
  const upper = String(val ?? "").trim().toUpperCase();
  if (upper === "Y" || upper === "YES" || upper === "TRUE") return "Y";
  return "";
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

function resolveMedicalConditionFlags(
  mc?: BajajMedicalConditions,
  instaShieldEnabled = false
) {
  if (!instaShieldEnabled || !mc) {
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
  const hasAny =
    mc.asthma ||
    mc.cholesterol ||
    mc.hypertension ||
    mc.diabetes ||
    mc.obesity ||
    mc.hypothyroidism;
  return {
    asthma: mc.asthma ? "Y" : "N",
    cholesterol: mc.cholesterol ? "Y" : "N",
    hypertension: mc.hypertension ? "Y" : "N",
    diabetes: mc.diabetes ? "Y" : "N",
    obesity: mc.obesity ? "Y" : "N",
    hypothyroidism: mc.hypothyroidism ? "Y" : "N",
    noneOfTheAbove: !hasAny && mc.noneOfTheAbove ? "Yes" : "No",
  };
}

export function buildBajajFloaterMemberRidersMap(
  overrideFlags?: Record<string, string>,
  overrideMedical?: BajajMedicalConditions,
  allowInstaShield = true
): Record<string, string> {
  const flags = overrideFlags || {};
  const instaShieldOn = allowInstaShield && flags.instaShield === "Y";
  const med = resolveMedicalConditionFlags(overrideMedical, instaShieldOn);
  return {
    instaShield: instaShieldOn ? "Y" : "N",
    asthma: med.asthma,
    cholesterol: med.cholesterol,
    hypertension: med.hypertension,
    diabetes: med.diabetes,
    obesity: med.obesity,
    hypothyroidism: med.hypothyroidism,
    noneOfTheAbove: med.noneOfTheAbove,
  };
}

export function buildBajajFullRidersMap(
  values: BajajFullFormValues,
  ridersList?: BajajRiderOption[],
  overrideFlags?: Record<string, string>,
  overrideMedical?: BajajMedicalConditions,
  options?: {
    isPlanNine?: boolean;
    sumInsured?: string | number | null;
    isFamily?: boolean;
  }
): Record<string, string> {
  const flags = { ...(values.rider_flags || {}), ...(overrideFlags || {}) };
  const isPlanNine = options?.isPlanNine ?? true;
  const isFamily = options?.isFamily ?? values.family_type === "FAMILY";
  const effectiveSi = options?.sumInsured ?? values.sum_insured;
  const airAmbApiAmount = ridersList?.find(
    (r) => r.flagKey === "addon25"
  )?.sum_insured;

  const isAirAmbulanceOn = flags.addon25 !== "N" && flags.addon135 !== "N";
  const instaShieldOn = flags.instaShield === "Y";
  const med = resolveMedicalConditionFlags(
    overrideMedical ?? values.medical_conditions,
    instaShieldOn
  );
  const extAidPayload = buildExternalMedicalAidPayload(isPlanNine, effectiveSi);

  const isGlobalCoverOn =
    Boolean(flags.globalCover) && flags.globalCover !== "N";

  const basePolicyRiders: Record<string, string> = {
    addon23: flags.addon23 === "Y" ? "Y" : "N",
    addon24: flags.addon24 === "N" ? "N" : "Y",
    addon25: "N",
    globalCover: isGlobalCoverOn ? "Y" : "",
    memaddflag: isFamily ? "Y" : "N",
    addon35: isAirAmbulanceOn
      ? values.rider_amounts?.addon35 ||
        values.rider_amounts?.addon25 ||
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
    return basePolicyRiders;
  }

  return {
    addon23: basePolicyRiders.addon23,
    addon24: basePolicyRiders.addon24,
    addon25: basePolicyRiders.addon25,
    globalCover: basePolicyRiders.globalCover,
    memaddflag: "N",
    asthma: med.asthma,
    cholesterol: med.cholesterol,
    hypertension: med.hypertension,
    diabetes: med.diabetes,
    obesity: med.obesity,
    hypothyroidism: med.hypothyroidism,
    addon35: basePolicyRiders.addon35,
    addon135: basePolicyRiders.addon135,
    ageShield: basePolicyRiders.ageShield,
    consumablesPlus: basePolicyRiders.consumablesPlus,
    costOfPrescribedExternalMedicalAid:
      basePolicyRiders.costOfPrescribedExternalMedicalAid,
    costOfPrescribedExternalMedicalAid1:
      basePolicyRiders.costOfPrescribedExternalMedicalAid1,
    healthLimitless: basePolicyRiders.healthLimitless,
    nRInsure: basePolicyRiders.nRInsure,
    smartTenure: basePolicyRiders.smartTenure,
    stepUpBenefit: basePolicyRiders.stepUpBenefit,
    instaShield: instaShieldOn ? "Y" : "N",
    noneOfTheAbove: med.noneOfTheAbove,
  };
}

export function buildBajajFullVariantPayload(
  values: BajajFullFormValues,
  config: {
    planVariant: BajajFullPlanVariant;
    familyType: "FAMILY" | "INDIVIDUAL";
  },
  options?: BajajFullPayloadOptions
): Record<string, any> {
  const isFamily = config.familyType === "FAMILY";
  const isPlan9 = config.planVariant === "PLAN_9";
  const orderedMembers = getOrderedMembers(values.members);
  const sumInsuredOptions = options?.sumInsuredOptions ?? [];
  const occupationsList = options?.occupationsList ?? [];

  const hasSpouse = orderedMembers.some((m) =>
    isBajajSpouseRelation(m.relation)
  );
  const hasSelfCover =
    Boolean(values.selfcoveredflag) ||
    orderedMembers.some(
      (m) => normalizeBajajFullRelation(m.relation) === "SELF"
    );
  const isSelfCoverFlag: "Y" | "N" = hasSelfCover ? "Y" : "N";
  const isProposerFlag: "Y" | "N" = hasSelfCover ? "N" : "Y";

  const subProductRaw = options?.subProductRaw;
  const rawPlanCandidate = String(
    subProductRaw?.plan ||
      subProductRaw?.sub_product_type ||
      options?.subProductName ||
      values.plan ||
      ""
  ).trim();
  const planMatch = /plan\s*(\d+)/i.exec(rawPlanCandidate);
  const fallbackNum = isPlan9 ? "9" : "1";
  const planLabel = planMatch ? `Plan ${planMatch[1]}` : `Plan ${fallbackNum}`;
  const subPlanLabel = String(
    subProductRaw?.sub_plan || `MHCP ${planLabel}`
  ).trim();

  const productCode = isFamily
    ? options?.productCode ||
      values.product_code ||
      subProductRaw?.product_code ||
      BAJAJ_PRODUCT_CODES.FAMILY
    : options?.productCode ||
      values.product_code ||
      subProductRaw?.product_code ||
      BAJAJ_PRODUCT_CODES.INDIVIDUAL;

  const durationNum = toNumericValue(values.duration) || 1;
  const policyPeriod = String(
    values.policy_period || subProductRaw?.policy_period || durationNum * 1200
  );

  const primaryPolicySi = isFamily
    ? values.sum_insured
    : orderedMembers.find(
        (m) => normalizeBajajFullRelation(m.relation) !== "PROPOSER"
      )?.sum_insured ||
      orderedMembers[0]?.sum_insured ||
      values.sum_insured;

  const policyRidersObject = buildBajajFullRidersMap(
    values,
    options?.ridersList,
    undefined,
    undefined,
    {
      isPlanNine: isPlan9,
      sumInsured: primaryPolicySi,
      isFamily,
    }
  );

  const pedPeriod = values.ped_waiting_period || "36";
  const preHosp = values.pre_hospitalization || "60";
  const postHosp = values.post_hospitalization || "90";
  const specDisease =
    values.specific_disease_waiting ||
    (values.business_type === "PORT" ? "24" : "12");

  const consumableYN = toBajajOptionalYN(values.consumable);
  const voluntaryCoPay = toBajajOptionalVal(values.voluntary_co_pay);
  const voluntaryDeductible = toBajajOptionalVal(
    values.voluntary_aggregate_deductible
  );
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
    riders: policyRidersObject,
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
    ...policyRidersObject,
  };

  const membersPayload = orderedMembers.map((m, idx) => {
    const normalizedRel = normalizeBajajFullRelation(m.relation);
    const isProposerOnly = normalizedRel === "PROPOSER";
    const resolvedSi = isProposerOnly
      ? 0
      : getNumericSumInsured(
          isFamily ? values.sum_insured : m.sum_insured,
          sumInsuredOptions
        );

    const computedBmi = m.bmi || computeBmi(m.height, m.weight);
    const monthlyIncomeNum = toNumericValue(m.monthly_income);
    const grossIncomeNum = Math.round(monthlyIncomeNum * 12);
    const resolvedOccCode = resolveOccupationCode(m, occupationsList);
    const occupationLabel = resolveOccupationLabel(m, occupationsList);

    const memberSelfCoverFlag: "Y" | "N" = isProposerOnly ? "N" : "Y";
    const memberIsProposer: "Y" | "N" =
      isProposerOnly || (!hasSelfCover && (m.is_proposer || m.is_head))
        ? "Y"
        : "N";
    const memberAgeNum = toNumericValue(ageFromDob(m.dob) || m.age);
    const allowInstaShield = !isProposerOnly && memberAgeNum <= 55;

    const memberRidersObj = isFamily
      ? buildBajajFloaterMemberRidersMap(
          m.rider_flags,
          m.medical_conditions,
          allowInstaShield
        )
      : buildBajajFullRidersMap(
          values,
          options?.ridersList,
          m.rider_flags,
          m.medical_conditions,
          {
            isPlanNine: isPlan9,
            sumInsured: resolvedSi > 0 ? resolvedSi : values.sum_insured,
            isFamily: false,
          }
        );

    const memberBajajJson = isFamily
      ? {
          isselfcover: memberSelfCoverFlag,
          selfcoveredflag: memberSelfCoverFlag,
          is_proposer: memberIsProposer,
          riders: memberRidersObj,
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
          isselfcover: memberSelfCoverFlag,
          selfcoveredflag: memberSelfCoverFlag,
          is_proposer: memberIsProposer,
          ...(plan9Meta ? { plan_9: plan9Meta } : {}),
          occupation: occupationLabel,
          occupation_code: resolvedOccCode,
          monthly_income: String(monthlyIncomeNum || 0),
          gross_income: String(grossIncomeNum || 0),
          riders: memberRidersObj,
        };

    const fullName = [m.first_name, m.middle_name, m.last_name]
      .map((s) => s.trim())
      .filter(Boolean)
      .join(" ")
      .toUpperCase();

    return {
      company_type: "BAJAJ",
      member_id: idx + 1,
      first_name: m.first_name.trim().toUpperCase(),
      middle_name: m.middle_name.trim().toUpperCase(),
      last_name: m.last_name.trim().toUpperCase(),
      name: fullName || `MEMBER ${idx + 1}`,
      dob: formatBajajFullDobDDMMYYYY(m.dob),
      age: memberAgeNum,
      gender: (m.gender || "M").toUpperCase(),
      marital_status: m.marital_status || (hasSpouse ? "M" : "S"),
      relation: normalizedRel.toUpperCase(),
      occupation_code: resolvedOccCode,
      occupation: occupationLabel,
      monthly_income: String(monthlyIncomeNum || 0),
      gross_income: String(grossIncomeNum || 0),
      height: m.height.trim(),
      weight: m.weight.trim(),
      bmi: computedBmi,
      is_head: Boolean(m.is_head),
      is_proposer: memberIsProposer,
      isselfcover: memberSelfCoverFlag,
      mobile: m.mobile ? m.mobile.replace(/\D/g, "") : "",
      alternate_mobile: m.alternate_mobile
        ? m.alternate_mobile.replace(/\D/g, "")
        : "",
      email: m.email.trim(),
      is_smoking: m.is_smoking ? "Y" : "N",
      is_tobacco: m.is_tobacco ? "Y" : "N",
      sum_insured: String(resolvedSi),
      riders: memberRidersObj,
      ...(!isFamily && plan9Meta ? { plan_9: plan9Meta } : {}),
      bajaj_json: memberBajajJson,
    };
  });

  const resolvedZone =
    getZoneCodeValue(values.zone) ||
    values.zone ||
    options?.previousPayload?.zone ||
    "1";

  const headMember =
    membersPayload.find((m) => m.is_head) || membersPayload[0];

  const cleanPrevious = { ...(options?.previousPayload || {}) };
  delete cleanPrevious.pincode;
  delete cleanPrevious.bajaj_json;
  delete cleanPrevious.bajaj_json_members;
  delete cleanPrevious.plan_9;
  delete cleanPrevious.riders;

  const headIncomeNum = toNumericValue(
    (orderedMembers.find((m) => m.is_head) || orderedMembers[0])?.monthly_income
  );

  return {
    ...cleanPrevious,
    company_type: "BAJAJ",
    quotation_platform: "WEB",
    business_type: values.business_type === "PORT" ? "PORT" : "NEW",
    category: values.category_uuid,
    product: values.product_uuid,
    product_code: productCode,
    policy_period: policyPeriod,
    plan: planLabel,
    sub_plan: subPlanLabel,
    zone: resolvedZone,
    duration: durationNum,
    family_type: config.familyType,
    marital_status: headMember?.marital_status || (hasSpouse ? "M" : "S"),
    pin_code: values.pin_code.trim(),
    city: values.city.trim(),
    state: values.state.trim(),
    insurance_company_uuid: values.company_uuid,
    product_category_uuid: values.category_uuid,
    product_uuid: values.product_uuid,
    sub_product_uuid: values.sub_product_uuid,
    sub_product_type: planLabel,
    isselfcover: isSelfCoverFlag,
    selfcoveredflag: isSelfCoverFlag,
    is_proposer: isProposerFlag,
    roomRent: values.roomRent || "Actual",
    ped_waiting_period: pedPeriod,
    pre_hospitalization: preHosp,
    post_hospitalization: postHosp,
    specific_disease_waiting: specDisease,
    voluntary_aggregate_deductible: voluntaryDeductible,
    consumable: consumableYN,
    super_cumulative_bonus_options: superCumulativeBonus,
    cumulative_bonus_options: cumulativeBonus,
    procedure_wise_sub_limit: procSubLimitYN,
    double_sum_insured_benefit: doubleSiYN,
    voluntary_co_pay: voluntaryCoPay,
    gross_income: headIncomeNum || 50000,
    installment: values.payment_frequency || "FULL",
    ...(isFamily
      ? {
          sum_insured: String(
            getNumericSumInsured(values.sum_insured, sumInsuredOptions)
          ),
          bajaj_json: bajajJsonPayload,
          bajaj_json_members: bajajJsonMembersPayload,
          riders: policyRidersObject,
          ...(plan9Meta ? { plan_9: plan9Meta } : {}),
        }
      : {}),
    members: membersPayload,
  };
}

export function resolveBajajFullPlanVariant(
  subProductName?: string,
  subProductRaw?: Record<string, any>
): BajajFullPlanVariant {
  return detectIsPlan1(subProductName, subProductRaw) ? "PLAN_1" : "PLAN_9";
}
