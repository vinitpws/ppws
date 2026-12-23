export type PolicyStatusFilter =
  | "ALL"
  | "PENDING"
  | "ACTIVE"
  | "DEACTIVE"
  | "CANCELLED";

export type PolicyActiveStatus = "ACTIVE" | "DEACTIVE";

export type PolicyStatusAction = PolicyActiveStatus | "CANCELLED";

export interface PolicyCancelPayload {
  ipp_type: "CANCELLED";
  cancel_reason: string;
  remaining_premium: string;
  cancel_date: string;
  cancel_doc_file: string;
}

export type PolicyCompanyFilter = "PARALLEL" | "ALL" | "BAJAJ" | "GENERALI_CENTRAL" | string;

export type PolicyCompanyType = "BAJAJ" | "GENERALI_CENTRAL" | "OTHER";

export type PolicyDatePreset =
  | "all"
  | "today"
  | "yesterday"
  | "last_7_days"
  | "this_month"
  | "custom";

export interface PolicyMetricBucket {
  count: number;
  premium: number;
}

export interface CompanyStatItem {
  company_uuid?: string;
  company_name: string;
  short_name: string;
  company_type: PolicyCompanyType;
  pending: PolicyMetricBucket;
  active: PolicyMetricBucket;
  deactive: PolicyMetricBucket;
  cancel: PolicyMetricBucket;
  renew: PolicyMetricBucket;
  lapse: PolicyMetricBucket;
  total_policy: number;
}

export interface PolicyCardsCountResponse {
  combinedCardCounts: CompanyStatItem;
  companiesStatsList: CompanyStatItem[];
  gcCompanyCard: CompanyStatItem | null;
  bajajCompanyCard: CompanyStatItem | null;
}

export interface PolicyItem {
  id: string;
  uuid: string;
  unique_code: string;
  policy_number: string;
  proposal_number: string;
  created_at: string;
  login_date: string;
  policy_start_date: string;
  policy_end_date: string;
  full_name: string;
  mobile: string;
  email: string;
  product_name: string | null;
  sub_product_name: string;
  product_category_name: string;
  business_type: string;
  source: string;
  payment_mode: string;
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
  current_status: string;
  status: PolicyActiveStatus;
  rm_uuid: string;
  rm_name: string;
  created_by: string;
  pdf_url?: string;
  payment_link?: string;
  is_manual: boolean;
  is_cloned?: boolean;
  can_cancel?: boolean;
  client_status?: string;
  ipp_type?: string;
  cancel_reason?: string;
  remaining_premium?: string;
  cancel_date?: string;
  cancel_doc_file?: string;
  step?: string;
  total_steps?: string;
  raw?: Record<string, any>;
}

export interface PolicyListParams {
  page: number;
  per_page: number;
  current_status?: string;
  ipp_type?: string;
  status?: PolicyActiveStatus;
  search?: string;
  user_uuid?: string;
  company_filter?: string;
  company_uuid?: string;
  company?: string;
  business_type?: string;
  payment_type?: string;
  tenure?: string;
  start_date?: string;
  end_date?: string;
  field_name?: string;
  order_type?: "asc" | "desc";
}

export interface PolicyListResult {
  items: PolicyItem[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

export interface PolicyDashboardFilters {
  statusFilter: PolicyStatusFilter;
  companyFilter: PolicyCompanyFilter;
  rmUuid: string;
  businessType: string;
  paymentType: string;
  tenure: string;
  datePreset: PolicyDatePreset;
  startDate: string;
  endDate: string;
}
