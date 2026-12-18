import {
  AGENCY_CITIES,
  AGENCY_STATES,
  COUNTRIES,
} from "@/lib/constants/india";
import type { AgencyFormValues, AgencyPayload } from "@/types/agency";

export const INITIAL_AGENCY_FORM: AgencyFormValues = {
  select_company: "",
  select_branch: "",
  agency_code: "",
  agency_name: "",
  license_no: "",
  license_valid_from: "",
  license_valid_till: "",
  branch_manager_name: "",
  branch_manager_number: "",
  sales_manager_name: "",
  sales_manager_number: "",
  company_percentage: "0",
  helpline_number: "",
  email: "",
  address_line1: "",
  address_line2: "",
  state: "",
  city: "",
  country: "INDIA",
  status: "ACTIVE",
  pincode: "",
};

export type AgencyFormErrors = Partial<Record<keyof AgencyFormValues, string>>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_10_REGEX = /^\d{10}$/;
const PINCODE_6_REGEX = /^\d{6}$/;

export function matchOptionCaseInsensitive(
  rawValue: string,
  candidates: readonly string[]
): string {
  const trimmed = rawValue.trim();
  if (!trimmed) return "";
  const match = candidates.find(
    (c) => c.toLowerCase() === trimmed.toLowerCase()
  );
  return match || trimmed;
}

export function matchAgencyState(raw: string): string {
  return matchOptionCaseInsensitive(raw, AGENCY_STATES);
}

export function matchAgencyCity(raw: string): string {
  return matchOptionCaseInsensitive(raw, AGENCY_CITIES);
}

export function matchAgencyCountry(raw: string): string {
  return matchOptionCaseInsensitive(raw, COUNTRIES) || "INDIA";
}

export function validateAgencyForm(values: AgencyFormValues): AgencyFormErrors {
  const errors: AgencyFormErrors = {};

  if (!values.select_company.trim()) {
    errors.select_company = "Company selection is required.";
  }
  if (!values.agency_code.trim()) {
    errors.agency_code = "Agency Code is required.";
  }
  if (!values.agency_name.trim()) {
    errors.agency_name = "Agency Name is required.";
  }
  if (!values.license_no.trim()) {
    errors.license_no = "License Number is required.";
  }
  if (!values.license_valid_from.trim()) {
    errors.license_valid_from = "License Valid From date is required.";
  }
  if (!values.license_valid_till.trim()) {
    errors.license_valid_till = "License Valid Till date is required.";
  } else if (
    values.license_valid_from &&
    values.license_valid_till < values.license_valid_from
  ) {
    errors.license_valid_till =
      "Valid Till date cannot be earlier than Valid From date.";
  }

  if (!values.branch_manager_name.trim()) {
    errors.branch_manager_name = "Branch Manager Name is required.";
  }
  if (!values.branch_manager_number.trim()) {
    errors.branch_manager_number = "Branch Manager Number is required.";
  } else if (!PHONE_10_REGEX.test(values.branch_manager_number.trim())) {
    errors.branch_manager_number = "Enter a valid 10-digit mobile number.";
  }

  if (!values.sales_manager_name.trim()) {
    errors.sales_manager_name = "Sales Manager Name is required.";
  }
  if (!values.sales_manager_number.trim()) {
    errors.sales_manager_number = "Sales Manager Number is required.";
  } else if (!PHONE_10_REGEX.test(values.sales_manager_number.trim())) {
    errors.sales_manager_number = "Enter a valid 10-digit mobile number.";
  }

  const pctNum = Number(values.company_percentage);
  if (
    values.company_percentage !== "" &&
    (isNaN(pctNum) || pctNum < 0 || pctNum > 100)
  ) {
    errors.company_percentage = "Enter a valid percentage between 0 and 100.";
  }

  if (!values.select_branch.trim()) {
    errors.select_branch = "Branch selection is required.";
  }

  if (!values.helpline_number.trim()) {
    errors.helpline_number = "Helpline Number is required.";
  } else if (!PHONE_10_REGEX.test(values.helpline_number.trim())) {
    errors.helpline_number = "Enter a valid 10-digit helpline number.";
  }

  if (!values.email.trim()) {
    errors.email = "Email is required.";
  } else if (!EMAIL_REGEX.test(values.email.trim())) {
    errors.email = "Enter a valid email address.";
  }

  if (!values.address_line1.trim()) {
    errors.address_line1 = "Address Line 1 is required.";
  }

  if (!values.state.trim()) errors.state = "State is required.";
  if (!values.city.trim()) errors.city = "City is required.";
  if (!values.country.trim()) errors.country = "Country is required.";
  if (!values.status) errors.status = "Status is required.";

  if (!values.pincode.trim()) {
    errors.pincode = "Pincode is required.";
  } else if (!PINCODE_6_REGEX.test(values.pincode.trim())) {
    errors.pincode = "Enter a valid 6-digit numeric pincode.";
  }

  return errors;
}

export function buildAgencyPayload(values: AgencyFormValues): AgencyPayload {
  return {
    insurance_company_uuid: values.select_company.trim(),
    pws_branch_uuid: values.select_branch.trim(),
    agency_code: values.agency_code.trim().toUpperCase(),
    agency_name: values.agency_name.trim(),
    license_no: values.license_no.trim().toUpperCase(),
    license_valid_from: values.license_valid_from.trim(),
    license_valid_till: values.license_valid_till.trim(),
    branch_manager_name: values.branch_manager_name.trim(),
    branch_manager_number: values.branch_manager_number.trim(),
    sales_manager_name: values.sales_manager_name.trim(),
    sales_manager_number: values.sales_manager_number.trim(),
    company_percentage: String(values.company_percentage.trim() || "0"),
    helpline_number: values.helpline_number.trim(),
    email: values.email.trim(),
    address_line1: values.address_line1.trim(),
    address_line2: values.address_line2.trim(),
    state: values.state.trim(),
    city: values.city.trim(),
    country: values.country.trim(),
    status: values.status,
    pincode: values.pincode.trim(),
  };
}

export const AGENCY_BACKEND_ERROR_KEY_MAP: Record<
  string,
  keyof AgencyFormValues
> = {
  insurance_company_uuid: "select_company",
  select_company: "select_company",
  pws_branch_uuid: "select_branch",
  select_branch: "select_branch",
  agency_code: "agency_code",
  agency_name: "agency_name",
  license_no: "license_no",
  license_valid_from: "license_valid_from",
  license_valid_till: "license_valid_till",
  branch_manager_name: "branch_manager_name",
  branch_manager_number: "branch_manager_number",
  sales_manager_name: "sales_manager_name",
  sales_manager_number: "sales_manager_number",
  company_percentage: "company_percentage",
  helpline_number: "helpline_number",
  helpline_no: "helpline_number",
  email: "email",
  address_line1: "address_line1",
  address_line2: "address_line2",
  state: "state",
  city: "city",
  country: "country",
  status: "status",
  pincode: "pincode",
};
