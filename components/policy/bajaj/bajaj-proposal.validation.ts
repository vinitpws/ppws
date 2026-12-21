import { z } from "zod";
import {
  isValidAadhaar,
  isValidEmail,
  isValidPan,
  isValidPhone10,
  isValidPincode,
  sanitizePan,
} from "@/lib/regex";
import { BAJAJ_MEDICAL_DECLARATION_QUESTIONS } from "@/components/policy/bajaj/bajaj-ped.utils";
import {
  isBajajFloaterPlan,
  parseBajajDateParts,
} from "@/components/policy/bajaj/bajaj-proposal.utils";
import type {
  BajajDateParts,
  BajajStep1Values,
  BajajStep2Values,
  BajajStep3Values,
  BajajStep41ManualValues,
  BajajStep4MemberValues,
  BajajStep6KycState,
} from "@/types/bajaj-proposal";

export type FieldErrors = Record<string, string>;

const ALPHA_SPACE_REGEX = /^[a-zA-Z\s]+$/;
const BAJAJ_EMAIL_REGEX =
  /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9]+([.-][a-zA-Z0-9]+)*\.[a-zA-Z]{2,}$/;

export const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

export function formatPanInput(raw: string): string {
  return sanitizePan(raw);
}

export function validateAadhaar(val: string): string | undefined {
  const clean = val.trim();
  if (!clean) return "Aadhaar Number is required.";
  if (!isValidAadhaar(clean)) {
    return "Enter a valid 12-digit Aadhaar Number.";
  }
  return undefined;
}

export function validatePAN(val: string): string | undefined {
  const clean = val.trim().toUpperCase();
  if (!clean) return "PAN Number is required.";
  if (!isValidPan(clean)) {
    return "PAN must match format AAAAA9999A.";
  }
  return undefined;
}

export function validateMobileNumber(
  val: string,
  required = true
): string | undefined {
  const clean = val.trim();
  if (!clean) return required ? "Mobile Number is required." : undefined;
  if (!/^[6-9]\d{9}$/.test(clean)) {
    return "Enter a valid 10-digit Indian mobile number.";
  }
  return undefined;
}

export function validateEmail(
  val: string,
  required = true
): string | undefined {
  const clean = val.trim();
  if (!clean) return required ? "Email is required." : undefined;
  if (!BAJAJ_EMAIL_REGEX.test(clean) && !isValidEmail(clean)) {
    return "Enter a valid email address.";
  }
  return undefined;
}

export function validateFileUpload(
  file: File | undefined,
  maxMb = 5
): string | undefined {
  if (!file) return "Please select a file.";
  if (!ALLOWED_UPLOAD_MIME_TYPES.has(file.type)) {
    return "Only JPG, PNG, WEBP, or PDF files are allowed.";
  }
  if (file.size > maxMb * 1024 * 1024) {
    return `File size must be under ${maxMb} MB.`;
  }
  return undefined;
}

export function validateDOB(
  parts: BajajDateParts,
  label = "Date of Birth"
): string | undefined {
  const dayStr = parts.day.trim();
  const monthStr = parts.month.trim();
  const yearStr = parts.year.trim();

  if (!dayStr || !monthStr || !yearStr) {
    return `${label} (DD / MM / YYYY) is required.`;
  }
  if (!/^\d+$/.test(dayStr) || !/^\d+$/.test(monthStr) || !/^\d{4}$/.test(yearStr)) {
    return `${label} must contain valid numeric DD / MM / YYYY.`;
  }

  const d = Number(dayStr);
  const m = Number(monthStr);
  const y = Number(yearStr);
  const currentYear = new Date().getFullYear();

  if (y < 1900 || y > currentYear) {
    return `${label} year must be between 1900 and ${currentYear}.`;
  }
  if (m < 1 || m > 12) {
    return `${label} month must be between 01 and 12.`;
  }

  const dt = new Date(y, m - 1, d);
  if (
    dt.getFullYear() !== y ||
    dt.getMonth() !== m - 1 ||
    dt.getDate() !== d
  ) {
    return `${label} has an invalid day for the selected month/year.`;
  }

  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);
  if (dt.getTime() > todayEnd.getTime()) {
    return `${label} cannot be in the future.`;
  }

  return undefined;
}

export function validatePolicyDate(
  parts: BajajDateParts,
  label = "Date"
): string | undefined {
  const dayStr = parts.day.trim();
  const monthStr = parts.month.trim();
  const yearStr = parts.year.trim();

  if (!dayStr || !monthStr || !yearStr) {
    return `${label} (DD / MM / YYYY) is required.`;
  }
  if (!/^\d+$/.test(dayStr) || !/^\d+$/.test(monthStr) || !/^\d{4}$/.test(yearStr)) {
    return `${label} must contain valid numeric DD / MM / YYYY.`;
  }

  const d = Number(dayStr);
  const m = Number(monthStr);
  const y = Number(yearStr);

  if (y < 1900 || y > 2100) {
    return `${label} year must be between 1900 and 2100.`;
  }
  if (m < 1 || m > 12) {
    return `${label} month must be between 01 and 12.`;
  }
  const dt = new Date(y, m - 1, d);
  if (
    dt.getFullYear() !== y ||
    dt.getMonth() !== m - 1 ||
    dt.getDate() !== d
  ) {
    return `${label} has an invalid calendar day.`;
  }
  return undefined;
}

const BajajStep1Schema = z.object({
  client_status: z.string().min(1, "Client Status is required."),
  business_type: z.string().min(1, "Business Type is required."),
  plan_type: z.string().min(1, "Plan Type is required."),
  first_name: z
    .string()
    .trim()
    .min(1, "First Name is required.")
    .regex(ALPHA_SPACE_REGEX, "Numbers and special characters are not allowed."),
  middle_name: z
    .string()
    .trim()
    .refine(
      (v) => !v || ALPHA_SPACE_REGEX.test(v),
      "Numbers and special characters are not allowed."
    ),
  last_name: z
    .string()
    .trim()
    .min(1, "Last Name is required.")
    .regex(ALPHA_SPACE_REGEX, "Numbers and special characters are not allowed."),
  mobile: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "Mobile Number must be exactly 10 digits."),
  company_email: z
    .string()
    .trim()
    .regex(BAJAJ_EMAIL_REGEX, "Enter a valid email address."),
  gender: z.string().min(1, "Gender is required."),
  marital_status: z.string().min(1, "Marital Status is required."),
  risk_manager_uuid: z.string().min(1, "Risk Manager is required."),
});

export function validateBajajStep1(values: BajajStep1Values): FieldErrors {
  const errors: FieldErrors = {};
  const parsed = BajajStep1Schema.safeParse(values);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "");
      if (key && !errors[key]) {
        errors[key] = issue.message;
      }
    }
  }

  const dobErr = validateDOB(values.dob, "Date of Birth");
  if (dobErr) errors.dob = dobErr;

  const hasAnyAnniv =
    values.anniversary_date.day ||
    values.anniversary_date.month ||
    values.anniversary_date.year;
  if (hasAnyAnniv) {
    const annivErr = validateDOB(values.anniversary_date, "Anniversary Date");
    if (annivErr) errors.anniversary_date = annivErr;
  }

  return errors;
}

const BajajStep2Schema = z.object({
  home_flat_no: z.string().trim().min(1, "Flat / House No. is required."),
  home_area: z.string().trim().min(1, "Home Area is required."),
  home_landmark: z.string().trim().min(1, "Home Landmark is required."),
  home_pincode: z
    .string()
    .trim()
    .length(6, "Home Pincode must be 6 digits.")
    .regex(/^\d+$/, "Home Pincode must contain only digits."),
  home_state: z.string().trim().min(1, "Home State is required."),
  home_city: z.string().trim().min(1, "Home City is required."),
  work_area: z.string().trim().min(1, "Work Area is required."),
  work_pincode: z
    .string()
    .trim()
    .length(6, "Work Pincode must be 6 digits.")
    .regex(/^\d+$/, "Work Pincode must contain only digits."),
  work_state: z.string().trim().min(1, "Work State is required."),
  work_city: z.string().trim().min(1, "Work City is required."),
  reference_name: z
    .string()
    .trim()
    .refine(
      (v) => !v || ALPHA_SPACE_REGEX.test(v),
      "Reference Name must contain only letters."
    ),
  reference_mobile_number: z
    .string()
    .trim()
    .refine(
      (v) => !v || isValidPhone10(v),
      "Reference Mobile must be 10 digits."
    ),
});

export function validateBajajStep2(values: BajajStep2Values): FieldErrors {
  const synced: BajajStep2Values = values.same_as_home
    ? {
        ...values,
        work_flat_no: values.home_flat_no,
        work_area: values.home_area,
        work_landmark: values.home_landmark,
        work_pincode: values.home_pincode,
        work_state: values.home_state,
        work_city: values.home_city,
      }
    : values;

  const errors: FieldErrors = {};
  const parsed = BajajStep2Schema.safeParse(synced);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "");
      if (key && !errors[key]) errors[key] = issue.message;
    }
  }
  return errors;
}

export function validateBajajStep3(
  values: BajajStep3Values,
  businessType: string
): FieldErrors {
  const isPort = businessType.trim().toUpperCase() === "PORT";

  const schema = z
    .object({
      pre_installment: z.string().min(1, "Policy Tenure is required."),
      sub_product_uuid: z.string().min(1, "Sub-Product is required."),
    })
    .superRefine((_, ctx) => {
      if (!isPort) return;
      const p = values.portability;
      if (!p.previousPolicyNumber.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["portability.previousPolicyNumber"],
          message: "Previous Policy Number is required.",
        });
      }
      if (!p.insurerName.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["portability.insurerName"],
          message: "Previous Insurer is required.",
        });
      }
      if (!p.previousPolicyStartDate.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["portability.previousPolicyStartDate"],
          message: "Previous Policy Start Date is required.",
        });
      }
      if (!p.previousPolicyExpiryDate.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["portability.previousPolicyExpiryDate"],
          message: "Previous Policy Expiry Date is required.",
        });
      }
      if (!p.sumInsuredInPreviousPolicy.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["portability.sumInsuredInPreviousPolicy"],
          message: "Previous Sum Insured is required.",
        });
      }
      if (p.cumulativeBonusInPreviousPolicy.trim() === "") {
        ctx.addIssue({
          code: "custom",
          path: ["portability.cumulativeBonusInPreviousPolicy"],
          message: "Cumulative Bonus is required (enter 0 if none).",
        });
      }
      if (p.noOfClaims.trim() === "") {
        ctx.addIssue({
          code: "custom",
          path: ["portability.noOfClaims"],
          message: "Number of Claims is required (enter 0 if none).",
        });
      }
      if (!p.reasons_for_porting.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["portability.reasons_for_porting"],
          message: "Reason for Porting is required.",
        });
      }
      if (
        p.reasons_for_porting === "OTH" &&
        !p.other_reson_for_change.trim()
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["portability.other_reson_for_change"],
          message: "Please specify other reason for porting.",
        });
      }
    });

  const errors: FieldErrors = {};
  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".");
      if (key && !errors[key]) errors[key] = issue.message;
    }
  }
  return errors;
}

const MULTI_ALLOWED_RELATIONS = new Set([
  "BROTHER",
  "SISTER",
  "DAUGHTER",
  "SON",
]);

export function validateMemberDetails({
  members,
  selfCovered,
  planType,
}: {
  members: BajajStep4MemberValues[];
  selfCovered: boolean;
  planType: string;
}): {
  errorsByIndex: Record<number, FieldErrors>;
  globalError?: string;
  firstInvalidIndex: number | null;
} {
  const errorsByIndex: Record<number, FieldErrors> = {};
  let firstInvalidIndex: number | null = null;
  let globalError: string | undefined;

  if (
    selfCovered &&
    !members.some((m) => m.relation.trim().toUpperCase() === "SELF")
  ) {
    globalError = "At least one member must have Relation set to SELF.";
  }

  const relationCounts = new Map<string, number>();
  for (const m of members) {
    const rel = m.relation.trim().toUpperCase();
    if (rel) relationCounts.set(rel, (relationCounts.get(rel) ?? 0) + 1);
  }

  const isFloater = isBajajFloaterPlan(planType);
  const selfMember = members.find(
    (m) => m.relation.trim().toUpperCase() === "SELF"
  );
  const selfSi = Number(selfMember?.sum_insured || 0);

  members.forEach((m, idx) => {
    const errs: FieldErrors = {};
    const rel = m.relation.trim().toUpperCase();

    if (!m.first_name.trim()) {
      errs.first_name = "First Name is required.";
    } else if (!ALPHA_SPACE_REGEX.test(m.first_name.trim())) {
      errs.first_name = "Numbers and special characters are not allowed.";
    }

    if (m.middle_name.trim() && !ALPHA_SPACE_REGEX.test(m.middle_name.trim())) {
      errs.middle_name = "Numbers and special characters are not allowed.";
    }

    if (!m.last_name.trim()) {
      errs.last_name = "Last Name is required.";
    } else if (!ALPHA_SPACE_REGEX.test(m.last_name.trim())) {
      errs.last_name = "Numbers and special characters are not allowed.";
    }

    if (!rel) {
      errs.relation = "Relation is required.";
    } else if (
      !MULTI_ALLOWED_RELATIONS.has(rel) &&
      (relationCounts.get(rel) ?? 0) > 1
    ) {
      errs.relation = `Duplicate relation "${rel}" is not allowed.`;
    }

    if (!m.gender.trim()) errs.gender = "Gender is required.";
    if (!m.occupation_code.trim()) {
      errs.occupation_code = "Occupation is required.";
    }

    if (!m.is_proposer_only) {
      if (!m.sum_insured.trim()) {
        errs.sum_insured = "Sum Insured is required.";
      } else if (!isFloater && selfSi > 0 && rel !== "SELF") {
        const memSi = Number(m.sum_insured);
        if (Number.isFinite(memSi) && memSi > selfSi) {
          errs.sum_insured = "Dependent SI cannot be more than Self.";
        }
      }
    }

    const dobErr = validateDOB(m.dob, "Date of Birth");
    if (dobErr) errs.dob = dobErr;

    if (!m.height.trim() || Number(m.height) <= 0) {
      errs.height = "Valid Height (cm) is required.";
    }
    if (!m.weight.trim() || Number(m.weight) <= 0) {
      errs.weight = "Valid Weight (kg) is required.";
    }

    // Head member KYC checks
    if (idx === 0 || m.is_head) {
      const aadhaarErr = validateAadhaar(m.aadhaar_no);
      if (aadhaarErr) errs.aadhaar_no = aadhaarErr;
      if (!m.aadhaar_front_uuid.trim() && !m.aadhaar_front_url.trim()) {
        errs.aadhaar_front_uuid = "Aadhaar Front upload is required.";
      }
      if (!m.aadhaar_back_uuid.trim() && !m.aadhaar_back_url.trim()) {
        errs.aadhaar_back_uuid = "Aadhaar Back upload is required.";
      }
      const panErr = validatePAN(m.pan_no);
      if (panErr) errs.pan_no = panErr;
      if (!m.pan_uuid.trim() && !m.pan_url.trim()) {
        errs.pan_uuid = "PAN upload is required.";
      }
    }

    if (m.mobile_number.trim()) {
      const mobErr = validateMobileNumber(m.mobile_number, false);
      if (mobErr) errs.mobile_number = mobErr;
    }
    if (m.email.trim()) {
      const emailErr = validateEmail(m.email, false);
      if (emailErr) errs.email = emailErr;
    }

    // Nominee required for all members
    if (!m.nominee_name.trim()) {
      errs.nominee_name = "Nominee Name is required.";
    }
    if (!m.nominee_relation.trim()) {
      errs.nominee_relation = "Nominee Relation is required.";
    }
    const nomDobErr = validateDOB(m.nominee_dob, "Nominee DOB");
    if (nomDobErr) errs.nominee_dob = nomDobErr;

    // Medical Declaration check (Insured Members only; remarks optional)
    if (!m.is_proposer_only && m.has_pre_existing_disease === "Y") {
      const mq = m.medical_questions || {};
      const anyYes = BAJAJ_MEDICAL_DECLARATION_QUESTIONS.some((q) => {
        const entry =
          mq[q.id] ??
          (q.id === "q6_covid_vaccination" ? mq.q6_covid_positive : undefined);
        return entry?.answer === "Y";
      });
      if (!anyYes) {
        errs.medical_questions =
          "Please mark at least one medical declaration question as Yes or select No";
      }
    }

    if (Object.keys(errs).length > 0) {
      errorsByIndex[idx] = errs;
      if (firstInvalidIndex === null) firstInvalidIndex = idx;
    }
  });

  return { errorsByIndex, globalError, firstInvalidIndex };
}

export function validateBajajStep41Manual(
  values: BajajStep41ManualValues
): FieldErrors {
  const errors: FieldErrors = {};
  if (!values.policy_number.trim()) {
    errors.policy_number = "Policy Number is required.";
  }
  if (!values.premium_amount.trim() || Number(values.premium_amount) <= 0) {
    errors.premium_amount = "Valid Premium Amount is required.";
  }
  if (!values.payment_type.trim()) {
    errors.payment_type = "Payment Type is required.";
  }

  const startErr = validatePolicyDate(values.start_date, "Start Date");
  if (startErr) errors.start_date = startErr;

  const endErr = validatePolicyDate(values.end_date, "End Date");
  if (endErr) errors.end_date = endErr;

  const loginErr = validatePolicyDate(values.login_date, "Login Date");
  if (loginErr) errors.login_date = loginErr;

  if (!startErr && !endErr) {
    const startDt = new Date(
      Number(values.start_date.year),
      Number(values.start_date.month) - 1,
      Number(values.start_date.day)
    );
    const endDt = new Date(
      Number(values.end_date.year),
      Number(values.end_date.month) - 1,
      Number(values.end_date.day)
    );
    if (endDt.getTime() < startDt.getTime()) {
      errors.end_date = "End Date cannot be earlier than Start Date.";
    }
  }

  return errors;
}

export function validateBajajStep6(
  state: BajajStep6KycState,
  mode: "base_only" | "initiate_otp" | "verify_otp" | "direct" | "doc_upload",
  otpValue = ""
): FieldErrors {
  const errors: FieldErrors = {};

  if (!/^\d{10}$/.test(state.kyc_mobile_no.trim())) {
    errors.kyc_mobile_no = "Mobile Number must be 10 digits.";
  }
  if (!state.kyc_first_name.trim()) {
    errors.kyc_first_name = "First Name is required.";
  }
  if (!state.kyc_last_name.trim()) {
    errors.kyc_last_name = "Last Name is required.";
  }
  const premAmt = Number(state.kyc_premium_amount);
  if (
    !state.kyc_premium_amount.trim() ||
    !Number.isFinite(premAmt) ||
    premAmt <= 0
  ) {
    errors.kyc_premium_amount = "Valid Premium Amount is required.";
  }
  if (state.kyc_has_aadhaar !== "yes" && state.kyc_has_aadhaar !== "no") {
    errors.kyc_has_aadhaar = "Please choose verification mode.";
  }

  if (mode === "base_only") {
    return errors;
  }

  if (state.kyc_has_aadhaar === "yes") {
    if (state.kyc_id_type === "PAN") {
      const panErr = validatePAN(state.kyc_pan_no);
      if (panErr) errors.kyc_pan_no = panErr;
    } else {
      const aadErr = validateAadhaar(state.kyc_aadhaar_no);
      if (aadErr) errors.kyc_aadhaar_no = aadErr;
    }
    if (mode === "verify_otp" && !/^\d{4,6}$/.test(otpValue.trim())) {
      errors.otp = "Enter a valid 4 to 6-digit OTP.";
    }
  } else {
    if (!state.kyc_doc_type) {
      errors.kyc_doc_type = "Document Type is required.";
    }
    if (!state.kyc_document_base64.trim()) {
      errors.kyc_document_base64 = "Please upload the required document.";
    }
  }

  return errors;
}

export function validateBajajFibeModal(values: {
  applicantType: "Self" | "Other";
  selectedMemberId: string;
  name: string;
  mobile: string;
  nomineeName: string;
  nomineeMobile: string;
  employmentType: string;
  monthlyIncome: string;
  consentChecked: boolean;
}): FieldErrors {
  const errors: FieldErrors = {};
  if (values.applicantType === "Other" && !values.selectedMemberId.trim()) {
    errors.selectedMemberId = "Please select a family member.";
  }
  if (!values.name.trim()) errors.name = "Applicant Name is required.";
  const mobErr = validateMobileNumber(values.mobile, true);
  if (mobErr) errors.mobile = mobErr;
  if (!values.nomineeName.trim()) {
    errors.nomineeName = "Nominee Name is required.";
  }
  const nomMobErr = validateMobileNumber(values.nomineeMobile, true);
  if (nomMobErr) errors.nomineeMobile = nomMobErr;
  if (!values.employmentType.trim()) {
    errors.employmentType = "Employment Type is required.";
  }
  if (
    values.employmentType.toLowerCase() === "salaried" &&
    values.monthlyIncome.trim() &&
    Number(values.monthlyIncome) < 15000
  ) {
    errors.monthlyIncome = "Monthly Income must be at least ₹15,000 for Salaried.";
  }
  if (!values.consentChecked) {
    errors.consentChecked = "ESPL consent must be accepted.";
  }
  return errors;
}

export function isQuoteUpdatedToday(updatedAt?: string): boolean {
  if (!updatedAt) return true;
  const parsed = parseBajajDateParts(updatedAt);
  if (!parsed.year || !parsed.month || !parsed.day) return true;
  const updatedDate = new Date(
    Number(parsed.year),
    Number(parsed.month) - 1,
    Number(parsed.day)
  );
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  return updatedDate.getTime() >= todayStart.getTime();
}
