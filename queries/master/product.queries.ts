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
  ProductItem,
  ProductListParams,
  ProductListResult,
  ProductPayload,
} from "@/types/product-master";

export function normalizeProduct(raw: any): ProductItem {
  const uuid = String(raw?.uuid || raw?.id || raw?._id || "");
  const rawStatus = String(raw?.status ?? "ACTIVE").toUpperCase();
  const status: MasterStatus =
    rawStatus === "DEACTIVE" || rawStatus === "INACTIVE" || rawStatus === "0"
      ? "DEACTIVE"
      : "ACTIVE";

  return {
    id: uuid,
    uuid,
    product_name: String(raw?.product_name || raw?.name || "").trim(),
    insurance_company_uuid: String(
      raw?.insurance_company_uuid ||
        raw?.company_uuid ||
        raw?.insurance_company?.uuid ||
        raw?.company?.uuid ||
        ""
    ).trim(),
    insurance_company_name: String(
      raw?.insurance_company_name ||
        raw?.company_name ||
        raw?.insurance_company?.insurance_company_name ||
        raw?.company?.insurance_company_name ||
        ""
    ).trim(),
    product_category_uuid: String(
      raw?.product_category_uuid ||
        raw?.category_uuid ||
        raw?.product_category?.uuid ||
        ""
    ).trim(),
    product_category_name: String(
      raw?.product_category_name ||
        raw?.category_name ||
        raw?.product_category?.product_category_name ||
        ""
    ).trim(),
    major_class: raw?.major_class ? String(raw.major_class).trim() : undefined,
    contract_type: raw?.contract_type
      ? String(raw.contract_type).trim()
      : undefined,
    code: raw?.code ? String(raw.code).trim() : undefined,
    status,
    created_at: raw?.created_at || raw?.createdAt || undefined,
    updated_at: raw?.updated_at || raw?.updatedAt || undefined,
    raw,
  };
}

/**
 * GET /product — paginated products list with status & search
 */
export async function getProducts(
  page = 1,
  per_page = 10,
  status?: MasterStatus | "ALL" | "",
  search?: string
): Promise<ProductListResult> {
  const res = await apiClient.get<any>(MASTER_ENDPOINTS.PRODUCT, {
    params: {
      page,
      per_page,
      status: status && status !== "ALL" ? status : undefined,
      search: search?.trim() || undefined,
    },
  });

  if (!res.success) {
    throw new Error(res.message || "Failed to load products");
  }

  const payload = res.data;
  const resMeta = (res as any)?.meta || payload?.meta;

  const rawItems: any[] = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.products)
        ? payload.products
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
    items: rawItems.map(normalizeProduct),
    total,
    page,
    perPage: per_page,
    totalPages,
  };
}

/**
 * GET /product/:uuid — fetch single product details
 */
export async function getProductById(uuid: string): Promise<ProductItem> {
  const res = await apiClient.get<any>(`${MASTER_ENDPOINTS.PRODUCT}/${uuid}`);
  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load product details");
  }

  const raw = res.data?.product || res.data?.data || res.data;
  const record = Array.isArray(raw) ? raw[0] : raw;
  if (!record || typeof record !== "object") {
    throw new Error("Product record not found");
  }

  return normalizeProduct(record);
}

/**
 * POST /product — create a new product
 */
export async function createProduct(payload: ProductPayload) {
  const res = await apiClient.post<any>(MASTER_ENDPOINTS.PRODUCT, payload);
  if (!res.success) {
    const err = new Error(
      res.message || "Failed to create product"
    ) as Error & { fieldErrors?: Record<string, unknown> };
    err.fieldErrors = res.errors;
    throw err;
  }
  return res.data;
}

/**
 * PUT /product/:id — update an existing product
 */
export async function updateProduct(id: string, payload: ProductPayload) {
  const res = await apiClient.put<any>(
    `${MASTER_ENDPOINTS.PRODUCT}/${id}`,
    payload
  );
  if (!res.success) {
    const err = new Error(
      res.message || "Failed to update product"
    ) as Error & { fieldErrors?: Record<string, unknown> };
    err.fieldErrors = res.errors;
    throw err;
  }
  return res.data;
}

/**
 * PATCH /product/:id — deactivate product
 */
export async function deactivateProduct(
  id: string,
  body: { status: "DEACTIVE" } = { status: "DEACTIVE" }
) {
  const res = await apiClient.patch<any>(
    `${MASTER_ENDPOINTS.PRODUCT}/${id}`,
    body
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to deactivate product");
  }
  return res.data;
}

/**
 * PATCH /product/:id — activate product
 */
export async function activateProduct(
  id: string,
  body: { status: "ACTIVE" } = { status: "ACTIVE" }
) {
  const res = await apiClient.patch<any>(
    `${MASTER_ENDPOINTS.PRODUCT}/${id}`,
    body
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to activate product");
  }
  return res.data;
}

/* -------------------------------------------------------------------------- */
/* TanStack React Query Hooks                                                  */
/* -------------------------------------------------------------------------- */

export function useProductsQuery(params: ProductListParams, enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.MASTER.PRODUCT_LIST(params),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () =>
      getProducts(params.page, params.per_page, params.status, params.search),
  });
}

export function useProductByIdQuery(uuid: string) {
  return useQuery({
    queryKey: QUERY_KEYS.MASTER.PRODUCT_DETAIL(uuid),
    enabled: Boolean(uuid),
    queryFn: () => getProductById(uuid),
  });
}

export function useCreateProductMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ProductPayload) => createProduct(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MASTER.PRODUCTS,
      });
    },
  });
}

export function useUpdateProductMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ProductPayload }) =>
      updateProduct(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MASTER.PRODUCTS,
      });
    },
  });
}

export function useDeactivateProductMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deactivateProduct(id, { status: "DEACTIVE" }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MASTER.PRODUCTS,
      });
    },
  });
}

export function useActivateProductMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => activateProduct(id, { status: "ACTIVE" }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MASTER.PRODUCTS,
      });
    },
  });
}
