export type BajajProposalStepNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type BajajProposalViewStep = BajajProposalStepNumber | "4.1";

export interface BajajDateParts {
  day: string;
  month: string;
  year: string;
}

export interface BajajStep1Values {
  client_member_uuid: string;
  client_status: string;
  business_type: string;
  plan_type: string;
  first_name: string;
  middle_name: string;
  last_name: string;
  group_type: "new" | "existing";
  group_uuid: string;
  group_name: string;
  group_code: string;
  disable_group: boolean;
  mobile: string;
  company_email: string;
  risk_manager_uuid: string;
  risk_manager_name: string;
  pincode: string;
  gender: string;
  dob: BajajDateParts;
  marital_status: string;
  anniversary_date: BajajDateParts;
}

export interface BajajStep2Values {
  home_flat_no: string;
  home_area: string;
  home_landmark: string;
  home_pincode: string;
  home_state: string;
  home_city: string;
  zone: string;
  zone_label: string;
  same_as_home: boolean;
  work_flat_no: string;
  work_area: string;
  work_landmark: string;
  work_pincode: string;
  work_state: string;
  work_city: string;
  reference_name: string;
  reference_mobile_number: string;
}

export interface BajajStep3PortabilityValues {
  previousPolicyNumber: string;
  insurerName: string;
  previousPolicyStartDate: string;
  previousPolicyExpiryDate: string;
  sumInsuredInPreviousPolicy: string;
  cumulativeBonusInPreviousPolicy: string;
  noOfClaims: string;
  reasons_for_porting: string;
  other_reson_for_change: string;
}

export interface BajajPlan9Values {
  voluntary_aggregate_deductible: string;
  voluntary_co_pay: string;
  consumable: string;
  super_cumulative_bonus_options: string;
  cumulative_bonus_options: string;
  procedure_wise_sub_limit: string;
  double_sum_insured_benefit: string;
}

export interface BajajStep3Values extends BajajPlan9Values {
  company_name: string;
  product_uuid: string;
  product_name: string;
  agency_uuid: string;
  sub_product_uuid: string;
  sub_product_name: string;
  sub_product_plan?: string;
  pre_installment: string;
  bajaj_qno: string;
  roomRent: string;
  ped_waiting_period: string;
  pre_hospitalization: string;
  post_hospitalization: string;
  specific_disease_waiting: string;
  portability: BajajStep3PortabilityValues;
}

export type BajajMedicalQuestionId =
  | "q1_ailments"
  | "q2_past_4_years"
  | "q3_substance_use"
  | "q4_family_history"
  | "q5_proposal_declined"
  | "q6_covid_vaccination"
  | "q7_genetic_disease";

export type BajajPedKey =
  | "ped_details"
  | "memsmkertbco"
  | "memasthma"
  | "memcholstrldisordr"
  | "memheartdisease"
  | "memhypertension"
  | "memdiabetes"
  | "memobesity"
  | "memberGenetic";

export type BajajMemberPedPayload = Record<BajajPedKey, string>;

export interface BajajMedicalDeclarationEntry {
  answer: "Y" | "N";
  details: string;
  selected_codes?: string[];
}

export type BajajMedicalDeclarationState = Partial<
  Record<BajajMedicalQuestionId, BajajMedicalDeclarationEntry>
> & {
  q6_covid_positive?: BajajMedicalDeclarationEntry;
};

export interface BajajMemberMedicalConditions {
  asthma: boolean;
  cholesterol: boolean;
  hypertension: boolean;
  diabetes: boolean;
  obesity: boolean;
  hypothyroidism: boolean;
  noneOfTheAbove: boolean;
}

export interface BajajStep4MemberValues {
  id: string;
  uuid?: string;
  is_head: boolean;
  is_proposer_only: boolean;
  first_name: string;
  middle_name: string;
  last_name: string;
  relation: string;
  gender: string;
  marital_status: string;
  dob: BajajDateParts;
  occupation_code: string;
  occupation: string;
  height: string;
  weight: string;
  sum_insured: string;
  gross_income: string;
  monthly_income: string;
  mobile_number: string;
  email: string;
  smoking?: "Y" | "N";
  tobacco?: "Y" | "N";
  aadhaar_no: string;
  document_uuid?: string;
  aadhaar_front_uuid: string;
  aadhaar_front_url: string;
  aadhaar_back_uuid: string;
  aadhaar_back_url: string;
  pan_no: string;
  pan_uuid: string;
  pan_url: string;
  nominee_name: string;
  nominee_relation: string;
  nominee_dob: BajajDateParts;
  has_pre_existing_disease: "Y" | "N";
  pre_existing_disease_details: string;
  medical_questions: BajajMedicalDeclarationState;
  ped?: BajajMemberPedPayload;
  plan_9?: Partial<BajajPlan9Values>;
  rider_flags: Record<string, string>;
  raw_riders?: Record<string, any>;
  medical_conditions: BajajMemberMedicalConditions;
  premium?: string;
}

export interface BajajStep41ManualValues {
  policy_number: string;
  basic_premium: string;
  premium_amount: string;
  payment_type: string;
  transaction_id: string;
  payment_uuid?: string;
  policy_payment_uuid?: string;
  start_date: BajajDateParts;
  end_date: BajajDateParts;
  login_date: BajajDateParts;
  payment_screenshot: string;
  payment_screenshot_url: string;
  customer_ref_id: string;
  emi_amount: string;
  downpayment_amount: string;
  emi_tenure: string;
}

export interface BajajStep5PremiumBreakdown {
  basePremium: number;
  discountAmount: number;
  loadingAmount: number;
  taxAmount: number;
  netPremium: number;
  finalPremium: number;
  discountPct: number;
  quotationNo: string;
  termYears: string;
  sumInsured: string;
  isPlanNine: boolean;
  members: Array<{
    id: string;
    name: string;
    relation: string;
    age: string;
    sumInsured: number;
    premium: number;
  }>;
  raw?: Record<string, any>;
}

export interface BajajStep6KycState {
  verified: boolean;
  status: "NOT_STARTED" | "OTP_SENT" | "VERIFIED" | "FAILED";
  kyc_mobile_no: string;
  kyc_first_name: string;
  kyc_middle_name: string;
  kyc_last_name: string;
  kyc_premium_amount: string;
  kyc_quotation_no: string;
  kyc_has_aadhaar: "yes" | "no";
  kyc_id_type: "AADHAAR" | "PAN";
  kyc_aadhaar_no: string;
  kyc_pan_no: string;
  kyc_doc_type: "AADHAAR" | "PAN" | "DRIVING_LICENSE" | "VOTER_ID" | "PASSPORT" | "";
  kyc_document_base64: string;
  otp_id: string;
  premiumFrequency: string;
  message?: string;
}

export interface BajajStep7PaymentInfo {
  paymentUrl: string;
  quoteNo: string;
  transactionId: string;
  amount: number;
  termStartDate?: string;
  termEndDate?: string;
  raw?: Record<string, any>;
}

export interface BajajScrutinyStatus {
  p_error_code?: string;
  primaryStatus: string;
  secondaryStatus: string;
  stage: string;
  startDate: string;
  endDate: string;
  approvedPolicyNumber: string;
  scrutinyNumber: string;
  isApproved: boolean;
  raw?: Record<string, any>;
}

export interface Step9MemberCardProps {
  member: BajajStep4MemberValues;
  rawMember?: Record<string, any>;
  index: number;
  isProposerOnly?: boolean;
  insuredNumber?: number;
  proposerMobile?: string;
  proposerEmail?: string;
  subProductName?: string;
  pedWaitingPeriod?: string | number | null;
  specificDiseaseWaiting?: string | number | null;
  showSensitive: boolean;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  onPreview: (url: string, title: string) => void;
}

export interface BajajProposalRecord {
  policy_uuid: string;
  quotation_uuid?: string;
  proposal_number: string;
  bajaj_qno: string;
  current_step: BajajProposalViewStep;
  self_covered: boolean;
  is_manual: boolean;
  is_issued: boolean;
  is_kyc_done: boolean;
  payment_status: "PENDING" | "SUCCESS" | "FAILED";
  updated_at?: string;
  step1: BajajStep1Values;
  step2: BajajStep2Values;
  step3: BajajStep3Values;
  members: BajajStep4MemberValues[];
  policy_rider_flags: Record<string, string>;
  policy_medical_conditions: BajajMemberMedicalConditions;
  step41: BajajStep41ManualValues;
  step5_data: BajajStep5PremiumBreakdown | null;
  step6: BajajStep6KycState;
  step7_payment: BajajStep7PaymentInfo | null;
  policy_number: string;
  policy_pdf_url?: string;
  raw: Record<string, any>;
}
