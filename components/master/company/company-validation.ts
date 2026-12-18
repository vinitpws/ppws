import { COMPANY_STATES } from "@/lib/constants/india";
import type { CompanyFormValues, CompanyPayload } from "@/types/company";

export const INITIAL_COMPANY_FORM: CompanyFormValues = {
  insurance_company_name: "",
  ado_code: "",
  short_name: "",
  helpline_no: "",
  email: "",
  zone_head: "",
  zone_head_mobile: "",
  zone_head_email: "",
  company_logo: "",
  company_logo_preview: "",
  insurance_type: "",
  address_line1: "",
  address_line2: "",
  city: "",
  state: "",
  pincode: "",
  status: "ACTIVE",
};

export type CompanyFormErrors = Partial<Record<keyof CompanyFormValues, string>>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_10_REGEX = /^\d{10}$/;
const PINCODE_6_REGEX = /^\d{6}$/;

export function matchStateCaseInsensitive(rawState: string): string {
  const trimmed = rawState.trim();
  if (!trimmed) return "";
  const match = COMPANY_STATES.find(
    (s) => s.toLowerCase() === trimmed.toLowerCase()
  );
  return match || trimmed;
}

export function validateCompanyForm(
  values: CompanyFormValues
): CompanyFormErrors {
  const errors: CompanyFormErrors = {};

  if (!values.insurance_company_name.trim()) {
    errors.insurance_company_name = "Company Name is required.";
  }
  if (!values.ado_code.trim()) errors.ado_code = "ADO Code is required.";
  if (!values.helpline_no.trim()) {
    errors.helpline_no = "Helpline Number is required.";
  }

  if (!values.email.trim()) {
    errors.email = "Company Email is required.";
  } else if (!EMAIL_REGEX.test(values.email.trim())) {
    errors.email = "Enter a valid company email address.";
  }

  if (!values.short_name.trim()) {
    errors.short_name = "Short Name is required (e.g. LIC, HDFC).";
  }
  if (!values.insurance_type) {
    errors.insurance_type = "Insurance Type is required.";
  }

  if (!values.zone_head_email.trim()) {
    errors.zone_head_email = "Zone Head Email is required.";
  } else if (!EMAIL_REGEX.test(values.zone_head_email.trim())) {
    errors.zone_head_email = "Enter a valid zone head email address.";
  }

  if (!values.status) errors.status = "Status is required.";
  if (!values.address_line1.trim()) {
    errors.address_line1 = "Address Line 1 is required.";
  }
  if (!values.address_line2.trim()) {
    errors.address_line2 = "Address Line 2 is required.";
  }
  if (!values.zone_head.trim()) {
    errors.zone_head = "Zone Head Name is required.";
  }

  if (!values.zone_head_mobile.trim()) {
    errors.zone_head_mobile = "Zone Head Number is required.";
  } else if (!PHONE_10_REGEX.test(values.zone_head_mobile.trim())) {
    errors.zone_head_mobile = "Enter a valid 10-digit numeric phone number.";
  }

  if (!values.state.trim()) errors.state = "State is required.";
  if (!values.city.trim()) errors.city = "City is required.";

  if (!values.pincode.trim()) {
    errors.pincode = "Pincode is required.";
  } else if (!PINCODE_6_REGEX.test(values.pincode.trim())) {
    errors.pincode = "Enter a valid 6-digit numeric pincode.";
  }

  if (!values.company_logo.trim()) {
    errors.company_logo = "Company Logo is required. Please upload an image.";
  }

  return errors;
}

export function buildCompanyPayload(values: CompanyFormValues): CompanyPayload {
  return {
    insurance_company_name: values.insurance_company_name.trim(),
    ado_code: values.ado_code.trim().toUpperCase(),
    short_name: values.short_name.trim().toUpperCase(),
    helpline_no: values.helpline_no.trim(),
    email: values.email.trim(),
    zone_head: values.zone_head.trim(),
    zone_head_mobile: values.zone_head_mobile.trim(),
    zone_head_email: values.zone_head_email.trim(),
    company_logo: values.company_logo.trim(),
    insurance_type: values.insurance_type,
    address_line1: values.address_line1.trim(),
    address_line2: values.address_line2.trim(),
    city: values.city.trim(),
    state: values.state.trim(),
    pincode: values.pincode.trim(),
    area_uuid: null,
    status: values.status,
  };
}
