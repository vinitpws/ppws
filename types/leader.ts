export type LeaderEntityStatus = "ACTIVE" | "DEACTIVE";

export type LeaderMaritalStatus = "married" | "unmarried" | "";
export type LeaderGender = "MALE" | "FEMALE" | "OTHER" | "";

export type ManagerMaritalStatus = "M" | "U" | "";
export type ManagerGender = "M" | "F" | "O" | "";
export type ManagerSupervisorType = "LEADER" | "SALES-MANAGER";
export type ManagerRoleType = "LEADER" | "SALES-MANAGER" | "EMPLOYEE";
export type ManagerVariant = "risk_manager" | "sales_manager" | "employee";

export interface S3FileValue {
  url: string;
  uuid: string;
}

export interface LeaderRoleOption {
  uuid: string;
  name: string;
  label: string;
  value: string;
}

export interface LeaderDropdownOption {
  uuid: string;
  name: string;
  emp_code?: string;
  role?: string;
  label: string;
  value: string;
}

export interface StateOption {
  id: string;
  name: string;
}

export interface CityOption {
  id: string;
  name: string;
}

export interface ReportingHeadOption {
  uuid: string;
  name: string;
  emp_code?: string;
  label: string;
  value: string;
}

export interface LeaderItem {
  id: string;
  uuid: string;
  first_name: string;
  middle_name: string;
  last_name: string;
  full_name: string;
  emp_code: string;
  roles: string[];
  role_names: string[];
  branches: string[];
  branch_names: string[];
  address: string;
  area: string;
  landmark: string;
  state: string;
  city: string;
  pincode: string;
  office_mobile: string;
  initial_mobile: string;
  office_email: string;
  initial_email: string;
  dob: string;
  dob_day: string;
  dob_month: string;
  dob_year: string;
  marital_status: LeaderMaritalStatus;
  blood_group: string;
  gender: LeaderGender;
  employee_status: "ACTIVE" | "INACTIVE";
  status: LeaderEntityStatus;
  joining_date: string;
  doj_day: string;
  doj_month: string;
  doj_year: string;
  department: string;
  reporting_head: string;
  reporting_head_name: string;
  aadhar_number: string;
  pan_number: string;
  driving_license: string;
  passport_no: string;
  profile_photo_url: string;
  profile_photo_uuid: string;
  aadhar_front_url: string;
  aadhar_front_uuid: string;
  aadhar_back_url: string;
  aadhar_back_uuid: string;
  pan_card_photo_url: string;
  pan_card_photo_uuid: string;
  driving_license_photo_url: string;
  driving_license_photo_uuid: string;
  passport_front_url: string;
  passport_front_uuid: string;
  passport_back_url: string;
  passport_back_uuid: string;
  bank_name: string;
  branch_name_bank: string;
  account_number: string;
  ifsc_code: string;
  micr_no: string;
  cancel_cheque_url: string;
  cancel_cheque_uuid: string;
  step: number;
  step_status?: string;
  created_at?: string;
  updated_at?: string;
  raw?: Record<string, unknown>;
}

export interface LeaderListParams {
  page: number;
  per_page: number;
  status?: LeaderEntityStatus | "ALL";
  search?: string;
}

export interface LeaderListResult {
  items: LeaderItem[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

export interface LeaderFormValues {
  // Step 1: Professional Information
  role: string[];
  first_name: string;
  middle_name: string;
  last_name: string;
  emp_code: string;
  address: string;
  area: string;
  landmark: string;
  state: string;
  city: string;
  pincode: string;
  office_mobile: string;
  initial_mobile: string;
  office_email: string;
  initial_email: string;
  dob_day: string;
  dob_month: string;
  dob_year: string;
  marital_status: LeaderMaritalStatus;
  blood_group: string;
  gender: LeaderGender;

  // Step 2: Employee Information
  employee_status: "ACTIVE" | "INACTIVE";
  branch_name: string[];
  doj_day: string;
  doj_month: string;
  doj_year: string;
  department: string;
  reporting_head: string;

  // Step 3: Documents
  aadhar_number: string;
  pan_number: string;
  driving_license: string;
  passport_no: string;
  profile_photo_url: string;
  profile_photo_uuid: string;
  aadhar_front_url: string;
  aadhar_front_uuid: string;
  aadhar_back_url: string;
  aadhar_back_uuid: string;
  pan_card_photo_url: string;
  pan_card_photo_uuid: string;
  driving_license_photo_url: string;
  driving_license_photo_uuid: string;
  passport_front_url: string;
  passport_front_uuid: string;
  passport_back_url: string;
  passport_back_uuid: string;

  // Step 4: Bank Details
  bank_name: string;
  branch_name_bank: string;
  account_number: string;
  ifsc_code: string;
  micr_no: string;
  cancel_cheque_url: string;
  cancel_cheque_uuid: string;
}

export interface ManagerItem {
  id: string;
  uuid: string;
  first_name: string;
  middle_name: string;
  last_name: string;
  full_name: string;
  emp_code: string;
  department: string;
  roles: string[];
  role_names: string[];
  branches: string[];
  branch_names: string[];
  address: string;
  area: string;
  landmark: string;
  state: string;
  state_name: string;
  city: string;
  city_name: string;
  pincode: string;
  office_mobile: string;
  initial_mobile: string;
  office_email: string;
  initial_email: string;
  dob: string;
  dob_day: string;
  dob_month: string;
  dob_year: string;
  marital_status: ManagerMaritalStatus;
  gender: ManagerGender;
  emp_status: LeaderEntityStatus;
  status: LeaderEntityStatus;
  joining_date: string;
  doj_day: string;
  doj_month: string;
  doj_year: string;
  reporting_head: string;
  reporting_head_name: string;
  role_type: ManagerRoleType;
  leader_role: ManagerSupervisorType;
  leader_uuid: string;
  leader_name: string;
  agreement_file_url: string;
  agreement_file_uuid: string;
  aadhar_no: string;
  pan_no: string;
  driving_license_no: string;
  passport_no: string;
  profile_photo_url: string;
  profile_photo_uuid: string;
  aadhar_front_url: string;
  aadhar_front_uuid: string;
  aadhar_back_url: string;
  aadhar_back_uuid: string;
  pancard_url: string;
  pancard_uuid: string;
  driving_license_url: string;
  driving_license_uuid: string;
  passport_front_url: string;
  passport_front_uuid: string;
  passport_back_url: string;
  passport_back_uuid: string;
  bank_name: string;
  branch_name_bank: string;
  account_number: string;
  ifsc_code: string;
  micr_no: string;
  cancel_cheque_url: string;
  cancel_cheque_uuid: string;
  step: number;
  step_status?: string;
  created_at?: string;
  updated_at?: string;
  raw?: Record<string, unknown>;
}

export interface ManagerListParams {
  page: number;
  per_page: number;
  status?: LeaderEntityStatus | "ALL";
  search?: string;
  branch?: string;
  department?: string;
  role?: string;
}

export interface ManagerListResult {
  items: ManagerItem[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

export interface ManagerFormValues {
  // Step 1: Professional Information
  first_name: string;
  middle_name: string;
  last_name: string;
  address: string;
  area: string;
  landmark: string;
  state: string;
  city: string;
  pincode: string;
  office_mobile: string;
  initial_mobile: string;
  office_email: string;
  initial_email: string;
  dob_day: string;
  dob_month: string;
  dob_year: string;
  marital_status: ManagerMaritalStatus;
  gender: ManagerGender;

  // Step 2: Employee Information
  emp_status: LeaderEntityStatus;
  branch_name: string[];
  role: string[];
  emp_code: string;
  doj_day: string;
  doj_month: string;
  doj_year: string;
  department: string;
  reporting_head: string;
  leader_role: ManagerSupervisorType;
  role_type: ManagerRoleType;
  leader_uuid: string;
  leader_name: string;
  agreement_file_url: string;
  agreement_file_uuid: string;

  // Step 3: Documents
  aadhar_no: string;
  pan_no: string;
  driving_license_no: string;
  passport_no: string;
  profile_photo_url: string;
  profile_photo_uuid: string;
  aadhar_front_url: string;
  aadhar_front_uuid: string;
  aadhar_back_url: string;
  aadhar_back_uuid: string;
  pancard_url: string;
  pancard_uuid: string;
  driving_license_url: string;
  driving_license_uuid: string;
  passport_front_url: string;
  passport_front_uuid: string;
  passport_back_url: string;
  passport_back_uuid: string;

  // Step 4: Bank Details
  bank_name: string;
  branch_name_bank: string;
  account_number: string;
  ifsc_code: string;
  micr_no: string;
  cancel_cheque_url: string;
  cancel_cheque_uuid: string;
}
