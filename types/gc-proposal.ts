import type { FibeReceiptSummary } from "@/helpers/fibePayment.utils";

export type GcProposalStepNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type GcProposalViewStep = GcProposalStepNumber | "4.1";

export interface GcDateParts {
  day: string;
  month: string;
  year: string;
}

export interface GcStep1ProposerValues {
  client_member_uuid: string;
  client_status: string;
  business_type: string;
  plan_type: string;
  first_name: string;
  middle_name: string;
  last_name: string;
  mobile: string;
  email: string;
  rm_uuid: string;
  rm_name: string;
  pincode: string;
  gender: string;
  dob: GcDateParts;
  marital_status: string;
  anniversary_date: GcDateParts;
  group_type: "new" | "existing";
  group_uuid: string;
  group_name: string;
  group_code: string;
  disable_group: boolean;
}

export interface GcAddressBlock {
  flat_house_no: string;
  area: string;
  landmark: string;
  pincode: string;
  state: string;
  city: string;
}

export interface GcStep2AddressValues {
  home: GcAddressBlock;
  same_as_home: boolean;
  work: GcAddressBlock;
  reference_name: string;
  reference_mobile: string;
}

export interface GcPlanRiderItem {
  id: string;
  rider_name: string;
  rider_premium: string;
}

export interface GcStep3PlanValues {
  company_uuid: string;
  company_name: string;
  product_uuid: string;
  product_name: string;
  agency_uuid: string;
  agency_name: string;
  sub_product_uuid: string;
  sub_product_name: string;
  policy_term: string;
  copay: string;
  riders: GcPlanRiderItem[];
}

export interface GcNomineeValues {
  id: string;
  nominee_name: string;
  nominee_dob: GcDateParts;
  nominee_relation: string;
}

export interface GcPedDiseaseItem {
  id: string;
  disease_name: string;
  ped_tenure: string;
  disease_file: string;
  disease_url: string;
}

export type GcRatingSheetOption = "upload" | "none";

export type GcExclusionTenure =
  | "no-exclusion"
  | "1"
  | "2"
  | "3"
  | "4"
  | "permanent"
  | "";

export interface GcPedDetails {
  diseases: GcPedDiseaseItem[];
  ratingSheetOption: GcRatingSheetOption;
  ratingSheetFile_uuid: string | null;
  ratingSheetFile_url: string | null;
  exclusionReason: string | null;
  exclusionTenure: Exclude<GcExclusionTenure, ""> | null;
  premium_loading: string | null;
}

export interface GcStep41Values {
  premium_amount: string;
  payment_type: "PAYU" | "FIBE";
  payment_uuid?: string;
  policy_payment_uuid?: string;
  transaction_id: string;
  payment_screenshot: string;
  payment_screenshot_url: string;
  order_id: string;
  emi_amount: string;
  downpayment_amount: string;
  emi_tenure: string;
  loan_id: string;
  policy_number: string;
  start_date: GcDateParts;
  end_date: GcDateParts;
  login_date: GcDateParts;
}

export type GcQuestionKey = "Q1" | "Q2" | "Q3" | "Q4" | "Q5" | "Q6" | "Q7";

export type GcQuestionnaireAnswers = Partial<Record<GcQuestionKey, boolean>>;

export interface GcMedicalQuestionnaire {
  answers: GcQuestionnaireAnswers;
  questionnaire_done: boolean;
  blocked: boolean;
  details?: string;
}

export interface GcStep4MemberValues {
  id: string;
  uuid?: string;
  first_name: string;
  middle_name: string;
  last_name: string;
  full_name?: string;
  gender: string;
  marital_status?: string;
  dob: GcDateParts;
  relation: string;
  occupation: string;
  height: string;
  weight: string;
  is_smoking: "YES" | "NO" | "";
  is_tobacco: "YES" | "NO" | "";
  sum_insured: string;
  premium?: string;
  gross_income: string;
  disease_name: string;
  is_proposer_only: boolean;
  medical_loading_enabled: boolean;
  ped_details: GcPedDetails | null;
  medical_questionnaire: GcMedicalQuestionnaire | null;
  document_uuid?: string;
  aadhaar_number: string;
  aadhaar_front_url: string;
  aadhaar_front_uuid?: string;
  aadhaar_back_url: string;
  aadhaar_back_uuid?: string;
  pan_number: string;
  pan_url: string;
  pan_uuid?: string;
  policy_cancel_cheque_uuid?: string;
  prescription_file_uuid?: string;
  nominees: GcNomineeValues[];
}

export interface GcExistingPolicyValues {
  policy_number: string;
  policy_start_date: string;
  policy_end_date: string;
  payment_mode: string;
  transaction_id: string;
  paid_amount: string;
  payment_date: string;
}

export interface GcMemberPremiumRow {
  id: string;
  name: string;
  relation: string;
  age: string;
  sum_insured: number;
  premium: number;
}

export interface GcPremiumBreakdown {
  base_premium: number;
  long_term_discount: number;
  copay_adjustment: number;
  medical_loading: number;
  smoking_loading: number;
  tobacco_loading: number;
  family_discount: number;
  premium_after_loading: number;
  gst_rate: number;
  gst_amount: number;
  final_premium: number;
  members: GcMemberPremiumRow[];
}

export interface GcCkycState {
  verified: boolean;
  status: "VERIFIED" | "PENDING" | "FAILED" | "NOT_STARTED";
  ckyc_number?: string;
  kyc_url?: string;
  proposal_id?: string;
  message?: string;
}

export interface GcPayuPayInfo {
  TransactionID: string;
  PaymentOption: string;
  ResponseURL: string;
  ProposalNumber: string;
  PremiumAmount: string;
  UserIdentifier: string;
  UserId: string;
  FirstName: string;
  LastName: string;
  Mobile: string;
  Email: string;
  Vendor: string;
  CheckSum: string;
  GatewayURL?: string;
  paymentLink?: string;
}

export interface GcPayuFailureDetails {
  responseStatus: string;
  transactionId: string;
  pgId: string;
  wsPId?: string;
  proposalNumber: string;
  amount: string | number;
  reason: string;
  occurredAt: string;
  riskManager?: string;
}

export interface GcPayuLinkState {
  link_url: string;
  status: "NOT_ISSUED" | "ISSUED" | "CONSUMED" | "EXPIRED";
  expires_at?: string;
  consumed_at?: string;
}

export interface GcPublicPayuLinkStatus {
  link_status: "issued" | "consumed" | "expired" | "invalid";
  payment_status: "PENDING" | "SUCCESS" | "FAILED";
  link_expires_at?: string;
  customer_name?: string;
  amount?: number;
  proposal_number?: string;
  transaction_id?: string;
  gateway_id?: string;
  paid_at?: string;
  step?: string;
  raw?: Record<string, any>;
}

export interface GcFibeApplicationValues {
  applicant_type: "SELF" | "OTHER";
  member_id: string;
  applicant_name: string;
  applicant_mobile: string;
  nominee_name: string;
  nominee_mobile: string;
  employment_type: "SALARIED" | "SELF_EMPLOYED" | "";
  employer_name: string;
  work_experience_years: string;
  designation: string;
  monthly_income: string;
  office_address: string;
  office_pincode: string;
  office_city: string;
  office_state: string;
}

export interface GcPaymentReceipt {
  customer_name: string;
  transaction_id: string;
  amount: number;
  proposal_number: string;
  gateway_id: string;
  payment_mode: "PAYU" | "FIBE" | "EXISTING";
  paid_at: string;
  fibe_details?: FibeReceiptSummary;
}

export interface GcPolicyIssuanceResult {
  policy_number: string;
  policy_pdf_url?: string;
  issued_at?: string;
  start_date?: string;
  end_date?: string;
  client_name?: string;
  premium?: number;
  message?: string;
}

export interface GcProposalRecord {
  policy_uuid: string;
  quotation_uuid?: string;
  proposal_number: string;
  current_step: GcProposalViewStep;
  is_non_stp?: boolean;
  is_existing_policy: boolean;
  is_issued: boolean;
  ckyc_verified: boolean;
  payment_status: "PENDING" | "SUCCESS" | "FAILED";
  updated_at?: string;
  step1: GcStep1ProposerValues;
  step2: GcStep2AddressValues;
  step3: GcStep3PlanValues;
  members: GcStep4MemberValues[];
  step41: GcStep41Values;
  premium_breakdown: GcPremiumBreakdown | null;
  ckyc: GcCkycState;
  payment_receipt: GcPaymentReceipt | null;
  issuance: GcPolicyIssuanceResult | null;
  raw?: Record<string, any>;
}
