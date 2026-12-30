import { apiClient } from "@/lib/api/client";
import { QUOTATION_ENDPOINTS } from "@/lib/api/endpoints/quotation.endpoints";
import {
  getQuotationCusomerDetails,
  normalizeQuotation,
} from "@/queries/quotation/quotation.queries";
import {
  ageFromDob,
  computeBmi,
  computeDefaultPolicyDates,
  generateRandomDobFromAge,
  toNumericValue,
} from "@/helpers/quotation.helper";
import {
  createDefaultMedicalConditions,
  createDefaultMember,
  detectIsPlan1,
  inferBajajFullGender,
  normalizeBajajFullRelation,
} from "@/components/quotation/full/bajaj/bajaj-full.initial";
import { BAJAJ_PRODUCT_CODES } from "@/components/quotation/full/bajaj/bajaj-full.constants";
import { syncBajajFullAddonFlags } from "@/components/quotation/full/bajaj/bajaj-full.validation";
import { createEmptyGcFullMember } from "@/components/quotation/full/gc/gc-full-validation";
import {
  createEmptyBajajMember,
  normalizeBajajRelation,
  syncBajajAddonFlags,
} from "@/components/quotation/quick/bajaj/bajaj-quick-validation";
import { createEmptyGcMember } from "@/components/quotation/quick/gc/gc-quick-validation";
import { getZoneCodeValue } from "@/utils/zone.utils";
import type {
  BajajFullBusinessType,
  BajajFullFormValues,
  BajajFullMaritalStatus,
  BajajFullMemberForm,
  BajajFullPaymentFrequency,
  BajajMedicalConditions,
  GcFullFamilyType,
  GcFullFormValues,
  GcFullMemberForm,
  GcMaritalStatus,
  GcRelationCode,
} from "@/types/full-quotation";
import type {
  BajajPaymentFrequency,
  BajajQuickFormValues,
  BajajQuickMemberForm,
  BajajRiderOption,
  GCQuickFormValues,
  GCQuickMemberForm,
  QuotationCategoryOption,
  QuotationProductOption,
  QuotationSubProductOption,
  QuotationSumInsuredOption,
} from "@/types/quick-quotation";
import type { QuotationCompanyType, QuotationItem } from "@/types/quotation";
import type { BajajOccupationOption } from "@/types/full-quotation";

export const QUOTATION_LOOKUP_PAGE_SIZE = 15;

export const QUOTATION_LOOKUP_GUJARATI_PROMPT =
  "જો તમારી પાસે પહેલેથી જ કોટેશન કાઢેલું હોય અને તમારે તેમાં સુધારો (Edit) કરવો હોય, તો તે કાઢેલા કોટેશનનો નંબર અહીં દાખલ કરો.";

export interface QuotationLookupPage {
  items: QuotationItem[];
  page: number;
  perPage: number;
  total: number;
  hasExplicitTotal: boolean;
  isUnpaginated: boolean;
  hasMore: boolean;
}

export interface LookupDobParts {
  dmyDash: string;
  dmySlash: string;
  iso: string;
  day: string;
  month: string;
  year: string;
}

export interface LookupNormalizedMember {
  id: number;
  first_name: string;
  middle_name: string;
  last_name: string;
  full_name: string;
  relation: string;
  gc_relation: GcRelationCode | "";
  bajaj_relation: string;
  gender: "M" | "F" | "";
  dob: string;
  day: string;
  month: string;
  year: string;
  age: string;
  gc_age_band: string;
  marital_status: "M" | "S" | "D" | "W" | "";
  height: string;
  weight: string;
  bmi: string;
  sum_insured: string;
  is_head: boolean;
  is_proposer: boolean;
  is_smoking: boolean;
  is_tobacco: boolean;
  mobile: string;
  alternate_mobile: string;
  email: string;
  occupation: string;
  occupation_code: string;
  monthly_income: string;
  rider_flags: Record<string, string>;
  medical_conditions: BajajMedicalConditions;
}

export interface NormalizedQuotationLookup {
  uuid: string;
  unique_code: string;
  proposer: {
    first_name: string;
    middle_name: string;
    last_name: string;
    full_name: string;
    gender: "M" | "F" | "";
    dob: string;
    day: string;
    month: string;
    year: string;
    mobile: string;
    alternate_mobile: string;
    email: string;
    pincode: string;
    city: string;
    state: string;
    zone: string;
    marital_status: "M" | "S" | "D" | "W" | "";
    risk_manager_uuid: string;
    risk_manager_name: string;
  };
  plan: {
    company_type: QuotationCompanyType;
    company_uuid: string;
    company_name: string;
    category_uuid: string;
    category_name: string;
    product_uuid: string;
    product_name: string;
    product_code: string;
    sub_product_uuid: string;
    sub_product_name: string;
    plan_type: "INDIVIDUAL" | "FAMILY" | "FAMILY_FLOATER";
    business_type: "NEW" | "PORT";
    pre_installment: string;
    duration: string;
    payment_frequency:
      | "FULL"
      | "YEARLY"
      | "HALF_YEARLY"
      | "QUARTERLY"
      | "MONTHLY";
    sum_insured: string;
    is_self_covered: boolean;
    is_copay: boolean;
    medical_loading: boolean;
    height_unit: "cm" | "ft";
    weight_unit: "kg" | "lbs";
    voluntary_co_pay: string;
    deductible: string;
    super_cumulative_bonus: string;
    cumulative_bonus_options: string;
    ped_waiting_period: string;
    pre_hospitalization: string;
    post_hospitalization: string;
    specific_disease_waiting: string;
    procedure_wise_sub_limit: string;
    double_sum_insured_benefit: string;
    consumable: string;
    room_rent: string;
    rider_flags: Record<string, string>;
    rider_amounts: Record<string, string>;
    medical_conditions: BajajMedicalConditions;
  };
  members: LookupNormalizedMember[];
}

export interface LookupPendingResolution {
  sameCompany: boolean;
  targetCategoryName?: string;
  targetProductName?: string;
  targetSubProductName?: string;
  targetSumInsured?: string;
  targetMemberSumInsureds?: string[];
  targetRiderFlags?: Record<string, string>;
  targetMemberRiderFlags?: Array<Record<string, string>>;
  targetOccupationLabels?: string[];
}

/* -------------------------------------------------------------------------- */
/* Formatting & Filtering Helpers                                             */
/* -------------------------------------------------------------------------- */

export function formatLookupInr(val?: string | number | null): string {
  if (val === undefined || val === null) return "—";
  const raw = String(val).trim();
  if (!raw || raw === "—" || raw.toUpperCase() === "N/A") return "—";
  const num = toNumericValue(raw);
  if (!Number.isFinite(num) || num <= 0) return "—";
  return `₹${Math.round(num).toLocaleString("en-IN")}`;
}

export function formatLookupDuration(val?: string | number | null): string {
  if (val === undefined || val === null) return "—";
  const raw = String(val).trim();
  if (!raw || raw === "—") return "—";
  const match = /(\d+)/.exec(raw);
  if (!match) return raw;
  const num = Number(match[1]);
  if (!Number.isFinite(num) || num <= 0) return "—";
  return `${num} ${num === 1 ? "Year" : "Years"}`;
}

export function getCompanyShortLabel(item: QuotationItem): string {
  if (item.is_bajaj || item.company_type === "BAJAJ") return "BAJAJ";
  return "GENERALI";
}

export function getCompanyPlanLabel(item: QuotationItem): string {
  const short = getCompanyShortLabel(item);
  const sub =
    item.sub_product_name && item.sub_product_name !== "—"
      ? item.sub_product_name.trim()
      : "";
  const prod =
    item.product_name && item.product_name !== "—"
      ? item.product_name.trim()
      : "";
  const planPart = sub || prod || item.plan_name?.trim() || "";
  return planPart ? `${short} • ${planPart}` : short;
}

export function dedupeQuotations(items: QuotationItem[]): QuotationItem[] {
  const seen = new Set<string>();
  const result: QuotationItem[] = [];
  for (const item of items) {
    const key = (item.uuid || item.unique_code || "").trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}

export function filterLoadedQuotations(
  items: QuotationItem[],
  query: string
): QuotationItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;

  return items.filter((item) => {
    const haystack = [
      item.unique_code,
      item.full_name,
      item.mobile,
      item.company_name,
      getCompanyShortLabel(item),
      item.product_name,
      item.sub_product_name,
      item.plan_name,
      item.bajaj_qno,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

/* -------------------------------------------------------------------------- */
/* API Lookup Helpers                                                         */
/* -------------------------------------------------------------------------- */

export async function fetchQuotationLookupPage(options: {
  page?: number;
  pageSize?: number;
  search?: string;
  userUuid?: string;
}): Promise<QuotationLookupPage> {
  const page = options.page ?? 1;
  const pageSize = options.pageSize ?? QUOTATION_LOOKUP_PAGE_SIZE;
  const search = options.search?.trim() || undefined;
  const userUuid = options.userUuid?.trim() || undefined;

  const res = await apiClient.get<any>(QUOTATION_ENDPOINTS.LIST_QUOTE_CUSTOMER, {
    params: {
      page,
      per_page: pageSize,
      search,
      user_uuid: userUuid,
    },
  });

  if (!res.success) {
    throw new Error(res.message || "Failed to load quotations");
  }

  const payload = res.data;
  const resMeta = (res as any)?.meta || payload?.meta;

  const rawItems: any[] = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.quotations)
        ? payload.quotations
        : Array.isArray(payload?.rows)
          ? payload.rows
          : Array.isArray(payload?.items)
            ? payload.items
            : [];

  const items = dedupeQuotations(rawItems.map(normalizeQuotation));

  const totalFromMeta =
    resMeta?.total_rows ??
    resMeta?.total ??
    payload?.total_rows ??
    payload?.total ??
    payload?.pagination?.total;

  const hasExplicitTotal =
    totalFromMeta !== undefined &&
    totalFromMeta !== null &&
    !Number.isNaN(Number(totalFromMeta));

  const total = hasExplicitTotal ? Number(totalFromMeta) || 0 : items.length;
  const isUnpaginated = rawItems.length > pageSize;

  let hasMore = false;
  if (isUnpaginated) {
    hasMore = false;
  } else if (hasExplicitTotal) {
    hasMore = items.length > 0 && page * pageSize < total;
  } else {
    hasMore = rawItems.length >= pageSize;
  }

  return {
    items,
    page,
    perPage: pageSize,
    total,
    hasExplicitTotal,
    isUnpaginated,
    hasMore,
  };
}

export async function fetchQuotationLookupDetails(
  uuid: string
): Promise<QuotationItem> {
  const cleanId = uuid.trim();
  if (!cleanId) {
    throw new Error("Quotation ID is required.");
  }
  return getQuotationCusomerDetails(cleanId);
}

function findMatchingCodeInList(
  items: QuotationItem[],
  query: string,
  allowSingleServerMatch = false
): QuotationItem | undefined {
  const q = query.trim().toUpperCase();
  if (!q) return undefined;

  const exact = items.find(
    (item) =>
      item.unique_code.trim().toUpperCase() === q ||
      item.uuid.trim().toUpperCase() === q ||
      String(item.bajaj_qno || "")
        .trim()
        .toUpperCase() === q
  );
  if (exact) return exact;

  if (allowSingleServerMatch && items.length === 1) {
    const candidate = items[0];
    const haystack = [
      candidate.unique_code,
      candidate.uuid,
      candidate.bajaj_qno,
      candidate.full_name,
      candidate.mobile,
    ]
      .filter(Boolean)
      .join(" ")
      .toUpperCase();
    if (haystack.includes(q)) {
      return candidate;
    }
  }

  return undefined;
}

export async function resolveAndFetchQuotationByCode(
  codeOrQuery: string,
  loadedItems: QuotationItem[] = [],
  userUuid?: string
): Promise<QuotationItem> {
  const trimmed = codeOrQuery.trim();
  if (!trimmed) {
    throw new Error("Please enter a quotation number or client name.");
  }

  let matched = findMatchingCodeInList(loadedItems, trimmed, false);

  if (!matched) {
    const pageResult = await fetchQuotationLookupPage({
      page: 1,
      pageSize: QUOTATION_LOOKUP_PAGE_SIZE,
      search: trimmed,
      userUuid,
    });
    matched = findMatchingCodeInList(pageResult.items, trimmed, true);
  }

  if (!matched?.uuid) {
    throw new Error(`No quotation found matching "${trimmed}".`);
  }

  return fetchQuotationLookupDetails(matched.uuid);
}

/* -------------------------------------------------------------------------- */
/* Normalization Primitives                                                   */
/* -------------------------------------------------------------------------- */

export function parseLookupDobParts(dobRaw?: string): LookupDobParts {
  const trimmed = String(dobRaw ?? "").trim();
  if (!trimmed || trimmed === "—") {
    return { dmyDash: "", dmySlash: "", iso: "", day: "", month: "", year: "" };
  }

  const cleanDate = trimmed.split("T")[0].trim();

  const dmyMatch = /^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/.exec(cleanDate);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, "0");
    const month = dmyMatch[2].padStart(2, "0");
    const year = dmyMatch[3];
    return {
      dmyDash: `${day}-${month}-${year}`,
      dmySlash: `${day}/${month}/${year}`,
      iso: `${year}-${month}-${day}`,
      day,
      month,
      year,
    };
  }

  const isoMatch = /^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})$/.exec(cleanDate);
  if (isoMatch) {
    const year = isoMatch[1];
    const month = isoMatch[2].padStart(2, "0");
    const day = isoMatch[3].padStart(2, "0");
    return {
      dmyDash: `${day}-${month}-${year}`,
      dmySlash: `${day}/${month}/${year}`,
      iso: `${year}-${month}-${day}`,
      day,
      month,
      year,
    };
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    const day = String(parsed.getDate()).padStart(2, "0");
    const month = String(parsed.getMonth() + 1).padStart(2, "0");
    const year = String(parsed.getFullYear());
    return {
      dmyDash: `${day}-${month}-${year}`,
      dmySlash: `${day}/${month}/${year}`,
      iso: `${year}-${month}-${day}`,
      day,
      month,
      year,
    };
  }

  return { dmyDash: "", dmySlash: "", iso: "", day: "", month: "", year: "" };
}

export function splitFullName(fullName?: string): {
  first_name: string;
  middle_name: string;
  last_name: string;
} {
  const parts = String(fullName ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return { first_name: "", middle_name: "", last_name: "" };
  }
  if (parts.length === 1) {
    return { first_name: parts[0], middle_name: "", last_name: "" };
  }
  if (parts.length === 2) {
    return { first_name: parts[0], middle_name: "", last_name: parts[1] };
  }
  return {
    first_name: parts[0],
    middle_name: parts.slice(1, -1).join(" "),
    last_name: parts[parts.length - 1],
  };
}

export function normalizeMaritalStatusCode(
  val?: unknown
): "M" | "S" | "D" | "W" | "" {
  const upper = String(val ?? "")
    .trim()
    .toUpperCase();
  if (!upper) return "";
  if (upper === "M" || upper.startsWith("MARR")) return "M";
  if (upper === "S" || upper.startsWith("SING") || upper === "UNMARRIED") {
    return "S";
  }
  if (upper === "D" || upper.startsWith("DIV")) return "D";
  if (upper === "W" || upper.startsWith("WID")) return "W";
  return "";
}

export function normalizeGenderCode(
  val?: unknown,
  relation?: string
): "M" | "F" | "" {
  const upper = String(val ?? "")
    .trim()
    .toUpperCase();
  if (upper === "M" || upper === "MALE") return "M";
  if (upper === "F" || upper === "FEMALE") return "F";
  if (relation) {
    const rel = normalizeBajajFullRelation(relation);
    if (
      rel === "SPOUSE" ||
      rel === "DAUGHTER" ||
      rel === "MOTHER" ||
      rel === "SISTER" ||
      rel === "MOTHER_IN_LAW" ||
      rel === "GRAND-DAUGHTER" ||
      rel === "AUNT"
    ) {
      return "F";
    }
    if (
      rel === "SELF" ||
      rel === "SON" ||
      rel === "FATHER" ||
      rel === "BROTHER" ||
      rel === "FATHER_IN_LAW" ||
      rel === "GRAND-SON" ||
      rel === "UNCLE"
    ) {
      return "M";
    }
  }
  return "";
}

export function normalizeRelationForGc(rel?: string): GcRelationCode | "" {
  const upper = String(rel ?? "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z_]/g, "");
  if (!upper) return "";
  if (upper === "PROPOSER") return "PROPOSER";
  if (upper === "SELF") return "SELF";
  if (upper === "SPOU" || upper === "SPOUSE" || upper === "WIFE" || upper === "HUSBAND") {
    return "SPOU";
  }
  if (upper === "SON") return "SON";
  if (upper === "DAUG" || upper === "DAUGHTER") return "DAUG";
  if (upper === "FATH" || upper === "FATHER") return "FATH";
  if (upper === "MOTH" || upper === "MOTHER") return "MOTH";
  return "";
}

export function normalizeRelationForBajaj(rel?: string): string {
  const upper = String(rel ?? "")
    .trim()
    .toUpperCase();
  if (!upper) return "SELF";
  if (upper === "WIFE" || upper === "HUSBAND") return "SPOUSE";
  return normalizeBajajFullRelation(upper);
}

export function normalizePlanType(
  val?: unknown,
  memberCount = 1
): "INDIVIDUAL" | "FAMILY" | "FAMILY_FLOATER" {
  const upper = String(val ?? "")
    .trim()
    .toUpperCase();
  if (upper.includes("INDIV")) return "INDIVIDUAL";
  if (upper.includes("FLOATER")) return "FAMILY_FLOATER";
  if (upper.includes("FAMILY")) return "FAMILY";
  return memberCount > 1 ? "FAMILY_FLOATER" : "INDIVIDUAL";
}

export function normalizePaymentFrequency(
  val?: unknown
): "FULL" | "YEARLY" | "HALF_YEARLY" | "QUARTERLY" | "MONTHLY" {
  const upper = String(val ?? "")
    .trim()
    .toUpperCase()
    .replace(/[-\s]+/g, "_");
  if (upper === "YEARLY" || upper === "ANNUAL") return "YEARLY";
  if (upper === "HALF_YEARLY" || upper === "SEMI_ANNUAL") return "HALF_YEARLY";
  if (upper === "QUARTERLY") return "QUARTERLY";
  if (upper === "MONTHLY") return "MONTHLY";
  return "FULL";
}

export function ageToGcAgeBand(
  ageVal?: string | number,
  isVarishtha = false
): string {
  const raw = String(ageVal ?? "").trim();
  if (!raw || raw === "—") return "";
  if (/^\d{1,3}-\d{1,3}$/.test(raw)) return raw;

  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return "";
  const age = Math.floor(num);

  if (age <= 17) return "0-17";
  if (age <= 25) return "18-25";
  if (age <= 30) return "26-30";
  if (age <= 35) return "31-35";
  if (age <= 40) return "36-40";
  if (age <= 45) return "41-45";
  if (age <= 50) return "46-50";
  if (age <= 55) return "51-55";
  if (age <= 60) {
    if (isVarishtha && age === 60) return "60-65";
    return "56-60";
  }
  if (age <= 65) return isVarishtha ? "60-65" : "61-65";
  if (age <= 70) return "66-70";
  if (age <= 75) return "71-75";
  if (age <= 80) return "76-80";
  if (age <= 85) return "81-85";
  if (age <= 90) return "86-90";
  if (age <= 95) return "91-95";
  return "96-100";
}

function isTruthyFlag(val: unknown): boolean {
  if (val === true || val === 1) return true;
  const upper = String(val ?? "")
    .trim()
    .toUpperCase();
  return upper === "Y" || upper === "YES" || upper === "TRUE" || upper === "1";
}

function extractRiderFlagsFromRaw(rawRiders: any): Record<string, string> {
  if (!rawRiders || typeof rawRiders !== "object" || Array.isArray(rawRiders)) {
    return {};
  }
  const flags: Record<string, string> = {};
  const keys = [
    "addon23",
    "addon24",
    "addon25",
    "addon135",
    "globalCover",
    "ageShield",
    "consumablesPlus",
    "healthLimitless",
    "nRInsure",
    "stepUpBenefit",
    "instaShield",
    "smartTenure",
    "costOfPrescribedExternalMedicalAid1",
    "hypothyroidism",
  ];
  for (const key of keys) {
    if (rawRiders[key] !== undefined && rawRiders[key] !== null) {
      flags[key] = String(rawRiders[key]);
    }
  }
  if (rawRiders.addon135 === "Y" || Number(rawRiders.addon35) > 0) {
    flags.addon25 = "Y";
  }
  return flags;
}

function extractMedicalConditionsFromRaw(rawRiders: any): BajajMedicalConditions {
  if (!rawRiders || typeof rawRiders !== "object") {
    return createDefaultMedicalConditions();
  }
  const asthma = isTruthyFlag(rawRiders.asthma);
  const cholesterol = isTruthyFlag(rawRiders.cholesterol);
  const hypertension = isTruthyFlag(rawRiders.hypertension);
  const diabetes = isTruthyFlag(rawRiders.diabetes);
  const obesity = isTruthyFlag(rawRiders.obesity);
  const hypothyroidism = isTruthyFlag(rawRiders.hypothyroidism);
  const hasAny =
    asthma || cholesterol || hypertension || diabetes || obesity || hypothyroidism;
  return {
    asthma,
    cholesterol,
    hypertension,
    diabetes,
    obesity,
    hypothyroidism,
    noneOfTheAbove: !hasAny,
  };
}

function stripUnit(val: unknown): string {
  const s = String(val ?? "").trim();
  if (!s || s === "—") return "";
  return s.replace(/\s*(cm|kg|lbs|ft)\s*$/i, "").trim();
}

function normalizeDurationValue(val: unknown): string {
  const match = /(\d+)/.exec(String(val ?? ""));
  if (!match) return "1";
  const num = Number(match[1]);
  if (!Number.isFinite(num) || num < 1) return "1";
  return String(Math.min(5, num));
}

function normalizeSumInsuredString(val: unknown): string {
  if (val === undefined || val === null) return "";
  const raw = String(val).trim();
  if (!raw || raw === "—") return "";
  const num = toNumericValue(raw);
  if (!Number.isFinite(num) || num <= 0) return "";
  return String(Math.round(num));
}

/* -------------------------------------------------------------------------- */
/* Canonical Lookup Normalizer                                                */
/* -------------------------------------------------------------------------- */

export function normalizeQuotationLookupDetails(
  quotation: QuotationItem
): NormalizedQuotationLookup {
  const raw = quotation.raw || {};
  const details =
    raw?.Quotation_details ||
    raw?.quotation_details ||
    raw?.quotation ||
    raw;
  const rawMembersList: any[] = Array.isArray(raw?.Quotation_members)
    ? raw.Quotation_members
    : Array.isArray(raw?.quotation_members)
      ? raw.quotation_members
      : Array.isArray(raw?.members)
        ? raw.members
        : Array.isArray(details?.members)
          ? details.members
          : [];
  const firstMemberFallback = rawMembersList[0] || {};
  const bajajJson =
    details?.bajaj_json ||
    raw?.bajaj_json ||
    firstMemberFallback?.bajaj_json ||
    firstMemberFallback?.bajaj_json_members ||
    {};
  const plan9 = bajajJson?.plan_9 || details?.plan_9 || {};

  const normalizedMembers: LookupNormalizedMember[] = (
    rawMembersList.length > 0 ? rawMembersList : quotation.members
  ).map((m: any, idx: number) => {
    const rawName = String(
      m?.full_name || m?.member_name || m?.name || ""
    ).trim();
    const split = splitFullName(rawName);
    const first_name = String(m?.first_name || split.first_name || "").trim();
    const middle_name = String(
      m?.middle_name || split.middle_name || ""
    ).trim();
    const last_name = String(m?.last_name || split.last_name || "").trim();
    const full_name =
      rawName ||
      [first_name, middle_name, last_name].filter(Boolean).join(" ").trim();

    const rawRel = String(m?.relation || m?.relationship || "SELF").trim();
    const gc_relation = normalizeRelationForGc(rawRel);
    const bajaj_relation = normalizeRelationForBajaj(rawRel);
    const gender = normalizeGenderCode(m?.gender, rawRel);

    const dobParts = parseLookupDobParts(m?.dob || m?.date_of_birth || m?.birth_date);
    const ageFromRaw =
      m?.age !== undefined && m?.age !== null && String(m.age).trim() !== "" && String(m.age) !== "—"
        ? String(m.age).trim()
        : m?.member_age
          ? String(m.member_age).trim()
          : "";
    const derivedAge =
      ageFromRaw || (dobParts.dmyDash ? ageFromDob(dobParts.dmyDash) : "");
    const resolvedDobDash =
      dobParts.dmyDash ||
      (derivedAge && /^\d+$/.test(derivedAge)
        ? generateRandomDobFromAge(derivedAge)
        : "");
    const resolvedDobParts = parseLookupDobParts(resolvedDobDash);

    const height = stripUnit(m?.height);
    const weight = stripUnit(m?.weight);
    const bmi =
      m?.bmi_no !== undefined && m?.bmi_no !== null && String(m.bmi_no).trim() !== ""
        ? String(m.bmi_no).trim()
        : m?.bmi
          ? String(m.bmi).trim()
          : computeBmi(height, weight);

    const memberBajaj = m?.bajaj_json_members || m?.bajaj_json || {};
    const memberRidersObj = memberBajaj?.riders || m?.riders;
    const rider_flags = extractRiderFlagsFromRaw(memberRidersObj);
    const medical_conditions = extractMedicalConditionsFromRaw(memberRidersObj);

    const monthlyIncomeRaw =
      m?.monthly_income ?? memberBajaj?.monthly_income ?? "";
    const grossIncomeRaw = m?.gross_income ?? memberBajaj?.gross_income ?? "";
    const monthly_income =
      monthlyIncomeRaw && Number(monthlyIncomeRaw) > 0
        ? String(Math.round(Number(monthlyIncomeRaw)))
        : grossIncomeRaw && Number(grossIncomeRaw) > 0
          ? String(Math.round(Number(grossIncomeRaw) / 12))
          : "";

    const rawMobile = String(m?.mobile || m?.contact_no || "").replace(/\D/g, "");
    const rawAltMobile = String(m?.alternate_mobile || "").replace(/\D/g, "");
    const email =
      m?.email && m.email !== "—" ? String(m.email).trim() : "";

    return {
      id: idx + 1,
      first_name,
      middle_name,
      last_name,
      full_name,
      relation: rawRel.toUpperCase(),
      gc_relation,
      bajaj_relation,
      gender,
      dob: resolvedDobParts.dmyDash,
      day: resolvedDobParts.day,
      month: resolvedDobParts.month,
      year: resolvedDobParts.year,
      age: derivedAge,
      gc_age_band: ageToGcAgeBand(derivedAge),
      marital_status: normalizeMaritalStatusCode(m?.marital_status),
      height,
      weight,
      bmi,
      sum_insured: normalizeSumInsuredString(
        m?.sum_insured ?? m?.total_sum ?? quotation.sum_insured
      ),
      is_head: Boolean(m?.is_head ?? idx === 0),
      is_proposer: isTruthyFlag(m?.is_proposer),
      is_smoking: isTruthyFlag(m?.is_smoking ?? m?.is_smoke ?? m?.smoking),
      is_tobacco: isTruthyFlag(m?.is_tobacco ?? m?.tobacco),
      mobile: rawMobile.length === 10 ? rawMobile : rawMobile.slice(-10),
      alternate_mobile:
        rawAltMobile && rawAltMobile !== "0" ? rawAltMobile.slice(-10) : "",
      email,
      occupation: String(
        m?.occupation || memberBajaj?.occupation || ""
      ).trim(),
      occupation_code: String(
        m?.occupation_code || memberBajaj?.occupation_code || ""
      ).trim(),
      monthly_income,
      rider_flags,
      medical_conditions,
    };
  });

  const headMember =
    normalizedMembers.find((m) => m.is_proposer) ||
    normalizedMembers.find((m) => m.is_head) ||
    normalizedMembers[0];

  const proposerNameSplit = splitFullName(
    quotation.full_name !== "Unnamed Customer" ? quotation.full_name : ""
  );
  const proposerFirst = String(
    details?.first_name || headMember?.first_name || proposerNameSplit.first_name || ""
  ).trim();
  const proposerMiddle = String(
    details?.middle_name ||
      headMember?.middle_name ||
      proposerNameSplit.middle_name ||
      ""
  ).trim();
  const proposerLast = String(
    details?.last_name || headMember?.last_name || proposerNameSplit.last_name || ""
  ).trim();
  const proposerFull =
    [proposerFirst, proposerMiddle, proposerLast].filter(Boolean).join(" ").trim() ||
    (quotation.full_name !== "Unnamed Customer" ? quotation.full_name : "");

  const proposerDob = parseLookupDobParts(
    details?.dob || details?.date_of_birth || headMember?.dob
  );
  const proposerMobile = String(
    details?.mobile || quotation.mobile || headMember?.mobile || ""
  )
    .replace(/\D/g, "")
    .slice(-10);
  const proposerAltMobile = String(
    details?.alternate_mobile ||
      quotation.alternate_mobile ||
      headMember?.alternate_mobile ||
      ""
  )
    .replace(/\D/g, "")
    .slice(-10);
  const proposerEmail = String(
    (details?.email && details.email !== "—" ? details.email : "") ||
      (quotation.email && quotation.email !== "—" ? quotation.email : "") ||
      headMember?.email ||
      ""
  ).trim();

  const duration = normalizeDurationValue(
    details?.pre_installment ??
      details?.term_year ??
      details?.duration ??
      quotation.duration
  );

  const policyRidersRaw =
    bajajJson?.riders ||
    details?.riders ||
    raw?.bajaj_json?.riders ||
    raw?.riders;
  const rider_flags = extractRiderFlagsFromRaw(policyRidersRaw);
  const rider_amounts: Record<string, string> = {};
  if (policyRidersRaw && typeof policyRidersRaw === "object") {
    if (policyRidersRaw.addon35) {
      rider_amounts.addon35 = String(policyRidersRaw.addon35);
      rider_amounts.addon25 = String(policyRidersRaw.addon35);
    }
    if (policyRidersRaw.costOfPrescribedExternalMedicalAid) {
      rider_amounts.costOfPrescribedExternalMedicalAid = String(
        policyRidersRaw.costOfPrescribedExternalMedicalAid
      );
    }
  }

  const businessTypeRaw = String(
    details?.business_type || quotation.business_type || "NEW"
  )
    .trim()
    .toUpperCase();
  const business_type: "NEW" | "PORT" = businessTypeRaw.includes("PORT")
    ? "PORT"
    : "NEW";

  const selfCoveredRaw =
    details?.isselfcover ??
    details?.selfcoveredflag ??
    bajajJson?.isselfcover ??
    bajajJson?.selfcoveredflag;
  const hasProposerOnly = normalizedMembers.some(
    (m) => m.relation === "PROPOSER"
  );
  const is_self_covered =
    selfCoveredRaw !== undefined && selfCoveredRaw !== null
      ? isTruthyFlag(selfCoveredRaw)
      : !hasProposerOnly && !isTruthyFlag(details?.is_proposer);

  const rawHeightUnit = String(details?.height_unit || "").toLowerCase();
  const height_unit: "cm" | "ft" =
    rawHeightUnit.includes("ft") ||
    rawHeightUnit.includes("feet") ||
    rawMembersList.some((m) => m?.height_feet || m?.height_inch)
      ? "ft"
      : "cm";
  const rawWeightUnit = String(details?.weight_unit || "").toLowerCase();
  const weight_unit: "kg" | "lbs" = rawWeightUnit.includes("lb") ? "lbs" : "kg";

  const plan_type = normalizePlanType(
    details?.family_type || details?.type || quotation.policy_type,
    normalizedMembers.length
  );

  const topSumInsured = normalizeSumInsuredString(
    details?.sum_insured ??
      details?.total_sum ??
      quotation.sum_insured ??
      headMember?.sum_insured
  );

  return {
    uuid: quotation.uuid,
    unique_code: quotation.unique_code,
    proposer: {
      first_name: proposerFirst,
      middle_name: proposerMiddle,
      last_name: proposerLast,
      full_name: proposerFull,
      gender:
        normalizeGenderCode(details?.gender || quotation.gender) ||
        headMember?.gender ||
        "",
      dob: proposerDob.dmyDash,
      day: proposerDob.day,
      month: proposerDob.month,
      year: proposerDob.year,
      mobile: proposerMobile,
      alternate_mobile: proposerAltMobile,
      email: proposerEmail,
      pincode: String(
        details?.pin_code || details?.pincode || quotation.pincode || ""
      ).replace(/\D/g, "").slice(0, 6),
      city: String(details?.city || quotation.city || "").trim(),
      state: String(details?.state || quotation.state || "").trim(),
      zone: String(details?.zone || "").trim(),
      marital_status:
        normalizeMaritalStatusCode(
          details?.marital_status || quotation.marital_status
        ) ||
        headMember?.marital_status ||
        "",
      risk_manager_uuid: String(
        details?.rm_uuid || details?.risk_manager_uuid || details?.user_uuid || ""
      ).trim(),
      risk_manager_name: String(
        details?.rm_name || details?.created_by_name || quotation.created_by || ""
      ).trim(),
    },
    plan: {
      company_type: quotation.company_type,
      company_uuid: String(
        details?.insurance_company_uuid || details?.company_uuid || ""
      ).trim(),
      company_name: quotation.company_name,
      category_uuid: String(
        details?.product_category_uuid || details?.category_uuid || ""
      ).trim(),
      category_name: String(
        details?.product_category_name || quotation.product_category_name || ""
      ).trim(),
      product_uuid: String(details?.product_uuid || details?.product || "").trim(),
      product_name: String(quotation.product_name || "").trim(),
      product_code: String(details?.product_code || "").trim(),
      sub_product_uuid: String(details?.sub_product_uuid || "").trim(),
      sub_product_name: String(
        quotation.sub_product_name !== "—" ? quotation.sub_product_name : ""
      ).trim(),
      plan_type,
      business_type,
      pre_installment: duration,
      duration,
      payment_frequency: normalizePaymentFrequency(
        details?.installment || details?.payment_frequency || quotation.payment_frequency
      ),
      sum_insured: topSumInsured,
      is_self_covered,
      is_copay: isTruthyFlag(details?.is_copay),
      medical_loading: isTruthyFlag(details?.medical_loading),
      height_unit,
      weight_unit,
      voluntary_co_pay: String(
        plan9?.voluntary_co_pay ?? bajajJson?.voluntary_co_pay ?? details?.voluntary_co_pay ?? ""
      ).trim(),
      deductible: String(
        plan9?.voluntary_aggregate_deductible ??
          bajajJson?.voluntary_aggregate_deductible ??
          details?.voluntary_aggregate_deductible ??
          details?.deductible ??
          "0"
      ).trim(),
      super_cumulative_bonus: String(
        plan9?.super_cumulative_bonus_options ??
          bajajJson?.super_cumulative_bonus_options ??
          details?.super_cumulative_bonus_options ??
          "Not Applicable"
      ).trim(),
      cumulative_bonus_options: String(
        plan9?.cumulative_bonus_options ??
          bajajJson?.cumulative_bonus_options ??
          details?.cumulative_bonus_options ??
          "Not Applicable"
      ).trim(),
      ped_waiting_period: String(
        bajajJson?.ped_waiting_period ?? details?.ped_waiting_period ?? "36"
      ).trim(),
      pre_hospitalization: String(
        bajajJson?.pre_hospitalization_expense ??
          bajajJson?.pre_hospitalization ??
          details?.pre_hospitalization ??
          "60"
      ).trim(),
      post_hospitalization: String(
        bajajJson?.post_hospitalization_expense ??
          bajajJson?.post_hospitalization ??
          details?.post_hospitalization ??
          "90"
      ).trim(),
      specific_disease_waiting: String(
        bajajJson?.specific_disease_waiting_period ??
          bajajJson?.specific_disease_waiting ??
          details?.specific_disease_waiting ??
          (business_type === "PORT" ? "24" : "12")
      ).trim(),
      procedure_wise_sub_limit: isTruthyFlag(
        plan9?.procedure_wise_sub_limit ?? bajajJson?.procedure_wise_sub_limit
      )
        ? "Yes"
        : "No",
      double_sum_insured_benefit: isTruthyFlag(
        plan9?.double_sum_insured_benefit ?? bajajJson?.double_sum_insured_benefit
      )
        ? "Yes"
        : "No",
      consumable: isTruthyFlag(plan9?.consumable ?? bajajJson?.consumable)
        ? "Yes"
        : "No",
      room_rent: String(bajajJson?.roomRent ?? details?.roomRent ?? "Actual").trim(),
      rider_flags,
      rider_amounts,
      medical_conditions: extractMedicalConditionsFromRaw(policyRidersRaw),
    },
    members: normalizedMembers,
  };
}

/* -------------------------------------------------------------------------- */
/* Option Match Helpers                                                       */
/* -------------------------------------------------------------------------- */

export function matchOptionUuidByName(
  options: Array<{ uuid?: string; value?: string; label?: string; name?: string }>,
  targetName?: string,
  targetUuid?: string
): string {
  if (targetUuid) {
    const byUuid = options.find((o) => (o.uuid || o.value) === targetUuid);
    if (byUuid) return String(byUuid.uuid || byUuid.value || "");
  }
  const cleanName = String(targetName ?? "")
    .trim()
    .toUpperCase();
  if (!cleanName) return "";

  const exact = options.find(
    (o) =>
      String(o.label || o.name || "")
        .trim()
        .toUpperCase() === cleanName
  );
  if (exact) return String(exact.uuid || exact.value || "");

  const partial = options.find((o) => {
    const optName = String(o.label || o.name || "")
      .trim()
      .toUpperCase();
    return optName.includes(cleanName) || cleanName.includes(optName);
  });
  return partial ? String(partial.uuid || partial.value || "") : "";
}

export function matchSumInsuredOption(
  sumInsuredOptions: QuotationSumInsuredOption[] | Array<{ label: string; value: string }>,
  targetSi?: string
): string {
  const numTarget = toNumericValue(targetSi);
  if (!numTarget) return "";
  const exact = sumInsuredOptions.find(
    (o) => toNumericValue(o.value || o.label) === numTarget
  );
  return exact ? exact.value : String(Math.round(numTarget));
}

/* -------------------------------------------------------------------------- */
/* Pure Form Mappers: Full Quotation                                          */
/* -------------------------------------------------------------------------- */

export type MapToBajajFullOptions = {
  targetCompany: "BAJAJ";
  current: BajajFullFormValues;
  categories?: QuotationCategoryOption[];
  products?: QuotationProductOption[];
  subProducts?: QuotationSubProductOption[];
  sumInsuredOptions?: QuotationSumInsuredOption[];
  riders?: BajajRiderOption[];
  occupations?: BajajOccupationOption[];
};

export type MapToGcFullOptions = {
  targetCompany: "GENERALI_CENTRAL";
  current: GcFullFormValues;
  categories?: QuotationCategoryOption[];
  products?: QuotationProductOption[];
  subProducts?: QuotationSubProductOption[];
  sumInsuredOptions?: QuotationSumInsuredOption[];
};

export function mapLookupToFullForm(
  quotation: QuotationItem
): NormalizedQuotationLookup;
export function mapLookupToFullForm(
  quotation: QuotationItem,
  options: MapToBajajFullOptions
): { values: BajajFullFormValues; pending: LookupPendingResolution };
export function mapLookupToFullForm(
  quotation: QuotationItem,
  options: MapToGcFullOptions
): { values: GcFullFormValues; pending: LookupPendingResolution };
export function mapLookupToFullForm(
  quotation: QuotationItem,
  options?: MapToBajajFullOptions | MapToGcFullOptions
):
  | NormalizedQuotationLookup
  | { values: BajajFullFormValues; pending: LookupPendingResolution }
  | { values: GcFullFormValues; pending: LookupPendingResolution } {
  const norm = normalizeQuotationLookupDetails(quotation);

  if (!options) {
    return norm;
  }

  if (options.targetCompany === "BAJAJ") {
    const {
      current,
      categories = [],
      products = [],
      subProducts = [],
      sumInsuredOptions = [],
      riders = [],
      occupations = [],
    } = options;

    const sameCompany = norm.plan.company_type === "BAJAJ";
    const familyType =
      norm.plan.plan_type === "INDIVIDUAL" ? "INDIVIDUAL" : "FAMILY";
    const businessType: BajajFullBusinessType =
      norm.plan.business_type === "PORT" ? "PORT" : "NEW";
    const durationNum = toNumericValue(norm.plan.duration) || 1;
    const defaultDates = computeDefaultPolicyDates(durationNum);

    const matchedCategoryUuid =
      matchOptionUuidByName(
        categories.map((c) => ({ uuid: c.uuid, label: c.product_category_name })),
        norm.plan.category_name || "HEALTH",
        sameCompany ? norm.plan.category_uuid : undefined
      ) || current.category_uuid;

    const matchedProductUuid = sameCompany
      ? matchOptionUuidByName(
          products.map((p) => ({ uuid: p.uuid, label: p.product_name })),
          norm.plan.product_name,
          norm.plan.product_uuid
        ) || (norm.plan.product_uuid || "")
      : "";

    const matchedSubProductUuid = sameCompany
      ? matchOptionUuidByName(
          subProducts.map((s) => ({ uuid: s.uuid, label: s.sub_product_name })),
          norm.plan.sub_product_name,
          norm.plan.sub_product_uuid
        ) || (norm.plan.sub_product_uuid || "")
      : "";

    const matchedSubObj = subProducts.find(
      (s) => s.uuid === matchedSubProductUuid
    );
    const isPlan1 = matchedSubObj
      ? detectIsPlan1(matchedSubObj.sub_product_name, matchedSubObj.raw)
      : detectIsPlan1(norm.plan.sub_product_name);

    const matchedProductObj = products.find((p) => p.uuid === matchedProductUuid);
    const productCode = String(
      matchedProductObj?.raw?.product_code ||
        matchedProductObj?.raw?.code ||
        (sameCompany ? norm.plan.product_code : "") ||
        (familyType === "FAMILY"
          ? BAJAJ_PRODUCT_CODES.FAMILY
          : BAJAJ_PRODUCT_CODES.INDIVIDUAL)
    );

    const resolvedTopSi =
      sumInsuredOptions.length > 0
        ? matchSumInsuredOption(sumInsuredOptions, norm.plan.sum_insured)
        : norm.plan.sum_insured;

    const activeSelectedRiders = riders
      .filter((r) => norm.plan.rider_flags[r.flagKey] === "Y")
      .map((r) => r.uuid);

    const syncedPolicyFlags =
      riders.length > 0
        ? syncBajajFullAddonFlags(
            activeSelectedRiders,
            riders,
            norm.plan.rider_flags
          )
        : { ...current.rider_flags, ...norm.plan.rider_flags };

    const members: BajajFullMemberForm[] =
      norm.members.length > 0
        ? norm.members.map((m, idx) => {
            const occMatched =
              m.occupation_code ||
              matchOptionUuidByName(
                occupations.map((o) => ({ uuid: o.value, label: o.label })),
                m.occupation
              );

            const mSelectedRiders = riders
              .filter((r) => m.rider_flags[r.flagKey] === "Y")
              .map((r) => r.uuid);

            const mFlags =
              riders.length > 0
                ? syncBajajFullAddonFlags(
                    mSelectedRiders,
                    riders,
                    m.rider_flags
                  )
                : { ...current.rider_flags, ...m.rider_flags };

            const memberSi =
              familyType === "FAMILY"
                ? resolvedTopSi
                : sumInsuredOptions.length > 0
                  ? matchSumInsuredOption(sumInsuredOptions, m.sum_insured)
                  : m.sum_insured || resolvedTopSi;

            return createDefaultMember(idx, memberSi, {
              id: idx + 1,
              first_name: m.first_name || norm.proposer.first_name,
              middle_name: m.middle_name,
              last_name: m.last_name || norm.proposer.last_name,
              dob: m.dob || norm.proposer.dob,
              age: m.age,
              gender: m.gender || inferBajajFullGender(m.bajaj_relation),
              marital_status: (m.marital_status ||
                norm.proposer.marital_status ||
                (m.bajaj_relation === "SPOUSE" ? "M" : "")) as BajajFullMaritalStatus,
              relation: m.bajaj_relation || (idx === 0 ? "SELF" : "SPOUSE"),
              occupation_code: occMatched,
              occupation: m.occupation,
              monthly_income: m.monthly_income,
              height: m.height,
              weight: m.weight,
              bmi: m.bmi,
              is_head: m.is_head,
              is_proposer: m.is_proposer,
              mobile: m.mobile || (m.is_head || m.is_proposer ? norm.proposer.mobile : ""),
              alternate_mobile:
                m.alternate_mobile ||
                (m.is_head || m.is_proposer ? norm.proposer.alternate_mobile : ""),
              email: m.email || (m.is_head || m.is_proposer ? norm.proposer.email : ""),
              is_smoking: m.is_smoking,
              is_tobacco: m.is_tobacco,
              sum_insured: memberSi,
              selected_riders:
                mSelectedRiders.length > 0 ? mSelectedRiders : activeSelectedRiders,
              rider_flags: mFlags,
              medical_conditions: m.medical_conditions,
            });
          })
        : current.members;

    const values: BajajFullFormValues = {
      ...current,
      category_uuid: matchedCategoryUuid,
      business_type: businessType,
      family_type: familyType,
      product_uuid: matchedProductUuid,
      product_code: productCode,
      sub_product_uuid: matchedSubProductUuid,
      plan: isPlan1 ? "Plan 1" : "Plan 9",
      sub_plan: isPlan1 ? "MHCP Plan 1" : "MHCP Plan 9",
      pin_code: norm.proposer.pincode || current.pin_code,
      city: norm.proposer.city || current.city,
      state: norm.proposer.state || current.state,
      zone: getZoneCodeValue(norm.proposer.zone) || norm.proposer.zone || current.zone,
      duration: String(durationNum),
      policy_period: String(durationNum * 1200),
      policy_start_date: defaultDates.policy_start_date,
      policy_end_date: defaultDates.policy_end_date,
      payment_frequency: norm.plan.payment_frequency as BajajFullPaymentFrequency,
      sum_insured: resolvedTopSi,
      selfcoveredflag: norm.plan.is_self_covered,
      ped_waiting_period: norm.plan.ped_waiting_period || current.ped_waiting_period,
      pre_hospitalization:
        norm.plan.pre_hospitalization || current.pre_hospitalization,
      post_hospitalization:
        norm.plan.post_hospitalization || current.post_hospitalization,
      specific_disease_waiting:
        norm.plan.specific_disease_waiting || current.specific_disease_waiting,
      voluntary_co_pay: norm.plan.voluntary_co_pay,
      voluntary_aggregate_deductible: norm.plan.deductible || "0",
      consumable: norm.plan.consumable || "No",
      super_cumulative_bonus:
        norm.plan.super_cumulative_bonus || "Not Applicable",
      cumulative_bonus_options:
        norm.plan.cumulative_bonus_options || "Not Applicable",
      procedure_wise_sub_limit: norm.plan.procedure_wise_sub_limit || "No",
      double_sum_insured_benefit: norm.plan.double_sum_insured_benefit || "No",
      roomRent: norm.plan.room_rent || "Actual",
      selected_riders: activeSelectedRiders,
      rider_flags: syncedPolicyFlags,
      rider_amounts: {
        ...current.rider_amounts,
        ...norm.plan.rider_amounts,
      },
      medical_conditions: norm.plan.medical_conditions,
      members,
    };

    return {
      values,
      pending: {
        sameCompany,
        targetCategoryName: norm.plan.category_name || "HEALTH",
        targetProductName: norm.plan.product_name,
        targetSubProductName: norm.plan.sub_product_name,
        targetSumInsured: norm.plan.sum_insured,
        targetMemberSumInsureds: norm.members.map((m) => m.sum_insured),
        targetRiderFlags: norm.plan.rider_flags,
        targetMemberRiderFlags: norm.members.map((m) => m.rider_flags),
        targetOccupationLabels: norm.members.map((m) => m.occupation),
      },
    };
  }

  // GENERALI_CENTRAL Full Quotation
  const {
    current,
    categories = [],
    products = [],
    subProducts = [],
    sumInsuredOptions = [],
  } = options;

  const sameCompany = norm.plan.company_type === "GENERALI_CENTRAL";
  const familyType: GcFullFamilyType =
    norm.plan.plan_type === "INDIVIDUAL" ? "Individual" : "Floater";

  const matchedCategoryUuid =
    matchOptionUuidByName(
      categories.map((c) => ({ uuid: c.uuid, label: c.product_category_name })),
      norm.plan.category_name || "HEALTH",
      sameCompany ? norm.plan.category_uuid : undefined
    ) || current.category_uuid;

  const matchedProductUuid = sameCompany
    ? matchOptionUuidByName(
        products.map((p) => ({ uuid: p.uuid, label: p.product_name })),
        norm.plan.product_name,
        norm.plan.product_uuid
      ) || (norm.plan.product_uuid || "")
    : "";

  const matchedSubProductUuid = sameCompany
    ? matchOptionUuidByName(
        subProducts.map((s) => ({ uuid: s.uuid, label: s.sub_product_name })),
        norm.plan.sub_product_name,
        norm.plan.sub_product_uuid
      ) || (norm.plan.sub_product_uuid || "")
    : "";

  const resolvedFamilySi =
    sumInsuredOptions.length > 0
      ? matchSumInsuredOption(sumInsuredOptions, norm.plan.sum_insured)
      : norm.plan.sum_insured;

  const gcDurationRaw = Number(norm.plan.duration) || 1;
  const gcDuration: "1" | "2" | "3" =
    gcDurationRaw >= 3 ? "3" : gcDurationRaw === 2 ? "2" : "1";

  const gcZone: "Zone1" | "Zone2" = norm.proposer.zone
    .toUpperCase()
    .includes("2")
    ? "Zone2"
    : "Zone1";

  const members: GcFullMemberForm[] =
    norm.members.length > 0
      ? norm.members.map((m, idx) => {
          const rel: GcRelationCode =
            m.gc_relation || (idx === 0 ? "SELF" : "SPOU");
          const memberSi =
            familyType === "Floater"
              ? resolvedFamilySi
              : sumInsuredOptions.length > 0
                ? matchSumInsuredOption(sumInsuredOptions, m.sum_insured)
                : m.sum_insured || resolvedFamilySi;

          return createEmptyGcFullMember(idx, memberSi, {
            id: idx + 1,
            first_name: m.first_name || norm.proposer.first_name,
            middle_name: m.middle_name,
            last_name: m.last_name || norm.proposer.last_name,
            gender: (m.gender || (rel === "SPOU" ? "F" : "M")) as "M" | "F",
            birth_date: m.dob || norm.proposer.dob,
            relation: rel,
            sum_insured: memberSi,
            marital_status: (m.marital_status ||
              norm.proposer.marital_status ||
              (rel === "SPOU" ? "M" : "")) as GcMaritalStatus,
            mobile: m.mobile || (m.is_head || m.is_proposer ? norm.proposer.mobile : ""),
            alternate_mobile:
              m.alternate_mobile ||
              (m.is_head || m.is_proposer ? norm.proposer.alternate_mobile : ""),
            email: m.email || (m.is_head || m.is_proposer ? norm.proposer.email : ""),
            height: m.height,
            weight: m.weight,
            is_head: m.is_head,
            is_proposer: m.is_proposer,
            is_smoke: m.is_smoking,
            is_tobacco: m.is_tobacco,
          });
        })
      : current.members;

  const values: GcFullFormValues = {
    ...current,
    family_type: familyType,
    category_uuid: matchedCategoryUuid,
    product_uuid: matchedProductUuid,
    sub_product_uuid: matchedSubProductUuid,
    pincode: norm.proposer.pincode || current.pincode,
    duration: gcDuration,
    family_sum_insured: resolvedFamilySi,
    isSelfCovered: norm.plan.is_self_covered,
    is_copay: norm.plan.is_copay,
    medical_loading: norm.plan.medical_loading,
    payment_frequency: norm.plan.payment_frequency,
    zone: gcZone,
    members,
  };

  return {
    values,
    pending: {
      sameCompany,
      targetCategoryName: norm.plan.category_name || "HEALTH",
      targetProductName: norm.plan.product_name,
      targetSubProductName: norm.plan.sub_product_name,
      targetSumInsured: norm.plan.sum_insured,
      targetMemberSumInsureds: norm.members.map((m) => m.sum_insured),
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Pure Form Mappers: Quick Quotation                                         */
/* -------------------------------------------------------------------------- */

export type MapToBajajQuickOptions = {
  targetCompany: "BAJAJ";
  current: BajajQuickFormValues;
  categories?: QuotationCategoryOption[];
  products?: QuotationProductOption[];
  subProducts?: QuotationSubProductOption[];
  sumInsuredOptions?: QuotationSumInsuredOption[];
  riders?: BajajRiderOption[];
};

export type MapToGcQuickOptions = {
  targetCompany: "GENERALI_CENTRAL";
  current: GCQuickFormValues;
  categories?: QuotationCategoryOption[];
  products?: QuotationProductOption[];
  subProducts?: QuotationSubProductOption[];
  sumInsuredOptions?: QuotationSumInsuredOption[];
};

export function mapLookupToQuickForm(
  quotation: QuotationItem
): NormalizedQuotationLookup;
export function mapLookupToQuickForm(
  quotation: QuotationItem,
  options: MapToBajajQuickOptions
): { values: BajajQuickFormValues; pending: LookupPendingResolution };
export function mapLookupToQuickForm(
  quotation: QuotationItem,
  options: MapToGcQuickOptions
): { values: GCQuickFormValues; pending: LookupPendingResolution };
export function mapLookupToQuickForm(
  quotation: QuotationItem,
  options?: MapToBajajQuickOptions | MapToGcQuickOptions
):
  | NormalizedQuotationLookup
  | { values: BajajQuickFormValues; pending: LookupPendingResolution }
  | { values: GCQuickFormValues; pending: LookupPendingResolution } {
  const norm = normalizeQuotationLookupDetails(quotation);

  if (!options) {
    return norm;
  }

  if (options.targetCompany === "BAJAJ") {
    const {
      current,
      categories = [],
      products = [],
      subProducts = [],
      sumInsuredOptions = [],
      riders = [],
    } = options;

    const sameCompany = norm.plan.company_type === "BAJAJ";
    const familyType =
      norm.plan.plan_type === "INDIVIDUAL" ? "INDIVIDUAL" : "FAMILY";
    const durationNum = toNumericValue(norm.plan.duration) || 1;
    const bajajDuration = String(
      Math.min(5, Math.max(1, durationNum))
    ) as BajajQuickFormValues["duration"];
    const defaultDates = computeDefaultPolicyDates(durationNum);

    const matchedCategoryUuid =
      matchOptionUuidByName(
        categories.map((c) => ({ uuid: c.uuid, label: c.product_category_name })),
        norm.plan.category_name || "HEALTH",
        sameCompany ? norm.plan.category_uuid : undefined
      ) || current.category_uuid;

    const matchedProductUuid = sameCompany
      ? matchOptionUuidByName(
          products.map((p) => ({ uuid: p.uuid, label: p.product_name })),
          norm.plan.product_name,
          norm.plan.product_uuid
        ) || (norm.plan.product_uuid || "")
      : "";

    const matchedSubProductUuid = sameCompany
      ? matchOptionUuidByName(
          subProducts.map((s) => ({ uuid: s.uuid, label: s.sub_product_name })),
          norm.plan.sub_product_name,
          norm.plan.sub_product_uuid
        ) || (norm.plan.sub_product_uuid || "")
      : "";

    const resolvedTopSi =
      sumInsuredOptions.length > 0
        ? matchSumInsuredOption(sumInsuredOptions, norm.plan.sum_insured)
        : norm.plan.sum_insured;

    const activeSelectedRiders = riders
      .filter((r) => norm.plan.rider_flags[r.flagKey] === "Y")
      .map((r) => r.uuid);

    const syncedRiders =
      riders.length > 0
        ? syncBajajAddonFlags(
            activeSelectedRiders,
            riders,
            norm.plan.rider_flags
          )
        : {
            rider_flags: { ...current.rider_flags, ...norm.plan.rider_flags },
            addon23: norm.plan.rider_flags.addon23 || current.addon23 || "N",
            addon24: norm.plan.rider_flags.addon24 || current.addon24 || "Y",
            addon25: norm.plan.rider_flags.addon25 || current.addon25 || "N",
          };

    const filteredMembers = norm.members.filter(
      (m) => m.relation !== "PROPOSER"
    );
    const sourceMembers =
      filteredMembers.length > 0 ? filteredMembers : norm.members;

    const hasNames = sourceMembers.some((m) => Boolean(m.full_name));

    const members: BajajQuickMemberForm[] =
      sourceMembers.length > 0
        ? sourceMembers.map((m, idx) => {
            const memberSi =
              familyType === "FAMILY"
                ? resolvedTopSi
                : sumInsuredOptions.length > 0
                  ? matchSumInsuredOption(sumInsuredOptions, m.sum_insured)
                  : m.sum_insured || resolvedTopSi;

            return {
              ...createEmptyBajajMember(idx, memberSi),
              id: `bajaj_lookup_${idx + 1}`,
              name: m.full_name || "",
              member_name: m.full_name || "",
              age: m.age || (m.dob ? ageFromDob(m.dob) : ""),
              dob: m.dob,
              dob_day: m.day,
              dob_month: m.month,
              dob_year: m.year,
              gender: (m.gender || "M") as "M" | "F",
              relation: normalizeBajajRelation(
                m.bajaj_relation || (idx === 0 ? "SELF" : "SPOUSE")
              ),
              sum_insured: memberSi,
              is_head: m.is_head,
              height: m.height,
              weight: m.weight,
              bmi: m.bmi,
              instaShield:
                m.rider_flags.instaShield === "Y" ||
                norm.plan.rider_flags.instaShield === "Y"
                  ? "Y"
                  : "N",
              medical_conditions: m.medical_conditions,
            };
          })
        : current.members;

    const values: BajajQuickFormValues = {
      ...current,
      category_uuid: matchedCategoryUuid,
      business_type:
        norm.plan.business_type === "PORT" ? "PORTABILITY" : "NEW BUSINESS",
      family_type: familyType,
      product_uuid: matchedProductUuid,
      sub_product_uuid: matchedSubProductUuid,
      pincode: norm.proposer.pincode || current.pincode,
      city: norm.proposer.city || current.city,
      state: norm.proposer.state || current.state,
      zone: getZoneCodeValue(norm.proposer.zone) || norm.proposer.zone || current.zone,
      duration: bajajDuration,
      policy_period: String(durationNum * 1200),
      selfcoveredflag: norm.plan.is_self_covered ? "Y" : "N",
      sum_insured: resolvedTopSi,
      payment_frequency: norm.plan.payment_frequency as BajajPaymentFrequency,
      policy_start_date: defaultDates.policy_start_date,
      policy_end_date: defaultDates.policy_end_date,
      ped_waiting_period:
        norm.plan.ped_waiting_period || current.ped_waiting_period,
      pre_hospitalization_expense:
        norm.plan.pre_hospitalization || current.pre_hospitalization_expense,
      post_hospitalization_expense:
        norm.plan.post_hospitalization || current.post_hospitalization_expense,
      specific_disease_waiting_period:
        norm.plan.specific_disease_waiting ||
        current.specific_disease_waiting_period,
      voluntary_co_pay: norm.plan.voluntary_co_pay,
      deductible: norm.plan.deductible || "0",
      super_cumulative_bonus:
        norm.plan.super_cumulative_bonus || "Not Applicable",
      cumulative_bonus_options:
        norm.plan.cumulative_bonus_options || "Not Applicable",
      procedure_wise_sub_limit: norm.plan.procedure_wise_sub_limit || "No",
      double_sum_insured_benefit: norm.plan.double_sum_insured_benefit || "No",
      consumable: norm.plan.consumable || "No",
      roomRent: norm.plan.room_rent || "Actual",
      include_names: hasNames,
      selected_riders: activeSelectedRiders,
      rider_flags: syncedRiders.rider_flags,
      addon23: syncedRiders.addon23,
      addon24: syncedRiders.addon24,
      addon25: syncedRiders.addon25,
      rider_amounts: {
        ...current.rider_amounts,
        ...norm.plan.rider_amounts,
      },
      members,
    };

    return {
      values,
      pending: {
        sameCompany,
        targetCategoryName: norm.plan.category_name || "HEALTH",
        targetProductName: norm.plan.product_name,
        targetSubProductName: norm.plan.sub_product_name,
        targetSumInsured: norm.plan.sum_insured,
        targetMemberSumInsureds: sourceMembers.map((m) => m.sum_insured),
        targetRiderFlags: norm.plan.rider_flags,
      },
    };
  }

  // GENERALI_CENTRAL Quick Quotation
  const {
    current,
    categories = [],
    products = [],
    subProducts = [],
    sumInsuredOptions = [],
  } = options;

  const sameCompany = norm.plan.company_type === "GENERALI_CENTRAL";
  const familyType =
    norm.plan.plan_type === "INDIVIDUAL" ? "INDIVIDUAL" : "FLOATER";

  const matchedCategoryUuid =
    matchOptionUuidByName(
      categories.map((c) => ({ uuid: c.uuid, label: c.product_category_name })),
      norm.plan.category_name || "HEALTH",
      sameCompany ? norm.plan.category_uuid : undefined
    ) || current.main_product;

  const matchedProductUuid = sameCompany
    ? matchOptionUuidByName(
        products.map((p) => ({ uuid: p.uuid, label: p.product_name })),
        norm.plan.product_name,
        norm.plan.product_uuid
      ) || (norm.plan.product_uuid || "")
    : "";

  const matchedSubProductUuid = sameCompany
    ? matchOptionUuidByName(
        subProducts.map((s) => ({ uuid: s.uuid, label: s.sub_product_name })),
        norm.plan.sub_product_name,
        norm.plan.sub_product_uuid
      ) || (norm.plan.sub_product_uuid || "")
    : "";

  const resolvedFamilySi =
    sumInsuredOptions.length > 0
      ? matchSumInsuredOption(sumInsuredOptions, norm.plan.sum_insured)
      : norm.plan.sum_insured;

  const gcDurationRaw = Number(norm.plan.duration) || 1;
  const gcDuration: GCQuickFormValues["duration"] =
    gcDurationRaw >= 3 ? "3" : gcDurationRaw === 2 ? "2" : "1";

  const gcZone: "Zone1" | "Zone2" = norm.proposer.zone
    .toUpperCase()
    .includes("2")
    ? "Zone2"
    : "Zone1";

  const isVarishtha = norm.plan.product_name.toUpperCase().includes("VARISHTHA");
  const filteredMembers = norm.members.filter((m) => m.relation !== "PROPOSER");
  const sourceMembers =
    filteredMembers.length > 0 ? filteredMembers : norm.members;

  const hasNames = sourceMembers.some((m) => Boolean(m.full_name));

  const members: GCQuickMemberForm[] =
    sourceMembers.length > 0
      ? sourceMembers.map((m, idx) => {
          const rel =
            m.gc_relation && m.gc_relation !== "PROPOSER"
              ? m.gc_relation
              : idx === 0
                ? "SELF"
                : "SPOU";
          const memberSi =
            familyType === "FLOATER"
              ? resolvedFamilySi
              : sumInsuredOptions.length > 0
                ? matchSumInsuredOption(sumInsuredOptions, m.sum_insured)
                : m.sum_insured || resolvedFamilySi;

          return {
            ...createEmptyGcMember(idx, memberSi),
            id: `gc_lookup_${idx + 1}`,
            name: m.full_name || "",
            age: ageToGcAgeBand(m.age, isVarishtha),
            relation: rel,
            gender: (m.gender || (rel === "SPOU" ? "F" : "M")) as "M" | "F",
            sum_insured: memberSi,
          };
        })
      : current.members;

  const values: GCQuickFormValues = {
    ...current,
    family_type: familyType,
    main_product: matchedCategoryUuid,
    product_type: matchedProductUuid,
    cover_type: matchedSubProductUuid,
    pincode: norm.proposer.pincode || current.pincode,
    duration: gcDuration,
    family_sum_insured: resolvedFamilySi,
    is_copay: norm.plan.is_copay,
    medical_loading: norm.plan.medical_loading,
    include_names: hasNames,
    zone: gcZone,
    payment_frequency: norm.plan.payment_frequency,
    members,
  };

  return {
    values,
    pending: {
      sameCompany,
      targetCategoryName: norm.plan.category_name || "HEALTH",
      targetProductName: norm.plan.product_name,
      targetSubProductName: norm.plan.sub_product_name,
      targetSumInsured: norm.plan.sum_insured,
      targetMemberSumInsureds: sourceMembers.map((m) => m.sum_insured),
    },
  };
}
