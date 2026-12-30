import type {
  ParsedGCQuickQuote,
  QuotationSubProductOption,
  QuotationSumInsuredOption,
} from "./quick-quotation";

export type GcFullFamilyType = "Individual" | "Floater";

export type GcRelationCode =
  | "PROPOSER"
  | "SELF"
  | "SPOU"
  | "SON"
  | "DAUG"
  | "FATH"
  | "MOTH";

export type GcMaritalStatus = "S" | "M" | "D" | "W";

export interface GcBmiState {
  isLoading: boolean;
  bmi: string;
  category: string;
  colorClass: string;
}

export interface GcBmiInput {
  height?: string | number;
  weight?: string | number;
  birth_date?: Date | string | null;
}

export interface GcFullMemberForm {
  id: number;
  first_name: string;
  middle_name: string;
  last_name: string;
  gender: "M" | "F" | "";
  birth_date: string; // DD-MM-YYYY
  relation: GcRelationCode | "";
  sum_insured: string;
  marital_status: GcMaritalStatus | "";
  mobile: string;
  alternate_mobile: string;
  email: string;
  height: string;
  weight: string;
  is_head: boolean;
  is_proposer: boolean;
  is_smoke: boolean;
  is_tobacco: boolean;
}

export interface GcFullFormValues {
  company_uuid: string;
  family_type: GcFullFamilyType;
  category_uuid: string;
  product_uuid: string;
  sub_product_uuid: string;
  pincode: string;
  duration: "1" | "2" | "3";
  family_sum_insured: string;
  isSelfCovered: boolean;
  is_copay: boolean;
  medical_loading: boolean;
  payment_frequency: "FULL" | "YEARLY" | "HALF_YEARLY" | "QUARTERLY" | "MONTHLY";
  zone: "Zone1" | "Zone2";
  members: GcFullMemberForm[];
}

export interface GcFullPreviewSessionState {
  formData: GcFullFormValues;
  originalPayload: Record<string, any>;
  quotationData: any;
  parsedQuote: ParsedGCQuickQuote;
  quotationUuid?: string;
  quotationFile?: string;
  sumInsuredOptions: QuotationSumInsuredOption[];
  subProducts: QuotationSubProductOption[];
  coverType: string;
  productName: string;
  companyName: string;
  companyLogo?: string;
  isVarishthaBima?: boolean;
  updatedAt: string;
}

/* -------------------------------------------------------------------------- */
/* Bajaj Full Quotation Types                                                  */
/* -------------------------------------------------------------------------- */

export type BajajFullBusinessType = "NEW" | "PORT";
export type BajajFullFamilyType = "FAMILY" | "INDIVIDUAL";
export type BajajFullGender = "M" | "F" | "";
export type BajajFullMaritalStatus = "M" | "S" | "D" | "W" | "";
export type BajajFullPaymentFrequency =
  | "FULL"
  | "YEARLY"
  | "HALF_YEARLY"
  | "QUARTERLY"
  | "MONTHLY";

export interface BajajFullBmiState {
  isLoading: boolean;
  bmi: string;
  category: string;
  colorClass: string;
}

export interface BajajOccupationOption {
  uuid: string;
  label: string;
  value: string;
  code: string;
}

export interface BajajMedicalConditions {
  asthma: boolean;
  cholesterol: boolean;
  hypertension: boolean;
  diabetes: boolean;
  obesity: boolean;
  hypothyroidism: boolean;
  noneOfTheAbove: boolean;
}

export interface BajajFullMemberForm {
  id: number;
  first_name: string;
  middle_name: string;
  last_name: string;
  dob: string; // DD-MM-YYYY
  age: string;
  gender: BajajFullGender;
  marital_status: BajajFullMaritalStatus;
  relation: string;
  occupation_code: string;
  occupation?: string;
  monthly_income: string;
  height: string; // cm
  weight: string; // kg
  bmi: string;
  is_head: boolean;
  is_proposer: boolean;
  mobile: string;
  alternate_mobile: string;
  email: string;
  is_smoking: boolean;
  is_tobacco: boolean;
  sum_insured: string;
  selected_riders: string[];
  rider_flags: Record<string, string>;
  medical_conditions: BajajMedicalConditions;
}

export interface BajajFullFormValues {
  company_uuid: string;
  company_logo?: string;
  category_uuid: string;
  lockCategory?: boolean;
  business_type: BajajFullBusinessType;
  family_type: BajajFullFamilyType;
  product_uuid: string;
  product_code: string;
  sub_product_uuid: string;
  plan: string;
  sub_plan: string;
  pin_code: string;
  city: string;
  state: string;
  zone: string;
  duration: string;
  policy_period: string;
  policy_start_date: string;
  policy_end_date: string;
  payment_frequency: BajajFullPaymentFrequency;
  sum_insured: string;
  selfcoveredflag: boolean;
  ped_waiting_period: string;
  pre_hospitalization: string;
  post_hospitalization: string;
  specific_disease_waiting: string;
  voluntary_co_pay: string;
  voluntary_aggregate_deductible: string;
  consumable: string;
  super_cumulative_bonus: string;
  cumulative_bonus_options: string;
  procedure_wise_sub_limit: string;
  double_sum_insured_benefit: string;
  roomRent: string;
  selected_riders: string[];
  rider_flags: Record<string, string>;
  rider_amounts: Record<string, string>;
  medical_conditions: BajajMedicalConditions;
  members: BajajFullMemberForm[];
}

export interface BajajFullParsedMember {
  memberId: string;
  name: string;
  relation: string;
  dob: string;
  age: string;
  gender: string;
  sumInsured: string;
  premium: number;
  bmi: string;
  occupation: string;
  isHead: boolean;
  isProposer: boolean;
  activeRiders: Array<{ key: string; label: string; valueText?: string }>;
  medicalConditions: string[];
}

export interface BajajFullParsedQuote {
  quotationNumber: string;
  transactionId: string;
  basePremium: number;
  discountAmount: number;
  loadingAmount: number;
  netPremium: number;
  taxAmount: number;
  finalPremium: number;
  totalPremium: number;
  errorMessage: string;
  members: BajajFullParsedMember[];
  raw: any;
}

export interface BajajFullPreviewSessionState {
  formData: BajajFullFormValues;
  originalPayload: Record<string, any>;
  quotationData: any;
  parsedQuote: BajajFullParsedQuote;
  quotationUuid?: string;
  uniqueCode?: string;
  quotationFile?: string;
  sumInsuredOptions: QuotationSumInsuredOption[];
  subProducts: QuotationSubProductOption[];
  ridersList: Array<{
    uuid: string;
    name: string;
    code: string;
    flagKey: string;
    sum_insured?: string;
    description?: string;
    raw?: Record<string, any>;
  }>;
  occupationsList: BajajOccupationOption[];
  productName: string;
  productCode: string;
  subProductName: string;
  companyName: string;
  companyLogo?: string;
  selectedRiderLabels: string[];
  updatedAt: string;
}
