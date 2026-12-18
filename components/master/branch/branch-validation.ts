import type {
  BranchFormValues,
  BranchPayload,
  BranchStatus,
} from "@/types/branch";

export const INITIAL_BRANCH_FORM: BranchFormValues = {
  name: "",
  branch_code: "",
  helpline_number: "",
  email: "",
  branch_manager_name: "",
  branch_manager_email: "",
  branch_manager_number: "",
  country: "INDIA",
  address_line_1: "",
  address_line_2: "",
  state: "",
  city: "",
  pincode: "",
  status: "ACTIVE",
  location_link: "",
};

export type BranchFormErrors = Partial<Record<keyof BranchFormValues, string>>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_10_REGEX = /^\d{10}$/;
const PINCODE_6_REGEX = /^\d{6}$/;

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function validateBranchForm(values: BranchFormValues): BranchFormErrors {
  const errors: BranchFormErrors = {};

  if (!values.name.trim()) {
    errors.name = "Branch Name is required.";
  } else if (values.name.trim().length < 2) {
    errors.name = "Branch Name must be at least 2 characters.";
  }

  if (!values.branch_code.trim()) {
    errors.branch_code = "Branch Code is required.";
  } else if (!/^[A-Za-z0-9_-]{2,20}$/.test(values.branch_code.trim())) {
    errors.branch_code =
      "Branch Code must be 2-20 letters, numbers, '-' or '_' characters.";
  }

  if (!values.helpline_number.trim()) {
    errors.helpline_number = "Helpline Number is required.";
  } else if (!PHONE_10_REGEX.test(values.helpline_number.trim())) {
    errors.helpline_number = "Enter a valid 10-digit helpline number.";
  }

  if (!values.email.trim()) {
    errors.email = "Branch Email is required.";
  } else if (!EMAIL_REGEX.test(values.email.trim())) {
    errors.email = "Enter a valid email address.";
  }

  if (!values.branch_manager_name.trim()) {
    errors.branch_manager_name = "Branch Manager Name is required.";
  } else if (values.branch_manager_name.trim().length < 2) {
    errors.branch_manager_name = "Manager Name must be at least 2 characters.";
  }

  if (!values.branch_manager_email.trim()) {
    errors.branch_manager_email = "Branch Manager Email is required.";
  } else if (!EMAIL_REGEX.test(values.branch_manager_email.trim())) {
    errors.branch_manager_email = "Enter a valid manager email address.";
  }

  if (!values.branch_manager_number.trim()) {
    errors.branch_manager_number = "Branch Manager Number is required.";
  } else if (!PHONE_10_REGEX.test(values.branch_manager_number.trim())) {
    errors.branch_manager_number = "Enter a valid 10-digit manager number.";
  }

  if (!values.country.trim()) errors.country = "Country is required.";
  if (!values.address_line_1.trim()) {
    errors.address_line_1 = "Address Line 1 is required.";
  }
  if (!values.address_line_2.trim()) {
    errors.address_line_2 = "Address Line 2 is required.";
  }
  if (!values.state.trim()) errors.state = "State is required.";
  if (!values.city.trim()) errors.city = "City is required.";

  if (!values.pincode.trim()) {
    errors.pincode = "Pincode is required.";
  } else if (!PINCODE_6_REGEX.test(values.pincode.trim())) {
    errors.pincode = "Enter a valid 6-digit numeric pincode.";
  }

  if (!values.status) errors.status = "Status is required.";

  if (!values.location_link.trim()) {
    errors.location_link = "Google Map Location URL is required.";
  } else if (!isValidHttpUrl(values.location_link)) {
    errors.location_link =
      "Enter a valid Google Map URL starting with http:// or https://.";
  }

  return errors;
}

export function buildBranchPayload(values: BranchFormValues): BranchPayload {
  const upperName = values.name.trim().toUpperCase();
  const upperCode = values.branch_code.trim().toUpperCase();
  const upperHelpline = values.helpline_number.trim().toUpperCase();
  const upperAddress1 = values.address_line_1.trim().toUpperCase();
  const upperAddress2 = values.address_line_2.trim().toUpperCase();

  return {
    name: upperName,
    branch_name: upperName,
    branch_code: upperCode,
    code: upperCode,
    helpline_number: upperHelpline,
    helpline_no: upperHelpline,
    email: values.email.trim(),
    branch_manager_name: values.branch_manager_name.trim().toUpperCase(),
    branch_manager_email: values.branch_manager_email.trim(),
    branch_manager_number: values.branch_manager_number.trim().toUpperCase(),
    country: values.country.trim().toUpperCase(),
    address_line_1: upperAddress1,
    address_line_2: upperAddress2,
    address: `${upperAddress1}, ${upperAddress2}`,
    state: values.state.trim().toUpperCase(),
    city: values.city.trim().toUpperCase(),
    pincode: values.pincode.trim().toUpperCase(),
    status: values.status.toUpperCase() as BranchStatus,
    location_link: values.location_link.trim(),
    googlemaplocation: values.location_link.trim(),
  };
}

export const BRANCH_BACKEND_ERROR_KEY_MAP: Record<
  string,
  keyof BranchFormValues
> = {
  branch_name: "name",
  name: "name",
  code: "branch_code",
  branch_code: "branch_code",
  helpline_no: "helpline_number",
  helpline_number: "helpline_number",
  email: "email",
  branch_manager_name: "branch_manager_name",
  branch_manager_email: "branch_manager_email",
  branch_manager_number: "branch_manager_number",
  country: "country",
  address_line_1: "address_line_1",
  address_line_2: "address_line_2",
  state: "state",
  city: "city",
  pincode: "pincode",
  status: "status",
  location_link: "location_link",
  googlemaplocation: "location_link",
};
