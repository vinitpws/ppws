export type PolicyStatusFilter =
  | "ALL"
  | "IN_PROCESS"
  | "SUBMITTED"
  | "ISSUED"
  | "LOST";

export type PolicyActiveStatus = "ACTIVE" | "DEACTIVE";

export type PolicyCompanyType = "BAJAJ" | "GENERALI_CENTRAL" | "OTHER";

export interface PolicyCardsCount {
  total_policy: number;
  in_process: number;
  submitted: number;
  issued: number;
  lost: number;
}

export interface PolicyItem {
  id: string;
  uuid: string;
  unique_code: string;
  policy_number: string;
  proposal_number: string;
  created_at: string;
  policy_start_date: string;
  policy_end_date: string;
  full_name: string;
  mobile: string;
  email: string;
  product_name: string | null;
  sub_product_name: string;
  product_category_name: string;
  company_uuid: string;
  company_name: string;
  company_short_name: string;
  company_type: PolicyCompanyType;
  is_bajaj: boolean;
  sum_insured: string;
  base_premium: string;
  gst_amount: string;
  total_premium: string;
  duration: string;
  policy_type: string;
  business_type: string;
  current_status: string;
  status: PolicyActiveStatus;
  rm_uuid: string;
  rm_name: string;
  created_by: string;
  pdf_url?: string;
  payment_link?: string;
  is_manual: boolean;
  step?: string;
  raw?: Record<string, any>;
}

export interface PolicyListParams {
  page: number;
  per_page: number;
  current_status?: string;
  search?: string;
  user_uuid?: string;
  company_uuid?: string;
  status?: PolicyActiveStatus | "ALL";
  from_date?: string;
  to_date?: string;
}

export interface PolicyListResult {
  items: PolicyItem[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

export type PolicyDatePreset =
  | "all"
  | "today"
  | "yesterday"
  | "last_7_days"
  | "this_month"
  | "custom";

export interface PolicyDashboardFilters {
  statusFilter: PolicyStatusFilter;
  companyUuid: string;
  rmUuid: string;
  activeStatus: PolicyActiveStatus | "ALL";
  datePreset: PolicyDatePreset;
  fromDate: string;
  toDate: string;
}
