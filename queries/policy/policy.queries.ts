import {
  useMutation,
  useQuery,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { POLICY_ENDPOINTS } from "@/lib/api/endpoints/policy.endpoints";
import { QUERY_KEYS } from "@/queries/query-keys";
import { GetRiskManagerList } from "@/queries/quotation/quick-quotation.queries";
import type {
  PolicyActiveStatus,
  PolicyCardsCount,
  PolicyCompanyType,
  PolicyItem,
  PolicyListParams,
  PolicyListResult,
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

export function normalizePolicy(raw: any): PolicyItem {
  const uuid = String(raw?.uuid || raw?.policy_uuid || raw?.id || raw?._id || "");
  const { companyType, isBajaj } = detectCompanyType(raw);

  const customerObj = raw?.customer || raw?.proposer || {};
  const productObj = raw?.product || {};
  const subProductObj = raw?.sub_product || raw?.subProduct || {};
  const categoryObj = raw?.product_category || raw?.category || {};
  const companyObj = raw?.insurance_company || raw?.company || {};
  const rmObj = raw?.risk_manager || raw?.rm || raw?.user || {};

  const fullName =
    raw?.full_name ||
    raw?.customer_name ||
    raw?.proposer_name ||
    formatNameParts(
      raw?.first_name ?? customerObj?.first_name,
      raw?.middle_name ?? customerObj?.middle_name,
      raw?.last_name ?? customerObj?.last_name
    ) ||
    customerObj?.full_name ||
    "Unnamed Customer";

  const companyName = String(
    raw?.company_name ||
      raw?.insurance_company_name ||
      companyObj?.insurance_company_name ||
      companyObj?.company_name ||
      companyObj?.name ||
      (isBajaj ? "Bajaj Allianz General Insurance" : "Future Generali")
  ).trim();

  const companyShortName = String(
    raw?.company_short_name ||
      raw?.short_name ||
      companyObj?.short_name ||
      (isBajaj ? "BAJAJ" : companyType === "GENERALI_CENTRAL" ? "GENERALI" : companyName)
  ).trim();

  const rmName =
    String(
      raw?.rm_name ||
        raw?.risk_manager_name ||
        raw?.assigned_rm ||
        formatNameParts(rmObj?.first_name, rmObj?.middle_name, rmObj?.last_name) ||
        rmObj?.name ||
        raw?.created_by_name ||
        raw?.created_by ||
        ""
    ).trim() || "—";

  const rawActiveStatus = String(raw?.status ?? "ACTIVE").toUpperCase();
  const status: PolicyActiveStatus =
    rawActiveStatus === "DEACTIVE" ||
    rawActiveStatus === "INACTIVE" ||
    rawActiveStatus === "0"
      ? "DEACTIVE"
      : "ACTIVE";

  const currentStatus = String(
    raw?.current_status ||
      raw?.policy_status ||
      raw?.proposal_status ||
      raw?.stage ||
      "IN_PROCESS"
  )
    .trim()
    .toUpperCase();

  const pdfFile =
    raw?.policy_pdf ||
    raw?.pdf_url ||
    raw?.aws_path ||
    raw?.document_url ||
    (Array.isArray(raw?.files) ? raw.files[0]?.aws_path || raw.files[0]?.url : undefined);

  return {
    id: uuid,
    uuid,
    unique_code: String(
      raw?.unique_code || raw?.policy_code || raw?.quotation_code || raw?.code || "—"
    ).trim(),
    policy_number: String(
      raw?.policy_number || raw?.policy_no || raw?.bajaj_policy_no || ""
    ).trim(),
    proposal_number: String(
      raw?.proposal_number || raw?.proposal_no || raw?.quote_no || ""
    ).trim(),
    created_at: String(raw?.created_at || raw?.createdAt || "").trim(),
    policy_start_date: String(
      raw?.policy_start_date || raw?.start_date || ""
    ).trim(),
    policy_end_date: String(
      raw?.policy_end_date || raw?.end_date || ""
    ).trim(),
    full_name: String(fullName).trim(),
    mobile: String(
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
        categoryObj?.product_category_name ||
        raw?.category_name ||
        ""
    ).trim(),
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
      raw?.total_premium ?? raw?.gross_premium ?? raw?.final_premium ?? raw?.premium ?? ""
    ).trim(),
    duration: String(
      raw?.duration ?? raw?.tenure ?? raw?.policy_term ?? ""
    ).trim(),
    policy_type: String(raw?.policy_type ?? raw?.type ?? "").trim(),
    business_type: String(raw?.business_type ?? "").trim(),
    current_status: currentStatus,
    status,
    rm_uuid: String(
      raw?.rm_uuid || raw?.user_uuid || raw?.risk_manager_uuid || rmObj?.uuid || ""
    ).trim(),
    rm_name: rmName,
    created_by: String(raw?.created_by_name || raw?.created_by || rmName).trim(),
    pdf_url: pdfFile ? String(pdfFile).trim() : undefined,
    payment_link: raw?.payment_link ? String(raw.payment_link).trim() : undefined,
    is_manual: Boolean(raw?.is_manual === true || raw?.is_manual === 1),
    step: raw?.step !== undefined && raw?.step !== null ? String(raw.step) : undefined,
    raw,
  };
}

export interface PolicyCountParams {
  user_uuid?: string;
  company_uuid?: string;
  from_date?: string;
  to_date?: string;
}

/**
 * GET /policy/dashboard/web/count — fetches policy KPI card counts.
 */
export async function getPolicyCardsCount(
  params?: PolicyCountParams
): Promise<PolicyCardsCount> {
  const res = await apiClient.get<any>(POLICY_ENDPOINTS.DASHBOARD, {
    params: params
      ? {
          user_uuid: params.user_uuid || undefined,
          company_uuid: params.company_uuid || undefined,
          from_date: params.from_date || undefined,
          to_date: params.to_date || undefined,
        }
      : undefined,
  });

  if (!res.success) {
    throw new Error(res.message || "Failed to load policy KPI counts");
  }

  const d = res.data?.data || res.data || {};
  const inProcess = Number(d?.in_process ?? d?.in_progress ?? d?.pending ?? 0) || 0;
  const submitted = Number(d?.submitted ?? d?.underwriting ?? 0) || 0;
  const issued =
    Number(d?.issued ?? d?.policy_issued ?? d?.completed ?? d?.active ?? 0) || 0;
  const lost =
    Number(d?.lost ?? d?.rejected ?? d?.cancelled ?? d?.deactive ?? 0) || 0;
  const totalExplicit = Number(
    d?.total_policy ?? d?.total_policies ?? d?.total ?? d?.all ?? 0
  );

  return {
    total_policy:
      totalExplicit > 0
        ? totalExplicit
        : inProcess + submitted + issued + lost,
    in_process: inProcess,
    submitted,
    issued,
    lost,
  };
}

/**
 * GET /policy — server-side paginated policy dashboard listing.
 */
export async function listPolicyapi(
  params: PolicyListParams
): Promise<PolicyListResult> {
  const res = await apiClient.get<any>(POLICY_ENDPOINTS.CUSTOMER, {
    params: {
      page: params.page,
      per_page: params.per_page,
      current_status:
        params.current_status && params.current_status !== "ALL"
          ? params.current_status
          : undefined,
      search: params.search?.trim() || undefined,
      user_uuid: params.user_uuid || undefined,
      company_uuid: params.company_uuid || undefined,
      insurance_company_uuid: params.company_uuid || undefined,
      status:
        params.status && params.status !== "ALL" ? params.status : undefined,
      from_date: params.from_date || undefined,
      to_date: params.to_date || undefined,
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
 * PATCH /policy/status — activates or deactivates a policy record.
 */
export async function DeactivePolicy(
  uuid: string,
  status: PolicyActiveStatus = "DEACTIVE"
): Promise<any> {
  let res = await apiClient.patch<any>(
    `${POLICY_ENDPOINTS.DEACTIVE_POLICY}/${uuid}`,
    { status }
  );

  if (!res.success && res.statusCode === 404) {
    res = await apiClient.patch<any>(POLICY_ENDPOINTS.DEACTIVE_POLICY, {
      uuid,
      policy_uuid: uuid,
      status,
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

export function usePolicyCardsCountQuery(
  params: PolicyCountParams,
  enabled = true
) {
  return useQuery({
    queryKey: QUERY_KEYS.POLICY.COUNTS(params),
    enabled,
    queryFn: () => getPolicyCardsCount(params),
  });
}

export function usePolicyListQuery(
  params: PolicyListParams,
  enabled = true
) {
  return useQuery({
    queryKey: QUERY_KEYS.POLICY.LIST(params),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () => listPolicyapi(params),
  });
}

export function usePolicyRiskManagersQuery(enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.LEADER.RISK_MANAGERS,
    enabled,
    staleTime: 5 * 60 * 1000,
    queryFn: () => GetRiskManagerList(),
  });
}

export function useDeactivePolicyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      uuid,
      status,
    }: {
      uuid: string;
      status: PolicyActiveStatus;
    }) => DeactivePolicy(uuid, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.POLICY.ALL });
    },
  });
}

export function useClonePolicyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (uuid: string) => clonePolicy(uuid),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.POLICY.ALL });
    },
  });
}
