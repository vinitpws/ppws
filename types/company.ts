export type CompanyStatus = "ACTIVE" | "DEACTIVE";

export type InsuranceType = "GENERAL" | "LIFE" | "HEALTH";

export interface CompanyItem {
  id: string;
  uuid: string;
  insurance_company_name: string;
  ado_code: string;
  short_name: string;
  helpline_no: string;
  email: string;
  zone_head: string;
  zone_head_mobile: string;
  zone_head_email: string;
  company_logo: string; // URL for preview/display
  company_logo_uuid: string; // S3 UUID for payload
  insurance_type: InsuranceType | string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  pincode: string;
  area_uuid?: string | null;
  status: CompanyStatus;
  created_at?: string;
  updated_at?: string;
  raw?: Record<string, unknown>;
}

export interface CompanyListParams {
  page: number;
  page_size: number;
  status?: CompanyStatus | "ALL";
  search?: string;
}

export interface CompanyListResult {
  items: CompanyItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CompanyFormValues {
  insurance_company_name: string;
  ado_code: string;
  short_name: string;
  helpline_no: string;
  email: string;
  zone_head: string;
  zone_head_mobile: string;
  zone_head_email: string;
  company_logo: string; // uploaded S3 UUID
  company_logo_preview: string; // uploaded S3 URL for preview
  insurance_type: InsuranceType | "";
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  pincode: string;
  status: CompanyStatus;
}

export interface CompanyPayload {
  insurance_company_name: string;
  ado_code: string;
  short_name: string;
  helpline_no: string;
  email: string;
  zone_head: string;
  zone_head_mobile: string;
  zone_head_email: string;
  company_logo: string;
  insurance_type: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  pincode: string;
  area_uuid: null;
  status: CompanyStatus;
}
