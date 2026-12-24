import {
  validateAllGcMembers,
  validateGcMember,
  validateGcStep1,
  validateGcStep2,
  validateGcStep3,
  validateGcStep41,
} from "@/components/policy/gc/gc-proposal.validation";
import {
  validateBajajStep1,
  validateBajajStep2,
  validateBajajStep3,
  validateBajajStep41Manual,
  validateBajajStep6,
  validateMemberDetails,
} from "@/components/policy/bajaj/bajaj-proposal.validation";
import type {
  BajajProposalRecord,
  BajajProposalViewStep,
  BajajStep4MemberValues,
} from "@/types/bajaj-proposal";
import type {
  GcProposalRecord,
  GcProposalViewStep,
  GcStep4MemberValues,
} from "@/types/gc-proposal";

export interface StepFieldProgress {
  completed: number;
  total: number;
}

export interface ProposalProgressMetrics {
  completedFields: number;
  totalFields: number;
  percentage: number;
  byStep: Record<string, StepFieldProgress>;
}

function countValidKeys(
  keys: readonly string[],
  errors: Record<string, string>
): StepFieldProgress {
  let completed = 0;
  for (const key of keys) {
    if (!errors[key]) completed += 1;
  }
  return { completed, total: keys.length };
}

function toRank(step: number | "4.1"): number {
  return step === "4.1" ? 4.1 : step;
}

function createPlaceholderGcMember(): GcStep4MemberValues {
  return {
    id: "placeholder",
    first_name: "",
    middle_name: "",
    last_name: "",
    gender: "",
    dob: { day: "", month: "", year: "" },
    relation: "",
    occupation: "",
    height: "",
    weight: "",
    is_smoking: "",
    is_tobacco: "",
    sum_insured: "",
    gross_income: "",
    disease_name: "",
    is_proposer_only: false,
    medical_loading_enabled: false,
    ped_details: null,
    medical_questionnaire: null,
    aadhaar_number: "",
    aadhaar_front_url: "",
    aadhaar_back_url: "",
    pan_number: "",
    pan_url: "",
    nominees: [],
  };
}

function createPlaceholderBajajMember(): BajajStep4MemberValues {
  return {
    id: "placeholder",
    first_name: "",
    middle_name: "",
    last_name: "",
    gender: "",
    marital_status: "",
    dob: { day: "", month: "", year: "" },
    relation: "",
    occupation_code: "",
    occupation: "",
    height: "",
    weight: "",
    sum_insured: "",
    gross_income: "",
    monthly_income: "",
    is_head: true,
    is_proposer_only: false,
    aadhaar_no: "",
    aadhaar_front_uuid: "",
    aadhaar_front_url: "",
    aadhaar_back_uuid: "",
    aadhaar_back_url: "",
    pan_no: "",
    pan_uuid: "",
    pan_url: "",
    mobile_number: "",
    email: "",
    nominee_name: "",
    nominee_relation: "",
    nominee_dob: { day: "", month: "", year: "" },
    has_pre_existing_disease: "N",
    pre_existing_disease_details: "",
    medical_questions: {},
    rider_flags: {},
    medical_conditions: {
      asthma: false,
      cholesterol: false,
      hypertension: false,
      diabetes: false,
      obesity: false,
      hypothyroidism: false,
      noneOfTheAbove: true,
    },
  };
}

const GC_STEP1_REQUIRED_KEYS = [
  "client_status",
  "business_type",
  "plan_type",
  "first_name",
  "last_name",
  "mobile",
  "email",
  "rm_uuid",
  "pincode",
  "gender",
  "marital_status",
] as const;

const GC_STEP2_REQUIRED_KEYS = [
  "home.flat_house_no",
  "home.area",
  "home.landmark",
  "home.pincode",
  "home.state",
  "home.city",
  "work.area",
  "work.pincode",
  "work.state",
  "work.city",
] as const;

const GC_STEP3_REQUIRED_KEYS = [
  "agency_uuid",
  "sub_product_uuid",
  "policy_term",
] as const;

const GC_MEMBER_REQUIRED_KEYS = [
  "first_name",
  "last_name",
  "gender",
  "occupation",
  "dob",
  "height",
  "weight",
  "relation",
  "is_smoking",
  "is_tobacco",
  "sum_insured",
] as const;

const GC_HEAD_KYC_KEYS = [
  "aadhaar_number",
  "aadhaar_front_url",
  "aadhaar_back_url",
  "pan_number",
] as const;

/**
 * Computes live required-field completion across Steps 1-9 (or Non-STP 1-4.1-9)
 * for Generali Central proposals based on the active form validation rules.
 */
export function calculateGcProposalProgress({
  proposal,
  maxReachedStep,
  isNonStp = false,
  isPolicyCompleted = false,
}: {
  proposal: GcProposalRecord;
  maxReachedStep: GcProposalViewStep;
  isNonStp?: boolean;
  isPolicyCompleted?: boolean;
}): ProposalProgressMetrics {
  const maxRank = toRank(maxReachedStep);
  const byStep: Record<string, StepFieldProgress> = {};

  // Step 1
  byStep["1"] = countValidKeys(
    GC_STEP1_REQUIRED_KEYS,
    validateGcStep1(proposal.step1)
  );

  // Step 2 (normalize work block when same_as_home is enabled)
  const effectiveStep2 = proposal.step2.same_as_home
    ? {
        ...proposal.step2,
        work: {
          flat_house_no:
            proposal.step2.work.flat_house_no ||
            proposal.step2.home.flat_house_no,
          area: proposal.step2.work.area || proposal.step2.home.area,
          landmark:
            proposal.step2.work.landmark || proposal.step2.home.landmark,
          pincode: proposal.step2.work.pincode || proposal.step2.home.pincode,
          state: proposal.step2.work.state || proposal.step2.home.state,
          city: proposal.step2.work.city || proposal.step2.home.city,
        },
      }
    : proposal.step2;
  byStep["2"] = countValidKeys(
    GC_STEP2_REQUIRED_KEYS,
    validateGcStep2(effectiveStep2)
  );

  // Step 3
  byStep["3"] = countValidKeys(
    GC_STEP3_REQUIRED_KEYS,
    validateGcStep3(proposal.step3)
  );

  // Step 4 (Members + Head KYC + Primary Nominee)
  const membersForCount =
    proposal.members.length > 0
      ? proposal.members
      : [createPlaceholderGcMember()];
  const { errorsByIndex } = validateAllGcMembers(membersForCount);
  let step4Completed = 0;
  let step4Total = 0;

  membersForCount.forEach((member, idx) => {
    const mErrors = errorsByIndex[idx] ?? validateGcMember(member, idx);
    const baseCount = countValidKeys(GC_MEMBER_REQUIRED_KEYS, mErrors);
    step4Completed += baseCount.completed;
    step4Total += baseCount.total;

    if (idx === 0) {
      const kycCount = countValidKeys(GC_HEAD_KYC_KEYS, mErrors);
      step4Completed += kycCount.completed;
      step4Total += kycCount.total;
    }

    // Nominee fields (3 required fields per member)
    step4Total += 3;
    if (member.nominees && member.nominees.length > 0) {
      if (!mErrors["nominees.0.nominee_name"]) step4Completed += 1;
      if (!mErrors["nominees.0.nominee_dob"]) step4Completed += 1;
      if (!mErrors["nominees.0.nominee_relation"]) step4Completed += 1;
    }
  });
  byStep["4"] = { completed: step4Completed, total: step4Total };

  if (isNonStp) {
    const step41Keys = [
      "premium_amount",
      "payment_type",
      "transaction_id",
      "payment_screenshot",
      "policy_number",
      "start_date",
      "end_date",
      "login_date",
      ...(proposal.step41.payment_type === "FIBE"
        ? ["order_id", "emi_amount", "downpayment_amount", "emi_tenure", "loan_id"]
        : []),
    ];
    byStep["4.1"] = countValidKeys(
      step41Keys,
      validateGcStep41(proposal.step41)
    );
    byStep["9"] = { completed: isPolicyCompleted ? 1 : 0, total: 1 };
  } else {
    const step5Done =
      Boolean(
        proposal.premium_breakdown?.final_premium &&
          proposal.premium_breakdown.final_premium > 0
      ) ||
      maxRank >= 6 ||
      isPolicyCompleted;
    const step6Done =
      Boolean(proposal.ckyc_verified || proposal.ckyc.verified) ||
      maxRank >= 7 ||
      isPolicyCompleted;
    const step7Done =
      maxRank >= 8 ||
      proposal.payment_status === "SUCCESS" ||
      isPolicyCompleted;
    const step8Done =
      proposal.payment_status === "SUCCESS" || isPolicyCompleted;
    const step9Done = isPolicyCompleted;

    byStep["5"] = { completed: step5Done ? 1 : 0, total: 1 };
    byStep["6"] = { completed: step6Done ? 1 : 0, total: 1 };
    byStep["7"] = { completed: step7Done ? 1 : 0, total: 1 };
    byStep["8"] = { completed: step8Done ? 1 : 0, total: 1 };
    byStep["9"] = { completed: step9Done ? 1 : 0, total: 1 };
  }

  let completedFields = 0;
  let totalFields = 0;
  for (const seg of Object.values(byStep)) {
    completedFields += seg.completed;
    totalFields += seg.total;
  }

  if (isPolicyCompleted) {
    completedFields = totalFields;
  }

  const percentage =
    totalFields > 0
      ? Math.min(100, Math.round((completedFields / totalFields) * 100))
      : 0;

  return {
    completedFields,
    totalFields,
    percentage,
    byStep,
  };
}

const BAJAJ_STEP1_REQUIRED_KEYS = [
  "client_status",
  "business_type",
  "plan_type",
  "first_name",
  "last_name",
  "mobile",
  "company_email",
  "gender",
  "marital_status",
  "risk_manager_uuid",
  "dob",
] as const;

const BAJAJ_STEP2_REQUIRED_KEYS = [
  "home_flat_no",
  "home_area",
  "home_landmark",
  "home_pincode",
  "home_state",
  "home_city",
  "work_area",
  "work_pincode",
  "work_state",
  "work_city",
] as const;

const BAJAJ_MEMBER_REQUIRED_KEYS = [
  "first_name",
  "last_name",
  "relation",
  "gender",
  "occupation_code",
  "dob",
  "height",
  "weight",
  "nominee_name",
  "nominee_relation",
  "nominee_dob",
] as const;

const BAJAJ_HEAD_KYC_KEYS = [
  "aadhaar_no",
  "aadhaar_front_uuid",
  "aadhaar_back_uuid",
  "pan_no",
  "pan_uuid",
] as const;

const BAJAJ_STEP41_REQUIRED_KEYS = [
  "policy_number",
  "premium_amount",
  "payment_type",
  "start_date",
  "end_date",
  "login_date",
] as const;

/**
 * Computes live required-field completion across Steps 1-9 (or Manual 1-4.1-9)
 * for Bajaj General proposals based on the active form validation rules.
 */
export function calculateBajajProposalProgress({
  proposal,
  maxReachedStep,
  isManualBranch = false,
  isPolicyCompleted = false,
}: {
  proposal: BajajProposalRecord;
  maxReachedStep: BajajProposalViewStep;
  isManualBranch?: boolean;
  isPolicyCompleted?: boolean;
}): ProposalProgressMetrics {
  const maxRank = toRank(maxReachedStep);
  const byStep: Record<string, StepFieldProgress> = {};

  // Step 1
  byStep["1"] = countValidKeys(
    BAJAJ_STEP1_REQUIRED_KEYS,
    validateBajajStep1(proposal.step1)
  );

  // Step 2
  byStep["2"] = countValidKeys(
    BAJAJ_STEP2_REQUIRED_KEYS,
    validateBajajStep2(proposal.step2)
  );

  // Step 3 (Base plan + Portability if PORT)
  const isPort = proposal.step1.business_type.trim().toUpperCase() === "PORT";
  const step3Keys = [
    "sub_product_uuid",
    "pre_installment",
    ...(isPort
      ? [
          "portability.previousPolicyNumber",
          "portability.insurerName",
          "portability.previousPolicyStartDate",
          "portability.previousPolicyExpiryDate",
          "portability.sumInsuredInPreviousPolicy",
          "portability.cumulativeBonusInPreviousPolicy",
          "portability.noOfClaims",
          "portability.reasons_for_porting",
          ...(proposal.step3.portability.reasons_for_porting === "OTH"
            ? ["portability.other_reson_for_change"]
            : []),
        ]
      : []),
  ];
  byStep["3"] = countValidKeys(
    step3Keys,
    validateBajajStep3(proposal.step3, proposal.step1.business_type)
  );

  // Step 4 (Members + Sum Insured + Head KYC)
  const membersForCount =
    proposal.members.length > 0
      ? proposal.members
      : [createPlaceholderBajajMember()];
  const { errorsByIndex } = validateMemberDetails({
    members: membersForCount,
    selfCovered: proposal.self_covered,
    planType: proposal.step1.plan_type,
  });

  let step4Completed = 0;
  let step4Total = 0;
  membersForCount.forEach((member, idx) => {
    const mErrors = errorsByIndex[idx] ?? {};
    const baseCount = countValidKeys(BAJAJ_MEMBER_REQUIRED_KEYS, mErrors);
    step4Completed += baseCount.completed;
    step4Total += baseCount.total;

    if (!member.is_proposer_only) {
      step4Total += 1;
      if (!mErrors.sum_insured) step4Completed += 1;
    }

    if (idx === 0 || member.is_head) {
      const kycCount = countValidKeys(BAJAJ_HEAD_KYC_KEYS, mErrors);
      step4Completed += kycCount.completed;
      step4Total += kycCount.total;
    }
  });
  byStep["4"] = { completed: step4Completed, total: step4Total };

  if (isManualBranch) {
    byStep["4.1"] = countValidKeys(
      BAJAJ_STEP41_REQUIRED_KEYS,
      validateBajajStep41Manual(proposal.step41)
    );
    byStep["9"] = { completed: isPolicyCompleted ? 1 : 0, total: 1 };
  } else {
    const step5Done =
      Boolean(proposal.step5_data?.finalPremium) ||
      maxRank >= 6 ||
      isPolicyCompleted;

    // Step 6 required CKYC fields + verified milestone
    const kycErrs = validateBajajStep6(
      proposal.step6,
      proposal.step6.kyc_has_aadhaar === "yes" ? "initiate_otp" : "doc_upload"
    );
    const step6Base = countValidKeys(
      [
        "kyc_mobile_no",
        "kyc_first_name",
        "kyc_last_name",
        "kyc_premium_amount",
        "kyc_has_aadhaar",
      ],
      kycErrs
    );
    const kycIdDone =
      proposal.step6.kyc_has_aadhaar === "yes"
        ? proposal.step6.kyc_id_type === "PAN"
          ? !kycErrs.kyc_pan_no
          : !kycErrs.kyc_aadhaar_no
        : !kycErrs.kyc_doc_type && !kycErrs.kyc_document_base64;
    const kycVerifiedDone =
      Boolean(proposal.step6.verified) ||
      maxRank >= 7 ||
      isPolicyCompleted;

    const step7Done =
      maxRank >= 8 ||
      Boolean(proposal.step7_payment?.paymentUrl) ||
      proposal.payment_status === "SUCCESS" ||
      isPolicyCompleted;
    const step8Done =
      proposal.payment_status === "SUCCESS" || isPolicyCompleted;
    const step9Done = isPolicyCompleted;

    byStep["5"] = { completed: step5Done ? 1 : 0, total: 1 };
    byStep["6"] = {
      completed:
        step6Base.completed + (kycIdDone ? 1 : 0) + (kycVerifiedDone ? 1 : 0),
      total: step6Base.total + 2,
    };
    byStep["7"] = { completed: step7Done ? 1 : 0, total: 1 };
    byStep["8"] = { completed: step8Done ? 1 : 0, total: 1 };
    byStep["9"] = { completed: step9Done ? 1 : 0, total: 1 };
  }

  let completedFields = 0;
  let totalFields = 0;
  for (const seg of Object.values(byStep)) {
    completedFields += seg.completed;
    totalFields += seg.total;
  }

  if (isPolicyCompleted) {
    completedFields = totalFields;
  }

  const percentage =
    totalFields > 0
      ? Math.min(100, Math.round((completedFields / totalFields) * 100))
      : 0;

  return {
    completedFields,
    totalFields,
    percentage,
    byStep,
  };
}
