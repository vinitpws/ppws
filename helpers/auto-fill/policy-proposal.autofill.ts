import type { AppSelectOption } from "@/components/ui/app-select";
import { computePolicyEndDate } from "@/components/policy/gc/gc-proposal.utils";
import {
  autoFillNomineeDetails,
  computeBajajEndDate,
  detectIsBajajPlan9,
  getSpecificDiseaseWaiting,
  isBajajFloaterPlan,
} from "@/components/policy/bajaj/bajaj-proposal.utils";
import { applyPlan9CompulsoryRidersToMember } from "@/components/policy/bajaj/bajaj-rider.utils";
import type {
  BajajPlan9Values,
  BajajStep1Values,
  BajajStep2Values,
  BajajStep3Values,
  BajajStep41ManualValues,
  BajajStep4MemberValues,
  BajajStep6KycState,
} from "@/types/bajaj-proposal";
import type {
  GcDateParts,
  GcFibeApplicationValues,
  GcStep1ProposerValues,
  GcStep2AddressValues,
  GcStep3PlanValues,
  GcStep41Values,
  GcStep4MemberValues,
} from "@/types/gc-proposal";
import {
  createAutoFillTag,
  createSampleLogoPngFile,
  pickFirstOptionValue,
  pickPreferredSumInsured,
} from "./shared.autofill";

const SAMPLE_MEMBER_PRESETS = [
  {
    first_name: "RAJESH",
    middle_name: "KUMAR",
    last_name: "SHARMA",
    gender: "M",
    marital_status: "M",
    relation_bajaj: "SELF",
    relation_gc: "SELF",
    dob: { day: "15", month: "05", year: "1992" },
    height: "172",
    weight: "70",
    aadhaar: "234567890123",
    pan: "ABCDE1234F",
    income: "1200000",
    monthly_income: "100000",
  },
  {
    first_name: "PRIYA",
    middle_name: "RAJESH",
    last_name: "SHARMA",
    gender: "F",
    marital_status: "M",
    relation_bajaj: "SPOUSE",
    relation_gc: "SPOU",
    dob: { day: "20", month: "08", year: "1995" },
    height: "160",
    weight: "56",
    aadhaar: "345678901234",
    pan: "FGHIJ5678K",
    income: "600000",
    monthly_income: "50000",
  },
  {
    first_name: "AARAV",
    middle_name: "RAJESH",
    last_name: "SHARMA",
    gender: "M",
    marital_status: "S",
    relation_bajaj: "SON",
    relation_gc: "SON",
    dob: { day: "10", month: "03", year: "2018" },
    height: "128",
    weight: "28",
    aadhaar: "456789012345",
    pan: "KLMNO9012P",
    income: "",
    monthly_income: "",
  },
  {
    first_name: "ANANYA",
    middle_name: "RAJESH",
    last_name: "SHARMA",
    gender: "F",
    marital_status: "S",
    relation_bajaj: "DAUGHTER",
    relation_gc: "DAUG",
    dob: { day: "22", month: "11", year: "2020" },
    height: "110",
    weight: "20",
    aadhaar: "567890123456",
    pan: "PQRST3456U",
    income: "",
    monthly_income: "",
  },
] as const;

function getTodayDateParts(): GcDateParts {
  const now = new Date();
  return {
    day: String(now.getDate()).padStart(2, "0"),
    month: String(now.getMonth() + 1).padStart(2, "0"),
    year: String(now.getFullYear()),
  };
}

function getTodayIso(): string {
  const p = getTodayDateParts();
  return `${p.year}-${p.month}-${p.day}`;
}

export function createSampleProposalImageFile(
  filename = "sample-kyc-doc.png"
): File {
  return createSampleLogoPngFile(filename);
}

/**
 * Valid raw base64 PNG string for local-only CKYC document upload testing.
 */
export const SAMPLE_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgAAIAAAUAAen63NgAAAAASUVORK5CYII=";

/* -------------------------------------------------------------------------- */
/* GENERALI CENTRAL (GC) PROPOSAL AUTOFILL HELPERS                            */
/* -------------------------------------------------------------------------- */

export function getGcStep1AutoFillValues(options: {
  current: GcStep1ProposerValues;
  rmOptions: AppSelectOption[];
}): GcStep1ProposerValues {
  const { current, rmOptions } = options;
  const tag = createAutoFillTag();
  const rmUuid =
    current.rm_uuid && rmOptions.some((r) => r.value === current.rm_uuid)
      ? current.rm_uuid
      : pickFirstOptionValue(rmOptions);
  const rmName =
    rmOptions.find((r) => r.value === rmUuid)?.label || current.rm_name;

  return {
    ...current,
    client_status: current.client_status || "NEW",
    business_type: current.business_type || "NEW",
    plan_type: current.plan_type || "FLOATER",
    first_name: "RAJESH",
    middle_name: "KUMAR",
    last_name: "SHARMA",
    mobile: "9876543210",
    email: `rajesh.sharma.${tag}@primewealthcare.com`,
    rm_uuid: rmUuid,
    rm_name: rmName,
    pincode: "380015",
    gender: "M",
    dob: { day: "15", month: "05", year: "1992" },
    marital_status: "MARRIED",
    anniversary_date: { day: "12", month: "12", year: "2016" },
    ...(current.disable_group
      ? {}
      : {
          group_type: "new",
          group_name: "RAJESH KUMAR SHARMA",
        }),
  };
}

export function getGcStep2AutoFillValues(
  current: GcStep2AddressValues
): GcStep2AddressValues {
  const home = {
    flat_house_no: "A-402 SAPPHIRE RESIDENCY",
    area: "SATELLITE ROAD",
    landmark: "NEAR SHIVRANJANI CROSS",
    pincode: "380015",
    state: current.home.state || "GUJARAT",
    city: current.home.city || "AHMEDABAD",
  };
  const work = current.same_as_home
    ? { ...home }
    : {
        flat_house_no: "OFFICE 301 BUSINESS HUB",
        area: "NAVRANGPURA",
        landmark: "NEAR STADIUM CIRCLE",
        pincode: "380009",
        state: current.work.state || "GUJARAT",
        city: current.work.city || "AHMEDABAD",
      };

  return {
    ...current,
    home,
    work,
    reference_name: "SURESH PATEL",
    reference_mobile: "9825012345",
  };
}

export function getGcStep3AutoFillValues(options: {
  current: GcStep3PlanValues;
  agencyOptions: AppSelectOption[];
  subProductOptions: AppSelectOption[];
}): GcStep3PlanValues {
  const { current, agencyOptions, subProductOptions } = options;
  const agencyUuid =
    current.agency_uuid &&
    agencyOptions.some((a) => a.value === current.agency_uuid)
      ? current.agency_uuid
      : pickFirstOptionValue(agencyOptions);
  const agencyName =
    agencyOptions.find((a) => a.value === agencyUuid)?.label ||
    current.agency_name;

  const subProductUuid =
    current.sub_product_uuid &&
    subProductOptions.some((sp) => sp.value === current.sub_product_uuid)
      ? current.sub_product_uuid
      : pickFirstOptionValue(subProductOptions, ["ABSOLUTE", "HEALTH"]);
  const subProductName =
    subProductOptions.find((sp) => sp.value === subProductUuid)?.label ||
    current.sub_product_name;

  return {
    ...current,
    agency_uuid: agencyUuid,
    agency_name: agencyName,
    sub_product_uuid: subProductUuid,
    sub_product_name: subProductName,
    policy_term: current.policy_term || "1",
    copay: current.copay || "0",
  };
}

export function getGcStep4MembersAutoFillValues(options: {
  members: GcStep4MemberValues[];
  occupationOptions: AppSelectOption[];
  sumInsuredOptions: AppSelectOption[];
}): GcStep4MemberValues[] {
  const { members, occupationOptions, sumInsuredOptions } = options;
  const occupation = pickFirstOptionValue(occupationOptions, [
    "SALARIED",
    "SERVICE",
    "BUSINESS",
  ]);
  const sumInsured = pickPreferredSumInsured(sumInsuredOptions) || "500000";

  return members.map((member, idx) => {
    const preset =
      SAMPLE_MEMBER_PRESETS[idx] ??
      SAMPLE_MEMBER_PRESETS[idx % SAMPLE_MEMBER_PRESETS.length];
    const nomineePreset =
      idx === 0 && members.length > 1
        ? SAMPLE_MEMBER_PRESETS[1]
        : SAMPLE_MEMBER_PRESETS[0];

    return {
      ...member,
      first_name: preset.first_name,
      middle_name: preset.middle_name,
      last_name: preset.last_name,
      gender: preset.gender,
      marital_status: preset.marital_status,
      dob: { ...preset.dob },
      relation: idx === 0 && member.is_proposer_only ? "PROPOSER" : preset.relation_gc,
      occupation: member.occupation || occupation,
      height: preset.height,
      weight: preset.weight,
      is_smoking: "NO",
      is_tobacco: "NO",
      sum_insured: member.sum_insured || sumInsured,
      gross_income: member.gross_income || preset.income || "1200000",
      aadhaar_number:
        idx === 0 ? member.aadhaar_number || preset.aadhaar : member.aadhaar_number || preset.aadhaar,
      pan_number:
        idx === 0 ? member.pan_number || preset.pan : member.pan_number || preset.pan,
      medical_loading_enabled: false,
      medical_questionnaire: {
        answers: {
          Q1: true,
          Q2: true,
          Q3: false,
          Q4: false,
          Q5: false,
          Q6: false,
          Q7: false,
        },
        questionnaire_done: true,
        blocked: false,
      },
      nominees:
        member.nominees.length > 0
          ? member.nominees.map((nom, nIdx) =>
              nIdx === 0
                ? {
                    ...nom,
                    nominee_name: `${nomineePreset.first_name} ${nomineePreset.middle_name} ${nomineePreset.last_name}`,
                    nominee_dob: { ...nomineePreset.dob },
                    nominee_relation:
                      idx === 0 && members.length > 1
                        ? "SPOU"
                        : idx === 1
                          ? "SPOU"
                          : "FATH",
                  }
                : nom
            )
          : [
              {
                id: `gc-nom-${idx}-0`,
                nominee_name: `${nomineePreset.first_name} ${nomineePreset.middle_name} ${nomineePreset.last_name}`,
                nominee_dob: { ...nomineePreset.dob },
                nominee_relation:
                  idx === 0 && members.length > 1
                    ? "SPOU"
                    : idx === 1
                      ? "SPOU"
                      : "FATH",
              },
            ],
    };
  });
}

export function getGcStep41AutoFillValues(options: {
  current: GcStep41Values;
  termYears: number;
  payableAmount: number;
}): GcStep41Values {
  const { current, termYears, payableAmount } = options;
  const tag = createAutoFillTag();
  const start = getTodayDateParts();
  const end = computePolicyEndDate(start, termYears) || start;

  return {
    ...current,
    premium_amount:
      current.premium_amount ||
      (payableAmount > 0 ? String(Math.round(payableAmount)) : "15450"),
    payment_type: current.payment_type || "PAYU",
    transaction_id: current.transaction_id || `TXN${Date.now().toString().slice(-6)}${tag}`,
    policy_number: current.policy_number || `FGHL2026${tag}${Date.now().toString().slice(-4)}`,
    start_date: current.start_date.day ? current.start_date : start,
    end_date: current.end_date.day ? current.end_date : end,
    login_date: current.login_date.day ? current.login_date : start,
    ...(current.payment_type === "FIBE"
      ? {
          order_id: current.order_id || `FIBEORD${tag}`,
          emi_amount: current.emi_amount || "2575",
          downpayment_amount: current.downpayment_amount || "0",
          emi_tenure: current.emi_tenure || "6",
          loan_id: current.loan_id || `FIBELN${tag}`,
        }
      : {}),
  };
}

export function getGcStep8FibeAutoFillValues(
  current: GcFibeApplicationValues
): GcFibeApplicationValues {
  return {
    ...current,
    applicant_type: current.applicant_type || "SELF",
    applicant_name: current.applicant_name || "RAJESH KUMAR SHARMA",
    applicant_mobile: current.applicant_mobile || "9876543210",
    nominee_name: current.nominee_name || "PRIYA RAJESH SHARMA",
    nominee_mobile: current.nominee_mobile || "9825012345",
    employment_type: current.employment_type || "SALARIED",
    monthly_income: current.monthly_income || "65000",
  };
}

/* -------------------------------------------------------------------------- */
/* BAJAJ HEALTH PROPOSAL AUTOFILL HELPERS                                     */
/* -------------------------------------------------------------------------- */

export function getBajajStep1AutoFillValues(options: {
  current: BajajStep1Values;
  rmOptions: AppSelectOption[];
}): BajajStep1Values {
  const { current, rmOptions } = options;
  const tag = createAutoFillTag();
  const rmUuid =
    current.risk_manager_uuid &&
    rmOptions.some((r) => r.value === current.risk_manager_uuid)
      ? current.risk_manager_uuid
      : pickFirstOptionValue(rmOptions);
  const rmName =
    rmOptions.find((r) => r.value === rmUuid)?.label ||
    current.risk_manager_name;

  return {
    ...current,
    client_status: current.client_status || "NEW",
    business_type: current.business_type || "NEW",
    plan_type: current.plan_type || "FAMILY",
    first_name: "RAJESH",
    middle_name: "KUMAR",
    last_name: "SHARMA",
    mobile: "9876543210",
    company_email: `rajesh.bajaj.${tag}@primewealthcare.com`,
    risk_manager_uuid: rmUuid,
    risk_manager_name: rmName,
    pincode: "380015",
    gender: "M",
    dob: { day: "15", month: "05", year: "1992" },
    marital_status: "M",
    anniversary_date: { day: "12", month: "12", year: "2016" },
    ...(current.disable_group
      ? {}
      : {
          group_type: "new",
          group_name: "RAJESH KUMAR SHARMA",
        }),
  };
}

export function getBajajStep2AutoFillValues(
  current: BajajStep2Values
): BajajStep2Values {
  const homeCity = current.home_city || "AHMEDABAD";
  const homeState = current.home_state || "GUJARAT";
  return {
    ...current,
    home_flat_no: "A-402 SAPPHIRE RESIDENCY",
    home_area: "SATELLITE ROAD",
    home_landmark: "NEAR SHIVRANJANI CROSS ROAD",
    home_pincode: "380015",
    home_city: homeCity,
    home_state: homeState,
    zone: current.zone || "2",
    zone_label: current.zone_label || "Zone 2",
    work_flat_no: current.same_as_home
      ? "A-402 SAPPHIRE RESIDENCY"
      : "OFFICE 301 BUSINESS HUB",
    work_area: current.same_as_home ? "SATELLITE ROAD" : "NAVRANGPURA",
    work_landmark: current.same_as_home
      ? "NEAR SHIVRANJANI CROSS ROAD"
      : "NEAR STADIUM CIRCLE",
    work_pincode: current.same_as_home ? "380015" : "380009",
    work_city: current.same_as_home ? homeCity : current.work_city || "AHMEDABAD",
    work_state: current.same_as_home ? homeState : current.work_state || "GUJARAT",
    reference_name: "SURESH PATEL",
    reference_mobile_number: "9825012345",
  };
}

export function getBajajStep3AutoFillValues(options: {
  current: BajajStep3Values;
  businessType: string;
  planType: string;
  subProductOptions: AppSelectOption[];
}): BajajStep3Values {
  const { current, businessType, planType, subProductOptions } = options;
  const tag = createAutoFillTag();
  const subProductUuid =
    current.sub_product_uuid &&
    subProductOptions.some((o) => o.value === current.sub_product_uuid)
      ? current.sub_product_uuid
      : pickFirstOptionValue(subProductOptions, ["PLAN 9", "MHCP"]);
  const subProductName =
    subProductOptions.find((o) => o.value === subProductUuid)?.label ||
    current.sub_product_name;

  const isFloater = isBajajFloaterPlan(planType);
  const isPlan9 = isFloater && detectIsBajajPlan9(subProductName, subProductUuid);
  const isPort = businessType.trim().toUpperCase() === "PORT";

  return {
    ...current,
    sub_product_uuid: subProductUuid,
    sub_product_name: subProductName,
    pre_installment: current.pre_installment || "1",
    ped_waiting_period: current.ped_waiting_period || "36",
    pre_hospitalization: isPlan9 ? "60" : current.pre_hospitalization || "60",
    post_hospitalization: isPlan9 ? "90" : current.post_hospitalization || "90",
    specific_disease_waiting:
      current.specific_disease_waiting || getSpecificDiseaseWaiting(businessType),
    ...(isPort
      ? {
          portability: {
            previousPolicyNumber:
              current.portability.previousPolicyNumber || `PORTPOL2025${tag}`,
            insurerName:
              current.portability.insurerName ||
              "STAR HEALTH AND ALLIED INSURANCE",
            previousPolicyStartDate:
              current.portability.previousPolicyStartDate || "2024-04-01",
            previousPolicyExpiryDate:
              current.portability.previousPolicyExpiryDate || getTodayIso(),
            sumInsuredInPreviousPolicy:
              current.portability.sumInsuredInPreviousPolicy || "500000",
            cumulativeBonusInPreviousPolicy:
              current.portability.cumulativeBonusInPreviousPolicy || "100000",
            noOfClaims: current.portability.noOfClaims || "0",
            reasons_for_porting:
              current.portability.reasons_for_porting || "COV",
            other_reson_for_change:
              current.portability.other_reson_for_change || "",
          },
        }
      : {}),
  };
}

export function getBajajStep4MembersAutoFillValues(options: {
  members: BajajStep4MemberValues[];
  selfCovered: boolean;
  isFloater: boolean;
  isPlan9: boolean;
  plan9Values: Partial<BajajPlan9Values>;
  occupationOptions: AppSelectOption[];
  sumInsuredOptions: AppSelectOption[];
}): BajajStep4MemberValues[] {
  const {
    members,
    selfCovered,
    isFloater,
    isPlan9,
    plan9Values,
    occupationOptions,
    sumInsuredOptions,
  } = options;
  const occupationCode = pickFirstOptionValue(occupationOptions, [
    "SALARIED",
    "SERVICE",
    "BUSINESS",
  ]);
  const defaultSi = pickPreferredSumInsured(sumInsuredOptions) || "500000";

  const filled = members.map((member, idx) => {
    const preset =
      SAMPLE_MEMBER_PRESETS[idx] ??
      SAMPLE_MEMBER_PRESETS[idx % SAMPLE_MEMBER_PRESETS.length];
    const isProposerOnly = !selfCovered && (idx === 0 || member.is_proposer_only);
    const si = isProposerOnly
      ? ""
      : isFloater
        ? members.find((m) => !m.is_proposer_only)?.sum_insured || defaultSi
        : member.sum_insured || defaultSi;

    const resolvedOccCode = member.occupation_code || occupationCode;
    const resolvedOccLabel =
      member.occupation ||
      occupationOptions.find((o) => o.value === resolvedOccCode)?.label ||
      "";

    const updated: BajajStep4MemberValues = {
      ...member,
      is_head: idx === 0 || member.is_head,
      is_proposer_only: isProposerOnly,
      first_name: preset.first_name,
      middle_name: preset.middle_name,
      last_name: preset.last_name,
      relation: isProposerOnly ? member.relation || "SELF" : preset.relation_bajaj,
      gender: preset.gender,
      marital_status: preset.marital_status,
      dob: { ...preset.dob },
      occupation_code: resolvedOccCode,
      occupation: resolvedOccLabel,
      height: preset.height,
      weight: preset.weight,
      sum_insured: si,
      gross_income: member.gross_income || preset.income || "1200000",
      monthly_income: member.monthly_income || preset.monthly_income || "100000",
      mobile_number: idx === 0 ? member.mobile_number || "9876543210" : member.mobile_number,
      email:
        idx === 0
          ? member.email || "rajesh.sharma@primewealthcare.com"
          : member.email,
      smoking: "N",
      tobacco: "N",
      aadhaar_no:
        idx === 0 || member.is_head
          ? member.aadhaar_no || preset.aadhaar
          : member.aadhaar_no,
      pan_no:
        idx === 0 || member.is_head
          ? member.pan_no || preset.pan
          : member.pan_no,
      plan_9: member.plan_9 ?? { ...plan9Values },
    };

    return applyPlan9CompulsoryRidersToMember(
      updated,
      isPlan9,
      isFloater ? si || defaultSi : undefined
    );
  });

  return autoFillNomineeDetails(filled, filled[0]?.gender);
}

export function getBajajStep41AutoFillValues(options: {
  current: BajajStep41ManualValues;
  termYears: number;
  payableAmount: number;
}): BajajStep41ManualValues {
  const { current, termYears, payableAmount } = options;
  const tag = createAutoFillTag();
  const start = getTodayDateParts();
  const end = computeBajajEndDate(start, termYears) || start;
  const prem =
    current.premium_amount ||
    (payableAmount > 0 ? String(Math.round(payableAmount)) : "16250");

  return {
    ...current,
    policy_number:
      current.policy_number || `BAJHL2026${tag}${Date.now().toString().slice(-4)}`,
    basic_premium: current.basic_premium || prem,
    premium_amount: prem,
    payment_type: current.payment_type || "PAYU",
    transaction_id:
      current.transaction_id || `BAGTXN${Date.now().toString().slice(-6)}${tag}`,
    start_date: current.start_date.day ? current.start_date : start,
    end_date: current.end_date.day ? current.end_date : end,
    login_date: current.login_date.day ? current.login_date : start,
    ...(current.payment_type.toUpperCase() === "FIBE"
      ? {
          customer_ref_id: current.customer_ref_id || `FIBEBAJ${tag}`,
          emi_amount: current.emi_amount || "2708",
          downpayment_amount: current.downpayment_amount || "0",
          emi_tenure: current.emi_tenure || "6",
        }
      : {}),
  };
}

export function getBajajStep6CkycAutoFillValues(
  current: BajajStep6KycState
): BajajStep6KycState {
  return {
    ...current,
    kyc_mobile_no: current.kyc_mobile_no || "9876543210",
    kyc_first_name: current.kyc_first_name || "RAJESH",
    kyc_middle_name: current.kyc_middle_name || "KUMAR",
    kyc_last_name: current.kyc_last_name || "SHARMA",
    kyc_premium_amount: current.kyc_premium_amount || "16250",
    kyc_aadhaar_no:
      current.kyc_id_type === "AADHAAR"
        ? current.kyc_aadhaar_no || "234567890123"
        : current.kyc_aadhaar_no,
    kyc_pan_no:
      current.kyc_id_type === "PAN"
        ? current.kyc_pan_no || "ABCDE1234F"
        : current.kyc_pan_no,
    ...(current.kyc_has_aadhaar === "no"
      ? {
          kyc_doc_type: current.kyc_doc_type || "AADHAAR",
          kyc_document_base64:
            current.kyc_document_base64 || SAMPLE_PNG_BASE64,
        }
      : {}),
  };
}

export function getBajajStep8FibeAutoFillValues<
  T extends {
    applicantType: "Self" | "Other";
    selectedMemberId: string;
    name: string;
    mobile: string;
    nomineeName: string;
    nomineeMobile: string;
    employmentType: string;
    monthlyIncome: string;
    consentChecked: boolean;
  },
>(current: T): T {
  return {
    ...current,
    applicantType: current.applicantType || "Self",
    name: current.name || "RAJESH KUMAR SHARMA",
    mobile: current.mobile || "9876543210",
    nomineeName: current.nomineeName || "PRIYA RAJESH SHARMA",
    nomineeMobile: current.nomineeMobile || "9825012345",
    employmentType: current.employmentType || "salaried",
    monthlyIncome: current.monthlyIncome || "65000",
    consentChecked: true,
  };
}
