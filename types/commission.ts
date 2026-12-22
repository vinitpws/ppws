export type CommissionTypeLower = "receivable" | "payable";
export type CommissionTypeUpper = "RECEIVABLE" | "PAYABLE";

export type CommissionPolicyType =
  | "NEW"
  | "RENEW"
  | "ROLLOVER"
  | "ENDORSEMENT"
  | "PORTABILITY";

export type CommissionPercentageMode = "fix" | "range";
export type CommissionRangeType = "PREMIUM" | "SUM_INSURED";
export type CommissionRecordStatus = "ACTIVE" | "DEACTIVE";

export interface FixPercentageRow {
  local_id: string;
  percentage: string;
  start_date: string;
  end_date: string;
}

export interface RangePercentageRow {
  local_id: string;
  range_type: CommissionRangeType;
  range_from: string;
  range_to: string;
  range_percentage: string;
  start_date: string;
  end_date: string;
}

export interface YearSplitValues {
  first_year: string;
  second_year: string;
  third_year: string;
  fourth_year: string;
  fifth_year: string;
}

export interface CommissionRuleItem {
  id: string;
  uuid: string;
  commission_type: CommissionTypeUpper;
  company_uuid: string;
  company_name: string;
  product_category_uuid: string;
  product_category_name: string;
  product_uuid: string;
  product_name: string;
  policy_type: CommissionPolicyType;
  percentage_type: CommissionPercentageMode;
  fix_percentage_range: FixPercentageRow[];
  range_wise_percentage: RangePercentageRow[];
  is_split_commission: boolean;
  year_split: YearSplitValues;
  age_criteria: boolean;
  max_age: string;
  age_band_percentage: string;
  status: CommissionRecordStatus;
  created_at?: string;
  updated_at?: string;
  raw?: any;
}

export interface CommissionFormValues {
  commission_type: CommissionTypeLower;
  company_id: string;
  product_category_id: string;
  product_id: string;
  policy_type: CommissionPolicyType | "";
  percentage_type: CommissionPercentageMode;
  fix_rows: FixPercentageRow[];
  range_rows: RangePercentageRow[];
  is_split_commission: boolean;
  year_split: YearSplitValues;
  age_criteria: boolean;
  max_age: string;
  age_band_percentage: string;
}

export interface CommissionFilterValues {
  companyUuid: string;
  categoryUuid: string;
  policyType: string;
  status: "ALL" | CommissionRecordStatus;
}

export interface CommissionListParams {
  commission_type: CommissionTypeUpper;
  company_uuid?: string;
  product_category_uuid?: string;
  product_uuid?: string;
  policy_type?: string;
  status?: "ALL" | CommissionRecordStatus;
}

/* -------------------------------------------------------------------------- */
/* Recovery Module Types                                                      */
/* -------------------------------------------------------------------------- */

export type RecoveryType = "loan" | "tds" | "advance";
export type RecoveryEmployeeType =
  | "EMPLOYEE"
  | "RISK_MANAGER"
  | "SALES_MANAGER"
  | "LEADER";
export type LoanStatus = "ACTIVE" | "PAID";

export interface EmiPaidRecord {
  local_id: string;
  emi_installment: string;
  paid_emi_date: string;
}

export interface TdsSlabRow {
  local_id: string;
  tds_percentage: string;
  start_date: string;
  end_date: string;
}

export interface RecoveryItem {
  id: string;
  uuid: string;
  commission_type: CommissionTypeUpper;
  recovery_type: RecoveryType;
  employee_type?: RecoveryEmployeeType | string;
  company_uuid?: string;
  company_name?: string;
  user_uuid?: string;
  user_name?: string;
  party_id: string;
  party_name: string;
  remarks: string;
  // Loan & Advance fields
  loan_amount: number;
  paid_amount: number;
  remaining_amount: number;
  emi_tenure: number;
  emi_amount: number;
  paid_emis: number;
  remaining_emis: number;
  loan_date: string;
  end_date: string;
  loan_status: LoanStatus;
  emi_record: EmiPaidRecord[];
  // TDS fields
  tds_slabs: TdsSlabRow[];
  tds_percentage: number;
  // Advance fields
  advance_date: string;
  status: CommissionRecordStatus;
  created_at?: string;
  updated_at?: string;
  raw?: any;
}

export interface RecoveryFormValues {
  commission_type: CommissionTypeLower;
  recovery_type: RecoveryType;
  employee_type: RecoveryEmployeeType | "";
  party_id: string;
  remarks: string;
  // Loan
  loan_amount: string;
  emi_tenure: string;
  emi_amount: string;
  paid_emis: string;
  remaining_emis: string;
  loan_date: string;
  end_date: string;
  loan_status: LoanStatus;
  show_emi_records: boolean;
  emi_record: EmiPaidRecord[];
  // TDS
  tds_slabs: TdsSlabRow[];
  // Advance
  advance_amount: string;
  advance_date: string;
}

export interface RecoveryFilterValues {
  partyUuid: string;
  loanStatus: "ALL" | LoanStatus;
  status: "ALL" | CommissionRecordStatus;
}

export interface RecoveryListParams {
  page: number;
  limit: number;
  commission_type: CommissionTypeUpper;
  recovery_type: RecoveryType;
  company_uuid?: string;
  user_uuid?: string;
  loan_status?: LoanStatus;
  status?: CommissionRecordStatus;
  search?: string;
}

export interface RecoveryListResult {
  items: RecoveryItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface LoanEmiScheduleItem {
  installment: number;
  openingBalance: number;
  emiAmount: number;
  closingBalance: number;
  dueDate: string;
  status: "PAID" | "NEXT_DUE" | "UPCOMING";
}
