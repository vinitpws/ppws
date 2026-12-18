export type BranchStatus = "ACTIVE" | "DEACTIVE";

export interface BranchItem {
  id: string;
  uuid: string;
  name: string;
  branch_code: string;
  helpline_number: string;
  email: string;
  branch_manager_name: string;
  branch_manager_email: string;
  branch_manager_number: string;
  country: string;
  address_line_1: string;
  address_line_2: string;
  address?: string;
  state: string;
  city: string;
  pincode: string;
  status: BranchStatus;
  location_link: string;
  area_code?: string;
  created_at?: string;
  updated_at?: string;
  raw?: Record<string, unknown>;
}

export interface BranchListParams {
  page: number;
  per_page: number;
  status?: BranchStatus | "ALL";
  search?: string;
}

export interface BranchListResult {
  items: BranchItem[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

export interface BranchFormValues {
  name: string;
  branch_code: string;
  helpline_number: string;
  email: string;
  branch_manager_name: string;
  branch_manager_email: string;
  branch_manager_number: string;
  country: string;
  address_line_1: string;
  address_line_2: string;
  state: string;
  city: string;
  pincode: string;
  status: BranchStatus;
  location_link: string;
}

export interface BranchPayload extends BranchFormValues {
  branch_name: string;
  code: string;
  helpline_no: string;
  address: string;
  googlemaplocation: string;
}
