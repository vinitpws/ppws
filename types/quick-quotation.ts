export type GCFamilyType = "INDIVIDUAL" | "FLOATER";
export type BajajFamilyType = "FAMILY" | "INDIVIDUAL";

export interface QuotationCompanyOption {
  uuid: string;
  insurance_company_name: string;
  short_name: string;
  company_logo?: string;
  insurance_type?: string;
  status?: string;
  isBajaj: boolean;
  isGenerali: boolean;
}

export interface QuotationCategoryOption {
  uuid: string;
  product_category_name: string;
  status?: string;
}

export interface QuotationProductOption {
  uuid: string;
  product_name: string;
  insurance_company_uuid?: string;
  product_category_uuid?: string;
  status?: string;
  raw?: Record<string, any>;
}

export interface QuotationSubProductOption {
  uuid: string;
  sub_product_name: string;
  product_uuid?: string;
  status?: string;
  raw?: Record<string, any>;
}

export interface QuotationSumInsuredOption {
  uuid: string;
  sum_insured: string;
  label: string;
  value: string;
}

export interface BajajRiderOption {
  uuid: string;
  name: string;
  code: string;
  flagKey: string;
  sum_insured?: string;
  description?: string;
  raw?: Record<string, any>;
}

export interface GCQuickMemberForm {
  id: string;
  name: string;
  age: string;
  sum_insured: string;
  relation: string;
  gender: "M" | "F";
}

export interface GCQuickFormValues {
  company_uuid: string;
  family_type: GCFamilyType;
  main_product: string;
  product_type: string;
  cover_type: string;
  pincode: string;
  duration: "1" | "2" | "3" | "4" | "5";
  family_sum_insured: string;
  is_copay: boolean;
  medical_loading: boolean;
  include_names: boolean;
  zone: "Zone1" | "Zone2";
  payment_frequency: "FULL" | "MONTHLY" | "QUARTERLY" | "HALF_YEARLY" | "YEARLY";
  members: GCQuickMemberForm[];
}

export interface ParsedGCQuickMember {
  memberId: string;
  coverType: string;
  insuredName: string;
  age: string;
  height: string;
  weight: string;
  bmi: string;
  sumInsured: string;
  gender: string;
  dob: string;
  relation: string;
  beneBasePremium: number;
  perPersonPremium: number;
  floaterDiscount: number;
  floaterDiscountRate: number;
  smokingLoading: number;
  gutkhaLoading: number;
  bmiLoadingAmount: number;
}

export interface ParsedGCQuickQuote {
  basePremium: number;
  termPremium: number;
  longTermDiscountRate: number;
  longTermDiscount: number;
  premWithoutServiceTax: number;
  smokingPercentage: number;
  smokingLoading: number;
  gutkhaPercentage: number;
  gutkhaLoading: number;
  premWithLoad: number;
  totalInstallment: number;
  premiumAmt: number;
  serviceTaxRate: number;
  serviceTax: number;
  finalPremium: number;
  duration: string;
  installments: string;
  policyType: string;
  errorMsg: string;
  members: ParsedGCQuickMember[];
  raw: any;
}

export type BajajPaymentFrequency =
  | "FULL"
  | "MONTHLY"
  | "QUARTERLY"
  | "HALF_YEARLY"
  | "YEARLY";

export interface BajajQuickMemberForm {
  id: string;
  name: string;
  member_name?: string;
  age: string;
  dob: string;
  dob_day?: string;
  dob_month?: string;
  dob_year?: string;
  gender: "M" | "F";
  relation: string;
  sum_insured: string;
  is_head?: boolean;
  riders?: string[];
  selected_riders?: string[];
  rider_flags?: Record<string, string>;
  instaShield?: "Y" | "N";
  insta_shield_conditions?: Record<string, any> | null;
  medical_conditions?: import("./full-quotation").BajajMedicalConditions;
  height?: string;
  weight?: string;
  bmi?: string;
}

export type ZoneCode = "1" | "2" | "3";
export type ZoneName = "Zone A" | "Zone B" | "Zone C";

export interface ZoneResult {
  zone_id: 1 | 2 | 3;
  zone_name: ZoneName;
  zone_code: ZoneCode;
}

export interface PostOfficeEntry {
  Name?: string;
  Block?: string;
  District?: string;
  State?: string;
  Pincode?: string;
}

export type PincodeApiResponse =
  | Array<{ PostOffice?: PostOfficeEntry[] }>
  | {
      status?: string;
      data?:
        | Array<{ PostOffice?: PostOfficeEntry[] }>
        | { data?: Array<{ PostOffice?: PostOfficeEntry[] }> };
      PostOffice?: PostOfficeEntry[];
    };

export interface ParsedPincodeData {
  city: string;
  district: string;
  state: string;
  zone: ZoneCode;
  zoneName: ZoneName;
  zoneId: 1 | 2 | 3;
  postOffices: PostOfficeEntry[];
}

export interface BajajQuickFormValues {
  company_uuid: string;
  company_logo?: string;
  category_uuid: string;
  business_type: "NEW BUSINESS" | "PORTABILITY";
  family_type: BajajFamilyType;
  product_uuid: string;
  sub_product_uuid: string;
  pincode: string;
  city: string;
  state: string;
  zone: string;
  duration: "1" | "2" | "3" | "4" | "5";
  policy_period?: string;
  plan?: string;
  sub_plan?: string;
  sub_product_type?: string;
  selfcoveredflag?: "Y" | "N" | boolean;
  sum_insured: string;
  payment_frequency?: BajajPaymentFrequency;
  policy_start_date?: string;
  policy_end_date?: string;
  ped_waiting_period?: string;
  pre_hospitalization_expense?: string;
  post_hospitalization_expense?: string;
  specific_disease_waiting_period?: string;
  voluntary_co_pay?: string;
  deductible?: string;
  super_cumulative_bonus?: string;
  cumulative_bonus_options?: string;
  procedure_wise_sub_limit?: string;
  double_sum_insured_benefit?: string;
  consumable?: string;
  roomRent?: string;
  addon23?: string;
  addon24?: string;
  addon25?: string;
  gross_income?: string | number;
  include_names?: boolean;
  members: BajajQuickMemberForm[];
  selected_riders: string[];
  rider_flags: Record<string, string>;
  rider_amounts?: Record<string, string>;
  medical_conditions?: import("./full-quotation").BajajMedicalConditions;
}

export interface ParsedBajajQuickQuote {
  quotationNumber: string;
  transactionId: string;
  basePremium: number;
  netPremium: number;
  taxAmount: number;
  finalPremium: number;
  totalPremium: number;
  loadingAmount: number;
  discountAmount: number;
  errorMessage: string;
  raw: any;
}

export interface RiskManagerOption {
  uuid: string;
  name: string;
  email: string;
  phone: string;
  branch?: string;
}

export interface QuickQuoteAgentDetails {
  name: string;
  phone: string;
  mobile?: string;
  email: string;
  rmUuid?: string;
  branch?: string;
}

export interface GCPreviewSessionState {
  formData: GCQuickFormValues;
  originalPayload: Record<string, any>;
  quotationData: any;
  parsedQuote: ParsedGCQuickQuote;
  sumInsuredOptions: QuotationSumInsuredOption[];
  subProducts: QuotationSubProductOption[];
  coverType: string;
  productName: string;
  companyName: string;
  companyLogo?: string;
  updatedAt: string;
}

export interface BajajPreviewSessionState {
  formData: BajajQuickFormValues;
  originalPayload: Record<string, any>;
  quotationData: any;
  parsedQuote: ParsedBajajQuickQuote;
  sumInsuredOptions: QuotationSumInsuredOption[];
  subProducts: QuotationSubProductOption[];
  productName: string;
  productCode?: string;
  subProductName: string;
  companyLogo?: string;
  selectedRiderLabels: string[];
  updatedAt: string;
}
