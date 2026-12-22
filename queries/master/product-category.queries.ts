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
  MasterStatus,
  ProductCategoryItem,
  ProductCategoryListParams,
  ProductCategoryListResult,
  ProductCategoryPayload,
} from "@/types/product-master";

export function normalizeProductCategory(raw: any): ProductCategoryItem {
  const uuid = String(raw?.uuid || raw?.id || raw?._id || "");
  const rawStatus = String(raw?.status ?? "ACTIVE").toUpperCase();
  const status: MasterStatus =
    rawStatus === "DEACTIVE" || rawStatus === "INACTIVE" || rawStatus === "0"
      ? "DEACTIVE"
      : "ACTIVE";

  return {
    id: uuid,
    uuid,
    product_category_name: String(
      raw?.product_category_name || raw?.category_name || raw?.name || ""
    ).trim(),
    status,
    created_at: raw?.created_at || raw?.createdAt || undefined,
    updated_at: raw?.updated_at || raw?.updatedAt || undefined,
    raw,
  };
}

/**
 * GET /product_category — paginated list with status & search
 */
export async function getProductCategory(
  page = 1,
  per_page = 10,
  status?: MasterStatus | "ALL" | "",
  search?: string
): Promise<ProductCategoryListResult> {
  const res = await apiClient.get<any>(MASTER_ENDPOINTS.PRODUCTCATEGORY, {
    params: {
      page,
      per_page,
      status: status && status !== "ALL" ? status : undefined,
      search: search?.trim() || undefined,
    },
  });

  if (!res.success) {
    throw new Error(res.message || "Failed to load product categories");
  }

  const payload = res.data;
  const resMeta = (res as any)?.meta || payload?.meta;

  const rawItems: any[] = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.categories)
        ? payload.categories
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
    items: rawItems.map(normalizeProductCategory),
    total,
    page,
    perPage: per_page,
    totalPages,
  };
}

/**
 * GET /product_category/:uuid — fetch single category
 */
export async function getProductCategoryById(
  uuid: string
): Promise<ProductCategoryItem> {
  const res = await apiClient.get<any>(
    `${MASTER_ENDPOINTS.PRODUCTCATEGORY}/${uuid}`
  );
  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load product category details");
  }

  const raw = res.data?.product_category || res.data?.data || res.data;
  const record = Array.isArray(raw) ? raw[0] : raw;
  if (!record || typeof record !== "object") {
    throw new Error("Product category record not found");
  }

  return normalizeProductCategory(record);
}

/**
 * POST /product_category — create a new category
 */
export async function createProductCategory(payload: ProductCategoryPayload) {
  const res = await apiClient.post<any>(
    MASTER_ENDPOINTS.PRODUCTCATEGORY,
    payload
  );
  if (!res.success) {
    const err = new Error(
      res.message || "Failed to create product category"
    ) as Error & { fieldErrors?: Record<string, unknown> };
    err.fieldErrors = res.errors;
    throw err;
  }
  return res.data;
}

/**
 * PUT /product_category/:id — update an existing category
 */
export async function updateProductCategory(
  id: string,
  payload: ProductCategoryPayload
) {
  const res = await apiClient.put<any>(
    `${MASTER_ENDPOINTS.PRODUCTCATEGORY}/${id}`,
    payload
  );
  if (!res.success) {
    const err = new Error(
      res.message || "Failed to update product category"
    ) as Error & { fieldErrors?: Record<string, unknown> };
    err.fieldErrors = res.errors;
    throw err;
  }
  return res.data;
}

/**
 * PATCH /product_category/:id — deactivate category
 */
export async function deactivateProductCategory(
  id: string,
  body: { status: "DEACTIVE" } = { status: "DEACTIVE" }
) {
  const res = await apiClient.patch<any>(
    `${MASTER_ENDPOINTS.PRODUCTCATEGORY}/${id}`,
    body
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to deactivate category");
  }
  return res.data;
}

/**
 * PATCH /product_category/:id — activate category
 */
export async function activateProductCategory(
  id: string,
  body: { status: "ACTIVE" } = { status: "ACTIVE" }
) {
  const res = await apiClient.patch<any>(
    `${MASTER_ENDPOINTS.PRODUCTCATEGORY}/${id}`,
    body
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to activate category");
  }
  return res.data;
}

/* -------------------------------------------------------------------------- */
/* TanStack React Query Hooks                                                  */
/* -------------------------------------------------------------------------- */

export function useProductCategoriesQuery(
  params: ProductCategoryListParams,
  enabled = true
) {
  return useQuery({
    queryKey: QUERY_KEYS.MASTER.PRODUCT_CATEGORY_LIST(params),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () =>
      getProductCategory(
        params.page,
        params.per_page,
        params.status,
        params.search
      ),
  });
}

export function useProductCategoryByIdQuery(uuid: string) {
  return useQuery({
    queryKey: QUERY_KEYS.MASTER.PRODUCT_CATEGORY_DETAIL(uuid),
    enabled: Boolean(uuid),
    queryFn: () => getProductCategoryById(uuid),
  });
}

export function useCreateProductCategoryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ProductCategoryPayload) =>
      createProductCategory(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MASTER.PRODUCT_CATEGORIES,
      });
    },
  });
}

export function useUpdateProductCategoryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: ProductCategoryPayload;
    }) => updateProductCategory(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MASTER.PRODUCT_CATEGORIES,
      });
    },
  });
}

export function useDeactivateProductCategoryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      deactivateProductCategory(id, { status: "DEACTIVE" }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MASTER.PRODUCT_CATEGORIES,
      });
    },
  });
}

export function useActivateProductCategoryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      activateProductCategory(id, { status: "ACTIVE" }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MASTER.PRODUCT_CATEGORIES,
      });
    },
  });
}
