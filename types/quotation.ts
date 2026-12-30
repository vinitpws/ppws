export type QuotationStatusFilter =
  | "ALL"
  | "IN_PROCESS"
  | "SUBMITTED"
  | "LOST";

export type QuotationCompanyType = "BAJAJ" | "GENERALI_CENTRAL";

export type QuotationCompanyFilter =
  | "ALL"
  | "PARALLEL"
  | "GENERALI_CENTRAL"
  | "BAJAJ";

export interface ActiveRiderPill {
  key: string;
  label: string;
  valueText?: string;
}

export interface MedicalDeclarations {
  clean: boolean;
  conditions: string[];
}

export interface BajajPlanFeatures {
  roomRent?: string;
  pedWaitingPeriod?: string;
  specificDiseaseWaiting?: string;
  preHospitalization?: string;
  postHospitalization?: string;
  cumulativeBonus?: string;
  voluntaryCoPay?: string;
  consumable?: string;
}

export interface QuotationMember {
  id: string;
  name: string;
  relation: string;
  gender: string;
  dob: string;
  age: string;
  height?: string;
  weight?: string;
  bmi?: string;
  sum_insured?: string;
  premium?: string;
  is_head?: boolean;
  is_proposer?: boolean;
  occupation?: string;
  gross_income?: string;
  smoking?: boolean;
  tobacco?: boolean;
  ped_details?: string;
  active_riders: ActiveRiderPill[];
  medical_declarations: MedicalDeclarations;
}

export interface QuotationRiderItem {
  id: string;
  name: string;
  code?: string;
  premium?: string;
  sum_insured?: string;
  description?: string;
  plan_type?: string;
}

export interface QuotationCompanyCount {
  insurance_company_uuid: string | null;
  insurance_company_name: string | null;
  short_name: string;
  total_quotation: number;
  in_process: number;
  submitted: number;
  lost: number;
}

export interface QuotationCardsCount {
  total_quotation: number;
  in_process: number;
  submitted: number;
  lost: number;
  companies: QuotationCompanyCount[];
  gcCompanyCard: QuotationCompanyCount | null;
  bajajCompanyCard: QuotationCompanyCount | null;
}

export interface QuotationItem {
  id: string;
  uuid: string;
  unique_code: string;
  created_at: string;
  full_name: string;
  mobile: string;
  alternate_mobile?: string;
  marital_status?: string;
  gender?: string;
  policy_type?: string;
  business_type?: string;
  payment_frequency?: string;
  quotation_platform?: string;
  bajaj_qno?: string;
  email: string;
  product_name: string | null;
  product_category_name?: string;
  sub_product_name: string;
  company_name: string;
  company_type: QuotationCompanyType;
  is_bajaj: boolean;
  sum_insured: string;
  duration: string;
  current_status: string;
  status_flag?: string;
  is_policy_start: boolean;
  policy_uuid?: string;
  created_by: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  base_premium: string;
  gst_amount: string;
  total_premium: string;
  plan_name: string;
  pdf_url?: string;
  bajaj_features?: BajajPlanFeatures;
  members: QuotationMember[];
  riders: QuotationRiderItem[];
  ped_notes: string;
  raw?: Record<string, any>;
}

export interface QuotationListParams {
  page: number;
  per_page: number;
  current_status?: string;
  search?: string;
  user_uuid?: string;
}

export interface QuotationListResult {
  items: QuotationItem[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
  hasExplicitTotal?: boolean;
  rawCount?: number;
}

export interface CreatePolicyResponse {
  policy_uuid: string;
  raw?: Record<string, any>;
}
