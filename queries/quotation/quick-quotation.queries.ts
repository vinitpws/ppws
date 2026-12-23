import { useMutation, useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { isValidPincode } from "@/lib/regex";
import {
  getSessionWithExpiry,
  removeSessionKey,
  setSessionWithExpiry,
} from "@/helpers/session.helper";
import { LEADER_ENDPOINTS } from "@/lib/api/endpoints/leader.endpoints";
import { MASTER_ENDPOINTS } from "@/lib/api/endpoints/master.endpoints";
import { QUOTATION_ENDPOINTS } from "@/lib/api/endpoints/quotation.endpoints";
import type {
  BajajPreviewSessionState,
  BajajQuickFormValues,
  BajajRiderOption,
  GCPreviewSessionState,
  GCQuickFormValues,
  ParsedBajajQuickQuote,
  ParsedGCQuickMember,
  ParsedGCQuickQuote,
  PincodeApiResponse,
  QuotationCategoryOption,
  QuotationCompanyOption,
  QuotationProductOption,
  QuotationSubProductOption,
  QuotationSumInsuredOption,
  RiskManagerOption,
} from "@/types/quick-quotation";

/* -------------------------------------------------------------------------- */
/* Session Persistence Keys (No DB Storage for Quick Quotes)                   */
/* -------------------------------------------------------------------------- */

const SESSION_KEYS = {
  GC_FORM: "gc_quick_quotation_form_data",
  GC_PREVIEW: "gc_quick_quotation_preview_state",
  BAJAJ_FORM: "bajaj_quick_quotation_form_data",
  BAJAJ_PREVIEW: "bajaj_quick_quotation_preview_state",
} as const;

export { getSessionWithExpiry, setSessionWithExpiry };

function writeStorage(key: string, value: unknown) {
  setSessionWithExpiry(key, value);
}

function readStorage<T>(key: string): T | null {
  return getSessionWithExpiry<T>(key);
}

export function clearBajajQuickSession(): void {
  removeSessionKey(SESSION_KEYS.BAJAJ_FORM);
  removeSessionKey(SESSION_KEYS.BAJAJ_PREVIEW);
}

export function saveGcFormDraft(draft: {
  formData: GCQuickFormValues;
  originalPayload?: Record<string, any>;
}) {
  writeStorage(SESSION_KEYS.GC_FORM, draft);
}

export function readGcFormDraft(): {
  formData: GCQuickFormValues;
  originalPayload?: Record<string, any>;
} | null {
  return readStorage(SESSION_KEYS.GC_FORM);
}

export function saveGcPreviewSession(state: GCPreviewSessionState) {
  writeStorage(SESSION_KEYS.GC_PREVIEW, state);
}

export function readGcPreviewSession(): GCPreviewSessionState | null {
  return readStorage<GCPreviewSessionState>(SESSION_KEYS.GC_PREVIEW);
}

export function saveBajajFormDraft(draft: {
  formData: BajajQuickFormValues;
  originalPayload?: Record<string, any>;
}) {
  writeStorage(SESSION_KEYS.BAJAJ_FORM, draft);
}

export function readBajajFormDraft(): {
  formData: BajajQuickFormValues;
  originalPayload?: Record<string, any>;
} | null {
  return readStorage(SESSION_KEYS.BAJAJ_FORM);
}

export function saveBajajPreviewSession(state: BajajPreviewSessionState) {
  writeStorage(SESSION_KEYS.BAJAJ_PREVIEW, state);
}

export function readBajajPreviewSession(): BajajPreviewSessionState | null {
  return readStorage<BajajPreviewSessionState>(SESSION_KEYS.BAJAJ_PREVIEW);
}

/* -------------------------------------------------------------------------- */
/* Response Parsers                                                            */
/* -------------------------------------------------------------------------- */

function extractList(raw: any): any[] {
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.data)) return raw.data;
  if (Array.isArray(raw?.rows)) return raw.rows;
  if (Array.isArray(raw?.list)) return raw.list;
  if (Array.isArray(raw?.items)) return raw.items;
  return [];
}

function unwrapVal(val: unknown): string {
  if (Array.isArray(val)) {
    return val.length > 0 && val[0] != null ? String(val[0]) : "";
  }
  return val != null ? String(val) : "";
}

function unwrapNum(val: unknown): number {
  const s = unwrapVal(val).replace(/[₹,\s]/g, "");
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

export function parseGcQuickQuoteResponse(rawInput: any): ParsedGCQuickQuote {
  const outer = Array.isArray(rawInput)
    ? rawInput[0]
    : Array.isArray(rawInput?.data)
      ? rawInput.data[0]
      : rawInput?.data || rawInput || {};

  const inputParams = Array.isArray(outer?.InputParameters)
    ? outer.InputParameters[0]
    : outer?.InputParameters || {};

  const outputRes = Array.isArray(outer?.OutputRes)
    ? outer.OutputRes[0]
    : outer?.OutputRes || outer || {};

  const beneficiaryContainer = Array.isArray(inputParams?.BeneficiaryDetails)
    ? inputParams.BeneficiaryDetails[0]
    : inputParams?.BeneficiaryDetails || {};

  const rawMembers: any[] = Array.isArray(beneficiaryContainer?.Member)
    ? beneficiaryContainer.Member
    : Array.isArray(outer?.members)
      ? outer.members
      : [];

  const members: ParsedGCQuickMember[] = rawMembers.map((m, idx) => ({
    memberId: unwrapVal(m?.MemberId) || String(idx + 1),
    coverType: unwrapVal(m?.CoverType) || "",
    insuredName: unwrapVal(m?.InsuredName) || `Member ${idx + 1}`,
    age: unwrapVal(m?.Age) || "",
    height: unwrapVal(m?.Height) || "",
    weight: unwrapVal(m?.Weight) || "",
    bmi: unwrapVal(m?.BMI) || "",
    sumInsured: unwrapVal(m?.SumInsured) || "0",
    gender: unwrapVal(m?.InsuredGender) || "M",
    dob: unwrapVal(m?.InsuredDob) || "",
    relation: unwrapVal(m?.Relation) || "SELF",
    beneBasePremium: unwrapNum(m?.BeneBasePremium),
    perPersonPremium: unwrapNum(m?.PerPersonPremium),
    floaterDiscount: unwrapNum(m?.FloaterDiscount),
    floaterDiscountRate: unwrapNum(m?.FloaterDiscountRate),
    smokingLoading: unwrapNum(m?.SmokingLoading),
    gutkhaLoading: unwrapNum(m?.GutkhaLoading),
    bmiLoadingAmount: unwrapNum(m?.BMILoadAmount),
  }));

  const premWithoutServiceTax = unwrapNum(
    outputRes?.PremWithoutServTax ?? outputRes?.net_premium ?? outputRes?.base_premium
  );
  const premWithServTax = unwrapNum(
    outputRes?.PremWithServTax ?? outputRes?.total_premium ?? outputRes?.final_premium
  );
  const premiumAmt = unwrapNum(outputRes?.PremiumAmt ?? premWithServTax);
  const basePremium = unwrapNum(outputRes?.BasePremium ?? outputRes?.TermPremium);

  return {
    basePremium: basePremium || premWithoutServiceTax,
    termPremium: unwrapNum(outputRes?.TermPremium) || basePremium,
    longTermDiscountRate: unwrapNum(outputRes?.LngTrmDiscRate),
    longTermDiscount: unwrapNum(outputRes?.LngTrmDisc),
    premWithoutServiceTax,
    smokingPercentage: unwrapNum(outputRes?.SmokingPercentage),
    smokingLoading: unwrapNum(outputRes?.SmokingLoading),
    gutkhaPercentage: unwrapNum(outputRes?.GutkhaPercentage),
    gutkhaLoading: unwrapNum(outputRes?.GutkhaLoading),
    premWithLoad: unwrapNum(outputRes?.PremWithLoad) || premWithoutServiceTax,
    totalInstallment: unwrapNum(outputRes?.TtlInstallment) || 1,
    premiumAmt,
    serviceTaxRate: unwrapNum(outputRes?.ServiceTaxRate),
    serviceTax: unwrapNum(outputRes?.ServiceTax ?? outputRes?.tax_amount),
    finalPremium: premWithServTax || premiumAmt || premWithoutServiceTax,
    duration: unwrapVal(inputParams?.Duration) || "1",
    installments: unwrapVal(inputParams?.Installments) || "FULL",
    policyType: unwrapVal(inputParams?.PolicyType) || "",
    errorMsg: unwrapVal(outputRes?.ErrorMsg),
    members,
    raw: rawInput,
  };
}

export function parseBajajQuickQuoteResponse(
  rawInput: any
): ParsedBajajQuickQuote {
  const d =
    rawInput?.data && !Array.isArray(rawInput.data) ? rawInput.data : rawInput || {};
  const genpremdtls = d?.raw_response?.genpremdtls || {};
  const errorList = Array.isArray(d?.raw_response?.errorlistres)
    ? d.raw_response.errorlistres
    : [];
  const errCode = String(d?.raw_response?.errorcoderes ?? "0");
  const errText =
    errCode !== "0"
      ? String(errorList[0]?.errtext || d?.message || "Bajaj quotation failed")
      : "";

  const basePremium =
    Number(d?.base_premium ?? genpremdtls?.basepremium ?? 0) || 0;
  const netPremium =
    Number(d?.net_premium ?? genpremdtls?.netpremium ?? basePremium) || 0;
  const taxAmount =
    Number(d?.tax_amount ?? genpremdtls?.servicetaxamt ?? 0) || 0;
  const finalPremium =
    Number(d?.final_premium ?? genpremdtls?.finalpremium ?? netPremium) || 0;
  const totalPremium =
    Number(d?.total_premium ?? genpremdtls?.totalpremium ?? finalPremium) || 0;
  const loadingAmount =
    Number(d?.loading_amount ?? genpremdtls?.loadingamt ?? 0) || 0;
  const discountAmount =
    Number(d?.discount_amount ?? genpremdtls?.discountamt ?? 0) || 0;

  return {
    quotationNumber: String(
      d?.quotation_number || genpremdtls?.quoteno || d?.transaction_id || ""
    ),
    transactionId: String(
      d?.transaction_id || d?.raw_response?.transactionid || ""
    ),
    basePremium,
    netPremium,
    taxAmount,
    finalPremium: finalPremium || totalPremium,
    totalPremium: totalPremium || finalPremium,
    loadingAmount,
    discountAmount,
    errorMessage: errText,
    raw: rawInput,
  };
}

/* -------------------------------------------------------------------------- */
/* API Functions                                                               */
/* -------------------------------------------------------------------------- */

export async function getQuotationCompanies(): Promise<QuotationCompanyOption[]> {
  const res = await apiClient.get<any>(QUOTATION_ENDPOINTS.COMPANY);
  if (!res.success) {
    throw new Error(res.message || "Failed to load insurance companies");
  }
  const rows = extractList(res.data);
  const mapped: QuotationCompanyOption[] = rows.map((c: any) => {
    const name = String(
      c?.insurance_company_name || c?.company_name || c?.name || ""
    ).trim();
    const upper = `${name} ${c?.short_name || ""}`.toUpperCase();
    return {
      uuid: String(c?.uuid || c?.id || ""),
      insurance_company_name: name,
      short_name: String(c?.short_name || "").trim(),
      company_logo: c?.company_logo || c?.logo || undefined,
      insurance_type: c?.insurance_type || "HEALTH",
      status: c?.status || "ACTIVE",
      isBajaj: upper.includes("BAJAJ"),
      isGenerali: upper.includes("GENERALI") || upper.includes("FUTURE"),
    };
  });

  // Order Generali first, then Bajaj, then any remaining active companies
  return mapped.sort((a, b) => {
    const score = (item: QuotationCompanyOption) =>
      item.isGenerali ? 0 : item.isBajaj ? 1 : 2;
    return score(a) - score(b);
  });
}

export async function getQuotationCategories(): Promise<QuotationCategoryOption[]> {
  const res = await apiClient.get<any>(QUOTATION_ENDPOINTS.CATEGORY);
  if (!res.success) {
    throw new Error(res.message || "Failed to load product categories");
  }
  return extractList(res.data).map((c: any) => ({
    uuid: String(c?.uuid || c?.id || ""),
    product_category_name: String(
      c?.product_category_name || c?.category_name || c?.name || ""
    ).trim(),
    status: c?.status || "ACTIVE",
  }));
}

export async function getQuotationProduct(
  productCategoryUuid: string,
  insuranceCompanyUuid: string
): Promise<QuotationProductOption[]> {
  const res = await apiClient.get<any>(QUOTATION_ENDPOINTS.PRODUCT, {
    params: {
      product_category_uuid: productCategoryUuid,
      insurance_company_uuid: insuranceCompanyUuid,
    },
  });
  if (!res.success) {
    throw new Error(res.message || "Failed to load products");
  }
  return extractList(res.data).map((p: any) => ({
    uuid: String(p?.uuid || p?.id || ""),
    product_name: String(p?.product_name || p?.name || "").trim(),
    insurance_company_uuid: p?.insurance_company_uuid,
    product_category_uuid: p?.product_category_uuid,
    status: p?.status || "ACTIVE",
    raw: p,
  }));
}

export async function getQuotationSubProduct(
  productUuid: string
): Promise<QuotationSubProductOption[]> {
  const res = await apiClient.get<any>(QUOTATION_ENDPOINTS.SUB_PRODUCT, {
    params: {
      product_uuid: productUuid,
    },
  });
  if (!res.success) {
    throw new Error(res.message || "Failed to load sub-products");
  }
  return extractList(res.data).map((s: any) => ({
    uuid: String(s?.uuid || s?.id || ""),
    sub_product_name: String(s?.sub_product_name || s?.name || "").trim(),
    product_uuid: s?.product_uuid || productUuid,
    status: s?.status || "ACTIVE",
    raw: s,
  }));
}

function normalizeRawSumInsured(raw: string): string {
  const cleaned = raw.replace(/[₹,\s]/g, "").trim();
  const numericOnly = Number(cleaned);
  if (Number.isFinite(numericOnly) && numericOnly > 0) {
    return String(Math.round(numericOnly));
  }
  const upper = raw.toUpperCase();
  const numMatch = /(\d+(?:\.\d+)?)/.exec(upper);
  if (!numMatch) return cleaned;
  const val = Number(numMatch[1]);
  if (upper.includes("CR")) return String(Math.round(val * 10000000));
  if (upper.includes("LAC") || upper.includes("LAKH") || upper.endsWith("L")) {
    return String(Math.round(val * 100000));
  }
  return cleaned;
}

export async function getQuotationSumInsured(
  subProductUuid: string
): Promise<QuotationSumInsuredOption[]> {
  const res = await apiClient.get<any>(QUOTATION_ENDPOINTS.SUM_INSURED, {
    params: {
      sub_product_uuid: subProductUuid,
    },
  });
  if (!res.success) {
    throw new Error(res.message || "Failed to load sum insured options");
  }
  return extractList(res.data)
    .map((item: any, idx: number) => {
      const rawVal =
        typeof item === "object"
          ? String(
              item?.total_sum ??
                item?.sum_insured ??
                item?.amount ??
                item?.value ??
                item?.name ??
                ""
            ).trim()
          : String(item ?? "").trim();
      const plainNumericStr = normalizeRawSumInsured(rawVal);
      const num = Number(plainNumericStr);
      const label =
        !isNaN(num) && num > 0
          ? `₹${num.toLocaleString("en-IN")}`
          : rawVal || "Standard";
      return {
        uuid: String(item?.uuid || item?.id || `${plainNumericStr}_${idx}`),
        sum_insured: plainNumericStr,
        label,
        value: plainNumericStr,
      };
    })
    .filter((o) => Boolean(o.value));
}

export async function createQuickQuotation(
  payload: Record<string, any>
): Promise<any> {
  const res = await apiClient.post<any>(
    QUOTATION_ENDPOINTS.QUICK_QUOTATION,
    payload
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to calculate quick quotation");
  }
  return res.data;
}

export async function getBajajPincodeApi(
  pincode: string
): Promise<PincodeApiResponse> {
  const cleanPin = pincode.trim();
  const res = await apiClient.get<any>(
    `${MASTER_ENDPOINTS.PINCODE}/${encodeURIComponent(cleanPin)}`
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to lookup pincode");
  }
  return (res.data ?? {}) as PincodeApiResponse;
}

export function resolveBajajRiderFlagKey(name: string, code?: string): string {
  const haystack = `${name} ${code || ""}`.toLowerCase();
  if (haystack.includes("major illness") || haystack.includes("addon24")) return "addon24";
  if (haystack.includes("air ambulance") || haystack.includes("addon25")) return "addon25";
  if (
    haystack.includes("critical") ||
    haystack.includes("hospital cash") ||
    haystack.includes("addon23")
  ) {
    return "addon23";
  }
  if (haystack.includes("ageshield") || haystack.includes("age shield")) return "ageShield";
  if (haystack.includes("international cover")) return "internationalCover";
  if (haystack.includes("global")) return "globalCover";
  if (haystack.includes("consumable")) return "consumablesPlus";
  if (haystack.includes("limitless")) return "healthLimitless";
  if (
    haystack.includes("steup") ||
    haystack.includes("step up") ||
    haystack.includes("stepup")
  ) {
    return "stepUpBenefit";
  }
  if (haystack.includes("nri") || haystack.includes("nrinsure")) return "nRInsure";
  if (haystack.includes("instashield") || haystack.includes("insta shield")) return "instaShield";
  if (haystack.includes("smart tenure")) return "smartTenure";
  if (haystack.includes("external medical")) return "costOfPrescribedExternalMedicalAid1";
  return code || name.replace(/[^a-zA-Z0-9]/g, "_").toLowerCase();
}

export async function getBajajRidersDropdown(
  subProductUuid: string
): Promise<BajajRiderOption[]> {
  const cleanUuid = subProductUuid.trim();
  const res = await apiClient.get<any>(
    `${QUOTATION_ENDPOINTS.QUOTATION_RIDERS}/${encodeURIComponent(cleanUuid)}`
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to load riders");
  }
  return extractList(res.data).map((r: any, idx: number) => {
    const name = String(
      r?.rider_name || r?.name || r?.title || r?.addon_name || `Rider ${idx + 1}`
    ).trim();
    const code = String(r?.rider_code || r?.code || r?.key || "").trim();
    return {
      uuid: String(r?.uuid || r?.id || code || `${idx}`),
      name,
      code,
      flagKey: resolveBajajRiderFlagKey(name, code),
      sum_insured: r?.sum_insured ? String(r.sum_insured) : undefined,
      description: r?.description ? String(r.description) : undefined,
      raw: r,
    };
  });
}

export async function GetRiskManagerList(
  search?: string,
  status?: string
): Promise<RiskManagerOption[]> {
  const res = await apiClient.get<any>(LEADER_ENDPOINTS.RISK_MANAGERS_LIST, {
    params: {
      ...(search ? { search } : {}),
      ...(status ? { status } : {}),
    },
  });
  if (!res.success) {
    throw new Error(res.message || "Failed to load risk managers");
  }
  return extractList(res.data)
    .map((rm: any) => {
      const nameParts = [
        rm?.first_name,
        rm?.middle_name,
        rm?.last_name,
      ]
        .filter((x) => typeof x === "string" && x.trim())
        .map((x: string) => x.trim());
      const name =
        nameParts.join(" ") ||
        String(rm?.name || rm?.full_name || rm?.rm_name || "").trim();
      const rawPhone = String(
        rm?.office_mobile || rm?.mobile || rm?.phone || rm?.initial_mobile || ""
      )
        .replace(/\D/g, "")
        .slice(-10);
      const branch =
        (Array.isArray(rm?.user_branches) && rm.user_branches[0]) ||
        rm?.branch_name ||
        rm?.branch ||
        "";
      return {
        uuid: String(rm?.uuid || rm?.id || rm?.rm_uuid || ""),
        name,
        email: String(
          rm?.office_email || rm?.email || rm?.initial_email || ""
        ).trim(),
        phone: rawPhone,
        branch: String(branch || "").trim(),
      };
    })
    .filter((rm) => Boolean(rm.uuid && rm.name));
}

/* -------------------------------------------------------------------------- */
/* TanStack React Query Hooks                                                  */
/* -------------------------------------------------------------------------- */

export function useQuotationCompaniesQuery(enabled = true) {
  return useQuery({
    queryKey: ["quick-quotation", "companies"],
    enabled,
    queryFn: getQuotationCompanies,
    staleTime: 5 * 60 * 1000,
  });
}

export function useQuotationCategoriesQuery() {
  return useQuery({
    queryKey: ["quick-quotation", "categories"],
    queryFn: getQuotationCategories,
    staleTime: 5 * 60 * 1000,
  });
}

export function useQuotationProductQuery(
  productCategoryUuid: string,
  insuranceCompanyUuid: string
) {
  return useQuery({
    queryKey: [
      "quick-quotation",
      "products",
      productCategoryUuid,
      insuranceCompanyUuid,
    ],
    enabled: Boolean(productCategoryUuid && insuranceCompanyUuid),
    queryFn: () =>
      getQuotationProduct(productCategoryUuid, insuranceCompanyUuid),
    staleTime: 2 * 60 * 1000,
  });
}

export function useQuotationSubProductQuery(productUuid: string) {
  return useQuery({
    queryKey: ["quick-quotation", "sub-products", productUuid],
    enabled: Boolean(productUuid),
    queryFn: () => getQuotationSubProduct(productUuid),
    staleTime: 2 * 60 * 1000,
  });
}

export function useQuotationSumInsuredQuery(subProductUuid: string) {
  return useQuery({
    queryKey: ["quick-quotation", "sum-insured", subProductUuid],
    enabled: Boolean(subProductUuid),
    queryFn: () => getQuotationSumInsured(subProductUuid),
    staleTime: 2 * 60 * 1000,
  });
}

export function useBajajPincode(pincode: string) {
  const clean = pincode.trim();
  return useQuery<PincodeApiResponse>({
    queryKey: ["bajaj-pincode", clean],
    enabled: isValidPincode(clean),
    queryFn: () => getBajajPincodeApi(clean),
    staleTime: 60 * 60 * 1000,
    retry: 1,
  });
}

export function useBajajRiders(subProductUuid: string) {
  return useQuery({
    queryKey: ["quick-quotation", "bajaj-riders", subProductUuid],
    enabled: Boolean(subProductUuid),
    queryFn: () => getBajajRidersDropdown(subProductUuid),
    staleTime: 5 * 60 * 1000,
  });
}

export function useActiveRiskManagersQuery(enabled = true) {
  return useQuery({
    queryKey: ["quick-quotation", "risk-managers", "ACTIVE"],
    enabled,
    queryFn: () => GetRiskManagerList(undefined, "ACTIVE"),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateQuickQuotationMutation() {
  return useMutation({
    mutationFn: (payload: Record<string, any>) => createQuickQuotation(payload),
  });
}
