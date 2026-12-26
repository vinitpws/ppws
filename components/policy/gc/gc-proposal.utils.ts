import type { AppSelectOption } from "@/components/ui/app-select";
import { isValidHttpUrl, isValidUuid, sanitizeNonUuidText } from "@/lib/regex";
import { extractUpdatedAtFromPolicyPayload } from "@/helpers/quoteExpiryUtils";
import {
  autoFillGcNominees,
  normalizeGcNomineeRelationCode,
} from "@/components/policy/gc/gc-nominee.utils";
import type {
  GcAddressBlock,
  GcDateParts,
  GcExclusionTenure,
  GcFibeApplicationValues,
  GcMedicalQuestionnaire,
  GcNomineeValues,
  GcPedDetails,
  GcPedDiseaseItem,
  GcPlanRiderItem,
  GcProposalRecord,
  GcProposalStepNumber,
  GcProposalViewStep,
  GcStep1ProposerValues,
  GcStep2AddressValues,
  GcStep3PlanValues,
  GcStep41Values,
  GcStep4MemberValues,
} from "@/types/gc-proposal";

export const GC_PROPOSAL_STEPS: ReadonlyArray<{
  step: GcProposalStepNumber;
  label: string;
  shortLabel: string;
}> = [
  { step: 1, label: "Proposer Detail", shortLabel: "Proposer" },
  { step: 2, label: "Home Address", shortLabel: "Address" },
  { step: 3, label: "Plan Detail", shortLabel: "Plan" },
  { step: 4, label: "Family Detail", shortLabel: "Family" },
  { step: 5, label: "Premium Calculation", shortLabel: "Premium" },
  { step: 6, label: "CKYC Detail", shortLabel: "CKYC" },
  { step: 7, label: "Preview", shortLabel: "Preview" },
  { step: 8, label: "Payment", shortLabel: "Payment" },
  { step: 9, label: "Policy", shortLabel: "Policy" },
] as const;

export const CLIENT_STATUS_OPTIONS: AppSelectOption[] = [
  { label: "NEW", value: "NEW" },
  { label: "EXISTING", value: "EXISTING" },
  { label: "PROSPECT", value: "PROSPECT" },
];

export const BUSINESS_TYPE_OPTIONS: AppSelectOption[] = [
  { label: "NEW", value: "NEW" },
  { label: "RENEW", value: "RENEW" },
  { label: "PORT", value: "PORT" },
  { label: "ROLLOVER", value: "ROLLOVER" },
];

export const PLAN_TYPE_OPTIONS: AppSelectOption[] = [
  { label: "INDIVIDUAL", value: "INDIVIDUAL" },
  { label: "FLOATER", value: "FLOATER" },
];

export const GENDER_OPTIONS: AppSelectOption[] = [
  { label: "MALE", value: "M" },
  { label: "FEMALE", value: "F" },
  { label: "OTHER", value: "O" },
];

export const MARITAL_STATUS_OPTIONS: AppSelectOption[] = [
  { label: "SINGLE", value: "SINGLE" },
  { label: "MARRIED", value: "MARRIED" },
  { label: "DIVORCED", value: "DIVORCED" },
  { label: "WIDOWED", value: "WIDOWED" },
];

export const GROUP_TYPE_OPTIONS: AppSelectOption[] = [
  { label: "New Group", value: "new" },
  { label: "Existing Group", value: "existing" },
];

export const MEMBER_RELATION_OPTIONS: AppSelectOption[] = [
  { label: "SELF", value: "SELF" },
  { label: "SPOUSE", value: "SPOU" },
  { label: "SON", value: "SON" },
  { label: "DAUGHTER", value: "DAUG" },
  { label: "FATHER", value: "FATH" },
  { label: "MOTHER", value: "MOTH" },
  { label: "PROPOSER", value: "PROPOSER" },
];

export const NOMINEE_RELATION_OPTIONS: AppSelectOption[] = [
  { label: "SPOUSE", value: "SPOU" },
  { label: "SON", value: "SON" },
  { label: "DAUGHTER", value: "DAUG" },
  { label: "FATHER", value: "FATH" },
  { label: "MOTHER", value: "MOTH" },
  { label: "BROTHER", value: "BROT" },
  { label: "SISTER", value: "SIST" },
  { label: "OTHER", value: "OTHER" },
];

export const POLICY_TERM_OPTIONS: AppSelectOption[] = [
  { label: "1 Year", value: "1" },
  { label: "2 Years", value: "2" },
  { label: "3 Years", value: "3" },
];

export const COPAY_OPTIONS: AppSelectOption[] = [
  { label: "0% (No Co-pay)", value: "0" },
  { label: "10% Co-pay", value: "10" },
  { label: "20% Co-pay", value: "20" },
  { label: "30% Co-pay", value: "30" },
];

export const EMPLOYMENT_TYPE_OPTIONS: AppSelectOption[] = [
  { label: "Salaried", value: "SALARIED" },
  { label: "Self Employed", value: "SELF_EMPLOYED" },
];

export const DAY_OPTIONS: AppSelectOption[] = Array.from(
  { length: 31 },
  (_, idx) => {
    const val = String(idx + 1).padStart(2, "0");
    return { label: val, value: val };
  }
);

export const MONTH_OPTIONS: AppSelectOption[] = [
  { label: "01 - January", value: "01" },
  { label: "02 - February", value: "02" },
  { label: "03 - March", value: "03" },
  { label: "04 - April", value: "04" },
  { label: "05 - May", value: "05" },
  { label: "06 - June", value: "06" },
  { label: "07 - July", value: "07" },
  { label: "08 - August", value: "08" },
  { label: "09 - September", value: "09" },
  { label: "10 - October", value: "10" },
  { label: "11 - November", value: "11" },
  { label: "12 - December", value: "12" },
];

export function buildYearOptions(minYear = 1920): AppSelectOption[] {
  const currentYear = new Date().getFullYear();
  const opts: AppSelectOption[] = [];
  for (let y = currentYear; y >= minYear; y--) {
    opts.push({ label: String(y), value: String(y) });
  }
  return opts;
}

export const YEAR_OPTIONS: AppSelectOption[] = buildYearOptions(1920);

const PRESERVE_CASE_FIELDS = new Set([
  "email",
  "flat_house_no",
  "area",
  "landmark",
  "reference_name",
  "office_address",
]);

/**
 * Converts text inputs to uppercase except email, address lines, and reference name.
 */
export function normalizeProposalInput(
  fieldName: string,
  value: string
): string {
  if (PRESERVE_CASE_FIELDS.has(fieldName)) return value;
  return value.toUpperCase();
}

/**
 * Strips disallowed special characters from GC address strings while preserving
 * alphanumeric characters, spaces, commas, periods, slashes, and hyphens.
 */
export function sanitizeAddress(value: string): string {
  return String(value ?? "")
    .replace(/[^a-zA-Z0-9\s,./-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function emptyDateParts(): GcDateParts {
  return { day: "", month: "", year: "" };
}

export function parseAnyDateToParts(raw?: unknown): GcDateParts {
  if (!raw) return emptyDateParts();
  const str = String(raw).trim();
  if (!str) return emptyDateParts();

  // YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(str);
  if (isoMatch) {
    return { year: isoMatch[1], month: isoMatch[2], day: isoMatch[3] };
  }

  // DD-MM-YYYY or DD/MM/YYYY
  const dmyMatch = /^(\d{2})[-\/](\d{2})[-\/](\d{4})/.exec(str);
  if (dmyMatch) {
    return { day: dmyMatch[1], month: dmyMatch[2], year: dmyMatch[3] };
  }

  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    return {
      day: String(parsed.getDate()).padStart(2, "0"),
      month: String(parsed.getMonth() + 1).padStart(2, "0"),
      year: String(parsed.getFullYear()),
    };
  }

  return emptyDateParts();
}

export function formatDatePartsToIso(parts: GcDateParts): string {
  if (!parts.day || !parts.month || !parts.year) return "";
  return `${parts.year}-${parts.month.padStart(2, "0")}-${parts.day.padStart(2, "0")}`;
}

export function formatDatePartsToDdMmYyyy(parts: GcDateParts): string {
  if (!parts.day || !parts.month || !parts.year) return "";
  return `${parts.day.padStart(2, "0")}-${parts.month.padStart(2, "0")}-${parts.year}`;
}

export function isValidDateParts(parts: GcDateParts): boolean {
  if (!parts.day || !parts.month || !parts.year) return false;
  const d = Number(parts.day);
  const m = Number(parts.month);
  const y = Number(parts.year);
  if (!Number.isInteger(d) || !Number.isInteger(m) || !Number.isInteger(y)) {
    return false;
  }
  if (y < 1900 || y > new Date().getFullYear()) return false;
  const date = new Date(y, m - 1, d);
  return (
    date.getFullYear() === y &&
    date.getMonth() === m - 1 &&
    date.getDate() === d &&
    date.getTime() <= Date.now()
  );
}

export function computeAgeFromDateParts(parts: GcDateParts): string {
  if (!isValidDateParts(parts)) return "—";
  const d = Number(parts.day);
  const m = Number(parts.month);
  const y = Number(parts.year);
  const today = new Date();
  let age = today.getFullYear() - y;
  const mDiff = today.getMonth() + 1 - m;
  if (mDiff < 0 || (mDiff === 0 && today.getDate() < d)) {
    age--;
  }
  return age >= 0 ? String(age) : "—";
}

export function createEmptyAddressBlock(): GcAddressBlock {
  return {
    flat_house_no: "",
    area: "",
    landmark: "",
    pincode: "",
    state: "",
    city: "",
  };
}

export function createEmptyNominee(index = 0): GcNomineeValues {
  return {
    id: `nominee-${Date.now()}-${index}`,
    nominee_name: "",
    nominee_dob: emptyDateParts(),
    nominee_relation: "",
  };
}

export function createEmptyPedDisease(index = 0): GcPedDiseaseItem {
  return {
    id: `ped-disease-${Date.now()}-${index}`,
    disease_name: "",
    ped_tenure: "",
    disease_file: "",
    disease_url: "",
  };
}

export function createEmptyPedDetails(): GcPedDetails {
  return {
    diseases: [createEmptyPedDisease(0)],
    ratingSheetOption: "upload",
    ratingSheetFile_uuid: null,
    ratingSheetFile_url: null,
    exclusionReason: null,
    exclusionTenure: null,
    premium_loading: null,
  };
}

/**
 * Serializes a member's PED disclosures for Step 4 payloads, returning `null`
 * when Non-STP / medical loading is disabled or no disease entries exist.
 */
export function buildGcMemberPedPayload(member: GcStep4MemberValues) {
  if (
    !member.medical_loading_enabled ||
    !member.ped_details ||
    member.ped_details.diseases.length === 0
  ) {
    return null;
  }

  return member.ped_details.diseases.map((d) => ({
    disease_name: d.disease_name,
    ped_tenure: d.ped_tenure,
    disease_file: d.disease_file,
    disease_url: d.disease_url,
  }));
}

export function createEmptyStep41Values(): GcStep41Values {
  return {
    premium_amount: "",
    payment_type: "PAYU",
    payment_uuid: undefined,
    policy_payment_uuid: undefined,
    transaction_id: "",
    payment_screenshot: "",
    payment_screenshot_url: "",
    order_id: "",
    emi_amount: "",
    downpayment_amount: "",
    emi_tenure: "",
    loan_id: "",
    policy_number: "",
    start_date: emptyDateParts(),
    end_date: emptyDateParts(),
    login_date: emptyDateParts(),
  };
}

export function formatGcPolicyNumber(raw: string): string {
  const clean = String(raw || "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase();
  if (!clean) return "";

  const segments = [3, 2, 2, 7, 2, 3];
  const parts: string[] = [];
  let cursor = 0;

  for (const size of segments) {
    if (cursor >= clean.length) break;
    parts.push(clean.slice(cursor, cursor + size));
    cursor += size;
  }

  if (cursor < clean.length) {
    parts.push(clean.slice(cursor));
  }

  return parts.join("-").slice(0, 50);
}

export function computePolicyEndDate(
  start: GcDateParts,
  termYearsInput: string | number
): GcDateParts | null {
  if (!isValidDateParts(start)) return null;
  const term = Number(termYearsInput);
  if (!Number.isFinite(term) || term < 1) return null;

  const d = Number(start.day);
  const m = Number(start.month);
  const y = Number(start.year);
  const end = new Date(y + Math.trunc(term), m - 1, d);
  end.setDate(end.getDate() - 1);

  return {
    day: String(end.getDate()).padStart(2, "0"),
    month: String(end.getMonth() + 1).padStart(2, "0"),
    year: String(end.getFullYear()),
  };
}

export function createEmptyMedicalQuestionnaire(): GcMedicalQuestionnaire {
  return {
    answers: {
      Q1: true,
      Q2: true,
      Q3: false,
      Q4: false,
      Q5: false,
      Q6: false,
      Q7: false,
    },
    questionnaire_done: false,
    blocked: false,
    details: "",
  };
}

export function createEmptyMember(index = 0): GcStep4MemberValues {
  return {
    id: `member-${Date.now()}-${index}`,
    first_name: "",
    middle_name: "",
    last_name: "",
    gender: "",
    marital_status: "",
    dob: emptyDateParts(),
    relation: index === 0 ? "SELF" : "",
    occupation: "",
    height: "",
    weight: "",
    is_smoking: "NO",
    is_tobacco: "NO",
    sum_insured: "",
    gross_income: "",
    disease_name: "",
    is_proposer_only: false,
    medical_loading_enabled: false,
    ped_details: null,
    medical_questionnaire: null,
    aadhaar_number: "",
    aadhaar_front_url: "",
    aadhaar_back_url: "",
    pan_number: "",
    pan_url: "",
    nominees: [createEmptyNominee(0)],
  };
}

export function createEmptyRider(index = 0): GcPlanRiderItem {
  return {
    id: `rider-${Date.now()}-${index}`,
    rider_name: "",
    rider_premium: "",
  };
}

export function createEmptyFibeValues(): GcFibeApplicationValues {
  return {
    applicant_type: "SELF",
    member_id: "",
    applicant_name: "",
    applicant_mobile: "",
    nominee_name: "",
    nominee_mobile: "",
    employment_type: "",
    employer_name: "",
    work_experience_years: "",
    designation: "",
    monthly_income: "",
    office_address: "",
    office_pincode: "",
    office_city: "",
    office_state: "",
  };
}

export function normalizeYesNo(raw: unknown): "YES" | "NO" {
  const upper = String(raw ?? "").trim().toUpperCase();
  if (
    raw === true ||
    raw === 1 ||
    upper === "YES" ||
    upper === "Y" ||
    upper === "TRUE" ||
    upper === "1"
  ) {
    return "YES";
  }
  return "NO";
}

export function normalizeGenderCode(raw: unknown): string {
  const upper = String(raw ?? "").trim().toUpperCase();
  if (upper === "MALE" || upper === "M") return "M";
  if (upper === "FEMALE" || upper === "F") return "F";
  if (upper === "OTHER" || upper === "O") return "O";
  return "";
}

export function normalizeMaritalCode(raw: unknown): string {
  const upper = String(raw ?? "").trim().toUpperCase();
  if (upper === "MARRIED" || upper === "M") return "MARRIED";
  if (upper === "SINGLE" || upper === "UNMARRIED" || upper === "S") return "SINGLE";
  if (upper === "DIVORCED" || upper === "D") return "DIVORCED";
  if (upper === "WIDOWED" || upper === "W") return "WIDOWED";
  return "";
}

export function parseGcProposalStep(
  rawStep: unknown
): GcProposalStepNumber | undefined {
  if (rawStep === null || rawStep === undefined || rawStep === "") {
    return undefined;
  }
  const num = Number(rawStep);
  if (!Number.isFinite(num)) return undefined;
  if (num <= 1) return 1;
  if (num >= 9) return 9;
  return Math.trunc(num) as GcProposalStepNumber;
}

export function parseGcProposalViewStep(
  rawStep: unknown
): GcProposalViewStep | undefined {
  if (String(rawStep ?? "").trim() === "4.1") {
    return "4.1";
  }
  return parseGcProposalStep(rawStep);
}

export function mapProposalApiToRecord(
  rawInput: any,
  fallbackUuid: string
): GcProposalRecord {
  const root = rawInput?.data ?? rawInput ?? {};
  const d = Array.isArray(root) ? root[0] || {} : root;
  const proposer =
    d?.proposer ||
    d?.Proposal_details ||
    d?.proposal_details ||
    d?.policy_details ||
    d?.customer ||
    d;
  const quote =
    d?.quotation || d?.Quotation_details || d?.quotation_details || {};

  const clampedStep =
    parseGcProposalViewStep(
      d?.step ?? d?.current_step ?? proposer?.step ?? proposer?.current_step
    ) ?? 1;

  const savedGroupUuid = String(
    d?.group_uuid || proposer?.group_uuid || ""
  ).trim();
  const savedGroupName = String(
    d?.group_name || proposer?.group_name || ""
  )
    .trim()
    .toUpperCase();
  const savedGroupCode = String(
    d?.group_code || proposer?.group_code || ""
  )
    .trim()
    .toUpperCase();

  const rawMembersForId: any[] = Array.isArray(d?.members)
    ? d.members
    : Array.isArray(d?.policy_members)
      ? d.policy_members
      : Array.isArray(quote?.members)
        ? quote.members
        : [];

  const proposerMember =
    rawMembersForId.find((m) => m?.is_proposer || m?.is_head) ||
    rawMembersForId[0];

  let firstName = String(
    proposer?.first_name || proposerMember?.first_name || quote?.first_name || ""
  )
    .trim()
    .toUpperCase();
  let middleName = String(
    proposer?.middle_name ||
      proposerMember?.middle_name ||
      quote?.middle_name ||
      ""
  )
    .trim()
    .toUpperCase();
  let lastName = String(
    proposer?.last_name || proposerMember?.last_name || quote?.last_name || ""
  )
    .trim()
    .toUpperCase();

  if (!firstName) {
    const rawFullName = String(
      d?.customer_name ||
        proposer?.customer_name ||
        proposer?.full_name ||
        proposerMember?.member_name ||
        proposerMember?.full_name ||
        quote?.customer_name ||
        quote?.full_name ||
        ""
    )
      .trim()
      .toUpperCase();
    if (rawFullName) {
      const nameParts = rawFullName.split(/\s+/).filter(Boolean);
      firstName = nameParts[0] || "";
      if (nameParts.length === 2) {
        lastName = lastName || nameParts[1] || "";
      } else if (nameParts.length >= 3) {
        middleName = middleName || nameParts.slice(1, -1).join(" ");
        lastName = lastName || nameParts[nameParts.length - 1] || "";
      }
    }
  }

  const defaultNewGroupName = [firstName, middleName, lastName]
    .filter(Boolean)
    .join(" ")
    .trim()
    .toUpperCase();

  const step1: GcStep1ProposerValues = {
    client_member_uuid: String(
      d?.client_member_uuid ||
        d?.client_uuid ||
        proposer?.client_member_uuid ||
        proposer?.client_uuid ||
        proposer?.member_uuid ||
        proposerMember?.client_member_uuid ||
        proposerMember?.uuid ||
        ""
    ).trim(),
    client_status: String(
      proposer?.client_status || d?.client_status || "NEW"
    )
      .trim()
      .toUpperCase(),
    business_type: String(
      proposer?.business_type || d?.business_type || quote?.business_type || "NEW"
    )
      .trim()
      .toUpperCase(),
    plan_type: (() => {
      const p = String(
        proposer?.plan_type ||
          d?.plan_type ||
          d?.family_type ||
          quote?.family_type ||
          "FLOATER"
      )
        .trim()
        .toUpperCase();
      return p === "FAMILY" ? "FLOATER" : p;
    })(),
    first_name: firstName,
    middle_name: middleName,
    last_name: lastName,
    mobile: String(
      proposer?.mobile_number ||
        proposer?.mobile ||
        d?.mobile_number ||
        d?.mobile ||
        proposerMember?.mobile_number ||
        proposerMember?.mobile ||
        quote?.mobile_number ||
        quote?.mobile ||
        ""
    )
      .replace(/\D/g, "")
      .slice(-10),
    email: String(
      proposer?.office_email ||
        proposer?.email_address ||
        proposer?.email ||
        d?.office_email ||
        d?.email_address ||
        d?.email ||
        proposerMember?.email ||
        quote?.email_address ||
        quote?.email ||
        quote?.email_id ||
        ""
    ).trim(),
    rm_uuid: String(
      proposer?.risk_manager_uuid ||
        d?.risk_manager_uuid ||
        d?.rm_uuid ||
        ""
    ).trim(),
    rm_name: String(
      proposer?.risk_manager || d?.risk_manager || ""
    ).trim(),
    pincode: String(
      proposer?.pincode ||
        d?.pincode ||
        proposerMember?.pincode ||
        quote?.pincode ||
        d?.home_pincode ||
        ""
    )
      .replace(/\D/g, "")
      .slice(0, 6),
    gender: normalizeGenderCode(
      proposer?.gender || d?.gender || proposerMember?.gender || quote?.gender
    ),
    dob: parseAnyDateToParts(
      proposer?.dob ||
        proposer?.date_of_birth ||
        d?.dob ||
        d?.date_of_birth ||
        proposerMember?.date_of_birth ||
        proposerMember?.dob ||
        quote?.dob ||
        quote?.date_of_birth
    ),
    marital_status: normalizeMaritalCode(
      proposer?.marital_status ||
        d?.marital_status ||
        proposerMember?.marital_status ||
        quote?.marital_status
    ),
    anniversary_date: parseAnyDateToParts(
      proposer?.anniversary_date || d?.anniversary_date
    ),
    group_type: savedGroupUuid
      ? "existing"
      : String(proposer?.group_type || d?.group_type || "new").toLowerCase() ===
          "existing"
        ? "existing"
        : "new",
    group_uuid: savedGroupUuid,
    group_name: savedGroupName || (!savedGroupUuid ? defaultNewGroupName : ""),
    group_code: savedGroupCode,
    disable_group: Boolean(savedGroupUuid),
  };

  const homeAddrSrc = d?.home_address || d?.address || d;
  const workAddrSrc = d?.work_address || d?.office_address || d;

  const home: GcAddressBlock = {
    flat_house_no: String(
      homeAddrSrc?.flat_house_no ||
        homeAddrSrc?.home_flat_no ||
        homeAddrSrc?.flat_no ||
        homeAddrSrc?.address_line_1 ||
        ""
    ).trim(),
    area: String(
      homeAddrSrc?.area ||
        homeAddrSrc?.home_area ||
        homeAddrSrc?.address_line_2 ||
        ""
    ).trim(),
    landmark: String(
      homeAddrSrc?.landmark ||
        homeAddrSrc?.home_landmark ||
        homeAddrSrc?.nearby_landmark ||
        ""
    ).trim(),
    pincode: String(
      homeAddrSrc?.pincode || homeAddrSrc?.home_pincode || step1.pincode || ""
    )
      .replace(/\D/g, "")
      .slice(0, 6),
    state: String(homeAddrSrc?.state || homeAddrSrc?.home_state || "")
      .trim()
      .toUpperCase(),
    city: String(homeAddrSrc?.city || homeAddrSrc?.home_city || "")
      .trim()
      .toUpperCase(),
  };

  const work: GcAddressBlock = {
    flat_house_no: String(
      workAddrSrc?.work_flat_no ||
        workAddrSrc?.flat_house_no ||
        workAddrSrc?.office_flat_no ||
        ""
    ).trim(),
    area: String(
      workAddrSrc?.work_area ||
        workAddrSrc?.area ||
        workAddrSrc?.office_area ||
        ""
    ).trim(),
    landmark: String(
      workAddrSrc?.work_landmark ||
        workAddrSrc?.work_nearby_landmark ||
        workAddrSrc?.landmark ||
        workAddrSrc?.office_landmark ||
        ""
    ).trim(),
    pincode: String(
      workAddrSrc?.work_pincode || workAddrSrc?.pincode || ""
    )
      .replace(/\D/g, "")
      .slice(0, 6),
    state: String(workAddrSrc?.work_state || workAddrSrc?.state || "")
      .trim()
      .toUpperCase(),
    city: String(workAddrSrc?.work_city || workAddrSrc?.city || "")
      .trim()
      .toUpperCase(),
  };

  const step2: GcStep2AddressValues = {
    home,
    same_as_home: Boolean(d?.same_as_home),
    work: Boolean(d?.same_as_home) ? { ...home } : work,
    reference_name: String(d?.reference_name || "").trim(),
    reference_mobile: String(d?.reference_mobile || d?.reference_number || "")
      .replace(/\D/g, "")
      .slice(-10),
  };

  const rawRiders: any[] = Array.isArray(d?.riders)
    ? d.riders
    : Array.isArray(d?.raider)
      ? d.raider
      : Array.isArray(quote?.riders)
        ? quote.riders
        : [];

  const rawCopay = d?.copay ?? d?.copayment ?? d?.is_copay;
  const normalizedCopay =
    rawCopay === undefined ||
    rawCopay === null ||
    rawCopay === "" ||
    rawCopay === false ||
    String(rawCopay).toLowerCase() === "false" ||
    String(rawCopay).trim().toUpperCase() === "N" ||
    String(rawCopay).trim().toUpperCase() === "NO"
      ? "0"
      : String(rawCopay);

  const step3: GcStep3PlanValues = {
    company_uuid: String(
      d?.insurance_company_uuid ||
        d?.company_uuid ||
        quote?.insurance_company_uuid ||
        ""
    ).trim(),
    company_name: String(
      d?.insurance_company_name ||
        d?.company_name ||
        "GENERALI CENTRAL INSURANCE COMPANY"
    ).trim(),
    product_uuid: String(
      d?.product_uuid || quote?.product_uuid || ""
    ).trim(),
    product_name: String(
      d?.product_name || quote?.product_name || "FG HEALTH ABSOLUTE"
    ).trim(),
    agency_uuid: String(d?.agency_uuid || "").trim(),
    agency_name: String(d?.agency_name || "").trim(),
    sub_product_uuid: String(
      d?.sub_product_uuid || quote?.sub_product_uuid || ""
    ).trim(),
    sub_product_name: String(
      d?.sub_product_name || quote?.sub_product_name || ""
    ).trim(),
    policy_term: String(
      d?.pre_installment ||
        d?.policy_term ||
        d?.term_year ||
        d?.duration ||
        d?.tenure ||
        quote?.duration ||
        "1"
    ).replace(/\D/g, "") || "1",
    copay: normalizedCopay,
    riders: rawRiders.map((r, idx) => ({
      id: String(r?.uuid || r?.id || `rider-${idx}`),
      rider_name: String(r?.rider_name || r?.name || "").toUpperCase(),
      rider_premium: String(r?.rider_premium ?? r?.premium ?? ""),
    })),
  };

  const rawMembers: any[] = Array.isArray(d?.members)
    ? d.members
    : Array.isArray(d?.policy_members)
      ? d.policy_members
      : Array.isArray(quote?.members)
        ? quote.members
        : [];

  const members: GcStep4MemberValues[] =
    rawMembers.length > 0
      ? rawMembers.map((m, idx) => {
          const rawNominees: any[] = Array.isArray(m?.nominees)
            ? m.nominees
            : m?.nominee_name
              ? [
                  {
                    nominee_name: m.nominee_name,
                    nominee_dob: m.nominee_dob,
                    nominee_relation: m.nominee_relation,
                  },
                ]
              : [];

          const nominees: GcNomineeValues[] =
            rawNominees.length > 0
              ? rawNominees.map((n, nIdx) => ({
                  id: String(n?.uuid || n?.id || `nominee-${idx}-${nIdx}`),
                  nominee_name: String(n?.nominee_name || n?.name || "")
                    .trim()
                    .toUpperCase(),
                  nominee_dob: parseAnyDateToParts(
                    n?.nominee_dob || n?.dob
                  ),
                  nominee_relation: normalizeGcNomineeRelationCode(
                    n?.nominee_relation || n?.relation || ""
                  ),
                }))
              : [createEmptyNominee(0)];

          const relation = String(m?.relation || (idx === 0 ? "SELF" : ""))
            .trim()
            .toUpperCase();

          return {
            id: String(
              m?.uuid || m?.client_member_uuid || m?.id || `member-${idx}`
            ),
            uuid: m?.uuid
              ? String(m.uuid)
              : m?.client_member_uuid
                ? String(m.client_member_uuid)
                : undefined,
            first_name: String(m?.first_name || "").trim().toUpperCase(),
            middle_name: String(m?.middle_name || "").trim().toUpperCase(),
            last_name: String(m?.last_name || "").trim().toUpperCase(),
            gender: normalizeGenderCode(m?.gender),
            marital_status: normalizeMaritalCode(
              m?.marital_status || step1.marital_status
            ),
            dob: parseAnyDateToParts(m?.dob || m?.birth_date || m?.date_of_birth),
            relation,
            occupation: String(m?.occupation || m?.occupation_code || "")
              .trim()
              .toUpperCase(),
            height: String(m?.height ?? "").replace(/[^\d.]/g, ""),
            weight: String(m?.weight ?? "").replace(/[^\d.]/g, ""),
            is_smoking: normalizeYesNo(m?.is_smoking ?? m?.is_smoke ?? m?.smoking),
            is_tobacco: normalizeYesNo(m?.is_tobacco ?? m?.tobacco),
            sum_insured: String(
              m?.sum_insured ?? d?.sum_insured ?? quote?.sum_insured ?? ""
            ).replace(/[₹,\s]/g, ""),
            premium: String(
              m?.premium ?? m?.member_premium ?? m?.base_premium ?? ""
            ).replace(/[₹,\s]/g, ""),
            gross_income: String(m?.gross_income ?? ""),
            disease_name: String(
              m?.disease_name ||
                (typeof m?.ped === "string" ? m.ped : "") ||
                (typeof m?.ped_details === "string" ? m.ped_details : "") ||
                ""
            )
              .trim()
              .toUpperCase(),
            is_proposer_only: Boolean(
              m?.is_proposer_only ||
                m?.is_proposer ||
                String(m?.isselfcover || "").toUpperCase() === "N" ||
                relation === "PROPOSER"
            ),
            medical_loading_enabled: Boolean(
              m?.medical_loading_enabled ||
                m?.premium_loading_enabled ||
                m?.is_medical_loading ||
                (Array.isArray(m?.ped) && m.ped.length > 0) ||
                m?.rating_sheet_uuid ||
                m?.rating_sheet ||
                Number(m?.premium_loading || 0) > 0
            ),
            ped_details: (() => {
              const pedIsArray = Array.isArray(m?.ped);
              const rawPed =
                !pedIsArray && m?.ped && typeof m.ped === "object"
                  ? m.ped
                  : m?.ped_details && typeof m.ped_details === "object"
                    ? m.ped_details
                    : null;
              const rawDiseases = pedIsArray
                ? m.ped
                : rawPed && Array.isArray(rawPed.diseases)
                  ? rawPed.diseases
                  : rawPed?.disease_name
                    ? [
                        {
                          disease_name: rawPed.disease_name,
                          ped_tenure: rawPed.ped_tenure || "",
                          disease_file: rawPed.disease_file || "",
                          disease_url: rawPed.disease_url || "",
                        },
                      ]
                    : [];

              const hasAnyPedData =
                rawDiseases.length > 0 ||
                Boolean(rawPed) ||
                Boolean(m?.rating_sheet) ||
                Boolean(m?.rating_sheet_uuid) ||
                Boolean(m?.exclusion_reason) ||
                Boolean(m?.premium_loading);

              if (!hasAnyPedData) return null;

              const rawRatingSheet = String(m?.rating_sheet || "").trim();
              const rawRatingSheetUuidField = String(
                rawPed?.ratingSheetFile_uuid || m?.rating_sheet_uuid || ""
              ).trim();
              const resolvedRatingSheetUuid = isValidUuid(rawRatingSheetUuidField)
                ? rawRatingSheetUuidField
                : isValidUuid(rawRatingSheet)
                  ? rawRatingSheet
                  : null;
              const resolvedRatingSheetUrl =
                String(rawPed?.ratingSheetFile_url || "").trim() ||
                (isValidHttpUrl(rawRatingSheet) ? rawRatingSheet : "") ||
                null;

              return {
                diseases:
                  rawDiseases.length > 0
                    ? rawDiseases.map((dis: any, dIdx: number) => ({
                        id: String(dis?.id || `ped-disease-${idx}-${dIdx}`),
                        disease_name: String(dis?.disease_name || "")
                          .trim()
                          .toUpperCase(),
                        ped_tenure: String(dis?.ped_tenure ?? "").replace(
                          /[^\d]/g,
                          ""
                        ),
                        disease_file: String(dis?.disease_file || "").trim(),
                        disease_url: String(
                          dis?.disease_url || dis?.disease_path || ""
                        ).trim(),
                      }))
                    : [createEmptyPedDisease(0)],
                ratingSheetOption:
                  (rawPed?.ratingSheetOption || m?.rating_sheet_option) ===
                  "none"
                    ? "none"
                    : "upload",
                ratingSheetFile_uuid: resolvedRatingSheetUuid,
                ratingSheetFile_url: resolvedRatingSheetUrl,
                exclusionReason:
                  rawPed?.exclusionReason || m?.exclusion_reason || null,
                exclusionTenure: (rawPed?.exclusionTenure ||
                  m?.exclusion_tenure ||
                  null) as Exclude<GcExclusionTenure, ""> | null,
                premium_loading:
                  rawPed?.premium_loading !== undefined &&
                  rawPed?.premium_loading !== null
                    ? String(rawPed.premium_loading)
                    : m?.premium_loading !== undefined &&
                        m?.premium_loading !== null
                      ? String(m.premium_loading)
                      : null,
              };
            })(),
            medical_questionnaire: m?.medical_questionnaire?.answers
              ? {
                  answers: m.medical_questionnaire.answers,
                  questionnaire_done: Boolean(
                    m.medical_questionnaire.questionnaire_done
                  ),
                  blocked: Boolean(m.medical_questionnaire.blocked),
                  details: String(m.medical_questionnaire.details || ""),
                }
              : null,
            document_uuid:
              m?.document_uuid || m?.documents?.document_uuid || undefined,
            aadhaar_number: String(
              m?.aadhaar_number ||
                m?.aadhaar_no ||
                m?.aadhar_number ||
                m?.aadhar_no ||
                m?.documents?.aadhar_number ||
                ""
            )
              .replace(/\D/g, "")
              .slice(0, 12),
            aadhaar_front_url: String(
              m?.aadhaar_front_url || m?.aadhaar_front || m?.aadhar_front || ""
            ).trim(),
            aadhaar_front_uuid:
              m?.aadhaar_front_uuid ||
              m?.aadhar_front_uuid ||
              m?.documents?.aadhar_front ||
              undefined,
            aadhaar_back_url: String(
              m?.aadhaar_back_url || m?.aadhaar_back || m?.aadhar_back || ""
            ).trim(),
            aadhaar_back_uuid:
              m?.aadhaar_back_uuid ||
              m?.aadhar_back_uuid ||
              m?.documents?.aadhar_back ||
              undefined,
            pan_number: String(
              m?.pan_number || m?.pan_no || m?.documents?.pan_number || ""
            )
              .trim()
              .toUpperCase(),
            pan_url: String(
              m?.pan_url || m?.pan_image || m?.pan_card || ""
            ).trim(),
            pan_uuid:
              m?.pan_uuid ||
              m?.pan_image_uuid ||
              m?.documents?.pan_card ||
              undefined,
            policy_cancel_cheque_uuid:
              m?.policy_cancel_cheque_uuid ||
              m?.documents?.policy_cancel_cheque ||
              undefined,
            prescription_file_uuid:
              m?.prescription_file_uuid ||
              m?.documents?.prescription_file ||
              undefined,
            nominees,
          };
        })
      : [createEmptyMember(0)];

  const syncedMembers = autoFillGcNominees(members, { step1 }).members;

  const ckycVerified = Boolean(
    d?.ckyc_verified ||
      d?.is_ckyc_verified ||
      d?.is_kyc_done ||
      String(d?.ckyc_status || "").toUpperCase() === "VERIFIED"
  );

  const rawPaymentStatus = String(d?.payment_status || "").toUpperCase();
  const payment_status: "PENDING" | "SUCCESS" | "FAILED" =
    rawPaymentStatus === "SUCCESS" || rawPaymentStatus === "PAID"
      ? "SUCCESS"
      : rawPaymentStatus === "FAILED"
        ? "FAILED"
        : "PENDING";

  const step41: GcStep41Values = {
    premium_amount: String(
      d?.premium_amount || d?.total_payable_premium || d?.payment_amount || ""
    ).trim(),
    payment_type:
      String(d?.payment_type || "").toUpperCase() === "FIBE" ? "FIBE" : "PAYU",
    payment_uuid: d?.payment_uuid ? String(d.payment_uuid) : undefined,
    policy_payment_uuid: d?.policy_payment_uuid
      ? String(d.policy_payment_uuid)
      : undefined,
    transaction_id: String(
      d?.transaction_id || d?.payment_transaction_id || ""
    ).trim(),
    payment_screenshot: String(
      d?.payment_screenshot || d?.payment_file_uuid || ""
    ).trim(),
    payment_screenshot_url: String(
      d?.payment_screenshot_url || d?.payment_file_path || ""
    ).trim(),
    order_id: String(d?.order_id || d?.fibe_order_id || "").trim(),
    emi_amount: String(d?.emi_amount || d?.fibe_emi_amount || "").trim(),
    downpayment_amount: String(
      d?.downpayment_amount || d?.fibe_downpayment_amount || ""
    ).trim(),
    emi_tenure: String(d?.emi_tenure || d?.fibe_emi_tenure || "").trim(),
    loan_id: String(d?.loan_id || d?.fibe_loan_id || "").trim(),
    policy_number: String(d?.policy_number || "").trim(),
    start_date: parseAnyDateToParts(d?.start_date || d?.policy_start_date),
    end_date: parseAnyDateToParts(d?.end_date || d?.policy_end_date),
    login_date: parseAnyDateToParts(d?.login_date),
  };

  const basicPremNum =
    Number(
      String(d?.basic_premium ?? d?.net_premium ?? "").replace(/[₹,\s]/g, "")
    ) || 0;
  const discountNum =
    Number(String(d?.discount ?? "").replace(/[₹,\s]/g, "")) || 0;
  const gstNum = Number(String(d?.gst ?? "").replace(/[₹,\s]/g, "")) || 0;
  const totalPayableNum =
    Number(
      String(
        d?.total_payable_premium ?? d?.total_premium ?? d?.final_premium ?? ""
      ).replace(/[₹,\s]/g, "")
    ) || 0;
  const finalPremNum =
    totalPayableNum || (basicPremNum > 0 ? basicPremNum + gstNum : 0);

  const hydratedPremiumBreakdown =
    finalPremNum > 0 || basicPremNum > 0
      ? {
          base_premium: basicPremNum || finalPremNum,
          long_term_discount: discountNum,
          copay_adjustment: 0,
          medical_loading: 0,
          smoking_loading: 0,
          tobacco_loading: 0,
          family_discount: 0,
          premium_after_loading: basicPremNum || finalPremNum,
          gst_rate:
            gstNum > 0 && basicPremNum > 0
              ? Math.round((gstNum / basicPremNum) * 100)
              : 0,
          gst_amount: gstNum,
          final_premium: finalPremNum,
          members: members
            .filter(
              (m) =>
                !m.is_proposer_only &&
                String(m.relation || "").toUpperCase() !== "PROPOSER"
            )
            .map((m) => ({
              id: m.id,
              name:
                [m.first_name, m.middle_name, m.last_name]
                  .filter(Boolean)
                  .join(" ") || "Member",
              relation: m.relation || "SELF",
              age: computeAgeFromDateParts(m.dob),
              sum_insured: Number(m.sum_insured || 0) || 0,
              premium: Number(m.premium || 0) || 0,
            })),
        }
      : null;

  return {
    policy_uuid: String(d?.uuid || d?.policy_uuid || fallbackUuid),
    quotation_uuid: d?.quotation_uuid ? String(d.quotation_uuid) : undefined,
    proposal_number: sanitizeNonUuidText(
      d?.proposal_number || d?.proposal_id || d?.unique_code || d?.quote_no
    ),
    current_step: clampedStep,
    is_non_stp: members.some((m) => m.medical_loading_enabled),
    is_existing_policy: Boolean(
      d?.is_existing_policy ||
        (String(d?.client_status || "").toUpperCase() === "EXISTING" &&
          Boolean(d?.policy_number))
    ),
    is_issued: Boolean(String(d?.policy_number || "").trim()),
    ckyc_verified: ckycVerified,
    payment_status,
    updated_at: extractUpdatedAtFromPolicyPayload(d),
    step1,
    step2,
    step3,
    members: syncedMembers,
    step41,
    premium_breakdown: hydratedPremiumBreakdown,
    ckyc: {
      verified: ckycVerified,
      status: ckycVerified ? "VERIFIED" : "NOT_STARTED",
      ckyc_number:
        d?.ckyc_number || d?.ckyc_no
          ? String(d?.ckyc_number || d?.ckyc_no)
          : undefined,
      kyc_url:
        d?.kyc_data?.url || d?.ckyc_url || d?.kyc_url
          ? String(d?.kyc_data?.url || d?.ckyc_url || d?.kyc_url)
          : undefined,
      proposal_id:
        d?.kyc_data?.proposal_id || d?.proposal_id || d?.proposal_number
          ? String(
              d?.kyc_data?.proposal_id || d?.proposal_id || d?.proposal_number
            ).trim()
          : undefined,
    },
    payment_receipt:
      payment_status === "SUCCESS"
        ? {
            customer_name: `${step1.first_name} ${step1.last_name}`.trim(),
            transaction_id: String(d?.transaction_id || "—"),
            amount: Number(
              d?.amount || d?.total_premium || d?.payment_amount || 0
            ),
            proposal_number: sanitizeNonUuidText(
              d?.proposal_number || d?.proposal_id || d?.unique_code,
              "—"
            ),
            gateway_id: String(
              d?.payment_id || d?.pg_transaction_id || d?.gateway_id || "—"
            ),
            payment_mode:
              String(d?.payment_type || "").toUpperCase() === "FIBE"
                ? "FIBE"
                : "PAYU",
            paid_at: String(
              d?.payment_date || d?.updated_at || new Date().toISOString()
            ),
          }
        : null,
    issuance: d?.policy_number
      ? {
          policy_number: String(d.policy_number),
          policy_pdf_url:
            d?.policy_pdf || d?.pdf_url || d?.policy_upload || undefined,
          issued_at: d?.login_date || d?.updated_at || undefined,
          start_date: d?.start_date || d?.policy_start_date || undefined,
          end_date: d?.end_date || d?.policy_end_date || undefined,
          client_name:
            `${step1.first_name} ${step1.last_name}`.trim() ||
            String(d?.customer_name || "").trim(),
          premium:
            Number(
              d?.total_payable_premium ||
                d?.payment_amount ||
                d?.basic_premium ||
                d?.amount ||
                d?.total_premium ||
                0
            ) || undefined,
        }
      : null,
    raw: d,
  };
}
