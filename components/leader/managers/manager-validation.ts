import { z } from "zod";
import type {
  ManagerFormValues,
  ManagerItem,
  ManagerRoleType,
  ManagerSupervisorType,
  ManagerVariant,
} from "@/types/leader";

export function createInitialManagerForm(
  variant: ManagerVariant
): ManagerFormValues {
  const defaultSupervisorRole: ManagerSupervisorType =
    variant === "sales_manager" ? "SALES-MANAGER" : "LEADER";
  const defaultRoleType: ManagerRoleType =
    variant === "employee"
      ? "EMPLOYEE"
      : variant === "sales_manager"
        ? "SALES-MANAGER"
        : "LEADER";

  return {
    first_name: "",
    middle_name: "",
    last_name: "",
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
    marital_status: variant === "employee" ? "M" : "",
    gender: "",

    emp_status: "ACTIVE",
    branch_name: [],
    role: [],
    emp_code: "",
    doj_day: "",
    doj_month: "",
    doj_year: "",
    department: "",
    reporting_head: "",
    leader_role: defaultSupervisorRole,
    role_type: defaultRoleType,
    leader_uuid: "",
    leader_name: "",
    agreement_file_url: "",
    agreement_file_uuid: "",

    aadhar_no: "",
    pan_no: "",
    driving_license_no: "",
    passport_no: "",
    profile_photo_url: "",
    profile_photo_uuid: "",
    aadhar_front_url: "",
    aadhar_front_uuid: "",
    aadhar_back_url: "",
    aadhar_back_uuid: "",
    pancard_url: "",
    pancard_uuid: "",
    driving_license_url: "",
    driving_license_uuid: "",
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
}

export function getManagerStep1Schema(variant: ManagerVariant) {
  const initialMobileSchema =
    variant === "sales_manager"
      ? z
          .string()
          .trim()
          .min(1, "Personal mobile is required")
          .regex(/^[6-9]\d{9}$/, "Enter valid 10-digit Indian mobile starting 6-9")
      : variant === "employee"
        ? z.string().trim().optional().or(z.literal(""))
        : z
            .string()
            .trim()
            .refine(
              (val) => !val || /^[6-9]\d{9}$/.test(val),
              "Enter valid 10-digit Indian mobile starting 6-9"
            );

  const maritalStatusSchema =
    variant === "employee"
      ? z.enum(["M", "U"], {
          message: "Marital status is required",
        })
      : z.enum(["M", "U", ""]).optional();

  return z.object({
    first_name: z.string().trim().min(1, "First name is required"),
    middle_name: z.string().optional(),
    last_name: z.string().trim().min(1, "Last name is required"),
    address: z.string().trim().min(1, "Address is required"),
    area: z.string().trim().min(1, "Area is required"),
    landmark: z.string().optional(),
    state: z.string().trim().min(1, "State is required"),
    city: z.string().trim().min(1, "City is required"),
    pincode: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "Pincode must be 6 digits"),
    office_mobile: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, "Enter valid 10-digit Indian mobile starting 6-9"),
    initial_mobile: initialMobileSchema,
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
    marital_status: maritalStatusSchema,
    gender: z.enum(["M", "F", "O"], {
      message: "Gender is required",
    }),
  });
}

export const ManagerEmployeeInfoValidation = z.object({
  emp_status: z.enum(["ACTIVE", "DEACTIVE"], {
    message: "Employee status is required",
  }),
  branch_name: z
    .array(z.string().min(1))
    .min(1, "Select at least one branch"),
  role: z.array(z.string().min(1)).min(1, "Select at least one role"),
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
  leader_role: z.enum(["LEADER", "SALES-MANAGER"]),
  leader_uuid: z.string().trim().min(1, "Supervisor selection is required"),
});

export const ManagerDocumentsValidation = z
  .object({
    aadhar_no: z
      .string()
      .trim()
      .regex(/^\d{12}$/, "Aadhaar number must be exactly 12 digits"),
    pan_no: z
      .string()
      .trim()
      .regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, "Invalid PAN format (e.g. ABCDE1234F)"),
    driving_license_no: z.string().optional(),
    profile_photo_uuid: z.string().optional(),
    profile_photo_url: z.string().optional(),
    aadhar_front_uuid: z.string().optional(),
    aadhar_front_url: z.string().optional(),
    aadhar_back_uuid: z.string().optional(),
    aadhar_back_url: z.string().optional(),
  })
  .superRefine((val, ctx) => {
    if (!val.profile_photo_uuid && !val.profile_photo_url) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["profile_photo_uuid"],
        message: "Profile photo upload is required",
      });
    }
    if (!val.aadhar_front_uuid && !val.aadhar_front_url) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["aadhar_front_uuid"],
        message: "Aadhaar front upload is required",
      });
    }
    if (!val.aadhar_back_uuid && !val.aadhar_back_url) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["aadhar_back_uuid"],
        message: "Aadhaar back upload is required",
      });
    }
  });

export const ManagerBankDetailsValidation = z
  .object({
    bank_name: z.string().trim().min(1, "Bank name is required"),
    branch_name_bank: z.string().trim().min(1, "Bank branch name is required"),
    account_number: z
      .string()
      .trim()
      .regex(/^\d{9,18}$/, "Account number must be 9-18 digits"),
    ifsc_code: z
      .string()
      .trim()
      .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Invalid IFSC format (e.g. SBIN0001234)"),
    micr_no: z
      .string()
      .trim()
      .refine(
        (v) => !v || /^\d{9}$/.test(v),
        "MICR number must be exactly 9 digits"
      ),
    cancel_cheque_uuid: z.string().optional(),
    cancel_cheque_url: z.string().optional(),
  })
  .superRefine((val, ctx) => {
    if (!val.cancel_cheque_uuid && !val.cancel_cheque_url) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["cancel_cheque_uuid"],
        message: "Cancel cheque upload is required",
      });
    }
  });

export type ManagerFormErrors = Partial<Record<keyof ManagerFormValues, string>>;

function zodErrorsToMap(err: z.ZodError): ManagerFormErrors {
  const map: ManagerFormErrors = {};
  for (const issue of err.issues) {
    const key = issue.path[0] as keyof ManagerFormValues | undefined;
    if (key && !map[key]) {
      map[key] = issue.message;
    }
  }
  return map;
}

export function validateManagerStep(
  step: number,
  values: ManagerFormValues,
  variant: ManagerVariant
): ManagerFormErrors {
  if (step === 1) {
    const parsed = getManagerStep1Schema(variant).safeParse(values);
    return parsed.success ? {} : zodErrorsToMap(parsed.error);
  }
  if (step === 2) {
    const parsed = ManagerEmployeeInfoValidation.safeParse(values);
    return parsed.success ? {} : zodErrorsToMap(parsed.error);
  }
  if (step === 3) {
    const parsed = ManagerDocumentsValidation.safeParse(values);
    return parsed.success ? {} : zodErrorsToMap(parsed.error);
  }
  if (step === 4) {
    const parsed = ManagerBankDetailsValidation.safeParse(values);
    return parsed.success ? {} : zodErrorsToMap(parsed.error);
  }
  return {};
}

export function hydrateManagerForm(
  item: ManagerItem,
  variant: ManagerVariant
): ManagerFormValues {
  const defaultSup: ManagerSupervisorType =
    variant === "sales_manager" ? "SALES-MANAGER" : "LEADER";
  const supRole: ManagerSupervisorType = item.leader_role || defaultSup;
  const resolvedRoleType: ManagerRoleType =
    variant === "employee"
      ? "EMPLOYEE"
      : item.role_type === "EMPLOYEE"
        ? supRole
        : item.role_type || supRole;

  return {
    first_name: item.first_name,
    middle_name: item.middle_name,
    last_name: item.last_name,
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
    marital_status: item.marital_status || (variant === "employee" ? "M" : ""),
    gender: item.gender,

    emp_status: item.emp_status,
    branch_name: item.branches,
    role: item.roles,
    emp_code: item.emp_code,
    doj_day: item.doj_day,
    doj_month: item.doj_month,
    doj_year: item.doj_year,
    department: item.department,
    reporting_head: item.reporting_head,
    leader_role: supRole,
    role_type: resolvedRoleType,
    leader_uuid: item.leader_uuid,
    leader_name: item.leader_name,
    agreement_file_url: item.agreement_file_url,
    agreement_file_uuid: item.agreement_file_uuid,

    aadhar_no: item.aadhar_no,
    pan_no: item.pan_no,
    driving_license_no: item.driving_license_no,
    passport_no: item.passport_no,
    profile_photo_url: item.profile_photo_url,
    profile_photo_uuid: item.profile_photo_uuid,
    aadhar_front_url: item.aadhar_front_url,
    aadhar_front_uuid: item.aadhar_front_uuid,
    aadhar_back_url: item.aadhar_back_url,
    aadhar_back_uuid: item.aadhar_back_uuid,
    pancard_url: item.pancard_url,
    pancard_uuid: item.pancard_uuid,
    driving_license_url: item.driving_license_url,
    driving_license_uuid: item.driving_license_uuid,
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

export function buildManagerStepPayload(
  step: number,
  values: ManagerFormValues,
  variant: ManagerVariant,
  uuid?: string
): Record<string, any> {
  const base: Record<string, any> = uuid ? { step, uuid } : { step };

  if (step === 1) {
    const date_of_birth = `${values.dob_year}-${values.dob_month.padStart(2, "0")}-${values.dob_day.padStart(2, "0")}`;
    return {
      ...values,
      ...base,
      ...(variant === "sales_manager"
        ? { role_type: "SALES-MANAGER" }
        : variant === "employee"
          ? { role_type: values.role_type || "EMPLOYEE" }
          : {}),
      first_name: values.first_name.trim(),
      middle_name: values.middle_name.trim(),
      last_name: values.last_name.trim(),
      address: values.address.trim(),
      area: values.area.trim(),
      landmark: values.landmark.trim(),
      state: values.state,
      city: values.city,
      pincode: values.pincode.trim(),
      office_mobile: values.office_mobile.trim(),
      initial_mobile: values.initial_mobile.trim() || undefined,
      office_email: values.office_email.trim(),
      initial_email: values.initial_email.trim(),
      date_of_birth,
      marital_status: values.marital_status || undefined,
      gender: values.gender,
    };
  }

  if (step === 2) {
    const date_of_joining = `${values.doj_year}-${values.doj_month.padStart(2, "0")}-${values.doj_day.padStart(2, "0")}`;
    const effectiveRoleType =
      variant === "employee"
        ? values.role_type || values.leader_role || "EMPLOYEE"
        : values.role_type ||
          values.leader_role ||
          (variant === "sales_manager" ? "SALES-MANAGER" : "LEADER");
    return {
      ...values,
      ...base,
      emp_status: values.emp_status,
      branch_name: values.branch_name,
      role: Array.isArray(values.role)
        ? values.role.map((roleUuid) => ({ uuid: roleUuid, value: roleUuid }))
        : [],
      emp_code: values.emp_code.trim(),
      date_of_joining,
      department: values.department.trim(),
      reporting_head: values.reporting_head,
      leader_role: values.leader_role,
      role_type: effectiveRoleType,
      leader_uuid: values.leader_uuid,
      leader_name: values.leader_name || undefined,
      agreement_file: undefined,
      agreement_file_url: values.agreement_file_url || undefined,
      agreement_file_uuid: values.agreement_file_uuid || undefined,
    };
  }

  if (step === 3) {
    return {
      ...values,
      ...base,
      ...(variant === "sales_manager"
        ? { role_type: values.role_type || "SALES-MANAGER" }
        : variant === "employee"
          ? { role_type: values.role_type || "EMPLOYEE" }
          : {}),
      aadhar_no: values.aadhar_no.trim(),
      pan_no: values.pan_no.trim().toUpperCase(),
      driving_license_no: values.driving_license_no.trim() || undefined,
      passport_no: values.passport_no.trim().toUpperCase() || undefined,
      profile_photo: undefined,
      aadhar_front: undefined,
      aadhar_back: undefined,
      pan_card: undefined,
      profile_photo_uuid: values.profile_photo_uuid || undefined,
      aadhar_front_uuid: values.aadhar_front_uuid || undefined,
      aadhar_back_uuid: values.aadhar_back_uuid || undefined,
      pan_card_url: values.pancard_url || undefined,
      pancard: values.pancard_uuid || values.pancard_url || undefined,
    };
  }

  return {
    uuid,
    step: 4,
    bank_name: values.bank_name.trim(),
    branch_name: values.branch_name_bank.trim(),
    account_no: values.account_number.trim(),
    IFSC: values.ifsc_code.trim().toUpperCase(),
    MICR: values.micr_no.trim() || undefined,
    cancel_cheque: values.cancel_cheque_uuid,
  };
}
