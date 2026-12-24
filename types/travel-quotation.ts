import type { TravelPlanLimits } from "@/components/quotation/travel/bajaj/travelValidation";

export type TravelPolicyType = "INDIVIDUAL" | "FAMILY_FLOATER";

export type TravelGender = "MALE" | "FEMALE" | "";

export type TravelTitle = "Mr" | "Mrs" | "Ms" | "Master" | "";

export type TravelProposerType = "INDIVIDUAL" | "CORPORATE" | "";

export type TravelPlanCategory = "ACE" | "NON ACE" | string;

export interface TravelJourneyData {
  planCategory: TravelPlanCategory;
  planName: string;
  geographicalCover: string;
  destinationCountry: string[];
  countryName: string;
  startDate: string;
  endDate: string;
  numberOfDays: number | string;
  sumInsured?: string;
}

export interface TravelTravellerData {
  id: string;
  isHead: boolean;
  title: string;
  firstName: string;
  middleName: string;
  lastName: string;
  gender: string;
  relation: string;
  dateOfBirth: string;
  passportNumber: string;
  mobile: string;
}

export interface TravelProposerData {
  proposerType: string;
  title: string;
  firstName: string;
  middleName: string;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  relation: string;
  mobile: string;
  pinCode: string;
  city?: string;
  state?: string;
  email?: string;
}

export interface TravelFormData {
  policyType: TravelPolicyType | string;
  journey: TravelJourneyData;
  travellers: TravelTravellerData[];
  proposer: TravelProposerData;
}

export interface TravelPlanItemOption {
  plan_name: string;
  plan_code?: string;
  raw?: Record<string, any>;
}

export interface TravelPlansApiData {
  plan_category: string[];
  ace_plans: TravelPlanItemOption[];
  non_ace_plans: TravelPlanItemOption[];
  basic_plans?: TravelPlanItemOption[];
  area_plans: string[];
  raw?: Record<string, any>;
}

export interface TravelPlansResponse {
  data: TravelPlansApiData;
}

export interface TravelPlanDetailItem {
  area_name: string;
  min_age?: number;
  max_age?: number;
  min_days?: number;
  max_days?: number;
  sum_insured?: string;
  raw?: Record<string, any>;
}

export interface TravelPlanCoverItem {
  benefit: string;
  limit: string;
  deductible: string;
  raw?: Record<string, any>;
}

export interface TravelPlanDetailsApiData {
  plan_details: TravelPlanDetailItem[];
  covers: TravelPlanCoverItem[];
  raw?: Record<string, any>;
}

export interface TravelPlanDetailsResponse {
  data: TravelPlanDetailsApiData;
}

export interface TravelPlanCatalogItem {
  planCode: string;
  planName: string;
  planCategory: TravelPlanCategory;
  geographicalCovers: string[];
  sumInsuredOptions: string[];
  limits: TravelPlanLimits;
  plan_details: TravelPlanDetailItem[];
  covers: TravelPlanCoverItem[];
  raw?: Record<string, any>;
}

export interface TravelQuotePreviewData {
  quotationNo?: string;
  travelRefNo?: string;
  travel_plan?: string;
  area_plan?: string;
  totalPremium: number;
  basePremium: number;
  gstAmount: number;
  sumInsured?: string;
  currency?: string;
  planName: string;
  planCategory: string;
  geographicalCover: string;
  destinationCountry: string[];
  startDate: string;
  endDate: string;
  numberOfDays: number;
  policyType: string;
  travellers: TravelTravellerData[];
  proposer: TravelProposerData;
  cover_list?: TravelPlanCoverItem[];
  optional_cover_list?: TravelPlanCoverItem[];
  quoteData?: Record<string, any>;
  originalPayload?: Record<string, any>;
  rawResponse?: Record<string, any>;
  createdAt: string;
}

export interface TravelPreviewSessionState {
  formData: TravelFormData;
  preview: TravelQuotePreviewData;
  quoteData?: Record<string, any>;
  originalPayload?: Record<string, any>;
  planLimits?: TravelPlanLimits;
}
