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
  BranchItem,
  BranchListParams,
  BranchListResult,
  BranchPayload,
  BranchStatus,
} from "@/types/branch";

function sanitizeIndianTenDigitPhone(rawValue: unknown): string {
  const digits = String(rawValue ?? "").replace(/\D/g, "");
  if (digits.length > 10 && digits.startsWith("91")) {
    return digits.slice(-10);
  }
  return digits.slice(-10) || String(rawValue ?? "").trim();
}

export function normalizeBranch(raw: any): BranchItem {
  const uuid = String(raw?.uuid || raw?.id || raw?._id || "");
  const rawStatus = String(raw?.status ?? "ACTIVE").toUpperCase();
  const status: BranchStatus =
    rawStatus === "DEACTIVE" || rawStatus === "INACTIVE" || rawStatus === "0"
      ? "DEACTIVE"
      : "ACTIVE";

  const fallbackAddress = String(raw?.address || "").trim();
  const addressParts = fallbackAddress
    ? fallbackAddress.split(",").map((p) => p.trim())
    : [];

  return {
    id: uuid,
    uuid,
    name: String(raw?.name || raw?.branch_name || "").trim(),
    branch_code: String(raw?.branch_code || raw?.code || "").trim(),
    helpline_number: sanitizeIndianTenDigitPhone(
      raw?.helpline_number || raw?.helpline_no || raw?.helpline || raw?.phone
    ),
    email: String(raw?.email || raw?.email_id || "").trim(),
    branch_manager_name: String(
      raw?.branch_manager_name || raw?.manager_name || ""
    ).trim(),
    branch_manager_email: String(
      raw?.branch_manager_email || raw?.manager_email || ""
    ).trim(),
    branch_manager_number: sanitizeIndianTenDigitPhone(
      raw?.branch_manager_number || raw?.manager_number || raw?.manager_mobile
    ),
    country: String(raw?.country || "INDIA").trim().toUpperCase(),
    address_line_1: String(
      raw?.address_line_1 || raw?.address1 || addressParts[0] || ""
    ).trim(),
    address_line_2: String(
      raw?.address_line_2 ||
        raw?.address2 ||
        addressParts.slice(1).join(", ") ||
        ""
    ).trim(),
    address: fallbackAddress || undefined,
    state: String(raw?.state || "").trim().toUpperCase(),
    city: String(raw?.city || "").trim(),
    pincode: String(raw?.pincode || raw?.pin_code || "")
      .replace(/\D/g, "")
      .slice(0, 6),
    status,
    location_link: String(
      raw?.location_link || raw?.googlemaplocation || raw?.map_link || ""
    ).trim(),
    area_code: raw?.area_code ? String(raw.area_code).trim() : undefined,
    created_at: raw?.created_at || raw?.createdAt || undefined,
    updated_at: raw?.updated_at || raw?.updatedAt || undefined,
    raw,
  };
}

/**
 * GET /branch — paginated branch list with optional status & search filters
 */
export async function getBranchApi(
  page = 1,
  per_page = 10,
  status?: BranchStatus | "ALL" | "",
  search?: string
): Promise<BranchListResult> {
  const res = await apiClient.get<any>(MASTER_ENDPOINTS.BRANCH, {
    params: {
      page,
      per_page,
      status: status && status !== "ALL" ? status : undefined,
      search: search?.trim() || undefined,
    },
  });

  if (!res.success) {
    throw new Error(res.message || "Failed to load branches");
  }

  const payload = res.data;
  const resMeta = (res as any)?.meta || payload?.meta;

  const rawItems: any[] = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.branches)
        ? payload.branches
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
    items: rawItems.map(normalizeBranch),
    total,
    page,
    perPage: per_page,
    totalPages,
  };
}

/**
 * POST /branch — create a new branch
 */
export async function CreateBranchApi(payload: BranchPayload) {
  const res = await apiClient.post<any>(MASTER_ENDPOINTS.BRANCH, payload);
  if (!res.success) {
    const err = new Error(res.message || "Failed to create branch") as Error & {
      fieldErrors?: Record<string, unknown>;
    };
    err.fieldErrors = res.errors;
    throw err;
  }
  return res.data;
}

/**
 * GET /branch/:id — fetch single branch details
 */
export async function GetBranchesByIdApi(id: string): Promise<BranchItem> {
  const res = await apiClient.get<any>(`${MASTER_ENDPOINTS.BRANCH}/${id}`);
  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load branch details");
  }

  const raw = res.data?.branch || res.data?.data || res.data;
  const record = Array.isArray(raw) ? raw[0] : raw;
  if (!record || typeof record !== "object") {
    throw new Error("Branch record not found");
  }

  return normalizeBranch(record);
}

/**
 * PUT /branch/:id — update an existing branch
 */
export async function UpdateBranchApi(id: string, payload: BranchPayload) {
  const res = await apiClient.put<any>(
    `${MASTER_ENDPOINTS.BRANCH}/${id}`,
    payload
  );
  if (!res.success) {
    const err = new Error(res.message || "Failed to update branch") as Error & {
      fieldErrors?: Record<string, unknown>;
    };
    err.fieldErrors = res.errors;
    throw err;
  }
  return res.data;
}

/**
 * PATCH /branch/:uuid — deactivate a branch
 */
export async function DeactiveBranchApi(
  uuid: string,
  body: { status: "DEACTIVE" } = { status: "DEACTIVE" }
) {
  const res = await apiClient.patch<any>(
    `${MASTER_ENDPOINTS.BRANCH}/${uuid}`,
    body
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to deactivate branch");
  }
  return res.data;
}

/**
 * PATCH /branch/:uuid — activate a branch
 */
export async function activateBranchApi(
  uuid: string,
  body: { status: "ACTIVE" } = { status: "ACTIVE" }
) {
  const res = await apiClient.patch<any>(
    `${MASTER_ENDPOINTS.BRANCH}/${uuid}`,
    body
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to activate branch");
  }
  return res.data;
}

/* -------------------------------------------------------------------------- */
/* TanStack React Query Hooks                                                  */
/* -------------------------------------------------------------------------- */

export function useBranchesQuery(params: BranchListParams, enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.MASTER.BRANCH_LIST(params),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () =>
      getBranchApi(
        params.page,
        params.per_page,
        params.status,
        params.search
      ),
  });
}

export function useBranchByIdQuery(id: string) {
  return useQuery({
    queryKey: QUERY_KEYS.MASTER.BRANCH_DETAIL(id),
    enabled: Boolean(id),
    queryFn: () => GetBranchesByIdApi(id),
  });
}

export function useCreateBranchMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: BranchPayload) => CreateBranchApi(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MASTER.BRANCHES,
      });
    },
  });
}

export function useUpdateBranchMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: BranchPayload }) =>
      UpdateBranchApi(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MASTER.BRANCHES,
      });
    },
  });
}

export function useDeactivateBranchMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (uuid: string) => DeactiveBranchApi(uuid, { status: "DEACTIVE" }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MASTER.BRANCHES,
      });
    },
  });
}

export function useActivateBranchMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (uuid: string) => activateBranchApi(uuid, { status: "ACTIVE" }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MASTER.BRANCHES,
      });
    },
  });
}
