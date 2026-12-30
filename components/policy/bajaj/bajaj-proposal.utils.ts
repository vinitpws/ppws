import type { AppSelectOption } from "@/components/ui/app-select";
import {
  getZone,
  processPincodeWithSelection,
  type ParsedPincodeData,
  type PincodeApiResponse,
} from "@/utils/zone.utils";
import { calculateExternalMedicalAidAmount } from "@/utils/external-medical-aid";
import { extractUpdatedAtFromPolicyPayload } from "@/helpers/quoteExpiryUtils";
import { sanitizeNonUuidText } from "@/lib/regex";
import {
  buildMemberPedPayload,
  createEmptyMedicalDeclaration,
  createEmptyPedPayload,
  hydrateMemberMedicalDeclaration,
} from "@/components/policy/bajaj/bajaj-ped.utils";
import {
  applyPlan9CompulsoryRidersToFlags,
  applyPlan9CompulsoryRidersToMember,
  isMemberAgeOver55,
} from "@/components/policy/bajaj/bajaj-rider.utils";
import type {
  BajajDateParts,
  BajajMemberMedicalConditions,
  BajajProposalRecord,
  BajajProposalStepNumber,
  BajajProposalViewStep,
  BajajStep1Values,
  BajajStep2Values,
  BajajStep3Values,
  BajajStep41ManualValues,
  BajajStep4MemberValues,
  BajajStep5PremiumBreakdown,
  BajajStep6KycState,
  BajajStep7PaymentInfo,
} from "@/types/bajaj-proposal";

export const BAJAJ_NORMAL_PROPOSAL_STEPS: ReadonlyArray<{
  step: BajajProposalStepNumber;
  badge: string;
  label: string;
  shortLabel: string;
}> = [
  { step: 1, badge: "1", label: "Proposer Detail", shortLabel: "Proposer" },
  { step: 2, badge: "2", label: "Address Details", shortLabel: "Address" },
  { step: 3, badge: "3", label: "Plan Detail", shortLabel: "Plan" },
  { step: 4, badge: "4", label: "Family Detail", shortLabel: "Family" },
  { step: 5, badge: "5", label: "Premium Calculation", shortLabel: "Premium" },
  { step: 6, badge: "6", label: "CKYC Detail", shortLabel: "CKYC" },
  { step: 7, badge: "7", label: "PREVIEW", shortLabel: "Preview" },
  { step: 8, badge: "8", label: "PAYMENT", shortLabel: "Payment" },
  { step: 9, badge: "9", label: "POLICY", shortLabel: "Policy" },
] as const;

export const BAJAJ_MANUAL_PROPOSAL_STEPS: ReadonlyArray<{
  step: BajajProposalViewStep;
  badge: string;
  label: string;
  shortLabel: string;
}> = [
  { step: 1, badge: "1", label: "Proposer Detail", shortLabel: "Proposer" },
  { step: 2, badge: "2", label: "Address Details", shortLabel: "Address" },
  { step: 3, badge: "3", label: "Plan Detail", shortLabel: "Plan" },
  { step: 4, badge: "4", label: "Family Detail", shortLabel: "Family" },
  { step: "4.1", badge: "4.1", label: "Manual Policy", shortLabel: "Manual Policy" },
  { step: 9, badge: "5", label: "Policy Details", shortLabel: "Policy Details" },
] as const;

export const BAJAJ_CLIENT_STATUS_OPTIONS: AppSelectOption[] = [
  { label: "NEW", value: "NEW" },
  { label: "EXISTING", value: "EXISTING" },
];

export const BAJAJ_BUSINESS_TYPE_OPTIONS: AppSelectOption[] = [
  { label: "NEW", value: "NEW" },
  { label: "PORT", value: "PORT" },
  { label: "RENEW", value: "renew" },
];

export const BAJAJ_PLAN_TYPE_OPTIONS: AppSelectOption[] = [
  { label: "INDIVIDUAL", value: "INDIVIDUAL" },
  { label: "FAMILY", value: "FAMILY" },
];

export const BAJAJ_GENDER_OPTIONS: AppSelectOption[] = [
  { label: "MALE", value: "M" },
  { label: "FEMALE", value: "F" },
  { label: "OTHER", value: "O" },
];

export const BAJAJ_MARITAL_STATUS_OPTIONS: AppSelectOption[] = [
  { label: "MARRIED", value: "M" },
  { label: "SINGLE", value: "S" },
  { label: "DIVORCED", value: "D" },
  { label: "WIDOW", value: "W" },
  { label: "LIVIN RELATIONSHIP", value: "L" },
];

export const BAJAJ_TERM_OPTIONS: AppSelectOption[] = [
  { label: "1 Year", value: "1" },
  { label: "2 Years", value: "2" },
  { label: "3 Years", value: "3" },
];

export const BAJAJ_MEMBER_RELATION_OPTIONS: AppSelectOption[] = [
  { label: "SELF", value: "SELF" },
  { label: "SPOUSE", value: "SPOUSE" },
  { label: "SON", value: "SON" },
  { label: "DAUGHTER", value: "DAUGHTER" },
  { label: "FATHER", value: "FATHER" },
  { label: "MOTHER", value: "MOTHER" },
  { label: "BROTHER", value: "BROTHER" },
  { label: "SISTER", value: "SISTER" },
  { label: "FATHER-IN-LAW", value: "FATHER_IN_LAW" },
  { label: "MOTHER-IN-LAW", value: "MOTHER_IN_LAW" },
];

export const BAJAJ_NOMINEE_RELATION_OPTIONS: AppSelectOption[] = [
  { label: "SPOUSE", value: "SPOUSE" },
  { label: "SON", value: "SON" },
  { label: "DAUGHTER", value: "DAUGHTER" },
  { label: "FATHER", value: "FATHER" },
  { label: "MOTHER", value: "MOTHER" },
  { label: "BROTHER", value: "BROTHER" },
  { label: "SISTER", value: "SISTER" },
  { label: "OTHER", value: "OTHER" },
];

export const BAJAJ_PORTABILITY_INSURERS: AppSelectOption[] = [
  { label: "STAR HEALTH AND ALLIED INSURANCE", value: "STAR HEALTH AND ALLIED INSURANCE" },
  { label: "HDFC ERGO GENERAL INSURANCE", value: "HDFC ERGO GENERAL INSURANCE" },
  { label: "ICICI LOMBARD GENERAL INSURANCE", value: "ICICI LOMBARD GENERAL INSURANCE" },
  { label: "CARE HEALTH INSURANCE", value: "CARE HEALTH INSURANCE" },
  { label: "NIVA BUPA HEALTH INSURANCE", value: "NIVA BUPA HEALTH INSURANCE" },
  { label: "TATA AIG GENERAL INSURANCE", value: "TATA AIG GENERAL INSURANCE" },
  { label: "SBI GENERAL INSURANCE", value: "SBI GENERAL INSURANCE" },
  { label: "NEW INDIA ASSURANCE", value: "NEW INDIA ASSURANCE" },
  { label: "UNITED INDIA INSURANCE", value: "UNITED INDIA INSURANCE" },
  { label: "ORIENTAL INSURANCE", value: "ORIENTAL INSURANCE" },
  { label: "NATIONAL INSURANCE", value: "NATIONAL INSURANCE" },
  { label: "GENERALI CENTRAL INSURANCE", value: "GENERALI CENTRAL INSURANCE" },
  { label: "ADITYA BIRLA HEALTH INSURANCE", value: "ADITYA BIRLA HEALTH INSURANCE" },
  { label: "MANIPALCIGNA HEALTH INSURANCE", value: "MANIPALCIGNA HEALTH INSURANCE" },
  { label: "RELIANCE GENERAL INSURANCE", value: "RELIANCE GENERAL INSURANCE" },
  { label: "ACKO GENERAL INSURANCE", value: "ACKO GENERAL INSURANCE" },
];

export const BAJAJ_PORTING_REASONS: AppSelectOption[] = [
  { label: "Service Issues / Claim Experience", value: "SER" },
  { label: "Better Coverage / Features", value: "COV" },
  { label: "Premium Cost", value: "PREM" },
  { label: "Network Hospitals", value: "NET" },
  { label: "Other", value: "OTH" },
];

export const BAJAJ_KYC_DOC_OPTIONS: Array<{
  label: string;
  value: "AADHAAR" | "PAN" | "DRIVING_LICENSE" | "VOTER_ID" | "PASSPORT";
  code: "E" | "C" | "D" | "B" | "A";
  docCategory: "POI_POA" | "POI" | "POA";
  dualSide: boolean;
}> = [
  { label: "Aadhaar Card", value: "AADHAAR", code: "E", docCategory: "POI_POA", dualSide: true },
  { label: "PAN Card", value: "PAN", code: "C", docCategory: "POI", dualSide: false },
  { label: "Driving License", value: "DRIVING_LICENSE", code: "D", docCategory: "POA", dualSide: false },
  { label: "Voter ID", value: "VOTER_ID", code: "B", docCategory: "POI_POA", dualSide: true },
  { label: "Passport", value: "PASSPORT", code: "A", docCategory: "POI_POA", dualSide: true },
];

export const BAJAJ_PLAN9_SUBPRODUCT_UUID =
  "3e91dfd8-50e7-4276-aac5-c1d1fea1635f";

export const BAJAJ_PAYMENT_MODE_OPTIONS: AppSelectOption[] = [
  { label: "PAYU", value: "PAYU" },
  { label: "BAGIC PG", value: "BAGIC" },
  { label: "FIBE EMI", value: "FIBE" },
  { label: "ONLINE / NEFT", value: "ONLINE" },
  { label: "CHEQUE", value: "CHEQUE" },
  { label: "CASH", value: "CASH" },
];

export const BAJAJ_FIBE_EMPLOYMENT_OPTIONS: AppSelectOption[] = [
  { label: "Salaried", value: "salaried" },
  { label: "Self-Employed", value: "Self-EMPLOYED" },
  { label: "Businessman", value: "businessman" },
  { label: "Housewife", value: "housewife" },
];

export function emptyBajajDateParts(): BajajDateParts {
  return { day: "", month: "", year: "" };
}

export function parseBajajDateParts(raw?: unknown): BajajDateParts {
  if (!raw) return emptyBajajDateParts();
  const str = String(raw).trim();
  if (!str) return emptyBajajDateParts();

  const iso = /^(\d{4})[-\/](\d{2})[-\/](\d{2})/.exec(str);
  if (iso) {
    return { year: iso[1], month: iso[2], day: iso[3] };
  }

  const dmy = /^(\d{2})[-\/](\d{2})[-\/](\d{4})/.exec(str);
  if (dmy) {
    return { day: dmy[1], month: dmy[2], year: dmy[3] };
  }

  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    return {
      day: String(parsed.getDate()).padStart(2, "0"),
      month: String(parsed.getMonth() + 1).padStart(2, "0"),
      year: String(parsed.getFullYear()),
    };
  }

  return emptyBajajDateParts();
}

export function formatBajajDatePartsIso(parts: BajajDateParts): string {
  if (!parts.day || !parts.month || !parts.year) return "";
  return `${parts.year}-${parts.month.padStart(2, "0")}-${parts.day.padStart(2, "0")}`;
}

export function formatBajajDatePartsDmy(parts: BajajDateParts): string {
  if (!parts.day || !parts.month || !parts.year) return "";
  return `${parts.day.padStart(2, "0")}/${parts.month.padStart(2, "0")}/${parts.year}`;
}

export function computeBajajAge(parts: BajajDateParts): string {
  const d = Number(parts.day);
  const m = Number(parts.month);
  const y = Number(parts.year);
  if (!d || !m || !y || y < 1900) return "—";
  const today = new Date();
  let age = today.getFullYear() - y;
  const mDiff = today.getMonth() + 1 - m;
  if (mDiff < 0 || (mDiff === 0 && today.getDate() < d)) age--;
  return age >= 0 ? String(age) : "—";
}

export function computeBajajEndDate(
  start: BajajDateParts,
  termYearsInput: string | number
): BajajDateParts | null {
  const d = Number(start.day);
  const m = Number(start.month);
  const y = Number(start.year);
  const term = Number(termYearsInput);
  if (!d || !m || !y || !Number.isFinite(term) || term < 1) return null;
  const dt = new Date(y + Math.trunc(term), m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return {
    day: String(dt.getDate()).padStart(2, "0"),
    month: String(dt.getMonth() + 1).padStart(2, "0"),
    year: String(dt.getFullYear()),
  };
}

export function parseBajajProposalStep(
  rawStep: unknown
): BajajProposalStepNumber | undefined {
  if (rawStep === null || rawStep === undefined || rawStep === "") {
    return undefined;
  }
  const num = Number(rawStep);
  if (!Number.isFinite(num)) return undefined;
  if (num <= 1) return 1;
  if (num >= 9) return 9;
  return Math.trunc(num) as BajajProposalStepNumber;
}

export function parseBajajProposalViewStep(
  rawStep: unknown
): BajajProposalViewStep | undefined {
  if (String(rawStep ?? "").trim() === "4.1") {
    return "4.1";
  }
  return parseBajajProposalStep(rawStep);
}

export function getSpecificDiseaseWaiting(businessType?: string): string {
  const upper = String(businessType || "").trim().toUpperCase();
  if (upper === "PORT") return "24";
  return "12";
}

export function isBajajFloaterPlan(planType?: string): boolean {
  const upper = String(planType || "").trim().toUpperCase();
  return upper.includes("FAMILY") || upper.includes("FLOAT");
}

function isFalseOrNoFlag(val: unknown): boolean {
  if (val === false) return true;
  const norm = String(val ?? "").trim().toUpperCase();
  return norm === "N" || norm === "NO" || norm === "FALSE" || norm === "0";
}

function isTrueOrYesFlag(val: unknown): boolean {
  if (val === true) return true;
  const norm = String(val ?? "").trim().toUpperCase();
  return norm === "Y" || norm === "YES" || norm === "TRUE" || norm === "1";
}

/**
 * Detects whether the proposer is also covered as an insured member across policy and member payloads.
 * Returns false when `isselfcover === "N"`, `selfcoveredflag === "N"`, or `is_proposer === "Y"` at policy or member level.
 */
export function checkIsSelfCovered(
  data?: Record<string, any> | null,
  customerData?: Record<string, any> | null
): boolean {
  const policySources = [
    data,
    data?.raw,
    data?.bajaj_json_policy,
    data?.bajaj_json,
    customerData,
    customerData?.raw,
    customerData?.bajaj_json_policy,
    customerData?.bajaj_json,
  ];

  for (const src of policySources) {
    if (!src || typeof src !== "object") continue;
    if (src.self_covered === false) return false;
    if (isFalseOrNoFlag(src.isselfcover)) return false;
    if (isFalseOrNoFlag(src.selfcoveredflag)) return false;
    if (isTrueOrYesFlag(src.is_proposer)) return false;
  }

  const memberLists = [
    data?.members,
    data?.raw?.members,
    customerData?.members,
    customerData?.raw?.members,
  ];

  for (const list of memberLists) {
    if (!Array.isArray(list)) continue;
    for (const m of list) {
      if (!m || typeof m !== "object") continue;
      if (m.is_proposer_only === true) return false;
      if (isFalseOrNoFlag(m.isselfcover)) return false;
      if (isFalseOrNoFlag(m.selfcoveredflag)) return false;
      if (isTrueOrYesFlag(m.is_proposer)) return false;
      if (isTrueOrYesFlag(m.bajaj_json_members?.is_proposer)) return false;
      if (String(m.relation ?? "").trim().toUpperCase() === "PROPOSER") {
        return false;
      }
    }
  }

  return true;
}

/**
 * Determines whether a member entry represents a Proposer-Only (uninsured) record.
 */
export function isProposerMember(
  member: Record<string, any> | null | undefined,
  idx: number,
  isSelfCovered = true
): boolean {
  if (!member || typeof member !== "object") return false;
  if (member.is_proposer_only === true) return true;
  if (isFalseOrNoFlag(member.isselfcover)) return true;
  if (isTrueOrYesFlag(member.is_proposer)) return true;
  if (isTrueOrYesFlag(member.bajaj_json_members?.is_proposer)) return true;
  if (isTrueOrYesFlag(member.bajaj_json?.is_proposer)) return true;

  const rel = String(member.relation ?? "").trim().toUpperCase();
  if (rel === "PROPOSER") return true;

  if (!isSelfCovered && (rel === "SELF" || Boolean(member.is_head) || idx === 0)) {
    return true;
  }

  return false;
}

/**
 * Safely matches a raw API member record by UUID (only when UUID is non-empty) or falls back to array index.
 */
export function findRawBajajMember(
  rawMembers: unknown,
  member: { uuid?: string | null },
  idx: number
): Record<string, any> {
  if (!Array.isArray(rawMembers)) return {};
  const memberUuid = String(member?.uuid || "").trim();
  if (memberUuid) {
    const matched = rawMembers.find(
      (rm: any) =>
        (rm?.uuid && String(rm.uuid).trim() === memberUuid) ||
        (rm?.client_member_uuid &&
          String(rm.client_member_uuid).trim() === memberUuid)
    );
    if (matched && typeof matched === "object") {
      return matched as Record<string, any>;
    }
  }
  const byIdx = rawMembers[idx];
  return byIdx && typeof byIdx === "object" ? (byIdx as Record<string, any>) : {};
}

export function detectIsBajajPlan9(
  subProductName?: string,
  subProductUuid?: string
): boolean {
  if (
    subProductUuid &&
    subProductUuid.trim().toLowerCase() === BAJAJ_PLAN9_SUBPRODUCT_UUID
  ) {
    return true;
  }
  return /plan\s*9|mhcp\s*plan\s*9|\bmhcp\s*9\b/i.test(
    String(subProductName || "")
  );
}

export function processPincodeResponse(
  apiData: PincodeApiResponse | null | undefined,
  selectedPostOfficeIndex = 0
): ParsedPincodeData | null {
  return processPincodeWithSelection(apiData, selectedPostOfficeIndex);
}

export function resolveBajajZone(state?: string, city?: string): {
  zoneCode: string;
  zoneLabel: string;
} {
  const res = getZone(state, city);
  return {
    zoneCode: res.zone_code,
    zoneLabel: `Zone ${res.zone_code}`,
  };
}

export function createEmptyMemberMedicalConditions(): BajajMemberMedicalConditions {
  return {
    asthma: false,
    cholesterol: false,
    hypertension: false,
    diabetes: false,
    obesity: false,
    hypothyroidism: false,
    noneOfTheAbove: true,
  };
}

export function formatOccupationsOptions(
  policyDropdownsData: unknown,
  fallbackOccupations?: Array<Record<string, any> | AppSelectOption>
): AppSelectOption[] {
  const rawObj = policyDropdownsData as Record<string, any> | undefined;
  const primaryList = Array.isArray(rawObj?.data?.occupation)
    ? rawObj.data.occupation
    : Array.isArray(rawObj?.occupation)
      ? rawObj.occupation
      : [];

  const sourceList =
    primaryList.length > 0
      ? primaryList
      : Array.isArray(fallbackOccupations)
        ? fallbackOccupations
        : [];

  const seen = new Set<string>();
  const options: AppSelectOption[] = [];

  for (const occ of sourceList) {
    if (!occ || typeof occ !== "object") continue;
    const raw = occ as Record<string, any>;
    const value = String(raw.code || raw.value || raw.id || "").trim();
    if (!value || seen.has(value)) continue;
    seen.add(value);
    const label = String(
      raw.occupation || raw.label || raw.name || value
    ).trim();
    options.push({ value, label });
  }

  return options;
}

export function resolveOccupationCode(
  member: { occupation_code?: string; occupation?: string },
  occupations: Array<{ value?: string; code?: string; label?: string }> = []
): string {
  const directCode = String(member.occupation_code || "").trim();
  if (directCode) {
    if (
      occupations.length === 0 ||
      occupations.some((o) => (o.value || o.code || "") === directCode)
    ) {
      return directCode;
    }
  }

  const labelQuery = String(member.occupation || directCode)
    .trim()
    .toUpperCase();
  if (labelQuery && occupations.length > 0) {
    const exactMatch = occupations.find(
      (o) => String(o.label || "").trim().toUpperCase() === labelQuery
    );
    if (exactMatch) {
      return String(exactMatch.value || exactMatch.code || "").trim();
    }
    const fuzzyMatch = occupations.find((o) => {
      const lbl = String(o.label || "").trim().toUpperCase();
      return Boolean(lbl) && (lbl.includes(labelQuery) || labelQuery.includes(lbl));
    });
    if (fuzzyMatch) {
      return String(fuzzyMatch.value || fuzzyMatch.code || "").trim();
    }
  }

  return directCode;
}

export function resolveOccupationLabel(
  member: { occupation_code?: string; occupation?: string },
  occupations: Array<{ value?: string; code?: string; label?: string }> = []
): string {
  const directLabel = String(member.occupation || "").trim();
  if (directLabel && !/^\d+$/.test(directLabel)) {
    return directLabel;
  }

  const codeQuery = String(member.occupation_code || directLabel).trim();
  if (codeQuery && occupations.length > 0) {
    const matched = occupations.find(
      (o) => String(o.value || o.code || "").trim() === codeQuery
    );
    if (matched?.label) {
      return String(matched.label).trim();
    }
  }

  return directLabel || codeQuery;
}

function pickDocUuid(...candidates: unknown[]): string {
  for (const c of candidates) {
    const val = String(c ?? "").trim();
    if (val && !/^https?:\/\//i.test(val)) return val;
  }
  return "";
}

function pickDocUrl(...candidates: unknown[]): string {
  for (const c of candidates) {
    const val = String(c ?? "").trim();
    if (val) return val;
  }
  return "";
}

export function createEmptyBajajMember(index = 0): BajajStep4MemberValues {
  return {
    id: `bajaj-member-${Date.now()}-${index}`,
    is_head: index === 0,
    is_proposer_only: false,
    first_name: "",
    middle_name: "",
    last_name: "",
    relation: index === 0 ? "SELF" : "",
    gender: "",
    marital_status: "",
    dob: emptyBajajDateParts(),
    occupation_code: "",
    occupation: "",
    height: "",
    weight: "",
    sum_insured: "",
    gross_income: "",
    monthly_income: "",
    mobile_number: "",
    email: "",
    smoking: "N",
    tobacco: "N",
    aadhaar_no: "",
    aadhaar_front_uuid: "",
    aadhaar_front_url: "",
    aadhaar_back_uuid: "",
    aadhaar_back_url: "",
    pan_no: "",
    pan_uuid: "",
    pan_url: "",
    nominee_name: "",
    nominee_relation: "",
    nominee_dob: emptyBajajDateParts(),
    has_pre_existing_disease: "N",
    pre_existing_disease_details: "",
    medical_questions: createEmptyMedicalDeclaration(),
    ped: createEmptyPedPayload(),
    rider_flags: {},
    medical_conditions: createEmptyMemberMedicalConditions(),
  };
}

export function createEmptyBajajManualValues(): BajajStep41ManualValues {
  return {
    policy_number: "",
    basic_premium: "",
    premium_amount: "",
    payment_type: "PAYU",
    transaction_id: "",
    start_date: emptyBajajDateParts(),
    end_date: emptyBajajDateParts(),
    login_date: emptyBajajDateParts(),
    payment_screenshot: "",
    payment_screenshot_url: "",
    customer_ref_id: "",
    emi_amount: "",
    downpayment_amount: "",
    emi_tenure: "",
  };
}

export function getBajajMemberFullName(m: BajajStep4MemberValues): string {
  return [m.first_name, m.middle_name, m.last_name]
    .map((p) => p.trim())
    .filter(Boolean)
    .join(" ")
    .toUpperCase();
}

/**
 * Auto-assigns dependent gender & auto-fills primary nominee details:
 * - SELF <-> SPOUSE auto-fill each other's name, DOB, and relation ("SPOUSE").
 * - Child/parent relations default nominee to SELF (or head member) when empty.
 */
export function autoFillNomineeDetails(
  members: BajajStep4MemberValues[],
  headGender?: string
): BajajStep4MemberValues[] {
  const next = members.map((m) => ({ ...m }));
  const selfIdx = next.findIndex(
    (m) => m.relation.trim().toUpperCase() === "SELF"
  );
  const spouseIdx = next.findIndex(
    (m, i) =>
      i !== selfIdx &&
      (m.relation.trim().toUpperCase() === "SPOUSE" ||
        m.relation.trim().toUpperCase() === "SPOU")
  );
  const resolvedHeadGender =
    headGender || (selfIdx >= 0 ? next[selfIdx].gender : next[0]?.gender) || "";

  // Auto-assign dependent gender when missing
  for (let i = 0; i < next.length; i++) {
    const rel = next[i].relation.trim().toUpperCase();
    if (!next[i].gender) {
      if (rel === "SON" || rel === "FATHER" || rel === "BROTHER" || rel === "FATHER_IN_LAW") {
        next[i].gender = "M";
      } else if (
        rel === "DAUGHTER" ||
        rel === "MOTHER" ||
        rel === "SISTER" ||
        rel === "MOTHER_IN_LAW"
      ) {
        next[i].gender = "F";
      } else if (rel === "SPOUSE" || rel === "SPOU") {
        if (resolvedHeadGender === "M") next[i].gender = "F";
        else if (resolvedHeadGender === "F") next[i].gender = "M";
      }
    }
  }

  // Self <-> Spouse mutual nominee sync when nominee fields are empty or already synced
  if (selfIdx >= 0 && spouseIdx >= 0) {
    const selfMember = next[selfIdx];
    const spouseMember = next[spouseIdx];
    const selfName = getBajajMemberFullName(selfMember);
    const spouseName = getBajajMemberFullName(spouseMember);

    if (!selfMember.nominee_name.trim() && spouseName) {
      selfMember.nominee_name = spouseName;
    }
    if (
      !selfMember.nominee_dob.day &&
      !selfMember.nominee_dob.month &&
      !selfMember.nominee_dob.year &&
      spouseMember.dob.day
    ) {
      selfMember.nominee_dob = { ...spouseMember.dob };
    }
    if (!selfMember.nominee_relation.trim()) {
      selfMember.nominee_relation = "SPOUSE";
    }

    if (!spouseMember.nominee_name.trim() && selfName) {
      spouseMember.nominee_name = selfName;
    }
    if (
      !spouseMember.nominee_dob.day &&
      !spouseMember.nominee_dob.month &&
      !spouseMember.nominee_dob.year &&
      selfMember.dob.day
    ) {
      spouseMember.nominee_dob = { ...selfMember.dob };
    }
    if (!spouseMember.nominee_relation.trim()) {
      spouseMember.nominee_relation = "SPOUSE";
    }
  } else if (selfIdx >= 0) {
    // For dependents without spouse, default empty nominee to SELF
    const selfMember = next[selfIdx];
    const selfName = getBajajMemberFullName(selfMember);
    for (let i = 0; i < next.length; i++) {
      if (i === selfIdx) continue;
      const m = next[i];
      if (!m.nominee_name.trim() && selfName) {
        m.nominee_name = selfName;
      }
      if (!m.nominee_dob.day && selfMember.dob.day) {
        m.nominee_dob = { ...selfMember.dob };
      }
      if (!m.nominee_relation.trim()) {
        const rel = m.relation.trim().toUpperCase();
        if (rel === "SON" || rel === "DAUGHTER") {
          m.nominee_relation = selfMember.gender === "F" ? "MOTHER" : "FATHER";
        } else if (rel === "FATHER") {
          m.nominee_relation = selfMember.gender === "F" ? "DAUGHTER" : "SON";
        } else if (rel === "MOTHER") {
          m.nominee_relation = selfMember.gender === "F" ? "DAUGHTER" : "SON";
        }
      }
    }
  }

  return next;
}

export function buildBajajStep1Payload(values: BajajStep1Values) {
  const dob = formatBajajDatePartsIso(values.dob);
  const hasAnniv =
    values.anniversary_date.day &&
    values.anniversary_date.month &&
    values.anniversary_date.year;
  const anniversaryDate =
    values.marital_status === "M" || hasAnniv
      ? formatBajajDatePartsIso(values.anniversary_date) || null
      : null;

  return {
    step: "1",
    company_type: "BAJAJ",
    group_name:
      values.group_name.trim().toUpperCase() ||
      values.group_code.trim().toUpperCase(),
    ...(values.group_uuid ? { group_uuid: values.group_uuid } : {}),
    ...(values.group_code ? { group_code: values.group_code.trim().toUpperCase() } : {}),
    group_type: values.group_type,
    first_name: values.first_name.trim().toUpperCase(),
    middle_name: values.middle_name.trim().toUpperCase(),
    last_name: values.last_name.trim().toUpperCase(),
    mobile_number: values.mobile.trim(),
    office_email: values.company_email.trim(),
    gender: values.gender,
    dob,
    marital_status: values.marital_status,
    anniversary_date: anniversaryDate,
    pincode: values.pincode.trim(),
    client_member_uuid: values.client_member_uuid || "",
    client_status: values.client_status,
    business_type: values.business_type,
    plan_type: values.plan_type,
    risk_manager_uuid: values.risk_manager_uuid || "",
  };
}

export function buildBajajStep2Payload(
  policyUuid: string,
  values: BajajStep2Values
) {
  const workFlat = values.same_as_home
    ? values.home_flat_no.trim()
    : values.work_flat_no.trim();
  const workArea = values.same_as_home
    ? values.home_area.trim()
    : values.work_area.trim();
  const workLandmark = values.same_as_home
    ? values.home_landmark.trim()
    : values.work_landmark.trim();
  const workPin = values.same_as_home
    ? values.home_pincode.trim()
    : values.work_pincode.trim();
  const workCity = values.same_as_home
    ? values.home_city.trim().toUpperCase()
    : values.work_city.trim().toUpperCase();
  const workState = values.same_as_home
    ? values.home_state.trim().toUpperCase()
    : values.work_state.trim().toUpperCase();

  return {
    step: "2",
    company_type: "BAJAJ",
    policy_uuid: policyUuid,
    home_flat_no: values.home_flat_no.trim(),
    home_area: values.home_area.trim(),
    ...(values.home_landmark.trim()
      ? { home_landmark: values.home_landmark.trim() }
      : {}),
    home_pincode: values.home_pincode.trim(),
    home_city: values.home_city.trim().toUpperCase(),
    home_state: values.home_state.trim().toUpperCase(),
    zone: values.zone,
    same_as_home: values.same_as_home,
    ...(workFlat ? { work_flat_no: workFlat } : {}),
    work_area: workArea,
    ...(workLandmark ? { work_landmark: workLandmark } : {}),
    work_pincode: workPin,
    work_city: workCity,
    work_state: workState,
    ...(values.reference_name.trim()
      ? { reference_name: values.reference_name.trim().toUpperCase() }
      : {}),
    ...(values.reference_mobile_number.trim()
      ? { reference_mobile_number: values.reference_mobile_number.trim() }
      : {}),
  };
}

function cleanSentinel(val?: string): string {
  const trimmed = String(val ?? "").trim();
  return trimmed === "__" ? "" : trimmed;
}

export function buildBajajStep3Payload(
  values: BajajStep3Values,
  businessType: string,
  planType: string
) {
  const isFloater = isBajajFloaterPlan(planType);
  const isPlan9 =
    isFloater &&
    detectIsBajajPlan9(values.sub_product_name, values.sub_product_uuid);
  const isPort = businessType.trim().toUpperCase() === "PORT";

  const plan9Fields = {
    voluntary_aggregate_deductible: cleanSentinel(
      values.voluntary_aggregate_deductible
    ),
    voluntary_co_pay: cleanSentinel(values.voluntary_co_pay),
    consumable: values.consumable || "N",
    super_cumulative_bonus_options: cleanSentinel(
      values.super_cumulative_bonus_options
    ),
    cumulative_bonus_options: cleanSentinel(values.cumulative_bonus_options) || "NA",
    procedure_wise_sub_limit: values.procedure_wise_sub_limit || "N",
    double_sum_insured_benefit: values.double_sum_insured_benefit || "N",
  };

  const portabilityPayload = isPort
    ? {
        previousPolicyNumber: values.portability.previousPolicyNumber.trim(),
        insurerName: values.portability.insurerName.trim(),
        previousPolicyStartDate: values.portability.previousPolicyStartDate,
        previousPolicyExpiryDate: values.portability.previousPolicyExpiryDate,
        sumInsuredInPreviousPolicy:
          values.portability.sumInsuredInPreviousPolicy.trim(),
        cumulativeBonusInPreviousPolicy:
          values.portability.cumulativeBonusInPreviousPolicy.trim(),
        noOfClaims: values.portability.noOfClaims.trim(),
        reasons_for_porting: values.portability.reasons_for_porting,
        ...(values.portability.reasons_for_porting === "OTH"
          ? {
              other_reson_for_change:
                values.portability.other_reson_for_change.trim(),
            }
          : {}),
      }
    : {};

  return {
    step: "3",
    company_type: "BAJAJ",
    agency_uuid: values.agency_uuid || "",
    pre_installment: values.pre_installment || "1",
    term_year: values.pre_installment || "1",
    sub_product_uuid: values.sub_product_uuid,
    roomRent: values.roomRent || "Actual",
    bajaj_qno: values.bajaj_qno || "",
    ped_waiting_period: values.ped_waiting_period || "36",
    pre_hospitalization: values.pre_hospitalization || "60",
    post_hospitalization: values.post_hospitalization || "90",
    specific_disease_waiting:
      values.specific_disease_waiting || getSpecificDiseaseWaiting(businessType),
    ...plan9Fields,
    ...portabilityPayload,
    bajaj_json: {
      roomRent: values.roomRent || "Actual",
      ped_waiting_period: values.ped_waiting_period || "36",
      pre_hospitalization: values.pre_hospitalization || "60",
      post_hospitalization: values.post_hospitalization || "90",
      specific_disease_waiting:
        values.specific_disease_waiting ||
        getSpecificDiseaseWaiting(businessType),
      ...(isPlan9 ? { plan_9: plan9Fields } : {}),
      ...(isPort ? { portability: portabilityPayload } : {}),
    },
  };
}

export function buildBajajStep4Payload({
  policyUuid,
  members,
  selfCovered,
  planType,
  subProductName,
  subProductUuid,
  policyRiderFlags,
  policyMedicalConditions,
  policyPlan9,
  occupations = [],
  isManual = false,
}: {
  policyUuid: string;
  members: BajajStep4MemberValues[];
  selfCovered: boolean;
  planType: string;
  subProductName: string;
  subProductUuid?: string;
  policyRiderFlags: Record<string, string>;
  policyMedicalConditions: BajajMemberMedicalConditions;
  policyPlan9?: Partial<BajajStep3Values>;
  occupations?: AppSelectOption[];
  isManual?: boolean;
}) {
  const isFloater = isBajajFloaterPlan(planType);
  const isPlan9 = detectIsBajajPlan9(subProductName, subProductUuid);
  const headSi = members.find((m) => !m.is_proposer_only)?.sum_insured || "";
  const aidAmount = isPlan9
    ? calculateExternalMedicalAidAmount(headSi)
    : "";
  const {
    instaShield: _policyInsta,
    asthma: _policyAsthma,
    cholesterol: _policyChol,
    hypertension: _policyHyp,
    diabetes: _policyDiab,
    obesity: _policyOb,
    hypothyroidism: _policyHypo,
    noneOfTheAbove: _policyNone,
    ...floaterCleanPolicyInput
  } = policyRiderFlags || {};

  const resolvedPolicyFlags: Record<string, string> = {
    ...applyPlan9CompulsoryRidersToFlags(
      isFloater ? floaterCleanPolicyInput : policyRiderFlags,
      isPlan9,
      headSi
    ),
    memaddflag: isFloater ? "Y" : "N",
  };

  const mappedMembers = members.map((m) => {
    const fullName = getBajajMemberFullName(m);
    const effectiveSi = isFloater ? headSi || m.sum_insured : m.sum_insured;
    const rawFlags = isFloater ? resolvedPolicyFlags : m.rider_flags;
    const effectiveFlags = m.is_proposer_only
      ? {}
      : applyPlan9CompulsoryRidersToFlags(rawFlags, isPlan9, effectiveSi);
    const effectiveMc = m.medical_conditions;
    const anyMqYes = Object.values(m.medical_questions || {}).some(
      (entry: any) => entry?.answer === "Y"
    );
    const cleanHasPed: "Y" | "N" = m.is_proposer_only
      ? "N"
      : m.has_pre_existing_disease === "Y" || anyMqYes
        ? "Y"
        : "N";
    const bajajPed = buildMemberPedPayload({
      is_proposer_only: m.is_proposer_only,
      has_pre_existing_disease: cleanHasPed,
      medical_questions: m.medical_questions,
    });
    const memberPlan9 = isFloater ? policyPlan9 : m.plan_9;
    const isSmoke = m.smoking === "Y";
    const isTobacco = m.tobacco === "Y";

    const memberInstaEligible =
      !m.is_proposer_only && !isMemberAgeOver55({ dob: m.dob });
    const memberInstaFlagRaw = isFloater
      ? m.rider_flags?.instaShield
      : effectiveFlags.instaShield;
    const isMemberInstaOn =
      memberInstaEligible &&
      String(memberInstaFlagRaw ?? "").toUpperCase() === "Y";

    const hasAnyMemberCond = Boolean(
      effectiveMc &&
        (effectiveMc.asthma ||
          effectiveMc.diabetes ||
          effectiveMc.hypertension ||
          effectiveMc.cholesterol ||
          effectiveMc.obesity ||
          effectiveMc.hypothyroidism)
    );

    const memberMedicalRiders: Record<string, string> = {
      instaShield: isMemberInstaOn ? "Y" : "N",
      asthma: isMemberInstaOn && effectiveMc?.asthma ? "Y" : "N",
      cholesterol: isMemberInstaOn && effectiveMc?.cholesterol ? "Y" : "N",
      hypertension: isMemberInstaOn && effectiveMc?.hypertension ? "Y" : "N",
      diabetes: isMemberInstaOn && effectiveMc?.diabetes ? "Y" : "N",
      obesity: isMemberInstaOn && effectiveMc?.obesity ? "Y" : "N",
      hypothyroidism:
        isMemberInstaOn && effectiveMc?.hypothyroidism ? "Y" : "N",
      noneOfTheAbove:
        !isMemberInstaOn ||
        (!hasAnyMemberCond && effectiveMc?.noneOfTheAbove !== false)
          ? "Yes"
          : "No",
    };

    const memberRidersPayload: Record<string, string> = isFloater
      ? memberMedicalRiders
      : {
          ...effectiveFlags,
          memaddflag: "N",
          ...memberMedicalRiders,
          ...(isPlan9 && !m.is_proposer_only
            ? {
                costOfPrescribedExternalMedicalAid:
                  calculateExternalMedicalAidAmount(effectiveSi),
                costOfPrescribedExternalMedicalAid1: "Y",
              }
            : {}),
        };

    const memberPlan9Payload =
      isPlan9 && !m.is_proposer_only && memberPlan9
        ? {
            voluntary_aggregate_deductible:
              memberPlan9.voluntary_aggregate_deductible || "",
            voluntary_co_pay: memberPlan9.voluntary_co_pay || "",
            consumable: memberPlan9.consumable || "N",
            super_cumulative_bonus_options:
              memberPlan9.super_cumulative_bonus_options || "",
            cumulative_bonus_options:
              memberPlan9.cumulative_bonus_options || "NA",
            procedure_wise_sub_limit:
              memberPlan9.procedure_wise_sub_limit || "N",
            double_sum_insured_benefit:
              memberPlan9.double_sum_insured_benefit || "N",
          }
        : undefined;

    const memberBajajJsonObj = isFloater
      ? {
          isselfcover: m.is_proposer_only ? "N" : "Y",
          selfcoveredflag: m.is_proposer_only ? "N" : "Y",
          is_proposer: m.is_proposer_only ? "Y" : "N",
          ped: bajajPed,
          riders: memberRidersPayload,
        }
      : {
          isselfcover: m.is_proposer_only ? "N" : "Y",
          selfcoveredflag: m.is_proposer_only ? "N" : "Y",
          is_proposer: m.is_proposer_only ? "Y" : "N",
          ped: bajajPed,
          riders: memberRidersPayload,
          ...(memberPlan9Payload ? { plan_9: memberPlan9Payload } : {}),
        };

    return {
      ...(m.uuid ? { client_member_uuid: m.uuid } : {}),
      is_head: m.is_head,
      is_proposer: m.is_proposer_only,
      isselfcover: m.is_proposer_only ? "N" : "Y",
      full_name: fullName,
      first_name: m.first_name.trim().toUpperCase(),
      middle_name: m.middle_name.trim().toUpperCase(),
      last_name: m.last_name.trim().toUpperCase(),
      relation: m.relation,
      gender: m.gender,
      marital_status: m.marital_status || "S",
      dob: formatBajajDatePartsIso(m.dob),
      occupation_code: resolveOccupationCode(m, occupations),
      occupation: resolveOccupationLabel(m, occupations),
      height: m.height,
      weight: m.weight,
      is_smoke: isSmoke,
      smoke: isSmoke ? 1 : 0,
      smoking: isSmoke ? "Y" : "N",
      is_tobacco: isTobacco,
      tobacco: isTobacco ? 1 : 0,
      sum_insured: m.is_proposer_only ? "" : effectiveSi,
      gross_income: m.gross_income ? Number(m.gross_income) : null,
      monthly_income: m.monthly_income ? Number(m.monthly_income) : null,
      mobile_number: m.mobile_number.trim() || undefined,
      email: m.email.trim() || undefined,
      nominee_name: m.nominee_name.trim().toUpperCase(),
      nominee_relation: m.nominee_relation,
      nominee_dob: formatBajajDatePartsIso(m.nominee_dob),
      has_pre_existing_disease: cleanHasPed,
      pre_existing_disease_details:
        cleanHasPed === "Y" ? m.pre_existing_disease_details || "" : "",
      ped: bajajPed,
      medical_questions: cleanHasPed === "Y" ? m.medical_questions : {},
      ...(memberPlan9Payload && !isFloater ? { plan_9: memberPlan9Payload } : {}),
      bajaj_json_members: memberBajajJsonObj,
      bajaj_json: memberBajajJsonObj,
      riders: memberRidersPayload,
      documents: {
        ...(m.document_uuid ? { document_uuid: m.document_uuid } : {}),
        aadhar_number: m.aadhaar_no.trim() || null,
        pan_number: m.pan_no.trim().toUpperCase() || null,
        ...(m.aadhaar_front_uuid
          ? { aadhar_front: m.aadhaar_front_uuid }
          : m.aadhaar_front_url
            ? {}
            : { aadhar_front: null }),
        ...(m.aadhaar_back_uuid
          ? { aadhar_back: m.aadhaar_back_uuid }
          : m.aadhaar_back_url
            ? {}
            : { aadhar_back: null }),
        ...(m.pan_uuid
          ? { pan_card: m.pan_uuid }
          : m.pan_url
            ? {}
            : { pan_card: null }),
      },
    };
  });

  const headMember = members.find((m) => m.is_head) || members[0];
  return {
    step: "4",
    company_type: "BAJAJ",
    policy_uuid: policyUuid,
    selfcoveredflag: selfCovered ? "Y" : "N",
    isselfcover: selfCovered ? "Y" : "N",
    ...(isManual ? { is_loading: true } : {}),
    gross_income: headMember?.gross_income
      ? Number(headMember.gross_income)
      : null,
    monthly_income: headMember?.monthly_income
      ? Number(headMember.monthly_income)
      : null,
    members: mappedMembers,
    bajaj_json: {
      selfcoveredflag: selfCovered ? "Y" : "N",
      riders: resolvedPolicyFlags,
      ...(isPlan9
        ? {
            costOfPrescribedExternalMedicalAid: aidAmount,
            costOfPrescribedExternalMedicalAid1: "Y",
          }
        : {}),
    },
  };
}

export function buildBajajStep6AadhaarInitiatePayload(params: {
  docType: "E" | "C";
  docNumber: string;
  quotation_no: string;
  mobile_no: string;
  first_name: string;
  middle_name: string;
  last_name: string;
  kycMode?: "CKYC" | "EKYC";
  premium_amount: string;
  premiumFrequency: string;
}) {
  return {
    step: "6",
    company_type: "BAJAJ",
    docType: params.docType,
    docNumber: params.docNumber.trim().toUpperCase(),
    quotation_no: params.quotation_no.trim(),
    mobile_no: params.mobile_no.trim(),
    first_name: params.first_name.trim().toUpperCase(),
    middle_name: params.middle_name.trim().toUpperCase(),
    last_name: params.last_name.trim().toUpperCase(),
    kycMode: params.kycMode || (params.docType === "C" ? "CKYC" : "EKYC"),
    nameAsPerKyc: "Yes",
    premium_amount: params.premium_amount,
    premiumFrequency: params.premiumFrequency || "B",
  };
}

export function buildBajajStep6OtpVerifyPayload(params: {
  otp: string;
  otp_id: string;
  docTypeCode: "E" | "C";
  docNumber: string;
  quotation_no: string;
  kycMode?: "KYC" | "EKYC";
  premiumFrequency: string;
}) {
  return {
    step: "6",
    company_type: "BAJAJ",
    otp: params.otp.trim(),
    otp_id: params.otp_id,
    docTypeCode: params.docTypeCode,
    docNumber: params.docNumber.trim().toUpperCase(),
    quotation_no: params.quotation_no.trim(),
    kycMode: params.kycMode || (params.docTypeCode === "C" ? "KYC" : "EKYC"),
    premiumFrequency: params.premiumFrequency || "B",
  };
}

export function buildBajajStep6PanPayload(params: {
  docTypeCode: "E" | "C";
  docNumber: string;
  quotation_no: string;
  first_name: string;
  middle_name: string;
  last_name: string;
  premiumFrequency: string;
}) {
  return {
    step: "6",
    company_type: "BAJAJ",
    is_poi: true,
    docTypeCode: params.docTypeCode === "E" ? "C" : params.docTypeCode,
    docNumber: params.docNumber.trim().toUpperCase(),
    quotation_no: params.quotation_no.trim(),
    first_name: params.first_name.trim().toUpperCase(),
    middle_name: params.middle_name.trim().toUpperCase(),
    last_name: params.last_name.trim().toUpperCase(),
    kycMode: "KYC",
    nameAsPerKyc: "Yes",
    premiumFrequency: params.premiumFrequency || "B",
  };
}

export function buildBajajStep6DocUploadPayload(params: {
  docCategory?: "POI_POA" | "POI" | "POA";
  docTypeCode: "A" | "B" | "C" | "D" | "E";
  documentArray: string;
  quotation_no: string;
  first_name: string;
  middle_name: string;
  last_name: string;
  premiumFrequency: string;
}) {
  return {
    step: "6",
    company_type: "BAJAJ",
    is_poa: true,
    docCategory: params.docCategory || "POI_POA",
    docTypeCode: params.docTypeCode,
    documentArray: params.documentArray,
    quotation_no: params.quotation_no.trim(),
    first_name: params.first_name.trim().toUpperCase(),
    middle_name: params.middle_name.trim().toUpperCase(),
    last_name: params.last_name.trim().toUpperCase(),
    nameAsPerKyc: "Yes",
    businessType: "NB",
    premiumFrequency: params.premiumFrequency || "B",
  };
}

export function extractOtpId(raw: any): string {
  const root = raw?.data ?? raw ?? {};
  const d = Array.isArray(root) ? root[0] || {} : root;
  const kd = d?.kyc_data || d;
  return String(
    kd?.otpId ||
      kd?.otp_id ||
      kd?.kycOtpId ||
      kd?.refId ||
      kd?.referenceId ||
      d?.otp_id ||
      d?.otpId ||
      d?.kycOtpId ||
      d?.refId ||
      d?.referenceId ||
      d?.kyc?.otpId ||
      d?.transactionId ||
      ""
  ).trim();
}

export function isKycSuccess(raw: any): boolean {
  if (!raw || typeof raw !== "object") return false;
  const root = raw?.data ?? raw ?? {};
  const d = Array.isArray(root) ? root[0] || {} : root;
  const kd = d?.kyc_data || d;
  const errCode = String(
    kd?.errCode ??
      kd?.errorCode ??
      kd?.error_code ??
      kd?.pErrorCode ??
      d?.errCode ??
      ""
  ).trim();
  const errMsg = String(
    kd?.errMsg ?? kd?.errorMsg ?? kd?.message ?? d?.errMsg ?? d?.message ?? ""
  ).trim();
  const poiStatus = String(
    kd?.poiStatus ?? kd?.poi_status ?? d?.poiStatus ?? ""
  )
    .trim()
    .toUpperCase();
  const otpStatus = String(
    kd?.otpStatus ?? kd?.otp_status ?? d?.otpStatus ?? ""
  )
    .trim()
    .toUpperCase();
  const kycStatus = String(
    kd?.kycStatus ?? kd?.kyc_status ?? d?.kycStatus ?? kd?.status ?? ""
  )
    .trim()
    .toUpperCase();

  return Boolean(
    errCode === "0" ||
      errCode === "001" ||
      poiStatus === "FOUND" ||
      /success/i.test(errMsg) ||
      otpStatus === "KYC_SUCCESS" ||
      kycStatus === "KYC_SUCCESS" ||
      kycStatus === "SUCCESS"
  );
}

export function checkStep7ResponseError(raw: any): string | null {
  const root = raw?.data ?? raw ?? {};
  const d = Array.isArray(root) ? root[0] || {} : root;
  const payInfo = d?.pay_info || d?.payInfo || {};
  const statusVal = String(d?.status ?? "").trim().toLowerCase();

  if (statusVal === "error" || statusVal === "failed") {
    return String(d?.message || d?.errtext || "Gateway generation failed.");
  }
  if (Number(payInfo?.status) >= 400) {
    return String(
      payInfo?.errtext || payInfo?.message || "Payment gateway returned an error."
    );
  }
  if (
    payInfo?.error !== undefined &&
    payInfo?.error !== null &&
    String(payInfo.error) !== "0" &&
    String(payInfo.error).toLowerCase() !== "false" &&
    String(payInfo.error) !== ""
  ) {
    return String(payInfo?.errtext || payInfo?.error || "Gateway error.");
  }
  if (String(payInfo?.pTransStatus || "").toUpperCase() === "FAILED") {
    return String(payInfo?.errtext || "Payment transaction failed.");
  }
  if (payInfo?.errtext) {
    return String(payInfo.errtext);
  }
  if (Array.isArray(payInfo?.errorlist) && payInfo.errorlist.length > 0) {
    const first = payInfo.errorlist[0];
    return String(
      typeof first === "string"
        ? first
        : first?.errtext || first?.message || "Gateway validation failed."
    );
  }
  return null;
}

function parseRawResponseJson(raw: any): Record<string, any> {
  if (!raw) return {};
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  return typeof raw === "object" ? raw : {};
}

export function extractPaymentInfo(raw: any): BajajStep7PaymentInfo | null {
  const root = raw?.data ?? raw ?? {};
  const d = Array.isArray(root) ? root[0] || {} : root;
  const parsedResponse = parseRawResponseJson(d?.response);
  const payInfo = d?.pay_info || d?.payInfo || {};
  const policyDtls =
    d?.policydtls ||
    d?.policyDtls ||
    d?.raw_response?.policydtls ||
    parsedResponse?.policydtls ||
    {};

  const paymentUrl = String(
    policyDtls?.remarks ||
      payInfo?.remarks ||
      payInfo?.payment_url ||
      payInfo?.payment_link ||
      d?.payment_url ||
      d?.payment_link ||
      d?.remarks ||
      ""
  ).trim();

  if (!paymentUrl.startsWith("http")) return null;

  const quoteNo = String(
    d?.quoteno ||
      d?.bajaj_qno ||
      policyDtls?.quoteno ||
      payInfo?.quoteno ||
      ""
  ).trim();
  const transactionId = String(
    d?.transactionId ||
      d?.transaction_id ||
      payInfo?.transactionId ||
      payInfo?.txn ||
      ""
  ).trim();
  const amount =
    Number(
      String(
        d?.final_premium ??
          d?.total_payable_premium ??
          policyDtls?.totalpremium ??
          payInfo?.amt ??
          0
      ).replace(/[₹,\s]/g, "")
    ) || 0;

  return {
    paymentUrl,
    quoteNo,
    transactionId,
    amount,
    termStartDate: String(policyDtls?.termstartdate || d?.start_date || "").trim() || undefined,
    termEndDate: String(policyDtls?.termenddate || d?.end_date || "").trim() || undefined,
    raw: d,
  };
}

export function extractFibeUrl(raw: any): string {
  const root = raw?.data ?? raw ?? {};
  const d = Array.isArray(root) ? root[0] || {} : root;
  return String(
    d?.fibe_url ||
      d?.payment_url ||
      d?.paymentLink ||
      d?.redirect_url ||
      d?.url ||
      d?.data?.url ||
      ""
  ).trim();
}

export function extractPremiums(
  rawInput: any,
  fallbackMeta?: { termYears?: string; sumInsured?: string; subProductName?: string }
): BajajStep5PremiumBreakdown {
  const root = rawInput?.data ?? rawInput ?? {};
  const d = Array.isArray(root) ? root[0] || {} : root;
  const parsedResponse = parseRawResponseJson(d?.response);
  const rawRes = d?.raw_response || parsedResponse || d;
  const gen =
    rawRes?.genpremdtls ||
    rawRes?.genpremdtlsres ||
    parsedResponse?.genpremdtlsres ||
    rawRes?.premium_details ||
    d?.premium_details ||
    d;

  const toNum = (v: unknown) => {
    const n = Number(String(v ?? 0).replace(/[₹,\s]/g, ""));
    return Number.isFinite(n) ? n : 0;
  };

  const basePremium = toNum(
    gen?.basepremium ?? gen?.base_premium ?? d?.basic_premium
  );
  const discountAmount = toNum(
    gen?.discountamt ?? gen?.discount_amount ?? d?.discount
  );
  const loadingAmount = toNum(
    gen?.loadingamt ?? gen?.loading_amount ?? d?.loading
  );
  const taxAmount = toNum(
    gen?.servicetax ?? gen?.servicetaxamt ?? gen?.gst ?? gen?.tax_amount ?? d?.gst
  );
  const netPremium =
    toNum(gen?.netpremium ?? gen?.net_premium ?? d?.net_premium) ||
    Math.max(0, basePremium - discountAmount + loadingAmount);
  const finalPremium =
    toNum(
      gen?.totalpremium ??
        gen?.final_premium ??
        d?.total_payable_premium ??
        d?.total_premium
    ) || netPremium + taxAmount;
  const discountPct =
    basePremium > 0 && discountAmount > 0
      ? Math.round((discountAmount / basePremium) * 100)
      : toNum(gen?.discountpct);

  const quotationNo = String(
    d?.bajaj_qno ||
      d?.quoteno ||
      rawRes?.policydtls?.quoteno ||
      gen?.quoteno ||
      d?.proposal_number ||
      ""
  ).trim();

  const rawMembers: any[] = Array.isArray(d?.members)
    ? d.members
    : Array.isArray(rawRes?.memberlist)
      ? rawRes.memberlist
      : [];

  const members = rawMembers
    .filter(
      (m) =>
        !m?.is_proposer &&
        String(m?.isselfcover ?? "Y").toUpperCase() !== "N"
    )
    .map((m, idx) => ({
      id: String(m?.uuid || m?.id || `bajaj-prem-${idx}`),
      name:
        [m?.first_name, m?.middle_name, m?.last_name]
          .filter(Boolean)
          .join(" ") ||
        String(m?.full_name || m?.membername || `Member ${idx + 1}`),
      relation: String(m?.relation || "SELF").toUpperCase(),
      age: String(m?.age ?? "—"),
      sumInsured: toNum(m?.sum_insured ?? m?.suminsured ?? fallbackMeta?.sumInsured),
      premium: toNum(m?.premium ?? m?.member_premium ?? m?.base_premium),
    }));

  return {
    basePremium,
    discountAmount,
    loadingAmount,
    taxAmount,
    netPremium,
    finalPremium,
    discountPct,
    quotationNo,
    termYears: String(d?.pre_installment || d?.term_year || fallbackMeta?.termYears || "1"),
    sumInsured: String(d?.sum_insured || fallbackMeta?.sumInsured || ""),
    isPlanNine: detectIsBajajPlan9(
      String(d?.sub_product_name || fallbackMeta?.subProductName || ""),
      String(d?.sub_product_uuid || "")
    ),
    members,
    raw: d,
  };
}

/**
 * Merges two image File objects vertically onto a single JPEG canvas and returns raw base64 (no data URL prefix).
 */
export async function collageTwoImagesToBase64(
  file1: File,
  file2?: File | null
): Promise<string> {
  const readAsDataUrl = (f: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsDataURL(f);
    });

  if (!file2) {
    const dataUrl = await readAsDataUrl(file1);
    return dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
  }

  if (file1.type === "application/pdf" || file2.type === "application/pdf") {
    const dataUrl = await readAsDataUrl(file1);
    return dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
  }

  const loadImg = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Failed to decode image"));
      img.src = src;
    });

  const [url1, url2] = await Promise.all([
    readAsDataUrl(file1),
    readAsDataUrl(file2),
  ]);
  const [img1, img2] = await Promise.all([loadImg(url1), loadImg(url2)]);

  const maxW = Math.min(1400, Math.max(img1.width, img2.width));
  const scale1 = maxW / img1.width;
  const scale2 = maxW / img2.width;
  const h1 = Math.round(img1.height * scale1);
  const h2 = Math.round(img2.height * scale2);
  const gap = 24;

  const canvas = document.createElement("canvas");
  canvas.width = maxW;
  canvas.height = h1 + h2 + gap;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable");

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img1, 0, 0, maxW, h1);
  ctx.drawImage(img2, 0, h1 + gap, maxW, h2);

  const merged = canvas.toDataURL("image/jpeg", 0.85);
  return merged.split(",")[1] || "";
}

export function mapBajajProposalApiToRecord(
  rawInput: any,
  fallbackUuid: string
): BajajProposalRecord {
  const root = rawInput?.data ?? rawInput ?? {};
  const d = Array.isArray(root) ? root[0] || {} : root;
  const proposer =
    d?.proposer || d?.Proposal_details || d?.proposal_details || d?.customer || d;
  const quote = d?.quotation || d?.Quotation_details || d?.quotation_details || {};
  const bajajJson = d?.bajaj_json || {};

  const rawMembers: any[] = Array.isArray(d?.members)
    ? d.members
    : Array.isArray(d?.policy_members)
      ? d.policy_members
      : Array.isArray(quote?.members)
        ? quote.members
        : [];

  const leadMember =
    rawMembers.find((m) => m?.is_head || m?.relation === "SELF") || rawMembers[0];

  let firstName = String(
    proposer?.first_name || leadMember?.first_name || quote?.first_name || ""
  )
    .trim()
    .toUpperCase();
  let middleName = String(
    proposer?.middle_name || leadMember?.middle_name || quote?.middle_name || ""
  )
    .trim()
    .toUpperCase();
  let lastName = String(
    proposer?.last_name || leadMember?.last_name || quote?.last_name || ""
  )
    .trim()
    .toUpperCase();

  if (!firstName) {
    const rawFullName = String(
      d?.customer_name ||
        proposer?.customer_name ||
        proposer?.full_name ||
        leadMember?.member_name ||
        leadMember?.full_name ||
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
  const defaultGroupName = [firstName, middleName, lastName]
    .filter(Boolean)
    .join(" ");

  const rawGender = String(
    proposer?.gender ||
      leadMember?.gender ||
      d?.gender ||
      quote?.gender ||
      ""
  )
    .trim()
    .toUpperCase();
  const gender = rawGender.startsWith("F")
    ? "F"
    : rawGender.startsWith("O")
      ? "O"
      : rawGender.startsWith("M")
        ? "M"
        : "";

  const rawMarital = String(
    proposer?.marital_status ||
      d?.marital_status ||
      leadMember?.marital_status ||
      quote?.marital_status ||
      ""
  )
    .trim()
    .toUpperCase();
  const maritalStatus =
    rawMarital === "MARRIED" || rawMarital === "M"
      ? "M"
      : rawMarital === "SINGLE" || rawMarital === "UNMARRIED" || rawMarital === "S"
        ? "S"
        : rawMarital === "DIVORCED" || rawMarital === "D"
          ? "D"
          : rawMarital === "WIDOW" || rawMarital === "WIDOWED" || rawMarital === "W"
            ? "W"
            : rawMarital === "L" || rawMarital.includes("LIV")
              ? "L"
              : "";

  const step1: BajajStep1Values = {
    client_member_uuid: String(
      d?.client_member_uuid ||
        proposer?.client_member_uuid ||
        leadMember?.client_member_uuid ||
        leadMember?.uuid ||
        ""
    ).trim(),
    client_status: String(
      proposer?.client_status || d?.client_status || "NEW"
    )
      .trim()
      .toUpperCase(),
    business_type: (() => {
      const b = String(
        proposer?.business_type || d?.business_type || quote?.business_type || "NEW"
      ).trim();
      return b.toLowerCase() === "renew" ? "renew" : b.toUpperCase();
    })(),
    plan_type: (() => {
      const p = String(
        proposer?.plan_type ||
          d?.plan_type ||
          d?.family_type ||
          quote?.family_type ||
          "FAMILY"
      )
        .trim()
        .toUpperCase();
      return p === "FLOATER" ? "FAMILY" : p;
    })(),
    first_name: firstName,
    middle_name: middleName,
    last_name: lastName,
    group_type: savedGroupUuid ? "existing" : "new",
    group_uuid: savedGroupUuid,
    group_name: savedGroupName || (!savedGroupUuid ? defaultGroupName : ""),
    group_code: savedGroupCode,
    disable_group: Boolean(savedGroupUuid),
    mobile: String(
      proposer?.mobile_number ||
        proposer?.mobile ||
        d?.mobile_number ||
        d?.mobile ||
        leadMember?.mobile_number ||
        leadMember?.mobile ||
        quote?.mobile_number ||
        quote?.mobile ||
        ""
    )
      .replace(/\D/g, "")
      .slice(-10),
    company_email: String(
      proposer?.office_email ||
        proposer?.email_address ||
        proposer?.email ||
        d?.office_email ||
        d?.email_address ||
        d?.email ||
        leadMember?.email ||
        quote?.email_address ||
        quote?.email ||
        quote?.email_id ||
        ""
    ).trim(),
    risk_manager_uuid: String(
      proposer?.risk_manager_uuid || d?.risk_manager_uuid || d?.rm_uuid || ""
    ).trim(),
    risk_manager_name: String(
      proposer?.risk_manager || d?.risk_manager || ""
    ).trim(),
    pincode: String(
      proposer?.pincode ||
        d?.pincode ||
        leadMember?.pincode ||
        quote?.pincode ||
        d?.home_pincode ||
        ""
    )
      .replace(/\D/g, "")
      .slice(0, 6),
    gender,
    dob: parseBajajDateParts(
      proposer?.dob ||
        proposer?.date_of_birth ||
        d?.dob ||
        d?.date_of_birth ||
        leadMember?.dob ||
        leadMember?.date_of_birth ||
        quote?.dob ||
        quote?.date_of_birth
    ),
    marital_status: maritalStatus,
    anniversary_date: parseBajajDateParts(
      proposer?.anniversary_date || d?.anniversary_date
    ),
  };

  const homeSrc = d?.home_address || d;
  const workSrc = d?.work_address || d;
  const homeState = String(
    homeSrc?.home_state || homeSrc?.state || ""
  )
    .trim()
    .toUpperCase();
  const homeCity = String(homeSrc?.home_city || homeSrc?.city || "")
    .trim()
    .toUpperCase();
  const resolvedZone = resolveBajajZone(homeState, homeCity);
  const rawZone = String(d?.zone || bajajJson?.zone || resolvedZone.zoneCode).trim();

  const step2: BajajStep2Values = {
    home_flat_no: String(homeSrc?.home_flat_no || homeSrc?.flat_house_no || "").trim(),
    home_area: String(homeSrc?.home_area || homeSrc?.area || "").trim(),
    home_landmark: String(
      homeSrc?.home_landmark || homeSrc?.home_nearby_landmark || homeSrc?.landmark || ""
    ).trim(),
    home_pincode: String(homeSrc?.home_pincode || homeSrc?.pincode || step1.pincode || "")
      .replace(/\D/g, "")
      .slice(0, 6),
    home_state: homeState,
    home_city: homeCity,
    zone: rawZone,
    zone_label: rawZone ? `Zone ${rawZone}` : resolvedZone.zoneLabel,
    same_as_home: Boolean(d?.same_as_home),
    work_flat_no: String(workSrc?.work_flat_no || "").trim(),
    work_area: String(workSrc?.work_area || "").trim(),
    work_landmark: String(workSrc?.work_landmark || workSrc?.work_nearby_landmark || "").trim(),
    work_pincode: String(workSrc?.work_pincode || "")
      .replace(/\D/g, "")
      .slice(0, 6),
    work_state: String(workSrc?.work_state || "").trim().toUpperCase(),
    work_city: String(workSrc?.work_city || "").trim().toUpperCase(),
    reference_name: String(d?.reference_name || "").trim().toUpperCase(),
    reference_mobile_number: String(
      d?.reference_mobile_number || d?.reference_mobile || ""
    )
      .replace(/\D/g, "")
      .slice(-10),
  };

  const plan9Src = bajajJson?.plan_9 || d;
  const portSrc = bajajJson?.portability || d;

  const step3: BajajStep3Values = {
    company_name: "BAJAJ",
    product_uuid: String(d?.product_uuid || quote?.product_uuid || "").trim(),
    product_name: String(d?.product_name || quote?.product_name || "HEALTH").trim(),
    agency_uuid: String(d?.agency_uuid || "").trim(),
    sub_product_uuid: String(
      d?.sub_product_uuid || quote?.sub_product_uuid || ""
    ).trim(),
    sub_product_name: String(
      d?.sub_product_name || quote?.sub_product_name || ""
    ).trim(),
    pre_installment:
      String(
        d?.pre_installment || d?.term_year || quote?.duration || "1"
      ).replace(/\D/g, "") || "1",
    bajaj_qno: sanitizeNonUuidText(d?.bajaj_qno || quote?.bajaj_qno),
    roomRent: String(d?.roomRent || bajajJson?.roomRent || "Actual").trim(),
    ped_waiting_period: String(
      d?.ped_waiting_period || bajajJson?.ped_waiting_period || "36"
    ),
    pre_hospitalization: String(
      d?.pre_hospitalization || bajajJson?.pre_hospitalization || "60"
    ),
    post_hospitalization: String(
      d?.post_hospitalization || bajajJson?.post_hospitalization || "90"
    ),
    specific_disease_waiting: String(
      d?.specific_disease_waiting ||
        bajajJson?.specific_disease_waiting ||
        getSpecificDiseaseWaiting(step1.business_type)
    ),
    voluntary_aggregate_deductible: String(
      plan9Src?.voluntary_aggregate_deductible || ""
    ),
    voluntary_co_pay: String(plan9Src?.voluntary_co_pay || ""),
    consumable: String(plan9Src?.consumable || "N"),
    super_cumulative_bonus_options: String(
      plan9Src?.super_cumulative_bonus_options || ""
    ),
    cumulative_bonus_options: String(
      plan9Src?.cumulative_bonus_options || "NA"
    ),
    procedure_wise_sub_limit: String(
      plan9Src?.procedure_wise_sub_limit || "N"
    ),
    double_sum_insured_benefit: String(
      plan9Src?.double_sum_insured_benefit || "N"
    ),
    portability: {
      previousPolicyNumber: String(portSrc?.previousPolicyNumber || "").trim(),
      insurerName: String(portSrc?.insurerName || "").trim(),
      previousPolicyStartDate: String(portSrc?.previousPolicyStartDate || "").trim(),
      previousPolicyExpiryDate: String(portSrc?.previousPolicyExpiryDate || "").trim(),
      sumInsuredInPreviousPolicy: String(
        portSrc?.sumInsuredInPreviousPolicy || ""
      ).trim(),
      cumulativeBonusInPreviousPolicy: String(
        portSrc?.cumulativeBonusInPreviousPolicy || ""
      ).trim(),
      noOfClaims: String(portSrc?.noOfClaims ?? "").trim(),
      reasons_for_porting: String(portSrc?.reasons_for_porting || "").trim(),
      other_reson_for_change: String(portSrc?.other_reson_for_change || "").trim(),
    },
  };

  const isPlan9Sub = detectIsBajajPlan9(
    step3.sub_product_name,
    step3.sub_product_uuid
  );

  const members: BajajStep4MemberValues[] =
    rawMembers.length > 0
      ? rawMembers.map((m, idx) => {
          const isProp = Boolean(
            m?.is_proposer ||
              String(m?.isselfcover ?? "Y").toUpperCase() === "N"
          );
          const rel = String(m?.relation || (idx === 0 ? "SELF" : ""))
            .trim()
            .toUpperCase();
          const hydratedMed = hydrateMemberMedicalDeclaration(m);
          const rawRiders = {
            ...(bajajJson?.riders && typeof bajajJson.riders === "object"
              ? bajajJson.riders
              : {}),
            ...(m?.riders && typeof m.riders === "object" ? m.riders : {}),
            ...(m?.bajaj_json?.riders && typeof m.bajaj_json.riders === "object"
              ? m.bajaj_json.riders
              : {}),
            ...(m?.bajaj_json_members?.riders &&
            typeof m.bajaj_json_members.riders === "object"
              ? m.bajaj_json_members.riders
              : {}),
          } as Record<string, any>;
          const memberPlan9Src =
            m?.bajaj_json_members?.plan_9 ||
            m?.bajaj_json?.plan_9 ||
            m?.plan_9 ||
            plan9Src ||
            {};

          const baseMember: BajajStep4MemberValues = {
            id: String(m?.uuid || m?.client_member_uuid || m?.id || `bajaj-m-${idx}`),
            uuid: m?.uuid
              ? String(m.uuid)
              : m?.client_member_uuid
                ? String(m.client_member_uuid)
                : undefined,
            is_head: Boolean(m?.is_head ?? idx === 0),
            is_proposer_only: isProp,
            first_name: String(m?.first_name || "").trim().toUpperCase(),
            middle_name: String(m?.middle_name || "").trim().toUpperCase(),
            last_name: String(m?.last_name || "").trim().toUpperCase(),
            relation: rel === "SPOU" ? "SPOUSE" : rel,
            gender: String(m?.gender || "").trim().toUpperCase().slice(0, 1),
            marital_status: String(m?.marital_status || step1.marital_status || "S")
              .trim()
              .toUpperCase(),
            dob: parseBajajDateParts(m?.dob || m?.date_of_birth || m?.birth_date),
            occupation_code: String(
              m?.occupation_code || m?.occupation_id || m?.occupation || ""
            ).trim(),
            occupation: String(m?.occupation || "").trim(),
            height: String(m?.height ?? "").replace(/[^\d.]/g, ""),
            weight: String(m?.weight ?? "").replace(/[^\d.]/g, ""),
            sum_insured: String(
              m?.sum_insured ?? d?.sum_insured ?? quote?.sum_insured ?? ""
            ).replace(/[₹,\s]/g, ""),
            gross_income: String(m?.gross_income ?? d?.gross_income ?? ""),
            monthly_income: String(m?.monthly_income ?? d?.monthly_income ?? ""),
            mobile_number: String(m?.mobile_number || m?.mobile || "")
              .replace(/\D/g, "")
              .slice(-10),
            email: String(m?.email || "").trim(),
            smoking:
              m?.is_smoke === true ||
              Number(m?.smoke) === 1 ||
              String(m?.smoking || m?.smoke_habbit || "N").toUpperCase() === "Y"
                ? "Y"
                : "N",
            tobacco:
              m?.is_tobacco === true ||
              Number(m?.tobacco) === 1 ||
              String(m?.tobacco || m?.alcohol_habbit || "N").toUpperCase() === "Y"
                ? "Y"
                : "N",
            aadhaar_no: String(
              m?.aadhaar_no || m?.aadhar_number || m?.documents?.aadhar_number || ""
            )
              .replace(/\D/g, "")
              .slice(0, 12),
            document_uuid:
              pickDocUuid(m?.document_uuid, m?.documents?.document_uuid) ||
              undefined,
            aadhaar_front_uuid: pickDocUuid(
              m?.aadhaar_front_uuid,
              m?.aadhar_front_uuid,
              m?.documents?.aadhar_front,
              m?.documents?.aadhaar_front
            ),
            aadhaar_front_url: pickDocUrl(
              m?.aadhaar_front_url,
              m?.aadhaar_front,
              m?.aadhar_front
            ),
            aadhaar_back_uuid: pickDocUuid(
              m?.aadhaar_back_uuid,
              m?.aadhar_back_uuid,
              m?.documents?.aadhar_back,
              m?.documents?.aadhaar_back
            ),
            aadhaar_back_url: pickDocUrl(
              m?.aadhaar_back_url,
              m?.aadhaar_back,
              m?.aadhar_back
            ),
            pan_no: String(
              m?.pan_no || m?.pan_number || m?.documents?.pan_number || ""
            )
              .trim()
              .toUpperCase(),
            pan_uuid: pickDocUuid(
              m?.pan_uuid,
              m?.pan_image_uuid,
              m?.pan_card_uuid,
              m?.pan_file_uuid,
              m?.pan_card,
              m?.documents?.pan_card,
              m?.documents?.pan_image,
              m?.documents?.pan_file
            ),
            pan_url: pickDocUrl(
              m?.pan_url,
              m?.pan_image,
              m?.pan_file,
              /^https?:\/\//i.test(String(m?.pan_card || "")) ? m?.pan_card : ""
            ),
            nominee_name: String(
              m?.nominee_name || m?.nominees?.[0]?.nominee_name || ""
            )
              .trim()
              .toUpperCase(),
            nominee_relation: String(
              m?.nominee_relation || m?.nominees?.[0]?.nominee_relation || ""
            )
              .trim()
              .toUpperCase(),
            nominee_dob: parseBajajDateParts(
              m?.nominee_dob || m?.nominees?.[0]?.nominee_dob
            ),
            has_pre_existing_disease: hydratedMed.has_pre_existing_disease,
            pre_existing_disease_details: isProp
              ? ""
              : String(m?.pre_existing_disease_details || ""),
            medical_questions: hydratedMed.medical_questions,
            ped: hydratedMed.ped,
            plan_9: {
              voluntary_aggregate_deductible: String(
                memberPlan9Src?.voluntary_aggregate_deductible ??
                  step3.voluntary_aggregate_deductible ??
                  ""
              ),
              voluntary_co_pay: String(
                memberPlan9Src?.voluntary_co_pay ?? step3.voluntary_co_pay ?? ""
              ),
              consumable: String(
                memberPlan9Src?.consumable ?? step3.consumable ?? "N"
              ),
              super_cumulative_bonus_options: String(
                memberPlan9Src?.super_cumulative_bonus_options ??
                  step3.super_cumulative_bonus_options ??
                  ""
              ),
              cumulative_bonus_options: String(
                memberPlan9Src?.cumulative_bonus_options ??
                  step3.cumulative_bonus_options ??
                  "NA"
              ),
              procedure_wise_sub_limit: String(
                memberPlan9Src?.procedure_wise_sub_limit ??
                  step3.procedure_wise_sub_limit ??
                  "N"
              ),
              double_sum_insured_benefit: String(
                memberPlan9Src?.double_sum_insured_benefit ??
                  step3.double_sum_insured_benefit ??
                  "N"
              ),
            },
            rider_flags: Object.fromEntries(
              Object.entries(rawRiders).map(([k, v]) => [k, String(v ?? "")])
            ),
            raw_riders: rawRiders,
            medical_conditions: (() => {
              const cond = createEmptyMemberMedicalConditions();
              const has = {
                asthma: String(rawRiders?.asthma || "").toUpperCase() === "Y",
                diabetes: String(rawRiders?.diabetes || "").toUpperCase() === "Y",
                hypertension:
                  String(rawRiders?.hypertension || "").toUpperCase() === "Y",
                cholesterol:
                  String(rawRiders?.cholesterol || "").toUpperCase() === "Y",
                obesity: String(rawRiders?.obesity || "").toUpperCase() === "Y",
                hypothyroidism:
                  String(rawRiders?.hypothyroidism || "").toUpperCase() === "Y",
              };
              const any = Object.values(has).some(Boolean);
              return {
                ...cond,
                ...has,
                noneOfTheAbove: !any,
              };
            })(),
            premium: String(m?.premium ?? m?.member_premium ?? ""),
          };
          return applyPlan9CompulsoryRidersToMember(baseMember, isPlan9Sub);
        })
      : [applyPlan9CompulsoryRidersToMember(createEmptyBajajMember(0), isPlan9Sub)];

  const selfCovered = checkIsSelfCovered(d);

  const step41: BajajStep41ManualValues = {
    policy_number: String(d?.policy_number || "").trim(),
    basic_premium: String(d?.basic_premium || "").trim(),
    premium_amount: String(
      d?.premium_amount || d?.total_payable_premium || d?.payment_amount || ""
    ).trim(),
    payment_type: String(d?.payment_type || "PAYU").toUpperCase(),
    transaction_id: String(
      d?.transaction_id || d?.payment_transaction_id || ""
    ).trim(),
    payment_uuid: d?.payment_uuid ? String(d.payment_uuid) : undefined,
    policy_payment_uuid: d?.policy_payment_uuid
      ? String(d.policy_payment_uuid)
      : undefined,
    start_date: parseBajajDateParts(d?.start_date || d?.policy_start_date),
    end_date: parseBajajDateParts(d?.end_date || d?.policy_end_date),
    login_date: parseBajajDateParts(d?.login_date),
    payment_screenshot: String(
      d?.payment_screenshot || d?.payment_file_uuid || ""
    ).trim(),
    payment_screenshot_url: String(
      d?.payment_screenshot_url || d?.payment_file_path || ""
    ).trim(),
    customer_ref_id: String(d?.customer_ref_id || d?.fibe_loan_id || "").trim(),
    emi_amount: String(d?.emi_amount || d?.fibe_emi_amount || "").trim(),
    downpayment_amount: String(
      d?.downpayment_amount || d?.fibe_downpayment_amount || ""
    ).trim(),
    emi_tenure: String(d?.emi_tenure || d?.fibe_emi_tenure || "").trim(),
  };

  const isKycDone = (() => {
    const rawFlag =
      d?.is_kyc_done ?? d?.ckyc_verified ?? d?.is_ckyc_verified;
    if (rawFlag === true || rawFlag === 1) return true;
    const norm = String(rawFlag ?? "").trim().toLowerCase();
    return norm === "true" || norm === "1";
  })();
  const rawPayStatus = String(d?.payment_status || "").toUpperCase();
  const paymentStatus: "PENDING" | "SUCCESS" | "FAILED" =
    rawPayStatus === "SUCCESS" || rawPayStatus === "PAID"
      ? "SUCCESS"
      : rawPayStatus === "FAILED"
        ? "FAILED"
        : "PENDING";

  const hasPremiumData = Boolean(
    d?.total_payable_premium ||
      d?.basic_premium ||
      d?.raw_response?.genpremdtls
  );
  const step5Data = hasPremiumData
    ? extractPremiums(d, {
        termYears: step3.pre_installment,
        sumInsured: members[0]?.sum_insured,
        subProductName: step3.sub_product_name,
      })
    : null;

  const headMem =
    members.find(
      (m) => m.is_head || m.relation.trim().toUpperCase() === "SELF"
    ) || members[0];

  const step6: BajajStep6KycState = {
    verified: isKycDone,
    status: isKycDone ? "VERIFIED" : "NOT_STARTED",
    kyc_mobile_no: step1.mobile || String(d?.mobile_number || d?.mobile || "").replace(/\D/g, "").slice(-10),
    kyc_first_name: headMem?.first_name || step1.first_name,
    kyc_middle_name: headMem?.middle_name || step1.middle_name,
    kyc_last_name: headMem?.last_name || step1.last_name,
    kyc_premium_amount: String(
      step5Data?.finalPremium ||
        d?.total_payable_premium ||
        d?.basic_premium ||
        ""
    ),
    kyc_quotation_no: sanitizeNonUuidText(
      d?.bajaj_json_policy?.bajaj_qno ||
        d?.travel_ref_no ||
        d?.quotation_no ||
        d?.unique_code ||
        step3.bajaj_qno ||
        step5Data?.quotationNo ||
        d?.quotationCode
    ),
    kyc_has_aadhaar: "yes",
    kyc_id_type: "AADHAAR",
    kyc_aadhaar_no: headMem?.aadhaar_no || "",
    kyc_pan_no: headMem?.pan_no || "",
    kyc_doc_type: "AADHAAR",
    kyc_document_base64: "",
    otp_id: "",
    premiumFrequency: "B",
  };

  const policyUuid = String(d?.uuid || d?.policy_uuid || fallbackUuid);
  const policyNumber = String(
    d?.policy_number || d?.pPolicyRef || d?.referenceno || ""
  ).trim();
  const resolvedStep =
    parseBajajProposalViewStep(
      d?.step ?? d?.current_step ?? proposer?.step
    ) ?? 1;

  return {
    policy_uuid: policyUuid,
    quotation_uuid: d?.quotation_uuid ? String(d.quotation_uuid) : undefined,
    proposal_number: sanitizeNonUuidText(
      d?.proposal_number || d?.proposal_id || d?.unique_code
    ),
    bajaj_qno: sanitizeNonUuidText(step3.bajaj_qno || step5Data?.quotationNo),
    current_step: resolvedStep,
    self_covered: selfCovered,
    is_manual: Boolean(d?.is_manual || d?.is_loading || resolvedStep === "4.1"),
    is_issued: Boolean(policyNumber || d?.is_issued),
    is_kyc_done: isKycDone,
    payment_status: paymentStatus,
    updated_at: extractUpdatedAtFromPolicyPayload(d),
    step1,
    step2,
    step3,
    members,
    policy_rider_flags: applyPlan9CompulsoryRidersToFlags(
      bajajJson?.riders || {},
      isPlan9Sub,
      members.find((m) => !m.is_proposer_only)?.sum_insured
    ),
    policy_medical_conditions:
      members.find((m) => !m.is_proposer_only)?.medical_conditions ||
      createEmptyMemberMedicalConditions(),
    step41,
    step5_data: step5Data,
    step6,
    step7_payment: extractPaymentInfo(d),
    policy_number: policyNumber,
    policy_pdf_url: String(
      d?.policy_pdf || d?.policy_file || d?.policy_pdf_url || ""
    ).trim() || undefined,
    raw: d,
  };
}
