import { isValidDateParts } from "@/components/policy/gc/gc-proposal.utils";
import {
  isValidDecimalNumber,
  isValidUuid,
  validateAadhaarField,
  validateEmailField,
  validatePanField,
  validatePhoneField,
  validatePincodeField,
} from "@/lib/regex";
import type {
  GcDateParts,
  GcExistingPolicyValues,
  GcFibeApplicationValues,
  GcPedDetails,
  GcStep1ProposerValues,
  GcStep2AddressValues,
  GcStep3PlanValues,
  GcStep41Values,
  GcStep4MemberValues,
} from "@/types/gc-proposal";

export type FieldErrors = Record<string, string>;

const GC_STRICT_EMAIL_REGEX =
  /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9]+([.-][a-zA-Z0-9]+)*\.[a-zA-Z]{2,}$/;

export function validateGcDobParts(
  parts: GcDateParts,
  label = "Date of birth"
): string | undefined {
  const dd = (parts?.day || "").trim();
  const mm = (parts?.month || "").trim();
  const yyyy = (parts?.year || "").trim();

  if (!dd || !mm || !yyyy) {
    return `${label} is required.`;
  }
  if (!/^\d{1,2}$/.test(dd) || !/^\d{1,2}$/.test(mm) || !/^\d{4}$/.test(yyyy)) {
    return `${label} must be numeric.`;
  }

  const day = Number(dd);
  const month = Number(mm);
  const year = Number(yyyy);
  const currentYear = new Date().getFullYear();

  if (year < 1900 || year > currentYear) {
    return `${label} year must be between 1900 and ${currentYear}.`;
  }
  if (month < 1 || month > 12) {
    return `${label} month must be between 01 and 12.`;
  }

  const daysInMonth = new Date(year, month, 0).getDate();
  if (day < 1 || day > daysInMonth) {
    return `${label} is not a valid calendar date.`;
  }

  const date = new Date(year, month - 1, day);
  if (date.getTime() > Date.now()) {
    return `${label} cannot be in the future.`;
  }
  return undefined;
}

export function validateGcStep1(values: GcStep1ProposerValues): FieldErrors {
  const errors: FieldErrors = {};

  if (!values.client_status.trim()) {
    errors.client_status = "Client Status is required.";
  }
  if (!values.business_type.trim()) {
    errors.business_type = "Business Type is required.";
  }
  if (!values.plan_type.trim()) {
    errors.plan_type = "Plan Type is required.";
  }
  if (!values.first_name.trim()) {
    errors.first_name = "First Name is required.";
  }
  if (!values.last_name.trim()) {
    errors.last_name = "Last Name is required.";
  }
  const mobileErr = validatePhoneField(values.mobile, {
    required: true,
    label: "Mobile Number",
  });
  if (mobileErr) errors.mobile = mobileErr;

  const trimmedEmail = values.email.trim();
  if (!trimmedEmail) {
    errors.email = "Email Address is required.";
  } else if (!GC_STRICT_EMAIL_REGEX.test(trimmedEmail)) {
    const fallbackErr = validateEmailField(trimmedEmail, {
      required: true,
      label: "Email Address",
    });
    errors.email = fallbackErr || "Please enter a valid Email Address.";
  }

  if (!(values.rm_uuid || "").trim()) {
    errors.rm_uuid = "Risk Manager is required.";
  }

  const pinErr = validatePincodeField(values.pincode, {
    required: true,
    label: "Pincode",
  });
  if (pinErr) errors.pincode = pinErr;

  if (!values.gender.trim()) {
    errors.gender = "Gender is required.";
  }
  if (!values.marital_status.trim()) {
    errors.marital_status = "Marital Status is required.";
  }
  if (values.dob.day || values.dob.month || values.dob.year) {
    const dobErr = validateGcDobParts(values.dob, "Date of Birth");
    if (dobErr) errors.dob = dobErr;
  }
  if (
    values.anniversary_date.day ||
    values.anniversary_date.month ||
    values.anniversary_date.year
  ) {
    const annErr = validateGcDobParts(
      values.anniversary_date,
      "Anniversary Date"
    );
    if (annErr) errors.anniversary_date = annErr;
  }

  return errors;
}

export function validateGcStep2(values: GcStep2AddressValues): FieldErrors {
  const errors: FieldErrors = {};

  // Home Address
  if (!values.home.flat_house_no.trim()) {
    errors["home.flat_house_no"] = "Home Flat / House No. is required.";
  } else if (values.home.flat_house_no.trim().length > 30) {
    errors["home.flat_house_no"] = "Maximum 30 characters allowed.";
  }

  if (!values.home.area.trim()) {
    errors["home.area"] = "Home Area is required.";
  } else if (values.home.area.trim().length > 30) {
    errors["home.area"] = "Maximum 30 characters allowed.";
  }

  if (!values.home.landmark.trim()) {
    errors["home.landmark"] = "Home Nearby Landmark is required.";
  } else if (values.home.landmark.trim().length > 30) {
    errors["home.landmark"] = "Maximum 30 characters allowed.";
  }

  const homePinErr = validatePincodeField(values.home.pincode, {
    required: true,
    label: "Home Pincode",
  });
  if (homePinErr) errors["home.pincode"] = homePinErr;

  if (!values.home.state.trim()) {
    errors["home.state"] = "Home State is required.";
  }
  if (!values.home.city.trim()) {
    errors["home.city"] = "Home City is required.";
  }

  // Work Address (sync from Home when same_as_home is enabled)
  const work = values.same_as_home ? values.home : values.work;
  if (work.flat_house_no.trim().length > 30) {
    errors["work.flat_house_no"] = "Maximum 30 characters allowed.";
  }
  if (!work.area.trim()) {
    errors["work.area"] = "Work Area is required.";
  } else if (work.area.trim().length > 30) {
    errors["work.area"] = "Maximum 30 characters allowed.";
  }
  if (work.landmark.trim().length > 30) {
    errors["work.landmark"] = "Maximum 30 characters allowed.";
  }
  const workPinErr = validatePincodeField(work.pincode, {
    required: true,
    label: "Work Pincode",
  });
  if (workPinErr) errors["work.pincode"] = workPinErr;

  if (!work.state.trim()) {
    errors["work.state"] = "Work State is required.";
  }
  if (!work.city.trim()) {
    errors["work.city"] = "Work City is required.";
  }

  // Reference Mobile (optional, 10 digits if entered)
  const refMobErr = validatePhoneField(values.reference_mobile, {
    required: false,
    label: "Reference Mobile Number",
  });
  if (refMobErr) errors.reference_mobile = refMobErr;

  return errors;
}

export function validateGcStep3(values: GcStep3PlanValues): FieldErrors {
  const errors: FieldErrors = {};

  if (!values.agency_uuid.trim()) {
    errors.agency_uuid = "Agency is required.";
  }
  if (!values.sub_product_uuid.trim()) {
    errors.sub_product_uuid = "Sub-Product is required.";
  }
  const term = values.policy_term.trim();
  if (!term || (term !== "1" && term !== "2" && term !== "3")) {
    errors.policy_term = "Policy Term must be 1, 2, or 3 years.";
  }

  if (Array.isArray(values.riders) && values.riders.length > 0) {
    values.riders.forEach((rider, idx) => {
      if (!rider.rider_name?.trim()) {
        errors[`riders.${idx}.rider_name`] = "Rider name is required.";
      }
      const prem = String(rider.rider_premium ?? "").trim();
      if (!prem || !isValidDecimalNumber(prem) || Number(prem) < 0) {
        errors[`riders.${idx}.rider_premium`] = "Valid rider premium is required.";
      }
    });
  }

  return errors;
}

export interface ValidateGcMemberOptions {
  requirePrimaryPanUploadAndIncome?: boolean;
}

export function validateGcMember(
  member: GcStep4MemberValues,
  index: number,
  options: ValidateGcMemberOptions = {}
): FieldErrors {
  const { requirePrimaryPanUploadAndIncome = false } = options;
  const errors: FieldErrors = {};

  if (!member.first_name.trim()) {
    errors.first_name = "First Name is required.";
  }
  if (!member.last_name.trim()) {
    errors.last_name = "Last Name is required.";
  }
  if (!member.gender.trim()) {
    errors.gender = "Gender is required.";
  }
  if (!member.occupation.trim()) {
    errors.occupation = "Occupation is required.";
  }
  const dobErr = validateGcDobParts(member.dob, "Date of birth");
  if (dobErr) {
    errors.dob = dobErr;
  }
  if (!member.height.trim() || Number(member.height) <= 0) {
    errors.height = "Valid Height (cm) is required.";
  }
  if (!member.weight.trim() || Number(member.weight) <= 0) {
    errors.weight = "Valid Weight (kg) is required.";
  }
  if (!member.relation.trim()) {
    errors.relation = "Relation is required.";
  }
  if (!member.is_smoking) {
    errors.is_smoking = "Smoking selection is required.";
  }
  if (!member.is_tobacco) {
    errors.is_tobacco = "Tobacco selection is required.";
  }
  if (!member.sum_insured.trim()) {
    errors.sum_insured = "Sum Insured is required.";
  }

  if (index === 0 && requirePrimaryPanUploadAndIncome) {
    const incomeStr = member.gross_income.trim();
    if (!incomeStr || !isValidDecimalNumber(incomeStr) || Number(incomeStr) <= 0) {
      errors.gross_income = "Gross Annual Income is required.";
    }
  }

  // First member requires Aadhaar 12 digits + Front & Back uploads + PAN Number
  const aadhaarErr = validateAadhaarField(member.aadhaar_number, {
    required: index === 0,
    label: "Aadhaar Number",
  });
  if (aadhaarErr) errors.aadhaar_number = aadhaarErr;

  if (index === 0) {
    if (!member.aadhaar_front_uuid?.trim()) {
      errors.aadhaar_front_url = "Aadhaar Front upload is required.";
    }
    if (!member.aadhaar_back_uuid?.trim()) {
      errors.aadhaar_back_url = "Aadhaar Back upload is required.";
    }
    if (requirePrimaryPanUploadAndIncome && !member.pan_uuid?.trim()) {
      errors.pan_url = "PAN Card upload is required.";
    }
  }

  const panErr = validatePanField(member.pan_number, {
    required: index === 0,
    label: "PAN Number",
  });
  if (panErr) errors.pan_number = panErr;

  // Nominees validation
  if (!member.nominees || member.nominees.length === 0) {
    errors.nominees = "At least one Nominee is required.";
  } else {
    member.nominees.forEach((nom, nIdx) => {
      if (!nom.nominee_name.trim()) {
        errors[`nominees.${nIdx}.nominee_name`] = "Nominee Name is required.";
      }
      const nomDobErr = validateGcDobParts(
        nom.nominee_dob,
        "Nominee date of birth"
      );
      if (nomDobErr) {
        errors[`nominees.${nIdx}.nominee_dob`] = nomDobErr;
      }
      if (!nom.nominee_relation.trim()) {
        errors[`nominees.${nIdx}.nominee_relation`] =
          "Nominee Relation is required.";
      }
    });
  }

  return errors;
}

export function validateAllGcMembers(
  members: GcStep4MemberValues[],
  options: ValidateGcMemberOptions = {}
): {
  errorsByIndex: Record<number, FieldErrors>;
  firstInvalidIndex: number | null;
} {
  const errorsByIndex: Record<number, FieldErrors> = {};
  let firstInvalidIndex: number | null = null;

  members.forEach((member, idx) => {
    const errs = validateGcMember(member, idx, options);
    if (Object.keys(errs).length > 0) {
      errorsByIndex[idx] = errs;
      if (firstInvalidIndex === null) firstInvalidIndex = idx;
    }
  });

  return { errorsByIndex, firstInvalidIndex };
}

export function validateExistingPolicyForm(
  values: GcExistingPolicyValues
): FieldErrors {
  const errors: FieldErrors = {};
  if (!values.policy_number.trim()) {
    errors.policy_number = "Existing Policy Number is required.";
  }
  if (!values.policy_start_date.trim()) {
    errors.policy_start_date = "Policy Start Date is required.";
  }
  if (!values.policy_end_date.trim()) {
    errors.policy_end_date = "Policy End Date is required.";
  }
  if (!values.paid_amount.trim() || Number(values.paid_amount) <= 0) {
    errors.paid_amount = "Valid Paid Amount is required.";
  }
  return errors;
}

export function validateFibeApplication(
  values: GcFibeApplicationValues
): FieldErrors {
  const errors: FieldErrors = {};

  if (values.applicant_type === "OTHER" && !values.member_id.trim()) {
    errors.member_id = "Please select a member.";
  }
  if (!values.applicant_name.trim()) {
    errors.applicant_name = "Applicant Name is required.";
  }
  const appMobErr = validatePhoneField(values.applicant_mobile, {
    required: true,
    label: "Mobile Number",
  });
  if (appMobErr) errors.applicant_mobile = appMobErr;

  if (!values.nominee_name.trim()) {
    errors.nominee_name = "Nominee Name is required.";
  }
  const nomMobErr = validatePhoneField(values.nominee_mobile, {
    required: true,
    label: "Nominee Mobile Number",
  });
  if (nomMobErr) errors.nominee_mobile = nomMobErr;
  if (!values.employment_type) {
    errors.employment_type = "Employment Type is required.";
  }
  if (
    values.employment_type === "SALARIED" &&
    values.monthly_income.trim() &&
    Number(values.monthly_income) < 15000
  ) {
    errors.monthly_income =
      "Monthly Income must be at least ₹15,000 for salaried applicants.";
  }

  return errors;
}

export function validateGcPedDetails(ped: GcPedDetails): FieldErrors {
  const errors: FieldErrors = {};

  const namedRows = ped.diseases.filter((d) => d.disease_name.trim());
  if (namedRows.length === 0) {
    errors["diseases.0.disease_name"] =
      "At least one PED disease name is required.";
  }

  ped.diseases.forEach((d, idx) => {
    const hasName = Boolean(d.disease_name.trim());
    const hasReport = Boolean(d.disease_file.trim() || d.disease_url.trim());
    if ((idx === 0 || hasName) && !hasName) {
      errors[`diseases.${idx}.disease_name`] = "Disease name is required.";
    }
    if (hasName && !hasReport) {
      errors[`diseases.${idx}.disease_file`] =
        "Disease report upload is required.";
    }
    if (
      d.ped_tenure.trim() &&
      (!/^\d+$/.test(d.ped_tenure.trim()) || Number(d.ped_tenure.trim()) < 0)
    ) {
      errors[`diseases.${idx}.ped_tenure`] = "Enter valid tenure in years.";
    }
  });

  if (ped.ratingSheetOption === "upload") {
    const ratingUuid = (ped.ratingSheetFile_uuid ?? "").trim();
    if (!ratingUuid) {
      errors.ratingSheetFile = "Rating sheet file upload is required.";
    } else if (!isValidUuid(ratingUuid)) {
      errors.ratingSheetFile =
        "Rating sheet must be uploaded to S3 with a valid file UUID.";
    }
    if (!ped.exclusionReason?.trim()) {
      errors.exclusionReason = "Exclusion reason is required.";
    }
    if (!ped.exclusionTenure) {
      errors.exclusionTenure = "Exclusion tenure is required.";
    }
    const loadingStr = (ped.premium_loading ?? "").trim();
    const loadingNum = Number(loadingStr);
    if (
      !loadingStr ||
      !isValidDecimalNumber(loadingStr) ||
      !Number.isFinite(loadingNum) ||
      loadingNum < 0 ||
      loadingNum > 100
    ) {
      errors.premium_loading =
        "Enter a valid loading percentage between 0 and 100.";
    }
  }

  return errors;
}

export function validatePolicyDateParts(
  parts: GcDateParts,
  label: string
): string | undefined {
  const dd = parts.day.trim();
  const mm = parts.month.trim();
  const yyyy = parts.year.trim();

  if (!dd || !mm || !yyyy) {
    return `${label} (DD / MM / YYYY) is required.`;
  }
  if (!/^\d{2}$/.test(dd) || !/^\d{2}$/.test(mm) || !/^\d{4}$/.test(yyyy)) {
    return `${label} must be numeric (DD / MM / YYYY).`;
  }

  const d = Number(dd);
  const m = Number(mm);
  const y = Number(yyyy);

  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 1900 || y > 2100) {
    return `Enter a valid ${label}.`;
  }

  const date = new Date(y, m - 1, d);
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== m - 1 ||
    date.getDate() !== d
  ) {
    return `${label} is not a valid calendar date.`;
  }

  return undefined;
}

function toUtcDayNumber(parts: GcDateParts): number {
  return Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day)
  );
}

export function validateGcStep41(values: GcStep41Values): FieldErrors {
  const errors: FieldErrors = {};

  const premStr = values.premium_amount.trim();
  const premNum = Number(premStr);
  if (!premStr || !isValidDecimalNumber(premStr) || premNum <= 0) {
    errors.premium_amount = "Valid positive Premium Amount is required.";
  }

  if (values.payment_type !== "PAYU" && values.payment_type !== "FIBE") {
    errors.payment_type = "Please select a payment method.";
  }

  if (!values.transaction_id.trim()) {
    errors.transaction_id = "Transaction ID is required.";
  }

  if (
    !values.payment_screenshot.trim() &&
    !values.payment_screenshot_url.trim()
  ) {
    errors.payment_screenshot = "Payment Screenshot upload is required.";
  }

  if (values.payment_type === "FIBE") {
    if (!values.order_id.trim()) {
      errors.order_id = "Order ID is required for Fibe.";
    }
    const emiStr = values.emi_amount.trim();
    if (!emiStr || !isValidDecimalNumber(emiStr) || Number(emiStr) <= 0) {
      errors.emi_amount = "Valid EMI Amount (> 0) is required.";
    }
    const dpStr = values.downpayment_amount.trim();
    if (!dpStr || !isValidDecimalNumber(dpStr) || Number(dpStr) < 0) {
      errors.downpayment_amount = "Valid Down Payment (>= 0) is required.";
    }
    const tenureStr = values.emi_tenure.trim();
    if (
      !tenureStr ||
      !/^\d+$/.test(tenureStr) ||
      Number(tenureStr) <= 0
    ) {
      errors.emi_tenure = "EMI Tenure (positive months) is required.";
    }
    if (!values.loan_id.trim()) {
      errors.loan_id = "Loan ID is required for Fibe.";
    }
  }

  if (!values.policy_number.trim()) {
    errors.policy_number = "Policy Number is required.";
  }

  const startErr = validatePolicyDateParts(values.start_date, "Start Date");
  if (startErr) errors.start_date = startErr;

  const endErr = validatePolicyDateParts(values.end_date, "End Date");
  if (endErr) errors.end_date = endErr;

  const loginErr = validatePolicyDateParts(values.login_date, "Login Date");
  if (loginErr) errors.login_date = loginErr;

  if (!startErr && !endErr) {
    if (toUtcDayNumber(values.end_date) < toUtcDayNumber(values.start_date)) {
      errors.end_date = "End Date must be on or after Start Date.";
    }
  }

  return errors;
}
