import {
  useMutation,
  useQuery,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { MASTER_ENDPOINTS } from "@/lib/api/endpoints/master.endpoints";
import { QUERY_KEYS } from "@/queries/query-keys";
import type {
  AgencyItem,
  AgencyListParams,
  AgencyListResult,
  AgencyPayload,
  AgencyStatus,
} from "@/types/agency";

function sanitizeIndianTenDigitPhone(rawValue: unknown): string {
  const digits = String(rawValue ?? "").replace(/\D/g, "");
  if (digits.length > 10 && digits.startsWith("91")) {
    return digits.slice(-10);
  }
  return digits.slice(-10) || String(rawValue ?? "").trim();
}

function normalizeIsoDateOnly(rawValue: unknown): string {
  if (!rawValue) return "";
  const str = String(rawValue).trim();
  const isoMatch = /^(\d{4}-\d{2}-\d{2})/.exec(str);
  if (isoMatch) return isoMatch[1];
  const parsed = new Date(str);
  if (isNaN(parsed.getTime())) return "";
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, "0");
  const d = String(parsed.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function normalizeAgency(raw: any): AgencyItem {
  const uuid = String(raw?.uuid || raw?.id || raw?._id || "");
  const rawStatus = String(raw?.status ?? "ACTIVE").toUpperCase();
  const status: AgencyStatus =
    rawStatus === "DEACTIVE" || rawStatus === "INACTIVE" || rawStatus === "0"
      ? "DEACTIVE"
      : "ACTIVE";

  return {
    id: uuid,
    uuid,
    insurance_company_uuid: String(
      raw?.insurance_company_uuid ||
        raw?.company_uuid ||
        raw?.insurance_company?.uuid ||
        raw?.company?.uuid ||
        ""
    ).trim(),
    company_name: String(
      raw?.company_name ||
        raw?.insurance_company_name ||
        raw?.insurance_company?.insurance_company_name ||
        raw?.company?.insurance_company_name ||
        raw?.company?.name ||
        ""
    ).trim(),
    pws_branch_uuid: String(
      raw?.pws_branch_uuid || raw?.branch_uuid || raw?.branch?.uuid || ""
    ).trim(),
    branch_name: String(
      raw?.branch_name ||
        raw?.pws_branch_name ||
        raw?.branch?.branch_name ||
        raw?.branch?.name ||
        ""
    ).trim(),
    agency_name: String(raw?.agency_name || raw?.name || "").trim(),
    agency_code: String(raw?.agency_code || raw?.code || "").trim(),
    helpline_number: sanitizeIndianTenDigitPhone(
      raw?.helpline_number || raw?.helpline_no || raw?.helpline
    ),
    email: String(raw?.email || raw?.email_id || "").trim(),
    branch_manager_name: String(
      raw?.branch_manager_name || raw?.manager_name || ""
    ).trim(),
    branch_manager_number: sanitizeIndianTenDigitPhone(
      raw?.branch_manager_number || raw?.manager_number
    ),
    sales_manager_name: String(raw?.sales_manager_name || "").trim(),
    sales_manager_number: sanitizeIndianTenDigitPhone(
      raw?.sales_manager_number
    ),
    company_percentage: String(raw?.company_percentage ?? "0").trim(),
    license_no: String(raw?.license_no || raw?.license_number || "").trim(),
    license_valid_from: normalizeIsoDateOnly(raw?.license_valid_from),
    license_valid_till: normalizeIsoDateOnly(raw?.license_valid_till),
    imf_code: String(raw?.imf_code || "").trim(),
    address_line1: String(
      raw?.address_line1 || raw?.address_line_1 || ""
    ).trim(),
    address_line2: String(
      raw?.address_line2 || raw?.address_line_2 || ""
    ).trim(),
    state: String(raw?.state || "").trim(),
    city: String(raw?.city || "").trim(),
    country: String(raw?.country || "INDIA").trim(),
    pincode: String(raw?.pincode || raw?.pin_code || "")
      .replace(/\D/g, "")
      .slice(0, 6),
    status,
    created_at: raw?.created_at || raw?.createdAt || undefined,
    updated_at: raw?.updated_at || raw?.updatedAt || undefined,
    raw,
  };
}

/**
 * GET /agency — paginated & sortable agency list with optional status & search filters
 */
export async function getAgencies(
  page = 1,
  per_page = 10,
  status?: AgencyStatus | "ALL" | "",
  search?: string,
  field_name?: string,
  order_type?: "asc" | "desc"
): Promise<AgencyListResult> {
  const res = await apiClient.get<any>(MASTER_ENDPOINTS.AGENCY, {
    params: {
      page,
      per_page,
      status: status && status !== "ALL" ? status : undefined,
      search: search?.trim() || undefined,
      field_name: field_name || undefined,
      order_type: order_type || undefined,
    },
  });

  if (!res.success) {
    throw new Error(res.message || "Failed to load agencies");
  }

  const payload = res.data;
  const resMeta = (res as any)?.meta || payload?.meta;

  const rawItems: any[] = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.agencies)
        ? payload.agencies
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
        Math.ceil(total / Math.max(1, per_page))
    ) || 1
  );

  return {
    items: rawItems.map(normalizeAgency),
    total,
    page,
    perPage: per_page,
    totalPages,
  };
}

/**
 * GET /agency/:uuid — fetch single agency details
 */
export async function GetAgencyByIdApi(uuid: string): Promise<AgencyItem> {
  const res = await apiClient.get<any>(`${MASTER_ENDPOINTS.AGENCY}/${uuid}`);
  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load agency details");
  }

  const raw = res.data?.agency || res.data?.data || res.data;
  const record = Array.isArray(raw) ? raw[0] : raw;
  if (!record || typeof record !== "object") {
    throw new Error("Agency record not found");
  }

  return normalizeAgency(record);
}

/**
 * POST /agency — register a new agency
 */
export async function createAgency(payload: AgencyPayload) {
  const res = await apiClient.post<any>(MASTER_ENDPOINTS.AGENCY, payload);
  if (!res.success) {
    const err = new Error(res.message || "Failed to create agency") as Error & {
      fieldErrors?: Record<string, unknown>;
    };
    err.fieldErrors = res.errors;
    throw err;
  }
  return res.data;
}

/**
 * PUT /agency/:id — update an existing agency
 */
export async function updateAgencyApi(id: string, payload: AgencyPayload) {
  const res = await apiClient.put<any>(
    `${MASTER_ENDPOINTS.AGENCY}/${id}`,
    payload
  );
  if (!res.success) {
    const err = new Error(res.message || "Failed to update agency") as Error & {
      fieldErrors?: Record<string, unknown>;
    };
    err.fieldErrors = res.errors;
    throw err;
  }
  return res.data;
}

/**
 * PATCH /agency/:id — deactivate an agency
 */
export async function DeactiveAgencyApi(
  id: string,
  body: { status: "DEACTIVE" } = { status: "DEACTIVE" }
) {
  const res = await apiClient.patch<any>(
    `${MASTER_ENDPOINTS.AGENCY}/${id}`,
    body
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to deactivate agency");
  }
  return res.data;
}

/**
 * PATCH /agency/:id — activate an agency
 */
export async function activateAgencyApi(
  id: string,
  body: { status: "ACTIVE" } = { status: "ACTIVE" }
) {
  const res = await apiClient.patch<any>(
    `${MASTER_ENDPOINTS.AGENCY}/${id}`,
    body
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to activate agency");
  }
  return res.data;
}

/* -------------------------------------------------------------------------- */
/* TanStack React Query Hooks                                                  */
/* -------------------------------------------------------------------------- */

export function useAgenciesQuery(params: AgencyListParams, enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.MASTER.AGENCY_LIST(params),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () =>
      getAgencies(
        params.page,
        params.per_page,
        params.status,
        params.search,
        params.field_name,
        params.order_type
      ),
  });
}

export function useAgencyByIdQuery(uuid: string) {
  return useQuery({
    queryKey: QUERY_KEYS.MASTER.AGENCY_DETAIL(uuid),
    enabled: Boolean(uuid),
    queryFn: () => GetAgencyByIdApi(uuid),
  });
}

export function useCreateAgencyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: AgencyPayload) => createAgency(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MASTER.AGENCIES,
      });
    },
  });
}

export function useUpdateAgencyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: AgencyPayload }) =>
      updateAgencyApi(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MASTER.AGENCIES,
      });
    },
  });
}

export function useDeactivateAgencyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => DeactiveAgencyApi(id, { status: "DEACTIVE" }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MASTER.AGENCIES,
      });
    },
  });
}

export function useActivateAgencyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => activateAgencyApi(id, { status: "ACTIVE" }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MASTER.AGENCIES,
      });
    },
  });
}
