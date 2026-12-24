import { useMutation, useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { POLICY_ENDPOINTS } from "@/lib/api/endpoints/policy.endpoints";
import { APP_ENV, getEffectiveApiBaseUrl } from "@/lib/config/env";
import { getStoredToken } from "@/lib/auth/session";
import {
  getSessionWithExpiry,
  removeSessionKey,
  setSessionWithExpiry,
} from "@/helpers/session.helper";
import {
  DEFAULT_BAJAJ_TRAVEL_PLANS,
  DEFAULT_TRAVEL_PLANS_DATA,
} from "@/components/quotation/travel/bajaj/travelConstants";
import {
  calculateDurationInDays,
  type TravelPlanLimits,
} from "@/components/quotation/travel/bajaj/travelValidation";
import type {
  TravelFormData,
  TravelPlanCoverItem,
  TravelPlanDetailItem,
  TravelPlanDetailsResponse,
  TravelPlanItemOption,
  TravelPlansResponse,
  TravelPreviewSessionState,
  TravelQuotePreviewData,
  TravelTravellerData,
} from "@/types/travel-quotation";

const TRAVEL_SESSION_KEYS = {
  FORM: "bajaj_travel_quotation_form_data",
  PREVIEW: "bajaj_travel_quotation_preview_state",
} as const;

export function saveTravelFormDraft(draft: {
  formData: TravelFormData;
  planLimits?: TravelPlanLimits;
  originalPayload?: Record<string, any>;
}) {
  setSessionWithExpiry(TRAVEL_SESSION_KEYS.FORM, draft);
}

export function readTravelFormDraft(): {
  formData: TravelFormData;
  planLimits?: TravelPlanLimits;
  originalPayload?: Record<string, any>;
} | null {
  return getSessionWithExpiry(TRAVEL_SESSION_KEYS.FORM);
}

export function saveTravelPreviewSession(state: TravelPreviewSessionState) {
  setSessionWithExpiry(TRAVEL_SESSION_KEYS.PREVIEW, state);
}

export function readTravelPreviewSession(): TravelPreviewSessionState | null {
  return getSessionWithExpiry<TravelPreviewSessionState>(
    TRAVEL_SESSION_KEYS.PREVIEW
  );
}

export function clearTravelSession(): void {
  removeSessionKey(TRAVEL_SESSION_KEYS.FORM);
  removeSessionKey(TRAVEL_SESSION_KEYS.PREVIEW);
}

/**
 * Normalizes legacy `"BASIC"` plan category values to `"NON ACE"`.
 */
export function normalizeTravelPlanCategory(rawCategory?: string): string {
  const upper = String(rawCategory ?? "")
    .trim()
    .toUpperCase()
    .replace(/[_-]+/g, " ");
  if (!upper) return "";
  if (upper === "BASIC" || upper === "NON ACE" || upper === "NONACE") {
    return "NON ACE";
  }
  if (upper === "ACE") return "ACE";
  return upper;
}

function toOptionalNum(val: unknown): number | undefined {
  if (val === null || val === undefined || val === "") return undefined;
  const num = Number(val);
  return Number.isFinite(num) ? num : undefined;
}

function normalizePlanList(rawList: unknown): TravelPlanItemOption[] {
  if (!Array.isArray(rawList)) return [];
  const seen = new Set<string>();
  const out: TravelPlanItemOption[] = [];

  for (const item of rawList) {
    const planName =
      typeof item === "string"
        ? item.trim()
        : String(
            item?.plan_name ?? item?.planName ?? item?.name ?? ""
          ).trim();
    if (!planName) continue;

    const dedupeKey = planName.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    out.push({
      plan_name: planName,
      plan_code:
        typeof item === "object" && item
          ? String(item.plan_code ?? item.planCode ?? item.uuid ?? planName)
          : planName,
      raw: typeof item === "object" && item ? item : undefined,
    });
  }

  return out;
}

function normalizeAreaList(rawList: unknown): string[] {
  if (!Array.isArray(rawList)) return [];
  const seen = new Set<string>();
  const out: string[] = [];

  for (const item of rawList) {
    const areaName =
      typeof item === "string"
        ? item.trim()
        : String(
            item?.area_name ??
              item?.areaName ??
              item?.name ??
              item?.label ??
              ""
          ).trim();
    if (!areaName) continue;
    const key = areaName.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(areaName);
  }
  return out;
}

export function normalizeTravelCovers(rawCovers: unknown): TravelPlanCoverItem[] {
  if (!Array.isArray(rawCovers)) return [];
  return rawCovers
    .map((c: any) => ({
      benefit: String(
        c?.benefit ?? c?.cover_name ?? c?.coverName ?? c?.name ?? "Benefit"
      ).trim(),
      limit: String(
        c?.limit ?? c?.sum_insured ?? c?.sumInsured ?? c?.coverage ?? "Included"
      ).trim(),
      deductible: String(c?.deductible ?? c?.excess ?? "Nil").trim(),
      raw: typeof c === "object" && c ? c : undefined,
    }))
    .filter((c) => Boolean(c.benefit));
}

function normalizeTravelPlanDetail(raw: any): TravelPlanDetailItem {
  return {
    area_name: String(
      raw?.area_name ??
        raw?.areaName ??
        raw?.geographical_cover ??
        raw?.area ??
        "Worldwide"
    ).trim(),
    min_age: toOptionalNum(raw?.min_age ?? raw?.minAge),
    max_age: toOptionalNum(raw?.max_age ?? raw?.maxAge),
    min_days: toOptionalNum(raw?.min_days ?? raw?.minDays),
    max_days: toOptionalNum(raw?.max_days ?? raw?.maxDays),
    sum_insured: raw?.sum_insured ? String(raw.sum_insured) : undefined,
    raw: typeof raw === "object" && raw ? raw : undefined,
  };
}

/**
 * Fetches Bajaj Travel plans grouped by ACE / NON ACE categories and area plans.
 */
export async function fetchBajajTravelPlans(): Promise<TravelPlansResponse> {
  try {
    const res = await apiClient.get<any>(POLICY_ENDPOINTS.BAJAJ_TRAVEL_PLANS);
    if (!res.success || !res.data) {
      return { data: DEFAULT_TRAVEL_PLANS_DATA };
    }

    const rawData = res.data?.data ?? res.data ?? {};
    const rawCats = Array.isArray(rawData?.plan_category)
      ? rawData.plan_category
      : ["NON ACE", "ACE"];

    const normalizedCats = Array.from(
      new Set<string>(
        rawCats
          .map((c: any) => normalizeTravelPlanCategory(String(c)))
          .filter((c: string): c is string => Boolean(c))
      )
    );

    const acePlans = normalizePlanList(rawData?.ace_plans);
    const nonAcePlans = normalizePlanList(
      rawData?.non_ace_plans ?? rawData?.basic_plans
    );
    const areaPlans = normalizeAreaList(rawData?.area_plans);

    // If API responded with an unexpected array instead of object groups, fallback gracefully
    if (acePlans.length === 0 && nonAcePlans.length === 0) {
      return { data: DEFAULT_TRAVEL_PLANS_DATA };
    }

    return {
      data: {
        plan_category:
          normalizedCats.length > 0 ? normalizedCats : ["NON ACE", "ACE"],
        ace_plans:
          acePlans.length > 0 ? acePlans : DEFAULT_TRAVEL_PLANS_DATA.ace_plans,
        non_ace_plans:
          nonAcePlans.length > 0
            ? nonAcePlans
            : DEFAULT_TRAVEL_PLANS_DATA.non_ace_plans,
        basic_plans: nonAcePlans,
        area_plans:
          areaPlans.length > 0
            ? areaPlans
            : DEFAULT_TRAVEL_PLANS_DATA.area_plans,
        raw: rawData,
      },
    };
  } catch {
    return { data: DEFAULT_TRAVEL_PLANS_DATA };
  }
}

/**
 * Fetches area-wise plan limits (`plan_details`) and benefit schedule (`covers`) for a plan.
 */
export async function fetchBajajTravelPlanDetails(
  planName: string
): Promise<TravelPlanDetailsResponse> {
  const cleanName = planName.trim();
  const fallbackCatalog = DEFAULT_BAJAJ_TRAVEL_PLANS.find(
    (p) => p.planName.toLowerCase() === cleanName.toLowerCase()
  );

  const buildFallback = (): TravelPlanDetailsResponse => ({
    data: {
      plan_details: fallbackCatalog?.plan_details ?? [
        {
          area_name: "Worldwide",
          min_age: 0,
          max_age: 70,
          min_days: 1,
          max_days: 180,
        },
      ],
      covers: fallbackCatalog?.covers ?? [],
    },
  });

  if (!cleanName) {
    return { data: { plan_details: [], covers: [] } };
  }

  try {
    const res = await apiClient.get<any>(
      POLICY_ENDPOINTS.BAJAJ_TRAVEL_PLAN_DETAILS,
      { params: { travel_plan: cleanName, plan_name: cleanName } }
    );
    if (!res.success || !res.data) {
      return buildFallback();
    }

    const d = res.data?.data ?? res.data ?? {};
    const rawDetails = Array.isArray(d?.plan_details)
      ? d.plan_details
      : Array.isArray(d)
        ? d
        : [];
    const plan_details = rawDetails.map(normalizeTravelPlanDetail);
    const covers = normalizeTravelCovers(
      d?.covers ?? d?.cover_list ?? d?.benefits
    );

    if (plan_details.length === 0 && covers.length === 0) {
      return buildFallback();
    }

    return {
      data: {
        plan_details:
          plan_details.length > 0
            ? plan_details
            : buildFallback().data.plan_details,
        covers: covers.length > 0 ? covers : buildFallback().data.covers,
        raw: d,
      },
    };
  } catch {
    return buildFallback();
  }
}

export function buildBajajTravelQuotePayload(
  data: TravelFormData,
  currentPlanDetail?: TravelPlanDetailItem | null
): Record<string, any> {
  const normalizedCat =
    normalizeTravelPlanCategory(data.journey.planCategory) || "NON ACE";
  const primaryCountry = data.journey.destinationCountry[0] || "";

  return {
    company_type: "BAJAJ",
    product_category: "TRAVEL",
    policy_type: data.policyType,
    plan_category: normalizedCat,
    travel_plan: data.journey.planName,
    plan_name: data.journey.planName,
    area_plan: data.journey.geographicalCover,
    geographical_cover: data.journey.geographicalCover,
    destination_country: data.journey.destinationCountry,
    country_name: primaryCountry,
    start_date: data.journey.startDate,
    end_date: data.journey.endDate,
    number_of_days: Number(data.journey.numberOfDays) || 1,
    sum_insured:
      data.journey.sumInsured || currentPlanDetail?.sum_insured || "USD 100,000",
    bajaj_json: {
      plan_category: normalizedCat,
      travel_plan: data.journey.planName,
      area_plan: data.journey.geographicalCover,
      destination_country: data.journey.destinationCountry,
      country_name: primaryCountry,
      fromDate: data.journey.startDate,
      toDate: data.journey.endDate,
      number_of_days: Number(data.journey.numberOfDays) || 1,
      policy_type: data.policyType,
      sum_insured:
        data.journey.sumInsured ||
        currentPlanDetail?.sum_insured ||
        "USD 100,000",
    },
    travellers: data.travellers.map((t, index) => ({
      sr_no: index + 1,
      is_head: Boolean(t.isHead),
      title: t.title,
      first_name: t.firstName.trim().toUpperCase(),
      middle_name: t.middleName.trim().toUpperCase(),
      last_name: t.lastName.trim().toUpperCase(),
      gender: t.gender,
      relation: t.relation,
      date_of_birth: t.dateOfBirth,
      passport_number: t.passportNumber.trim().toUpperCase(),
      mobile: t.mobile.replace(/\D/g, ""),
    })),
    proposer: {
      proposer_type: data.proposer.proposerType,
      title: data.proposer.title,
      first_name: data.proposer.firstName.trim().toUpperCase(),
      middle_name: data.proposer.middleName.trim().toUpperCase(),
      last_name: data.proposer.lastName.trim().toUpperCase(),
      date_of_birth: data.proposer.dateOfBirth,
      gender: data.proposer.gender,
      relation: data.proposer.relation,
      mobile: data.proposer.mobile.replace(/\D/g, ""),
      pin_code: data.proposer.pinCode.replace(/\D/g, ""),
      city: data.proposer.city || "",
      state: data.proposer.state || "",
      email: data.proposer.email || "",
    },
  };
}

export function parseBajajTravelQuoteResponse(
  rawRes: any,
  formData: TravelFormData,
  originalPayload?: Record<string, any>
): TravelQuotePreviewData {
  const d = rawRes?.data?.data ?? rawRes?.data ?? rawRes ?? {};
  const total =
    Number(
      d?.total_payable_premium ??
        d?.total_premium ??
        d?.final_premium ??
        d?.totalPremium ??
        d?.premium ??
        0
    ) || 0;
  const base =
    Number(d?.basic_premium ?? d?.base_premium ?? d?.basePremium ?? 0) ||
    Math.round(total / 1.18);
  const gst =
    Number(d?.gst ?? d?.tax_amount ?? d?.gstAmount ?? 0) ||
    Math.max(0, total - base);

  const coverList = normalizeTravelCovers(d?.cover_list);
  const optionalCoverList = normalizeTravelCovers(d?.optional_cover_list);

  return {
    quotationNo:
      String(
        d?.quotation_no ?? d?.quotationNo ?? d?.unique_code ?? ""
      ).trim() || undefined,
    travelRefNo:
      String(
        d?.travel_ref_no ?? d?.travelRefNo ?? d?.referenceno ?? ""
      ).trim() || undefined,
    travel_plan:
      String(
        d?.travel_plan ??
          originalPayload?.bajaj_json?.travel_plan ??
          formData.journey.planName
      ).trim() || formData.journey.planName,
    area_plan:
      String(
        d?.area_plan ??
          originalPayload?.bajaj_json?.area_plan ??
          formData.journey.geographicalCover
      ).trim() || formData.journey.geographicalCover,
    totalPremium: total,
    basePremium: base,
    gstAmount: gst,
    sumInsured: String(
      d?.sum_insured ?? formData.journey.sumInsured ?? "USD 100,000"
    ),
    currency: String(d?.currency ?? "INR"),
    planName: formData.journey.planName,
    planCategory: normalizeTravelPlanCategory(formData.journey.planCategory),
    geographicalCover: formData.journey.geographicalCover,
    destinationCountry: formData.journey.destinationCountry,
    startDate: formData.journey.startDate,
    endDate: formData.journey.endDate,
    numberOfDays: Number(formData.journey.numberOfDays) || 1,
    policyType: formData.policyType,
    travellers: formData.travellers,
    proposer: formData.proposer,
    cover_list: coverList.length > 0 ? coverList : undefined,
    optional_cover_list:
      optionalCoverList.length > 0 ? optionalCoverList : undefined,
    quoteData: d,
    originalPayload,
    rawResponse: d,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Reconstructs form state from saved submission payload & API quote response for Edit Quotation flow.
 */
export function reconstructFormDataFromPayload(
  originalPayload?: Record<string, any> | null,
  quoteData?: Record<string, any> | null,
  fallbackFormData?: TravelFormData | null
): TravelFormData | null {
  if (!originalPayload && !quoteData && !fallbackFormData) return null;

  const bj = originalPayload?.bajaj_json ?? {};
  const rawCategory =
    bj?.plan_category ??
    originalPayload?.plan_category ??
    quoteData?.plan_category ??
    fallbackFormData?.journey?.planCategory ??
    "NON ACE";
  const planCategory = normalizeTravelPlanCategory(rawCategory) || "NON ACE";

  const planName = String(
    bj?.travel_plan ??
      quoteData?.travel_plan ??
      originalPayload?.travel_plan ??
      originalPayload?.plan_name ??
      fallbackFormData?.journey?.planName ??
      ""
  ).trim();

  const geographicalCover = String(
    bj?.area_plan ??
      quoteData?.area_plan ??
      originalPayload?.area_plan ??
      originalPayload?.geographical_cover ??
      fallbackFormData?.journey?.geographicalCover ??
      ""
  ).trim();

  const rawDest =
    bj?.destination_country ??
    originalPayload?.destination_country ??
    quoteData?.destination_country ??
    fallbackFormData?.journey?.destinationCountry;
  const destinationCountry: string[] = Array.isArray(rawDest)
    ? rawDest.map((c) => String(c).trim()).filter(Boolean)
    : typeof rawDest === "string" && rawDest.trim()
      ? rawDest
          .split(",")
          .map((c) => c.trim())
          .filter(Boolean)
      : [];

  const startDate = String(
    bj?.fromDate ??
      quoteData?.fromDate ??
      originalPayload?.start_date ??
      fallbackFormData?.journey?.startDate ??
      ""
  ).trim();
  const endDate = String(
    bj?.toDate ??
      quoteData?.toDate ??
      originalPayload?.end_date ??
      fallbackFormData?.journey?.endDate ??
      ""
  ).trim();

  const recalculatedDays =
    startDate && endDate ? calculateDurationInDays(startDate, endDate) : 0;
  const numberOfDays =
    recalculatedDays > 0
      ? recalculatedDays
      : Number(
          bj?.number_of_days ??
            originalPayload?.number_of_days ??
            fallbackFormData?.journey?.numberOfDays ??
            1
        ) || 1;

  const rawTravellers = Array.isArray(originalPayload?.travellers)
    ? originalPayload.travellers
    : fallbackFormData?.travellers ?? [];

  const travellers: TravelTravellerData[] = rawTravellers.map(
    (t: any, idx: number) => ({
      id: String(t?.id || `traveller-${idx + 1}`),
      isHead: Boolean(t?.isHead ?? t?.is_head ?? idx === 0),
      title: String(t?.title ?? ""),
      firstName: String(t?.firstName ?? t?.first_name ?? ""),
      middleName: String(t?.middleName ?? t?.middle_name ?? ""),
      lastName: String(t?.lastName ?? t?.last_name ?? ""),
      gender: String(t?.gender ?? ""),
      relation: String(t?.relation ?? ""),
      dateOfBirth: String(t?.dateOfBirth ?? t?.date_of_birth ?? ""),
      passportNumber: String(t?.passportNumber ?? t?.passport_number ?? ""),
      mobile: String(t?.mobile ?? ""),
    })
  );

  const rawProp = originalPayload?.proposer ?? fallbackFormData?.proposer ?? {};

  return {
    policyType: String(
      originalPayload?.policy_type ??
        bj?.policy_type ??
        fallbackFormData?.policyType ??
        "INDIVIDUAL"
    ),
    journey: {
      planCategory,
      planName,
      geographicalCover,
      destinationCountry,
      countryName: destinationCountry[0] || "",
      startDate,
      endDate,
      numberOfDays,
      sumInsured: String(
        bj?.sum_insured ??
          originalPayload?.sum_insured ??
          fallbackFormData?.journey?.sumInsured ??
          ""
      ),
    },
    travellers,
    proposer: {
      proposerType: String(
        rawProp?.proposerType ?? rawProp?.proposer_type ?? "INDIVIDUAL"
      ),
      title: String(rawProp?.title ?? ""),
      firstName: String(rawProp?.firstName ?? rawProp?.first_name ?? ""),
      middleName: String(rawProp?.middleName ?? rawProp?.middle_name ?? ""),
      lastName: String(rawProp?.lastName ?? rawProp?.last_name ?? ""),
      dateOfBirth: String(
        rawProp?.dateOfBirth ?? rawProp?.date_of_birth ?? ""
      ),
      gender: String(rawProp?.gender ?? ""),
      relation: String(rawProp?.relation ?? "SELF"),
      mobile: String(rawProp?.mobile ?? ""),
      pinCode: String(rawProp?.pinCode ?? rawProp?.pin_code ?? ""),
      city: String(rawProp?.city ?? ""),
      state: String(rawProp?.state ?? ""),
      email: String(rawProp?.email ?? ""),
    },
  };
}

export function useBajajTravelPlans() {
  return useQuery({
    queryKey: ["bajaj-travel", "plans"],
    staleTime: 10 * 60 * 1000,
    queryFn: fetchBajajTravelPlans,
  });
}

export const useBajajTravelPlansQuery = useBajajTravelPlans;

export function useBajajTravelPlanDetails(planName: string, enabled = true) {
  return useQuery({
    queryKey: ["bajaj-travel", "plan-details", planName.trim()],
    enabled: Boolean(planName.trim()) && enabled,
    staleTime: 10 * 60 * 1000,
    queryFn: () => fetchBajajTravelPlanDetails(planName),
  });
}

export const useBajajTravelPlanDetailsQuery = useBajajTravelPlanDetails;

export function useCreateBajajTravelQuoteMutation() {
  return useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      const res = await apiClient.post<any>(
        POLICY_ENDPOINTS.BAJAJ_TRAVEL_POLICY,
        payload
      );
      if (!res.success) {
        throw new Error(
          res.message || "Unable to generate Bajaj Travel quotation."
        );
      }
      return res;
    },
  });
}

/**
 * Downloads a Bajaj Travel Policy/Quotation PDF via the backend download endpoint.
 */
export async function downloadBajajTravelPdf(
  params: Record<string, string | number | undefined>
): Promise<{ url: string; isBlob: boolean }> {
  const baseUrl = (getEffectiveApiBaseUrl() || APP_ENV.apiBaseUrl).replace(
    /\/$/,
    ""
  );
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      query.set(k, String(v));
    }
  });
  const token = getStoredToken();
  const res = await fetch(
    `${baseUrl}${POLICY_ENDPOINTS.BAJAJ_TRAVEL_PDF}?${query.toString()}`,
    {
      method: "GET",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }
  );
  if (!res.ok) {
    throw new Error("Unable to download Bajaj Travel PDF.");
  }
  const contentType = res.headers.get("content-type") || "";
  if (
    contentType.includes("application/pdf") ||
    contentType.includes("octet-stream")
  ) {
    const blob = await res.blob();
    return { url: URL.createObjectURL(blob), isBlob: true };
  }
  const json = await res.json().catch(() => ({}));
  const d = json?.data ?? json ?? {};
  const pdfUrl = String(d?.pdf_url || d?.aws_path || d?.url || "").trim();
  if (pdfUrl.startsWith("http")) {
    return { url: pdfUrl, isBlob: false };
  }
  throw new Error("Travel PDF is not available yet.");
}
