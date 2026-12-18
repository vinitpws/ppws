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

export interface BajajQuickMemberForm {
  id: string;
  name: string;
  age: string;
  dob: string;
  gender: "M" | "F";
  relation: string;
  sum_insured: string;
}

export interface BajajQuickFormValues {
  company_uuid: string;
  category_uuid: string;
  business_type: "NEW BUSINESS" | "ROLLOVER" | "PORTABILITY";
  family_type: BajajFamilyType;
  product_uuid: string;
  sub_product_uuid: string;
  pincode: string;
  city: string;
  state: string;
  zone: string;
  duration: "1" | "2" | "3" | "4" | "5";
  sum_insured: string;
  members: BajajQuickMemberForm[];
  selected_riders: string[];
  rider_flags: Record<string, string>;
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
  subProductName: string;
  selectedRiderLabels: string[];
  updatedAt: string;
}
