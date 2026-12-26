import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { UPLOAD_ENDPOINTS } from "@/lib/api/endpoints/app.endpoints";
import { LEADER_ENDPOINTS } from "@/lib/api/endpoints/leader.endpoints";
import { POLICY_ENDPOINTS } from "@/lib/api/endpoints/policy.endpoints";
import { sanitizeNonUuidText } from "@/lib/regex";
import { QUERY_KEYS } from "@/queries/query-keys";
import { GetRiskManagerList } from "@/queries/quotation/quick-quotation.queries";
import type {
  CompanyStatItem,
  PolicyActiveStatus,
  PolicyCancelPayload,
  PolicyCardsCountResponse,
  PolicyCompanyType,
  PolicyItem,
  PolicyListParams,
  PolicyListResult,
  PolicyMetricBucket,
  PolicyStatusAction,
} from "@/types/policy";

function formatNameParts(...parts: unknown[]): string {
  return parts
    .filter((p): p is string => typeof p === "string" && p.trim().length > 0)
    .map((p) => p.trim())
    .join(" ");
}

function detectCompanyType(raw: any): {
  companyType: PolicyCompanyType;
  isBajaj: boolean;
} {
  const haystack = [
    raw?.company_type,
    raw?.company_name,
    raw?.insurance_company_name,
    raw?.short_name,
    raw?.insurance_company?.insurance_company_name,
    raw?.company?.insurance_company_name,
  ]
    .filter(Boolean)
    .join(" ")
    .toUpperCase();

  if (haystack.includes("BAJAJ")) {
    return { companyType: "BAJAJ", isBajaj: true };
  }
  if (haystack.includes("GENERALI") || haystack.includes("FUTURE")) {
    return { companyType: "GENERALI_CENTRAL", isBajaj: false };
  }
  return { companyType: "OTHER", isBajaj: false };
}

function parseMetricBucket(rawVal: any, fallbackPremium?: unknown): PolicyMetricBucket {
  if (rawVal && typeof rawVal === "object") {
    return {
      count: Number(rawVal.count ?? rawVal.total ?? rawVal.value ?? 0) || 0,
      premium:
        Number(rawVal.premium ?? rawVal.amount ?? rawVal.revenue ?? fallbackPremium ?? 0) ||
        0,
    };
  }
  return {
    count: Number(rawVal ?? 0) || 0,
    premium: Number(fallbackPremium ?? 0) || 0,
  };
}

function createEmptyCompanyStat(
  overrides: Partial<CompanyStatItem> = {}
): CompanyStatItem {
  return {
    company_uuid: overrides.company_uuid,
    company_name: overrides.company_name || "All Companies",
    short_name: overrides.short_name || "TOTAL",
    company_type: overrides.company_type || "OTHER",
    pending: { count: 0, premium: 0 },
    active: { count: 0, premium: 0 },
    deactive: { count: 0, premium: 0 },
    cancel: { count: 0, premium: 0 },
    renew: { count: 0, premium: 0 },
    lapse: { count: 0, premium: 0 },
    total_policy: 0,
    ...overrides,
  };
}

function normalizeCompanyStatItem(raw: any): CompanyStatItem {
  const { companyType } = detectCompanyType(raw);
  const companyName = String(
    raw?.company_name ||
      raw?.insurance_company_name ||
      raw?.name ||
      (companyType === "BAJAJ"
        ? "Bajaj General"
        : companyType === "GENERALI_CENTRAL"
          ? "Generali Central"
          : "All Companies")
  ).trim();

  const shortName = String(
    raw?.short_name ||
      (companyType === "BAJAJ"
        ? "BAJAJ"
        : companyType === "GENERALI_CENTRAL"
          ? "GENERALI"
          : companyName)
  ).trim();

  const pending = parseMetricBucket(
    raw?.pending ?? raw?.proposal ?? raw?.in_process,
    raw?.pending_premium
  );
  const active = parseMetricBucket(
    raw?.active ?? raw?.policy ?? raw?.issued,
    raw?.active_premium
  );
  const deactive = parseMetricBucket(
    raw?.deactive ?? raw?.inactive,
    raw?.deactive_premium
  );
  const cancel = parseMetricBucket(
    raw?.cancel ?? raw?.cancelled ?? raw?.lost,
    raw?.cancel_premium
  );
  const renew = parseMetricBucket(raw?.renew, raw?.renew_premium);
  const lapse = parseMetricBucket(raw?.lapse, raw?.lapse_premium);

  const explicitTotal = Number(
    raw?.total_policy ?? raw?.total_policies ?? raw?.total ?? 0
  );

  return {
    company_uuid: raw?.company_uuid || raw?.insurance_company_uuid || raw?.uuid,
    company_name: companyName,
    short_name: shortName,
    company_type: companyType,
    pending,
    active,
    deactive,
    cancel,
    renew,
    lapse,
    total_policy:
      explicitTotal > 0
        ? explicitTotal
        : pending.count + active.count + deactive.count + cancel.count,
  };
}

export function normalizePolicy(raw: any): PolicyItem {
  const uuid = String(raw?.uuid || raw?.policy_uuid || raw?.id || raw?._id || "");
  const { companyType, isBajaj } = detectCompanyType(raw);

  const customerObj = raw?.customer || raw?.proposer || {};
  const productObj = raw?.product || {};
  const subProductObj = raw?.sub_product || raw?.subProduct || {};
  const categoryObj = raw?.product_category || raw?.category || {};
  const companyObj = raw?.insurance_company || raw?.company || {};
  const rmString =
    typeof raw?.risk_manager === "string"
      ? raw.risk_manager.replace(/\s+/g, " ").trim()
      : "";
  const rmObj =
    raw?.risk_manager && typeof raw.risk_manager === "object"
      ? raw.risk_manager
      : raw?.rm || raw?.user || {};

  const fullName =
    String(
      raw?.client_name ||
        raw?.full_name ||
        raw?.policy_holder_name ||
        raw?.customer_name ||
        raw?.proposer_name ||
        formatNameParts(
          raw?.first_name ?? customerObj?.first_name,
          raw?.middle_name ?? customerObj?.middle_name,
          raw?.last_name ?? customerObj?.last_name
        ) ||
        customerObj?.full_name ||
        "—"
    )
      .replace(/\s+/g, " ")
      .trim() || "—";

  const companyName = String(
    raw?.insurance_company_name ||
      raw?.company_name ||
      companyObj?.insurance_company_name ||
      companyObj?.company_name ||
      companyObj?.name ||
      (isBajaj
        ? "BAJAJ GENERAL INSURANCE COMPANY"
        : companyType === "GENERALI_CENTRAL"
          ? "GENERALI CENTRAL INSURANCE COMPANY"
          : "—")
  ).trim();

  const companyShortName = String(
    raw?.company_short_name ||
      raw?.short_name ||
      companyObj?.short_name ||
      (isBajaj
        ? "Bajaj General"
        : companyType === "GENERALI_CENTRAL"
          ? "Generali Central"
          : companyName)
  ).trim();

  const rmName = sanitizeNonUuidText(
    raw?.rm_name ||
      raw?.risk_manager_name ||
      raw?.assigned_rm ||
      rmString ||
      formatNameParts(rmObj?.first_name, rmObj?.middle_name, rmObj?.last_name) ||
      rmObj?.name ||
      raw?.created_by_name ||
      raw?.created_by ||
      ""
  ).replace(/\s+/g, " ");

  const rawActiveStatus = String(raw?.status ?? "ACTIVE").toUpperCase();
  const status: PolicyActiveStatus =
    rawActiveStatus === "DEACTIVE" ||
    rawActiveStatus === "INACTIVE" ||
    rawActiveStatus === "0"
      ? "DEACTIVE"
      : "ACTIVE";

  const currentStatus = String(
    raw?.ipp_type ||
      raw?.current_status ||
      raw?.policy_status ||
      raw?.proposal_status ||
      raw?.stage ||
      "PENDING"
  )
    .trim()
    .toUpperCase();

  const pdfFile =
    raw?.policy_pdf ||
    raw?.pdf_url ||
    raw?.aws_path ||
    raw?.document_url ||
    (Array.isArray(raw?.files) ? raw.files[0]?.aws_path || raw.files[0]?.url : undefined);

  const rawStep = raw?.step ?? raw?.current_step;
  const rawTotalSteps = raw?.total_steps ?? raw?.total_step;
  let stepText = rawStep !== undefined && rawStep !== null ? String(rawStep).trim() : "";
  let totalStepsText =
    rawTotalSteps !== undefined && rawTotalSteps !== null
      ? String(rawTotalSteps).trim()
      : "";
  if (stepText.includes("/")) {
    const [s, t] = stepText.split("/");
    stepText = s.trim();
    totalStepsText = totalStepsText || (t || "").trim();
  }
  if (stepText && !totalStepsText) {
    totalStepsText = isBajaj
      ? "9"
      : companyType === "GENERALI_CENTRAL"
        ? "9"
        : "";
  }

  return {
    id: uuid,
    uuid,
    unique_code: sanitizeNonUuidText(
      raw?.unique_code || raw?.policy_code || raw?.quotation_code || raw?.code,
      "—"
    ),
    policy_number: sanitizeNonUuidText(
      raw?.policy_number || raw?.policy_no || raw?.bajaj_policy_no
    ),
    proposal_number: sanitizeNonUuidText(
      raw?.proposal_number || raw?.proposal_no || raw?.quote_no
    ),
    created_at: String(raw?.created_at || raw?.createdAt || "").trim(),
    login_date: String(raw?.login_date || raw?.policy_login_date || "").trim(),
    policy_start_date: String(
      raw?.policy_start_date || raw?.start_date || ""
    ).trim(),
    policy_end_date: String(
      raw?.policy_end_date || raw?.end_date || ""
    ).trim(),
    full_name: fullName,
    mobile: String(
      raw?.mobile_number ||
        raw?.mobile ||
        raw?.phone ||
        raw?.contact_no ||
        customerObj?.mobile ||
        "—"
    ).trim(),
    email: String(raw?.email || customerObj?.email || "").trim(),
    product_name:
      raw?.product_name || productObj?.product_name || productObj?.name || null,
    sub_product_name: String(
      raw?.sub_product_name ||
        subProductObj?.sub_product_name ||
        subProductObj?.name ||
        ""
    ).trim(),
    product_category_name: String(
      raw?.product_category_name ||
        raw?.category ||
        categoryObj?.product_category_name ||
        raw?.category_name ||
        ""
    )
      .trim()
      .toUpperCase(),
    business_type: String(raw?.business_type ?? raw?.policy_business_type ?? "").trim(),
    source: String(
      raw?.policy_create_by ||
        raw?.source ||
        raw?.policy_source ||
        (raw?.is_manual ? "MANUAL" : raw?.quotation_uuid ? "QUOTATION" : "")
    )
      .trim()
      .toUpperCase(),
    payment_mode: String(
      raw?.payment_type || raw?.payment_mode || raw?.payment_gateway || ""
    )
      .trim()
      .toUpperCase(),
    company_uuid: String(
      raw?.insurance_company_uuid ||
        raw?.company_uuid ||
        companyObj?.uuid ||
        ""
    ).trim(),
    company_name: companyName,
    company_short_name: companyShortName,
    company_type: companyType,
    is_bajaj: isBajaj,
    sum_insured: String(
      raw?.sum_insured ?? raw?.total_sum ?? raw?.cover_amount ?? ""
    ).trim(),
    base_premium: String(
      raw?.base_premium ?? raw?.net_premium ?? raw?.premium ?? ""
    ).trim(),
    gst_amount: String(raw?.gst_amount ?? raw?.tax_amount ?? "").trim(),
    total_premium: String(
      raw?.amount ??
        raw?.total_premium ??
        raw?.gross_premium ??
        raw?.final_premium ??
        raw?.premium ??
        ""
    ).trim(),
    duration: String(
      raw?.duration ?? raw?.tenure ?? raw?.policy_term ?? ""
    ).trim(),
    policy_type: String(raw?.policy_type ?? raw?.type ?? "").trim(),
    current_status: currentStatus,
    status,
    rm_uuid: String(
      raw?.risk_manager_uuid || raw?.rm_uuid || raw?.user_uuid || rmObj?.uuid || ""
    ).trim(),
    rm_name: rmName,
    created_by: sanitizeNonUuidText(raw?.created_by_name || raw?.created_by || rmName),
    pdf_url: pdfFile ? String(pdfFile).trim() : undefined,
    payment_link: raw?.payment_link ? String(raw.payment_link).trim() : undefined,
    is_manual: Boolean(raw?.is_manual === true || raw?.is_manual === 1),
    is_cloned: Boolean(raw?.is_cloned === true || raw?.is_cloned === 1),
    can_cancel: Boolean(raw?.canCancel === true || raw?.can_cancel === true),
    client_status: raw?.client_status ? String(raw.client_status).trim() : undefined,
    ipp_type: raw?.ipp_type ? String(raw.ipp_type).trim() : undefined,
    cancel_reason: raw?.cancel_reason ? String(raw.cancel_reason).trim() : undefined,
    remaining_premium:
      raw?.remaining_premium !== undefined && raw?.remaining_premium !== null
        ? String(raw.remaining_premium).trim()
        : undefined,
    cancel_date: raw?.cancel_date ? String(raw.cancel_date).trim() : undefined,
    cancel_doc_file: raw?.cancel_doc_file
      ? String(raw.cancel_doc_file).trim()
      : undefined,
    step: stepText || undefined,
    total_steps: totalStepsText || undefined,
    raw,
  };
}

export interface PolicyCountApiParams {
  user_uuid?: string;
  start_date?: string;
  end_date?: string;
  payment_type?: string;
  tenure?: string;
  status_filter?: string;
  current_status?: string;
  business_type?: string;
}

/**
 * GET /policy/dashboard/web/count — fetches policy KPI counts and company breakdowns.
 */
export async function getPolicyCardsCount(
  params?: PolicyCountApiParams
): Promise<PolicyCardsCountResponse> {
  const res = await apiClient.get<any>(POLICY_ENDPOINTS.DASHBOARD, {
    params: params
      ? {
          user_uuid: params.user_uuid || undefined,
          from_date: params.start_date || undefined,
          to_date: params.end_date || undefined,
          start_date: params.start_date || undefined,
          end_date: params.end_date || undefined,
          payment_type: params.payment_type || undefined,
          tenure: params.tenure || undefined,
          current_status: params.current_status || "PENDING",
          business_type: params.business_type || undefined,
        }
      : { current_status: "PENDING" },
  });

  if (!res.success) {
    throw new Error(res.message || "Failed to load policy KPI counts");
  }

  const rawData = res.data?.data ?? res.data;

  if (Array.isArray(rawData)) {
    const companiesStatsList = rawData.map(normalizeCompanyStatItem);
    const combinedCardCounts = companiesStatsList.reduce<CompanyStatItem>(
      (acc, item) => {
        acc.pending.count += item.pending.count;
        acc.pending.premium += item.pending.premium;
        acc.active.count += item.active.count;
        acc.active.premium += item.active.premium;
        acc.deactive.count += item.deactive.count;
        acc.deactive.premium += item.deactive.premium;
        acc.cancel.count += item.cancel.count;
        acc.cancel.premium += item.cancel.premium;
        acc.renew.count += item.renew.count;
        acc.renew.premium += item.renew.premium;
        acc.lapse.count += item.lapse.count;
        acc.lapse.premium += item.lapse.premium;
        acc.total_policy += item.total_policy;
        return acc;
      },
      createEmptyCompanyStat({
        company_name: "All Companies",
        short_name: "TOTAL",
      })
    );

    const gcCompanyCard =
      companiesStatsList.find((c) => c.company_type === "GENERALI_CENTRAL") ||
      null;
    const bajajCompanyCard =
      companiesStatsList.find((c) => c.company_type === "BAJAJ") || null;

    return {
      combinedCardCounts,
      companiesStatsList,
      gcCompanyCard,
      bajajCompanyCard,
    };
  }

  const obj = rawData && typeof rawData === "object" ? rawData : {};
  const combinedCardCounts = normalizeCompanyStatItem({
    ...obj,
    company_name: "All Companies",
    short_name: "TOTAL",
  });

  const gcRaw = obj.generali || obj.generali_central || obj.gc;
  const bajajRaw = obj.bajaj;

  const gcCompanyCard = gcRaw
    ? normalizeCompanyStatItem({
        ...gcRaw,
        company_type: "GENERALI_CENTRAL",
        company_name: "Generali Central",
        short_name: "GENERALI",
      })
    : null;
  const bajajCompanyCard = bajajRaw
    ? normalizeCompanyStatItem({
        ...bajajRaw,
        company_type: "BAJAJ",
        company_name: "Bajaj General",
        short_name: "BAJAJ",
      })
    : null;

  const companiesStatsList: CompanyStatItem[] = [];
  if (gcCompanyCard) companiesStatsList.push(gcCompanyCard);
  if (bajajCompanyCard) companiesStatsList.push(bajajCompanyCard);

  return {
    combinedCardCounts,
    companiesStatsList,
    gcCompanyCard,
    bajajCompanyCard,
  };
}

/**
 * GET /policy — server-side paginated policy dashboard listing.
 */
export async function listPolicyapi(
  params: PolicyListParams
): Promise<PolicyListResult> {
  const companyValue =
    params.company ||
    (params.company_filter === "BAJAJ"
      ? "bajaj"
      : params.company_filter === "GENERALI_CENTRAL"
        ? "generali_central"
        : undefined);

  const res = await apiClient.get<any>(POLICY_ENDPOINTS.CUSTOMER, {
    params: {
      page: params.page,
      per_page: params.per_page,
      current_status: params.current_status ?? params.ipp_type ?? "",
      ipp_type:
        params.ipp_type && params.ipp_type !== "PENDING"
          ? params.ipp_type
          : undefined,
      status: params.status || undefined,
      start_date: params.start_date ?? "",
      end_date: params.end_date ?? "",
      search: params.search?.trim() ?? "",
      tenure: params.tenure ?? "",
      payment_type: params.payment_type ?? "",
      user_uuid: params.user_uuid || undefined,
      company_uuid: params.company_uuid || undefined,
      insurance_company_uuid: params.company_uuid || undefined,
      company_type: companyValue || undefined,
      company: companyValue || undefined,
      business_type: params.business_type || undefined,
      field_name: params.field_name || undefined,
      order_type: params.order_type || undefined,
    },
  });

  if (!res.success) {
    throw new Error(res.message || "Failed to load policies");
  }

  const payload = res.data;
  const resMeta = (res as any)?.meta || payload?.meta;

  const rawItems: any[] = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.policies)
        ? payload.policies
        : Array.isArray(payload?.rows)
          ? payload.rows
          : [];

  const totalFromMeta =
    resMeta?.total_rows ??
    resMeta?.total ??
    payload?.total_rows ??
    payload?.total ??
    payload?.pagination?.total;

  const total =
    totalFromMeta !== undefined && totalFromMeta !== null
      ? Number(totalFromMeta) || 0
      : rawItems.length;

  const totalPages = Math.max(
    1,
    Number(
      resMeta?.total_pages ??
        resMeta?.totalPages ??
        payload?.total_pages ??
        payload?.totalPages ??
        payload?.pagination?.totalPages ??
        Math.ceil(total / Math.max(1, params.per_page))
    ) || 1
  );

  return {
    items: rawItems.map(normalizePolicy),
    total,
    page: params.page,
    perPage: params.per_page,
    totalPages,
  };
}

/**
 * GET /policy/:uuid — fetches single policy details.
 */
export async function getPolicyByIdApi(uuid: string): Promise<PolicyItem> {
  const res = await apiClient.get<any>(
    `${POLICY_ENDPOINTS.CUSTOMER}/${encodeURIComponent(uuid)}`
  );
  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load policy details");
  }
  const raw = res.data?.policy || res.data?.data || res.data;
  const record = Array.isArray(raw) ? raw[0] : raw;
  if (!record || typeof record !== "object") {
    throw new Error("Policy record not found");
  }
  return normalizePolicy(record);
}

/**
 * POST /s3/upload?type=policy_cancellation — uploads cancellation PDF document and extracts UUID.
 */
export async function uploadPolicyCancellationDoc(
  file: File
): Promise<{ uuid: string; url: string }> {
  const formData = new FormData();
  formData.append("files", file);

  const res = await apiClient.upload<any>(UPLOAD_ENDPOINTS.IMAGE, formData, {
    params: { type: "policy_cancellation" },
  });

  if (!res.success) {
    throw new Error(res.message || "Failed to upload cancellation document.");
  }

  const rawData = res.data?.data ?? res.data;
  const firstEntry = Array.isArray(rawData) ? rawData[0] : rawData;

  const uuid = String(
    typeof firstEntry === "string"
      ? firstEntry
      : firstEntry?.uuid ??
          firstEntry?.file_uuid ??
          firstEntry?.id ??
          res.data?.uuid ??
          ""
  ).trim();

  const url = String(
    typeof firstEntry === "object" && firstEntry !== null
      ? firstEntry?.aws_path ??
          firstEntry?.url ??
          firstEntry?.file_url ??
          firstEntry?.path ??
          ""
      : ""
  ).trim();

  if (!uuid) {
    throw new Error(
      "Upload succeeded, but server did not return a document UUID."
    );
  }

  return { uuid, url };
}

export interface UpdatePolicyStatusArgs {
  uuid: string;
  status: PolicyStatusAction;
  cancelDetails?: {
    reason: string;
    remainingPremium: string;
    cancelDate: string;
    cancelFileUuid: string;
  };
}

/**
 * PATCH /policy/status/:uuid — activates, deactivates, or cancels a policy record.
 */
export async function DeactivePolicy(
  uuid: string,
  status: PolicyStatusAction = "DEACTIVE",
  cancelDetails?: UpdatePolicyStatusArgs["cancelDetails"]
): Promise<any> {
  const body: { status: PolicyActiveStatus } | PolicyCancelPayload =
    status === "CANCELLED"
      ? {
          ipp_type: "CANCELLED",
          cancel_reason: (cancelDetails?.reason || "").trim(),
          remaining_premium: (cancelDetails?.remainingPremium || "").trim(),
          cancel_date: cancelDetails?.cancelDate || "",
          cancel_doc_file: cancelDetails?.cancelFileUuid || "",
        }
      : { status };

  let res = await apiClient.patch<any>(
    `${POLICY_ENDPOINTS.DEACTIVE_POLICY}/${uuid}`,
    body
  );

  if (!res.success && res.statusCode === 404) {
    res = await apiClient.patch<any>(POLICY_ENDPOINTS.DEACTIVE_POLICY, {
      uuid,
      policy_uuid: uuid,
      ...body,
    });
  }

  if (!res.success) {
    throw new Error(res.message || "Failed to update policy status");
  }

  return res.data;
}

/**
 * POST /policy/clone — clones an existing policy/proposal into a new draft.
 */
export async function clonePolicy(uuid: string): Promise<any> {
  let res = await apiClient.post<any>(
    `${POLICY_ENDPOINTS.CLONE_POLICY}/${uuid}`
  );

  if (!res.success && res.statusCode === 404) {
    res = await apiClient.post<any>(POLICY_ENDPOINTS.CLONE_POLICY, {
      uuid,
      policy_uuid: uuid,
    });
  }

  if (!res.success) {
    throw new Error(res.message || "Failed to clone policy");
  }

  return res.data;
}

/* -------------------------------------------------------------------------- */
/* TanStack React Query Hooks                                                  */
/* -------------------------------------------------------------------------- */

export interface PolicyCardsQueryKeyParams {
  currentUserUuid: string;
  isAdmin: boolean;
  appliedStartDate: string;
  appliedEndDate: string;
  appliedRiskManager: string;
  appliedPaymentType: string;
  appliedTenure: string;
  statusFilter: string;
  appliedBusinessType: string;
}

export function usePolicyCardsCountQuery(
  keyParams: PolicyCardsQueryKeyParams,
  apiParams: PolicyCountApiParams,
  enabled = true
) {
  return useQuery({
    queryKey: [
      "policyCardsCount",
      keyParams.currentUserUuid,
      keyParams.isAdmin,
      keyParams.appliedStartDate,
      keyParams.appliedEndDate,
      keyParams.appliedRiskManager,
      keyParams.appliedPaymentType,
      keyParams.appliedTenure,
      keyParams.appliedBusinessType,
    ],
    enabled,
    staleTime: 30 * 1000,
    queryFn: () => getPolicyCardsCount(apiParams),
  });
}

export function usePolicyListQuery(
  params: PolicyListParams,
  enabled = true
) {
  return useQuery({
    queryKey: ["policies", params],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () => listPolicyapi(params),
  });
}

export function usePolicyByIdQuery(uuid: string) {
  return useQuery({
    queryKey: ["policies", "detail", uuid],
    enabled: Boolean(uuid),
    queryFn: () => getPolicyByIdApi(uuid),
  });
}

export function usePolicyRiskManagersQuery(enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.LEADER.RISK_MANAGERS,
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: false,
    queryFn: () => GetRiskManagerList(),
  });
}

/**
 * GET /riskmanager/:uuid — resolves a single Risk Manager's name when only risk_manager_uuid is returned.
 */
export async function getRiskManagerNameByUuid(uuid: string): Promise<string | null> {
  if (!uuid) return null;
  const res = await apiClient.get<any>(
    `${LEADER_ENDPOINTS.RISK_MANAGERS}/${encodeURIComponent(uuid)}`
  );
  if (!res.success || !res.data) return null;

  const raw = res.data?.data || res.data;
  const rm = Array.isArray(raw) ? raw[0] : raw;
  if (!rm || typeof rm !== "object") return null;

  const name =
    formatNameParts(rm?.first_name, rm?.middle_name, rm?.last_name) ||
    String(rm?.name || rm?.full_name || rm?.rm_name || "").trim();

  return name ? name.replace(/\s+/g, " ").trim() : null;
}

export function useMissingRiskManagerNamesQueries(uuids: string[], enabled = true) {
  return useQueries({
    queries: uuids.map((uuid) => ({
      queryKey: ["leader", "risk-manager-detail", uuid],
      enabled: enabled && Boolean(uuid),
      staleTime: 10 * 60 * 1000,
      retry: false,
      queryFn: () => getRiskManagerNameByUuid(uuid),
    })),
  });
}

export function useDeactivePolicyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ uuid, status, cancelDetails }: UpdatePolicyStatusArgs) =>
      DeactivePolicy(uuid, status, cancelDetails),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["policies"] });
      void queryClient.invalidateQueries({ queryKey: ["policyCardsCount"] });
    },
  });
}

export function useClonePolicyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (uuid: string) => clonePolicy(uuid),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["policies"] });
      void queryClient.invalidateQueries({ queryKey: ["policyCardsCount"] });
    },
  });
}
