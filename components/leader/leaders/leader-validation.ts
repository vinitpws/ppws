import { z } from "zod";
import type { LeaderFormValues, LeaderItem } from "@/types/leader";

export const BLOOD_GROUP_OPTIONS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

export const INITIAL_LEADER_FORM: LeaderFormValues = {
  role: [],
  first_name: "",
  middle_name: "",
  last_name: "",
  emp_code: "",
  address: "",
  area: "",
  landmark: "",
  state: "",
  city: "",
  pincode: "",
  office_mobile: "",
  initial_mobile: "",
  office_email: "",
  initial_email: "",
  dob_day: "",
  dob_month: "",
  dob_year: "",
  marital_status: "",
  blood_group: "",
  gender: "",

  employee_status: "ACTIVE",
  branch_name: [],
  doj_day: "",
  doj_month: "",
  doj_year: "",
  department: "",
  reporting_head: "",

  aadhar_number: "",
  pan_number: "",
  driving_license: "",
  passport_no: "",
  profile_photo_url: "",
  profile_photo_uuid: "",
  aadhar_front_url: "",
  aadhar_front_uuid: "",
  aadhar_back_url: "",
  aadhar_back_uuid: "",
  pan_card_photo_url: "",
  pan_card_photo_uuid: "",
  driving_license_photo_url: "",
  driving_license_photo_uuid: "",
  passport_front_url: "",
  passport_front_uuid: "",
  passport_back_url: "",
  passport_back_uuid: "",

  bank_name: "",
  branch_name_bank: "",
  account_number: "",
  ifsc_code: "",
  micr_no: "",
  cancel_cheque_url: "",
  cancel_cheque_uuid: "",
};

export const ProfessionalInfoValidation = z.object({
  role: z.array(z.string().min(1)).min(1, "Select at least one role"),
  first_name: z.string().trim().min(1, "First name is required"),
  middle_name: z.string().optional(),
  last_name: z.string().trim().min(1, "Last name is required"),
  emp_code: z.string().optional(),
  address: z.string().trim().min(1, "Address is required"),
  area: z.string().trim().min(1, "Area is required"),
  landmark: z.string().optional(),
  state: z.string().trim().min(1, "State is required"),
  city: z.string().trim().min(1, "City is required"),
  pincode: z
    .string()
    .trim()
    .min(1, "Pincode is required")
    .regex(/^\d{6}$/, "Pincode must be 6 digits"),
  office_mobile: z
    .string()
    .trim()
    .min(1, "Office mobile is required")
    .regex(/^\d{10}$/, "Office mobile must be 10 digits"),
  initial_mobile: z
    .string()
    .trim()
    .min(1, "Personal mobile is required")
    .regex(/^\d{10}$/, "Personal mobile must be 10 digits"),
  office_email: z
    .string()
    .trim()
    .min(1, "Office email is required")
    .email("Invalid office email"),
  initial_email: z
    .string()
    .trim()
    .min(1, "Personal email is required")
    .email("Invalid personal email"),
  dob_day: z.string().trim().min(1, "DOB day is required"),
  dob_month: z.string().trim().min(1, "DOB month is required"),
  dob_year: z
    .string()
    .trim()
    .min(1, "DOB year is required")
    .regex(/^\d{4}$/, "Enter 4-digit year"),
  marital_status: z.enum(["married", "unmarried"], {
    message: "Marital status is required",
  }),
  blood_group: z.string().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"], {
    message: "Gender is required",
  }),
});

export const EmployeeInfoValidation = z.object({
  employee_status: z.enum(["ACTIVE", "INACTIVE"], {
    message: "Employee status is required",
  }),
  branch_name: z
    .array(z.string().min(1))
    .min(1, "Select at least one branch"),
  emp_code: z.string().trim().min(1, "Employee code is required"),
  doj_day: z.string().trim().min(1, "DOJ day is required"),
  doj_month: z.string().trim().min(1, "DOJ month is required"),
  doj_year: z
    .string()
    .trim()
    .min(1, "DOJ year is required")
    .regex(/^\d{4}$/, "Enter 4-digit year"),
  department: z.string().trim().min(1, "Department is required"),
  reporting_head: z.string().trim().min(1, "Reporting head is required"),
});

export const DocumentsTextValidation = z.object({
  aadhar_number: z
    .string()
    .trim()
    .length(12, "Aadhaar number must be exactly 12 digits")
    .regex(/^\d+$/, "Aadhaar number must contain only digits"),
  pan_number: z
    .string()
    .trim()
    .length(10, "PAN number must be 10 characters")
    .regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, "Invalid PAN format (e.g. ABCDE1234F)"),
  driving_license: z.string().trim().min(1, "Driving license number is required"),
  passport_no: z
    .string()
    .trim()
    .max(10, "Passport number cannot exceed 10 characters")
    .optional(),
});

export const REQUIRED_DOC_FIELDS = [
  { key: "profile_photo", label: "Profile Photo" },
  { key: "aadhar_front", label: "Aadhaar Front" },
  { key: "aadhar_back", label: "Aadhaar Back" },
  { key: "pan_card_photo", label: "PAN Card Photo" },
  { key: "driving_license_photo", label: "Driving License Photo" },
] as const;

export const BankDetailsValidation = z.object({
  bank_name: z.string().trim().min(1, "Bank name is required"),
  branch_name_bank: z.string().trim().min(1, "Bank branch name is required"),
  account_number: z
    .string()
    .trim()
    .min(9, "Account number must be 9-18 digits")
    .max(18, "Account number must be 9-18 digits")
    .regex(/^\d+$/, "Account number must contain only digits"),
  ifsc_code: z
    .string()
    .trim()
    .length(11, "IFSC code must be 11 characters")
    .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Invalid IFSC format (e.g. SBIN0001234)"),
  micr_no: z
    .string()
    .trim()
    .min(1, "MICR number is required")
    .regex(/^\d+$/, "MICR number must contain only digits"),
});

export type LeaderFormErrors = Partial<Record<keyof LeaderFormValues, string>>;

function zodErrorsToMap(err: z.ZodError): LeaderFormErrors {
  const map: LeaderFormErrors = {};
  for (const issue of err.issues) {
    const key = issue.path[0] as keyof LeaderFormValues | undefined;
    if (key && !map[key]) {
      map[key] = issue.message;
    }
  }
  return map;
}

export function validateLeaderStep(
  step: number,
  values: LeaderFormValues
): LeaderFormErrors {
  if (step === 1) {
    const parsed = ProfessionalInfoValidation.safeParse(values);
    if (!parsed.success) return zodErrorsToMap(parsed.error);
    return {};
  }

  if (step === 2) {
    const parsed = EmployeeInfoValidation.safeParse(values);
    if (!parsed.success) return zodErrorsToMap(parsed.error);
    return {};
  }

  if (step === 3) {
    const errors: LeaderFormErrors = {};
    const parsed = DocumentsTextValidation.safeParse(values);
    if (!parsed.success) {
      Object.assign(errors, zodErrorsToMap(parsed.error));
    }
    for (const doc of REQUIRED_DOC_FIELDS) {
      const uuidKey = `${doc.key}_uuid` as keyof LeaderFormValues;
      const urlKey = `${doc.key}_url` as keyof LeaderFormValues;
      if (!values[uuidKey] && !values[urlKey]) {
        errors[uuidKey] = `${doc.label} upload is required`;
      }
    }
    return errors;
  }

  if (step === 4) {
    const errors: LeaderFormErrors = {};
    const parsed = BankDetailsValidation.safeParse(values);
    if (!parsed.success) {
      Object.assign(errors, zodErrorsToMap(parsed.error));
    }
    if (!values.cancel_cheque_uuid && !values.cancel_cheque_url) {
      errors.cancel_cheque_uuid = "Cancel cheque upload is required";
    }
    return errors;
  }

  return {};
}

export function hydrateLeaderForm(item: LeaderItem): LeaderFormValues {
  return {
    role: item.roles,
    first_name: item.first_name,
    middle_name: item.middle_name,
    last_name: item.last_name,
    emp_code: item.emp_code,
    address: item.address,
    area: item.area,
    landmark: item.landmark,
    state: item.state,
    city: item.city,
    pincode: item.pincode,
    office_mobile: item.office_mobile,
    initial_mobile: item.initial_mobile,
    office_email: item.office_email,
    initial_email: item.initial_email,
    dob_day: item.dob_day,
    dob_month: item.dob_month,
    dob_year: item.dob_year,
    marital_status: item.marital_status,
    blood_group: item.blood_group,
    gender: item.gender,

    employee_status: item.employee_status,
    branch_name: item.branches,
    doj_day: item.doj_day,
    doj_month: item.doj_month,
    doj_year: item.doj_year,
    department: item.department,
    reporting_head: item.reporting_head,

    aadhar_number: item.aadhar_number,
    pan_number: item.pan_number,
    driving_license: item.driving_license,
    passport_no: item.passport_no,
    profile_photo_url: item.profile_photo_url,
    profile_photo_uuid: item.profile_photo_uuid,
    aadhar_front_url: item.aadhar_front_url,
    aadhar_front_uuid: item.aadhar_front_uuid,
    aadhar_back_url: item.aadhar_back_url,
    aadhar_back_uuid: item.aadhar_back_uuid,
    pan_card_photo_url: item.pan_card_photo_url,
    pan_card_photo_uuid: item.pan_card_photo_uuid,
    driving_license_photo_url: item.driving_license_photo_url,
    driving_license_photo_uuid: item.driving_license_photo_uuid,
    passport_front_url: item.passport_front_url,
    passport_front_uuid: item.passport_front_uuid,
    passport_back_url: item.passport_back_url,
    passport_back_uuid: item.passport_back_uuid,

    bank_name: item.bank_name,
    branch_name_bank: item.branch_name_bank,
    account_number: item.account_number,
    ifsc_code: item.ifsc_code,
    micr_no: item.micr_no,
    cancel_cheque_url: item.cancel_cheque_url,
    cancel_cheque_uuid: item.cancel_cheque_uuid,
  };
}

export function buildLeaderStepPayload(
  step: number,
  values: LeaderFormValues,
  leaderUuid?: string
): Record<string, any> {
  const stepStr = String(step);
  const base: Record<string, any> = leaderUuid
    ? { step: stepStr, leader_uuid: leaderUuid }
    : { step: stepStr };

  if (step === 1) {
    const date_of_birth = `${values.dob_year}-${values.dob_month.padStart(2, "0")}-${values.dob_day.padStart(2, "0")}`;
    return {
      ...base,
      first_name: values.first_name.trim(),
      middle_name: values.middle_name.trim(),
      last_name: values.last_name.trim(),
      flat: values.address.trim(),
      area: values.area.trim(),
      landmark: values.landmark.trim(),
      state: values.state,
      city: values.city,
      pincode: values.pincode.trim(),
      emp_code: values.emp_code.trim(),
      blood_group: values.blood_group || "",
      office_mobile: values.office_mobile.trim(),
      initial_mobile: values.initial_mobile.trim(),
      office_email: values.office_email.trim(),
      initial_email: values.initial_email.trim(),
      gender: values.gender,
      marital_status: values.marital_status,
      date_of_birth,
      role: Array.isArray(values.role)
        ? values.role.map((uuid) => ({ uuid }))
        : [],
    };
  }

  if (step === 2) {
    const date_of_joining = `${values.doj_year}-${values.doj_month.padStart(2, "0")}-${values.doj_day.padStart(2, "0")}`;
    return {
      ...base,
      status: values.employee_status,
      emp_code: values.emp_code.trim(),
      date_of_joining,
      department: values.department.trim(),
      reporting_head_uuid: values.reporting_head,
      branch: Array.isArray(values.branch_name)
        ? values.branch_name.map((uuid) => ({ uuid }))
        : values.branch_name
          ? [{ uuid: values.branch_name }]
          : [],
    };
  }

  if (step === 3) {
    return {
      ...base,
      aadhar_no: values.aadhar_number.trim(),
      pan_no: values.pan_number.trim().toUpperCase(),
      driving_license_no: values.driving_license.trim(),
      profile_image_uuid: values.profile_photo_uuid,
      aadhar_front_uuid: values.aadhar_front_uuid,
      aadhar_back_uuid: values.aadhar_back_uuid,
      pan_uuid: values.pan_card_photo_uuid,
      driving_license: values.driving_license_photo_uuid,
      ...(values.passport_no.trim()
        ? { passport_no: values.passport_no.trim().toUpperCase() }
        : {}),
      ...(values.passport_front_uuid
        ? { passport_front_uuid: values.passport_front_uuid }
        : {}),
      ...(values.passport_back_uuid
        ? { passport_back_uuid: values.passport_back_uuid }
        : {}),
    };
  }

  return {
    ...base,
    bank_name: values.bank_name.trim(),
    branch_name: values.branch_name_bank.trim(),
    account_no: values.account_number.trim(),
    ifsc_code: values.ifsc_code.trim().toUpperCase(),
    micr_no: values.micr_no.trim(),
    cancel_cheque_uuid: values.cancel_cheque_uuid,
  };
}
