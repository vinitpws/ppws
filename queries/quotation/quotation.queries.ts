import {
  useMutation,
  useQuery,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { AUTH_ENDPOINTS } from "@/lib/api/endpoints/auth.endpoints";
import { MASTER_ENDPOINTS } from "@/lib/api/endpoints/master.endpoints";
import { POLICY_ENDPOINTS } from "@/lib/api/endpoints/policy.endpoints";
import { QUOTATION_ENDPOINTS } from "@/lib/api/endpoints/quotation.endpoints";
import { sanitizeNonUuidText } from "@/lib/regex";
import { QUERY_KEYS } from "@/queries/query-keys";
import {
  getSessionWithExpiry,
  removeSessionKey,
  setSessionWithExpiry,
} from "@/helpers/session.helper";
import type {
  BajajFullFormValues,
  BajajFullParsedMember,
  BajajFullParsedQuote,
  BajajFullPreviewSessionState,
  BajajOccupationOption,
  GcFullFormValues,
  GcFullPreviewSessionState,
} from "@/types/full-quotation";
import type {
  ActiveRiderPill,
  BajajPlanFeatures,
  CreatePolicyResponse,
  MedicalDeclarations,
  QuotationCardsCount,
  QuotationCompanyType,
  QuotationItem,
  QuotationListParams,
  QuotationListResult,
  QuotationMember,
  QuotationRiderItem,
} from "@/types/quotation";

const ROUTE_STATE_PREFIX = "pwc_quotation_meta_";

export function saveQuotationRouteState(
  id: string,
  meta: { createdBy?: string }
) {
  if (typeof window === "undefined" || !id) return;
  try {
    sessionStorage.setItem(`${ROUTE_STATE_PREFIX}${id}`, JSON.stringify(meta));
  } catch {
    // Ignore storage errors
  }
}

export function readQuotationRouteState(
  id: string
): { createdBy?: string } | null {
  if (typeof window === "undefined" || !id) return null;
  try {
    const raw = sessionStorage.getItem(`${ROUTE_STATE_PREFIX}${id}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function formatNameParts(...parts: unknown[]): string {
  return parts
    .filter((p): p is string => typeof p === "string" && p.trim().length > 0)
    .map((p) => p.trim())
    .join(" ");
}

function detectIsBajaj(raw: any): boolean {
  const haystack = [
    raw?.company_type,
    raw?.company_name,
    raw?.insurance_company_name,
    raw?.short_name,
    raw?.company?.insurance_company_name,
  ]
    .filter(Boolean)
    .join(" ")
    .toUpperCase();
  return haystack.includes("BAJAJ");
}

function formatInrCompact(val: unknown): string {
  const num = Number(val);
  if (!isNaN(num) && num > 0) {
    return `₹${num.toLocaleString("en-IN")}`;
  }
  return String(val ?? "");
}

function parseAgeFromDob(dobRaw: string): string {
  if (!dobRaw) return "—";
  const slashMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dobRaw.trim());
  const d = slashMatch
    ? new Date(
        Number(slashMatch[3]),
        Number(slashMatch[2]) - 1,
        Number(slashMatch[1])
      )
    : new Date(dobRaw);
  if (isNaN(d.getTime())) return "—";
  const today = new Date();
  let age = today.getFullYear() - d.getFullYear();
  const mDiff = today.getMonth() - d.getMonth();
  if (mDiff < 0 || (mDiff === 0 && today.getDate() < d.getDate())) {
    age--;
  }
  return age >= 0 ? String(age) : "—";
}

function extractBajajRiders(ridersObj: any): ActiveRiderPill[] {
  if (!ridersObj || typeof ridersObj !== "object") return [];
  const pills: ActiveRiderPill[] = [];
  const isYes = (v: unknown) =>
    v === true || String(v ?? "").trim().toUpperCase() === "Y";
  const hasPositive = (v: unknown) => {
    const n = Number(v);
    return !isNaN(n) && n > 0;
  };

  if (isYes(ridersObj.addon24)) {
    pills.push({ key: "addon24", label: "Major Illness Multiplier" });
  }
  if (isYes(ridersObj.addon25) || hasPositive(ridersObj.addon35)) {
    pills.push({
      key: "addon35",
      label: "Air Ambulance Cover",
      valueText: hasPositive(ridersObj.addon35)
        ? formatInrCompact(ridersObj.addon35)
        : undefined,
    });
  }
  if (isYes(ridersObj.ageShield)) {
    pills.push({ key: "ageShield", label: "AgeShield Cover" });
  }
  if (
    ridersObj.globalCover &&
    String(ridersObj.globalCover).toUpperCase() !== "N" &&
    String(ridersObj.globalCover) !== "0"
  ) {
    pills.push({
      key: "globalCover",
      label: "Global Cover",
      valueText: formatInrCompact(ridersObj.globalCover),
    });
  }
  if (isYes(ridersObj.consumablesPlus)) {
    pills.push({ key: "consumablesPlus", label: "Consumables Plus Cover" });
  }
  if (isYes(ridersObj.healthLimitless)) {
    pills.push({ key: "healthLimitless", label: "Health Limitless Cover" });
  }
  if (
    isYes(ridersObj.costOfPrescribedExternalMedicalAid1) ||
    hasPositive(ridersObj.costOfPrescribedExternalMedicalAid)
  ) {
    pills.push({
      key: "externalMedicalAid",
      label: "External Medical Aid",
      valueText: hasPositive(ridersObj.costOfPrescribedExternalMedicalAid)
        ? formatInrCompact(ridersObj.costOfPrescribedExternalMedicalAid)
        : undefined,
    });
  }
  if (isYes(ridersObj.instaShield)) {
    pills.push({ key: "instaShield", label: "InstaShield Cover" });
  }
  if (isYes(ridersObj.nRInsure)) {
    pills.push({ key: "nRInsure", label: "NRI Insure" });
  }
  if (isYes(ridersObj.stepUpBenefit)) {
    pills.push({ key: "stepUpBenefit", label: "Step-Up Benefit" });
  }
  if (isYes(ridersObj.addon23)) {
    pills.push({ key: "addon23", label: "Hospital Cash Benefit" });
  }
  if (
    ridersObj.smartTenure &&
    String(ridersObj.smartTenure).toUpperCase() !== "N"
  ) {
    pills.push({
      key: "smartTenure",
      label: "Smart Tenure",
      valueText: String(ridersObj.smartTenure),
    });
  }

  return pills;
}

function extractMedicalDeclarations(
  ridersObj: any,
  pedText?: string
): MedicalDeclarations {
  const conditions: string[] = [];
  if (ridersObj && typeof ridersObj === "object") {
    const map: Array<[string, string]> = [
      ["diabetes", "Diabetes"],
      ["hypertension", "Hypertension"],
      ["asthma", "Asthma"],
      ["cholesterol", "Cholesterol"],
      ["obesity", "Obesity"],
      ["hypothyroidism", "Hypothyroidism"],
    ];
    for (const [key, label] of map) {
      if (String(ridersObj[key] ?? "").trim().toUpperCase() === "Y") {
        conditions.push(label);
      }
    }
  }
  if (pedText && pedText.trim()) {
    conditions.push(pedText.trim());
  }

  const clean =
    conditions.length === 0 &&
    (!ridersObj ||
      String(ridersObj?.noneOfTheAbove ?? "").toLowerCase() === "yes" ||
      conditions.length === 0);

  return { clean, conditions };
}

function extractBajajPlanFeatures(bajajJson: any): BajajPlanFeatures | undefined {
  if (!bajajJson || typeof bajajJson !== "object") return undefined;
  const p9 = bajajJson.plan_9 || {};
  return {
    roomRent: bajajJson.roomRent || undefined,
    pedWaitingPeriod: bajajJson.ped_waiting_period
      ? `${bajajJson.ped_waiting_period} Months`
      : undefined,
    specificDiseaseWaiting:
      bajajJson.specific_disease_waiting_period ||
      bajajJson.specific_disease_waiting
        ? `${bajajJson.specific_disease_waiting_period || bajajJson.specific_disease_waiting} Months`
        : undefined,
    preHospitalization:
      bajajJson.pre_hospitalization_expense || bajajJson.pre_hospitalization
        ? `${bajajJson.pre_hospitalization_expense || bajajJson.pre_hospitalization} Days`
        : undefined,
    postHospitalization:
      bajajJson.post_hospitalization_expense || bajajJson.post_hospitalization
        ? `${bajajJson.post_hospitalization_expense || bajajJson.post_hospitalization} Days`
        : undefined,
    cumulativeBonus:
      p9.cumulative_bonus_options || bajajJson.cumulative_bonus_options || undefined,
    voluntaryCoPay: p9.voluntary_co_pay || bajajJson.voluntary_co_pay || undefined,
    consumable: p9.consumable || bajajJson.consumable || undefined,
  };
}

function normalizeMember(m: any, idx: number): QuotationMember {
  const fullName =
    m?.full_name ||
    m?.member_name ||
    m?.name ||
    formatNameParts(m?.first_name, m?.middle_name, m?.last_name) ||
    `Member ${idx + 1}`;

  const heightRaw = m?.height
    ? String(m.height).includes("cm")
      ? String(m.height)
      : `${m.height} cm`
    : m?.height_feet || m?.height_inch
      ? `${m.height_feet || 0}' ${m.height_inch || 0}"`
      : undefined;

  const dobStr = String(m?.dob || m?.date_of_birth || "").trim();
  const ageVal =
    m?.age !== undefined && m?.age !== null && m?.age !== ""
      ? String(m.age)
      : m?.member_age
        ? String(m.member_age)
        : parseAgeFromDob(dobStr);

  const memberBajaj = m?.bajaj_json || {};
  const pedStr = m?.ped_details || m?.ped || m?.pre_existing_disease || undefined;

  return {
    id: String(m?.uuid || m?.id || `member-${idx}`),
    name: String(fullName).trim(),
    relation: String(m?.relation || m?.relationship || "SELF").trim(),
    gender: String(m?.gender || "—").trim(),
    dob: dobStr,
    age: ageVal,
    height: heightRaw,
    weight: m?.weight ? `${m.weight} kg` : undefined,
    bmi:
      m?.bmi_no !== undefined && m?.bmi_no !== null
        ? String(m.bmi_no)
        : m?.bmi
          ? String(m.bmi)
          : undefined,
    sum_insured: m?.sum_insured
      ? String(m.sum_insured)
      : m?.total_sum
        ? String(m.total_sum)
        : undefined,
    premium:
      m?.premium !== undefined && m?.premium !== null && m?.premium !== ""
        ? String(m.premium)
        : undefined,
    is_head: Boolean(m?.is_head),
    is_proposer: Boolean(m?.is_proposer),
    occupation: memberBajaj?.occupation ? String(memberBajaj.occupation) : undefined,
    gross_income:
      memberBajaj?.gross_income !== undefined && memberBajaj?.gross_income !== null
        ? String(memberBajaj.gross_income)
        : undefined,
    smoking: Boolean(
      m?.is_smoke === true ||
        m?.smoking === true ||
        m?.smoking === 1 ||
        String(m?.smoking || "").toUpperCase() === "YES" ||
        String(m?.is_smoker || "").toUpperCase() === "TRUE"
    ),
    tobacco: Boolean(
      m?.is_tobacco === true ||
        m?.tobacco === true ||
        m?.tobacco === 1 ||
        String(m?.tobacco || "").toUpperCase() === "YES"
    ),
    ped_details: pedStr,
    active_riders: extractBajajRiders(memberBajaj?.riders),
    medical_declarations: extractMedicalDeclarations(memberBajaj?.riders, pedStr),
  };
}

function normalizeRider(r: any, idx: number): QuotationRiderItem {
  return {
    id: String(r?.uuid || r?.id || `rider-${idx}`),
    name: String(
      r?.rider_name || r?.plan_name || r?.name || r?.title || `Rider ${idx + 1}`
    ).trim(),
    code: r?.rider_code || r?.code || undefined,
    premium:
      r?.rider_premium !== undefined
        ? String(r.rider_premium)
        : r?.premium !== undefined
          ? String(r.premium)
          : undefined,
    sum_insured:
      r?.rider_sum_insured !== undefined
        ? String(r.rider_sum_insured)
        : r?.sum_insured !== undefined
          ? String(r.sum_insured)
          : undefined,
    description: r?.description || r?.remarks || undefined,
    plan_type: r?.plan_type || r?.plan || undefined,
  };
}

export function normalizeQuotation(raw: any): QuotationItem {
  // Handle exact backend shape: { Quotation_details, Quotation_members, Quotation_file }
  const details =
    raw?.Quotation_details ||
    raw?.quotation_details ||
    raw?.quotation ||
    raw;
  const quoteFile = raw?.Quotation_file || raw?.quotation_file || {};

  const uuid = String(details?.uuid || details?.id || raw?.uuid || "");
  const isBajaj = detectIsBajaj(details);
  const companyType: QuotationCompanyType = isBajaj
    ? "BAJAJ"
    : "GENERALI_CENTRAL";

  const fullName =
    details?.full_name ||
    details?.customer_name ||
    details?.proposer_name ||
    formatNameParts(
      details?.first_name,
      details?.middle_name,
      details?.last_name
    ) ||
    "Unnamed Customer";

  const rawMembers: any[] = Array.isArray(raw?.Quotation_members)
    ? raw.Quotation_members
    : Array.isArray(raw?.quotation_members)
      ? raw.quotation_members
      : Array.isArray(raw?.members)
        ? raw.members
        : Array.isArray(raw?.family_members)
          ? raw.family_members
          : Array.isArray(details?.members)
            ? details.members
            : [];

  const members = rawMembers.map(normalizeMember);

  const rawRiders: any[] = Array.isArray(raw?.riders)
    ? raw.riders
    : Array.isArray(raw?.rider_details)
      ? raw.rider_details
      : Array.isArray(details?.riders)
        ? details.riders
        : [];

  // If Bajaj quotation has top-level bajaj_json.riders object, also map active riders for summary view
  const bajajRiderPills = extractBajajRiders(details?.bajaj_json?.riders);
  const mappedRiders: QuotationRiderItem[] =
    rawRiders.length > 0
      ? rawRiders.map(normalizeRider)
      : bajajRiderPills.map((pill) => ({
          id: pill.key,
          name: pill.label,
          sum_insured: pill.valueText,
          plan_type: details?.sub_product_name || "Plan 9",
        }));

  const createdBy =
    details?.created_by_name ||
    details?.rm_name ||
    formatNameParts(
      details?.user_first_name,
      details?.user_middle_name,
      details?.user_last_name
    ) ||
    formatNameParts(
      details?.user?.first_name,
      details?.user?.middle_name,
      details?.user?.last_name
    ) ||
    details?.user?.admin_user ||
    details?.created_by ||
    "System";

  const productNameRaw =
    details?.product_name ||
    details?.product?.product_name ||
    details?.plan_name ||
    null;

  // Derive top-level sum insured from Quotation_details or head/first member if omitted on details
  const sumInsuredRaw =
    details?.sum_insured ??
    details?.total_sum ??
    members.find((m) => m.is_head)?.sum_insured ??
    members[0]?.sum_insured ??
    "—";

  const durationRaw =
    details?.duration ?? details?.tenure ?? details?.policy_term ?? "—";
  const durationFormatted =
    durationRaw && durationRaw !== "—" && !String(durationRaw).toLowerCase().includes("yr") && !String(durationRaw).toLowerCase().includes("year")
      ? `${durationRaw} ${Number(durationRaw) === 1 ? "Year" : "Years"}`
      : String(durationRaw);

  return {
    id: uuid,
    uuid,
    unique_code: sanitizeNonUuidText(
      details?.unique_code || details?.quotation_no || details?.quote_code
    ),
    created_at: String(details?.created_at || details?.createdAt || "").trim(),
    full_name: String(fullName).trim(),
    mobile: String(
      details?.mobile || details?.contact_no || details?.phone || "—"
    ).trim(),
    alternate_mobile:
      details?.alternate_mobile && details.alternate_mobile !== "0"
        ? String(details.alternate_mobile)
        : undefined,
    marital_status: details?.marital_status
      ? String(details.marital_status)
      : undefined,
    gender: details?.gender ? String(details.gender) : undefined,
    policy_type: details?.type ? String(details.type) : undefined,
    business_type: details?.business_type
      ? String(details.business_type)
      : undefined,
    payment_frequency: details?.payment_frequency
      ? String(details.payment_frequency)
      : undefined,
    quotation_platform: details?.quotation_platform
      ? String(details.quotation_platform)
      : undefined,
    bajaj_qno: sanitizeNonUuidText(details?.bajaj_qno) || undefined,
    email: String(details?.email || details?.email_id || "—").trim(),
    product_name:
      productNameRaw && String(productNameRaw).trim()
        ? String(productNameRaw).trim()
        : null,
    product_category_name: details?.product_category_name
      ? String(details.product_category_name).trim()
      : undefined,
    sub_product_name: String(
      details?.sub_product_name || details?.sub_product?.sub_product_name || "—"
    ).trim(),
    company_name: String(
      details?.insurance_company_name ||
        details?.company_name ||
        (details &&
        typeof details === "object" &&
        "insurance_company_name" in details &&
        details.insurance_company_name === null &&
        !details?.company_type &&
        !isBajaj
          ? "—"
          : isBajaj
            ? "BAJAJ GENERAL INSURANCE COMPANY"
            : "GENERALI CENTRAL INSURANCE COMPANY")
    ).trim(),
    company_type: companyType,
    is_bajaj: isBajaj,
    sum_insured: String(sumInsuredRaw).trim(),
    duration: durationFormatted,
    current_status: String(
      details?.current_status || details?.status || "IN_PROCESS"
    )
      .trim()
      .toUpperCase(),
    status_flag: details?.status ? String(details.status).trim() : undefined,
    is_policy_start: Boolean(
      details?.is_policy_start === true ||
        details?.is_policy_start === 1 ||
        String(details?.is_policy_start || "").toUpperCase() === "TRUE" ||
        details?.policy_uuid
    ),
    policy_uuid: details?.policy_uuid
      ? String(details.policy_uuid).trim()
      : undefined,
    created_by: sanitizeNonUuidText(createdBy, "System"),
    address: formatNameParts(
      details?.address,
      details?.address_line1,
      details?.address_line_1,
      details?.flat,
      details?.area
    ),
    city: String(details?.city || "").trim(),
    state: String(details?.state || "").trim(),
    pincode: String(details?.pincode || details?.pin_code || "").trim(),
    base_premium: String(
      details?.base_premium ?? details?.net_premium ?? details?.premium ?? "—"
    ).trim(),
    gst_amount: String(
      details?.gst_amount ?? details?.gst ?? details?.tax_amount ?? "—"
    ).trim(),
    total_premium: String(
      details?.total_premium ??
        details?.gross_premium ??
        details?.final_premium ??
        "—"
    ).trim(),
    plan_name: String(
      details?.sub_product_name ||
        details?.plan_name ||
        details?.variant_name ||
        details?.plan ||
        ""
    ).trim(),
    pdf_url: quoteFile?.aws_path ? String(quoteFile.aws_path) : undefined,
    bajaj_features: extractBajajPlanFeatures(details?.bajaj_json),
    members,
    riders: mappedRiders,
    ped_notes: String(
      details?.ped_details || details?.ped_notes || details?.remarks || ""
    ).trim(),
    raw,
  };
}

export interface MeApiResponse {
  uuid: string;
  user_roles: string[];
  full_name: string;
  raw?: Record<string, any>;
}

/**
 * GET /user/me — returns current user uuid and user_roles for role-based scoping
 */
export async function getMeApi(): Promise<MeApiResponse> {
  const res = await apiClient.get<any>(AUTH_ENDPOINTS.GETME);
  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to fetch current user");
  }

  const raw = res.data?.data || res.data;
  const rolesRaw = Array.isArray(raw?.user_roles)
    ? raw.user_roles
    : Array.isArray(raw?.roles)
      ? raw.roles
      : raw?.role
        ? [raw.role]
        : [];

  return {
    uuid: String(raw?.uuid || raw?.id || ""),
    user_roles: rolesRaw.map((r: unknown) => String(r).toUpperCase()),
    full_name:
      formatNameParts(raw?.first_name, raw?.middle_name, raw?.last_name) ||
      String(raw?.admin_user || raw?.office_email || ""),
    raw,
  };
}

/**
 * GET /quotation/dashboard/count — fetches KPI stat counts scoped by user_uuid when non-ADMIN
 */
export async function getCardsCount(
  user_uuid?: string
): Promise<QuotationCardsCount> {
  const res = await apiClient.get<any>(QUOTATION_ENDPOINTS.CARD_COUNT, {
    params: user_uuid ? { user_uuid } : undefined,
  });

  if (!res.success) {
    throw new Error(res.message || "Failed to load quotation KPI counts");
  }

  const d = res.data?.data || res.data || {};
  const rawCompanies = Array.isArray(d?.companies) ? d.companies : [];

  const companies = rawCompanies.map((c: any) => {
    const name = c?.insurance_company_name
      ? String(c.insurance_company_name).trim()
      : null;
    const upper = (name || "").toUpperCase();
    const short_name = upper.includes("BAJAJ")
      ? "BAJAJ"
      : upper.includes("GENERALI") || upper.includes("FUTURE")
        ? "GC"
        : name || "OTHER";

    return {
      insurance_company_uuid: c?.insurance_company_uuid
        ? String(c.insurance_company_uuid)
        : null,
      insurance_company_name: name,
      short_name,
      total_quotation: Number(c?.total_quotation ?? c?.total ?? 0) || 0,
      in_process: Number(c?.in_process ?? c?.in_progress ?? 0) || 0,
      submitted: Number(c?.submitted ?? 0) || 0,
      lost: Number(c?.lost ?? 0) || 0,
    };
  });

  const gcCompanyCard =
    companies.find((c: { insurance_company_name: string | null }) => {
      const upper = (c.insurance_company_name || "").toUpperCase();
      return upper.includes("GENERALI") || upper.includes("FUTURE");
    }) || null;

  const bajajCompanyCard =
    companies.find((c: { insurance_company_name: string | null }) =>
      (c.insurance_company_name || "").toUpperCase().includes("BAJAJ")
    ) || null;

  return {
    total_quotation: Number(d?.total_quotation ?? d?.total ?? 0) || 0,
    in_process: Number(d?.in_process ?? d?.in_progress ?? 0) || 0,
    submitted: Number(d?.submitted ?? 0) || 0,
    lost: Number(d?.lost ?? 0) || 0,
    companies,
    gcCompanyCard,
    bajajCompanyCard,
  };
}

/**
 * Deduplicate normalized quotations by `uuid` (falling back to `unique_code` / `id`)
 * while preserving API response order. Prevents duplicate rows and React key collisions
 * when backend list queries return joined duplicate records.
 */
export function deduplicateQuotations(
  items: QuotationItem[]
): QuotationItem[] {
  const seen = new Set<string>();
  const unique: QuotationItem[] = [];
  for (const item of items) {
    const key = String(item.uuid || item.unique_code || item.id || "").trim();
    if (!key) {
      unique.push(item);
      continue;
    }
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(item);
  }
  return unique;
}

/**
 * GET /quotation/quotation_dashboard — lists quotation customers
 */
export async function listQuotationCustomers(
  page = 1,
  per_page = 1000,
  current_status?: string,
  search?: string,
  user_uuid?: string
): Promise<QuotationListResult> {
  const res = await apiClient.get<any>(QUOTATION_ENDPOINTS.LIST_QUOTE_CUSTOMER, {
    params: {
      page,
      per_page,
      current_status:
        current_status && current_status !== "ALL" ? current_status : undefined,
      search: search?.trim() || undefined,
      user_uuid: user_uuid || undefined,
    },
  });

  if (!res.success) {
    throw new Error(res.message || "Failed to load quotations");
  }

  const payload = res.data;
  const root = res as Record<string, any>;
  const resMeta =
    root?.meta || root?.pagination || payload?.meta || payload?.pagination;

  const rawItems: any[] = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.quotations)
        ? payload.quotations
        : Array.isArray(payload?.rows)
          ? payload.rows
          : [];

  const totalFromMeta =
    resMeta?.total_rows ??
    resMeta?.total ??
    resMeta?.total_count ??
    resMeta?.total_items ??
    resMeta?.count ??
    root?.total_rows ??
    root?.total ??
    root?.total_count ??
    root?.total_items ??
    root?.count ??
    payload?.total_rows ??
    payload?.total ??
    payload?.total_count ??
    payload?.total_items ??
    payload?.count ??
    payload?.pagination?.total;

  const items = deduplicateQuotations(rawItems.map(normalizeQuotation));

  const parsedMetaTotal =
    totalFromMeta !== undefined &&
    totalFromMeta !== null &&
    totalFromMeta !== ""
      ? Number(totalFromMeta)
      : NaN;
  const hasExplicitTotal = Number.isFinite(parsedMetaTotal);

  const total = hasExplicitTotal
    ? Math.max(0, parsedMetaTotal)
    : items.length;

  const totalPages = Math.max(
    1,
    Number(
      resMeta?.total_pages ??
        resMeta?.totalPages ??
        root?.total_pages ??
        root?.totalPages ??
        payload?.total_pages ??
        payload?.totalPages ??
        Math.ceil(total / Math.max(1, per_page))
    ) || 1
  );

  return {
    items,
    total,
    page,
    perPage: per_page,
    totalPages,
    hasExplicitTotal,
    rawCount: rawItems.length,
  };
}

/**
 * GET /quotation/:id — fetches complete quotation customer details
 */
export async function getQuotationCusomerDetails(
  id: string
): Promise<QuotationItem> {
  const res = await apiClient.get<any>(
    `${QUOTATION_ENDPOINTS.CUSTOMER_DETAILS}/${id}`
  );
  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load quotation details");
  }

  const raw = res.data?.data || res.data;
  const record = Array.isArray(raw) ? raw[0] : raw;
  if (!record || typeof record !== "object") {
    throw new Error("Quotation record not found");
  }

  return normalizeQuotation(record);
}

/**
 * POST /policy/:quotation_uuid — starts a policy proposal and returns policy_uuid
 */
export async function createPolicy(
  quotation_uuid: string,
  body: { step: string; company_type: QuotationCompanyType }
): Promise<CreatePolicyResponse> {
  const res = await apiClient.post<any>(
    `${POLICY_ENDPOINTS.CUSTOMER}/${quotation_uuid}`,
    body
  );

  if (!res.success) {
    throw new Error(res.message || "Failed to start proposal");
  }

  const d = res.data?.data || res.data || {};
  const policyUuid = String(
    d?.policy_uuid || d?.uuid || d?.id || res.data?.policy_uuid || ""
  ).trim();

  if (!policyUuid) {
    throw new Error("Policy UUID was not returned by the server.");
  }

  return { policy_uuid: policyUuid, raw: d };
}

/* -------------------------------------------------------------------------- */
/* TanStack React Query Hooks                                                  */
/* -------------------------------------------------------------------------- */

export function useQuotationMeQuery(enabled = true) {
  return useQuery({
    queryKey: ["quotation", "me"],
    enabled,
    queryFn: getMeApi,
    staleTime: 5 * 60 * 1000,
  });
}

export function useQuotationCardsCountQuery(
  userUuid?: string,
  enabled = true
) {
  return useQuery({
    queryKey: QUERY_KEYS.QUOTATION.COUNTS(userUuid),
    enabled,
    queryFn: () => getCardsCount(userUuid),
  });
}

export function useQuotationListQuery(
  params: QuotationListParams,
  enabled = true
) {
  return useQuery({
    queryKey: QUERY_KEYS.QUOTATION.DASHBOARD(params),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () =>
      listQuotationCustomers(
        params.page,
        params.per_page,
        params.current_status,
        params.search,
        params.user_uuid
      ),
  });
}

export function useQuotationDetailQuery(id: string) {
  return useQuery({
    queryKey: QUERY_KEYS.QUOTATION.DETAIL(id),
    enabled: Boolean(id),
    queryFn: () => getQuotationCusomerDetails(id),
  });
}

export function useCreatePolicyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      quotation_uuid,
      company_type,
    }: {
      quotation_uuid: string;
      company_type: QuotationCompanyType;
    }) => createPolicy(quotation_uuid, { step: "0", company_type }),
    onSuccess: (data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.QUOTATION.ALL,
      });
      if (data?.policy_uuid) {
        if (variables.company_type === "BAJAJ") {
          void queryClient.invalidateQueries({
            queryKey: ["bajaj-proposal", data.policy_uuid],
          });
        } else {
          void queryClient.invalidateQueries({
            queryKey: ["gc-proposal", data.policy_uuid],
          });
        }
      }
    },
  });
}

export interface CreateFullQuotationResponse {
  uuid?: string;
  unique_code?: string;
  quotationFile?: string;
  raw: any;
}

const GC_FULL_SESSION_KEYS = {
  FORM: "gc_full_quotation_form_data",
  PREVIEW: "gc_full_quotation_preview_state",
} as const;

export function saveGcFullFormDraft(draft: {
  formData: GcFullFormValues;
  originalPayload?: Record<string, any>;
}) {
  setSessionWithExpiry(GC_FULL_SESSION_KEYS.FORM, draft);
}

export function readGcFullFormDraft(): {
  formData: GcFullFormValues;
  originalPayload?: Record<string, any>;
} | null {
  return getSessionWithExpiry(GC_FULL_SESSION_KEYS.FORM);
}

export function saveGcFullPreviewSession(state: GcFullPreviewSessionState) {
  setSessionWithExpiry(GC_FULL_SESSION_KEYS.PREVIEW, state);
}

export function readGcFullPreviewSession(): GcFullPreviewSessionState | null {
  return getSessionWithExpiry<GcFullPreviewSessionState>(
    GC_FULL_SESSION_KEYS.PREVIEW
  );
}

/**
 * POST /quotation/full_quotation — creates a full underwriting quotation.
 */
export async function createFullQuotation(
  payload: Record<string, any>
): Promise<CreateFullQuotationResponse> {
  const res = await apiClient.post<any>(
    QUOTATION_ENDPOINTS.FULL_QUOTATION,
    payload
  );

  if (!res.success) {
    throw new Error(res.message || "Failed to create full quotation");
  }

  const root = res.data?.data ?? res.data ?? {};
  const firstEntry = Array.isArray(root) ? root[0] || {} : root;
  const details =
    firstEntry?.Quotation_details ||
    firstEntry?.quotation_details ||
    firstEntry;
  const uuid = String(
    firstEntry?.quotation_uuid ||
      details?.quotation_uuid ||
      res.data?.quotation_uuid ||
      details?.uuid ||
      firstEntry?.uuid ||
      firstEntry?.id ||
      res.data?.uuid ||
      res.data?.id ||
      ""
  ).trim();
  const unique_code = String(
    details?.unique_code || firstEntry?.unique_code || ""
  ).trim();
  const quotationFile = String(
    firstEntry?.quotationFile ||
      firstEntry?.quotation_file ||
      details?.quotationFile ||
      ""
  ).trim();

  return {
    ...(uuid ? { uuid } : {}),
    ...(unique_code ? { unique_code } : {}),
    ...(quotationFile ? { quotationFile } : {}),
    raw: res.data,
  };
}

export function useCreateFullQuotationMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Record<string, any>) => createFullQuotation(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.QUOTATION.ALL,
      });
    },
  });
}

/* -------------------------------------------------------------------------- */
/* Bajaj Full Quotation Session, Occupations & Mutations                       */
/* -------------------------------------------------------------------------- */

const BAJAJ_FULL_SESSION_KEYS = {
  FORM: "bajaj_full_quotation_form_data",
  PREVIEW: "bajaj_full_quotation_preview_state",
} as const;

export function saveBajajFullFormDraft(draft: {
  formData: BajajFullFormValues;
  originalPayload?: Record<string, any>;
}) {
  setSessionWithExpiry(BAJAJ_FULL_SESSION_KEYS.FORM, draft);
}

export function readBajajFullFormDraft(): {
  formData: BajajFullFormValues;
  originalPayload?: Record<string, any>;
} | null {
  return getSessionWithExpiry(BAJAJ_FULL_SESSION_KEYS.FORM);
}

export function clearBajajFullFormDraft(): void {
  removeSessionKey(BAJAJ_FULL_SESSION_KEYS.FORM);
}

export function saveBajajFullPreviewSession(
  state: BajajFullPreviewSessionState
) {
  setSessionWithExpiry(BAJAJ_FULL_SESSION_KEYS.PREVIEW, state);
}

export function readBajajFullPreviewSession(): BajajFullPreviewSessionState | null {
  return getSessionWithExpiry<BajajFullPreviewSessionState>(
    BAJAJ_FULL_SESSION_KEYS.PREVIEW
  );
}

export function clearBajajFullSession(): void {
  removeSessionKey(BAJAJ_FULL_SESSION_KEYS.FORM);
  removeSessionKey(BAJAJ_FULL_SESSION_KEYS.PREVIEW);
}

export async function getBajajOccupations(): Promise<BajajOccupationOption[]> {
  const res = await apiClient.get<any>(MASTER_ENDPOINTS.OCCUPATION);
  if (!res.success) {
    throw new Error(res.message || "Failed to load occupations");
  }
  const raw = res.data;
  const rows: any[] = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.data)
      ? raw.data
      : Array.isArray(raw?.rows)
        ? raw.rows
        : Array.isArray(raw?.occupations)
          ? raw.occupations
          : [];

  return rows
    .map((item: any, idx: number) => {
      const label = String(
        item?.occupation_name ||
          item?.name ||
          item?.occupation ||
          item?.label ||
          item?.title ||
          ""
      ).trim();
      const code = String(
        item?.occupation_code ||
          item?.code ||
          item?.value ||
          item?.uuid ||
          item?.id ||
          label ||
          `OCC_${idx}`
      ).trim();
      return {
        uuid: String(item?.uuid || item?.id || code),
        label: label || code,
        value: code,
        code,
      };
    })
    .filter((o) => Boolean(o.label && o.value));
}

export function useBajajOccupations() {
  return useQuery({
    queryKey: ["bajaj-full-quotation", "occupations"],
    queryFn: getBajajOccupations,
    staleTime: 10 * 60 * 1000,
  });
}

function toSafeNumber(val: unknown): number {
  const num = Number(String(val ?? 0).replace(/[₹,\s]/g, ""));
  return Number.isFinite(num) ? num : 0;
}

export function parseBajajFullQuoteResponse(
  rawInput: any,
  formValues?: BajajFullFormValues
): BajajFullParsedQuote {
  const root = rawInput?.data ?? rawInput ?? {};
  const firstEntry = Array.isArray(root) ? root[0] || {} : root;
  const details =
    firstEntry?.Quotation_details ||
    firstEntry?.quotation_details ||
    firstEntry;
  const rawResponse =
    firstEntry?.raw_response ||
    details?.raw_response ||
    root?.raw_response ||
    {};
  const genpremdtls = rawResponse?.genpremdtls || {};
  const errorList = Array.isArray(rawResponse?.errorlistres)
    ? rawResponse.errorlistres
    : [];
  const errCode = String(rawResponse?.errorcoderes ?? "0");
  const errorMessage =
    errCode !== "0"
      ? String(
          errorList[0]?.errtext ||
            firstEntry?.message ||
            details?.message ||
            "Bajaj full quotation calculation failed"
        )
      : "";

  const basePremium = toSafeNumber(
    details?.base_premium ??
      firstEntry?.base_premium ??
      genpremdtls?.basepremium
  );
  const discountAmount = toSafeNumber(
    details?.discount_amount ??
      firstEntry?.discount_amount ??
      genpremdtls?.discountamt
  );
  const loadingAmount = toSafeNumber(
    details?.loading_amount ??
      firstEntry?.loading_amount ??
      genpremdtls?.loadingamt
  );
  const netPremium = toSafeNumber(
    details?.net_premium ??
      firstEntry?.net_premium ??
      genpremdtls?.netpremium ??
      basePremium
  );
  const taxAmount = toSafeNumber(
    details?.gst_amount ??
      details?.tax_amount ??
      firstEntry?.tax_amount ??
      genpremdtls?.servicetaxamt
  );
  const finalPremium = toSafeNumber(
    details?.final_premium ??
      details?.total_premium ??
      firstEntry?.final_premium ??
      genpremdtls?.finalpremium ??
      netPremium
  );
  const totalPremium = toSafeNumber(
    details?.total_premium ??
      firstEntry?.total_premium ??
      genpremdtls?.totalpremium ??
      finalPremium
  );

  const rawMembers: any[] = Array.isArray(firstEntry?.Quotation_members)
    ? firstEntry.Quotation_members
    : Array.isArray(firstEntry?.members)
      ? firstEntry.members
      : Array.isArray(details?.members)
        ? details.members
        : [];

  const members: BajajFullParsedMember[] =
    rawMembers.length > 0
      ? rawMembers.map((m: any, idx: number) => {
          const memberBajaj = m?.bajaj_json || {};
          const ridersObj = memberBajaj?.riders || m?.riders || {};
          const medDecl = extractMedicalDeclarations(
            ridersObj,
            m?.ped_details
          );
          const name =
            m?.full_name ||
            m?.member_name ||
            m?.name ||
            formatNameParts(m?.first_name, m?.middle_name, m?.last_name) ||
            `Member ${idx + 1}`;
          const dob = String(m?.dob || m?.date_of_birth || "").trim();
          const age =
            m?.age !== undefined && m?.age !== null && m?.age !== ""
              ? String(m.age)
              : parseAgeFromDob(dob);

          return {
            memberId: String(m?.uuid || m?.id || idx + 1),
            name: String(name).trim(),
            relation: String(m?.relation || "SELF").toUpperCase(),
            dob,
            age,
            gender: String(m?.gender || "M").toUpperCase(),
            sumInsured: String(
              m?.sum_insured ?? formValues?.sum_insured ?? "0"
            ),
            premium: toSafeNumber(m?.premium ?? m?.member_premium),
            bmi: String(m?.bmi_no ?? m?.bmi ?? ""),
            occupation: String(
              memberBajaj?.occupation || m?.occupation_code || ""
            ),
            isHead: Boolean(m?.is_head),
            isProposer: Boolean(m?.is_proposer),
            activeRiders: extractBajajRiders(ridersObj),
            medicalConditions: medDecl.conditions,
          };
        })
      : (formValues?.members ?? []).map((m, idx) => {
          const fullName =
            formatNameParts(m.first_name, m.middle_name, m.last_name) ||
            `Member ${idx + 1}`;
          const riderSource =
            Object.keys(m.rider_flags || {}).length > 0
              ? { ...(formValues?.rider_flags || {}), ...m.rider_flags }
              : formValues?.rider_flags || {};
          const medDecl = extractMedicalDeclarations(
            m.medical_conditions
              ? {
                  asthma: m.medical_conditions.asthma ? "Y" : "N",
                  cholesterol: m.medical_conditions.cholesterol ? "Y" : "N",
                  hypertension: m.medical_conditions.hypertension ? "Y" : "N",
                  diabetes: m.medical_conditions.diabetes ? "Y" : "N",
                  obesity: m.medical_conditions.obesity ? "Y" : "N",
                  hypothyroidism: m.medical_conditions.hypothyroidism ? "Y" : "N",
                }
              : riderSource
          );
          return {
            memberId: String(m.id || idx + 1),
            name: fullName,
            relation: m.relation.toUpperCase(),
            dob: m.dob,
            age: m.age || parseAgeFromDob(m.dob),
            gender: m.gender || "M",
            sumInsured:
              formValues?.family_type === "FAMILY"
                ? formValues.sum_insured
                : m.sum_insured,
            premium: 0,
            bmi: m.bmi || "",
            occupation: m.occupation_code || "",
            isHead: m.is_head,
            isProposer: m.is_proposer,
            activeRiders: extractBajajRiders(riderSource),
            medicalConditions: medDecl.conditions,
          };
        });

  return {
    quotationNumber: String(
      details?.bajaj_qno ||
        details?.unique_code ||
        firstEntry?.quotation_number ||
        genpremdtls?.quoteno ||
        firstEntry?.transaction_id ||
        ""
    ),
    transactionId: String(
      firstEntry?.transaction_id ||
        details?.transaction_id ||
        rawResponse?.transactionid ||
        details?.uuid ||
        ""
    ),
    basePremium,
    discountAmount,
    loadingAmount,
    netPremium,
    taxAmount,
    finalPremium: finalPremium || totalPremium,
    totalPremium: totalPremium || finalPremium,
    errorMessage,
    members,
    raw: rawInput,
  };
}

export function useCreateBajajFullQuotationMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Record<string, any>) => createFullQuotation(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.QUOTATION.ALL,
      });
    },
  });
}

export function useUpdateBajajFullQuotationMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      quotationUuid,
      payload,
    }: {
      quotationUuid?: string;
      payload: Record<string, any>;
    }) =>
      createFullQuotation(
        quotationUuid ? { ...payload, quotation_uuid: quotationUuid } : payload
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.QUOTATION.ALL,
      });
    },
  });
}
