export type AgencyStatus = "ACTIVE" | "DEACTIVE";

export interface AgencyItem {
  id: string;
  uuid: string;
  insurance_company_uuid: string;
  company_name: string;
  pws_branch_uuid: string;
  branch_name: string;
  agency_name: string;
  agency_code: string;
  helpline_number: string;
  email: string;
  branch_manager_name: string;
  branch_manager_number: string;
  sales_manager_name: string;
  sales_manager_number: string;
  company_percentage: string;
  license_no: string;
  license_valid_from: string;
  license_valid_till: string;
  imf_code: string;
  address_line1: string;
  address_line2: string;
  state: string;
  city: string;
  country: string;
  pincode: string;
  status: AgencyStatus;
  created_at?: string;
  updated_at?: string;
  raw?: Record<string, unknown>;
}

export interface AgencyListParams {
  page: number;
  per_page: number;
  status?: AgencyStatus | "ALL";
  search?: string;
  field_name?: string;
  order_type?: "asc" | "desc";
}

export interface AgencyListResult {
  items: AgencyItem[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

export interface AgencyFormValues {
  select_company: string;
  select_branch: string;
  agency_code: string;
  agency_name: string;
  license_no: string;
  license_valid_from: string;
  license_valid_till: string;
  branch_manager_name: string;
  branch_manager_number: string;
  sales_manager_name: string;
  sales_manager_number: string;
  company_percentage: string;
  helpline_number: string;
  email: string;
  address_line1: string;
  address_line2: string;
  state: string;
  city: string;
  country: string;
  status: AgencyStatus;
  pincode: string;
}

export interface AgencyPayload {
  insurance_company_uuid: string;
  pws_branch_uuid: string;
  agency_code: string;
  agency_name: string;
  license_no: string;
  license_valid_from: string;
  license_valid_till: string;
  branch_manager_name: string;
  branch_manager_number: string;
  sales_manager_name: string;
  sales_manager_number: string;
  company_percentage: string;
  helpline_number: string;
  email: string;
  address_line1: string;
  address_line2: string;
  state: string;
  city: string;
  country: string;
  status: AgencyStatus;
  pincode: string;
}
