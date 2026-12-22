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
  RiderRow,
  SubProductItem,
  SubProductListParams,
  SubProductListResult,
  SubProductPayload,
  SumInsuredRow,
} from "@/types/product-master";

function extractSubProductParts(raw: any): {
  details: any;
  sumInsuredList: any[];
  riderList: any[];
} {
  const details =
    raw?.subProductDetails ||
    raw?.sub_product_details ||
    raw?.sub_product ||
    raw;

  const rawSumInsured = Array.isArray(raw?.sumInsured)
    ? raw.sumInsured
    : Array.isArray(raw?.sum_insured)
      ? raw.sum_insured
      : Array.isArray(details?.sumInsured)
        ? details.sumInsured
        : Array.isArray(details?.sum_insured)
          ? details.sum_insured
          : [];

  const rawRiders = Array.isArray(raw?.riderDetails)
    ? raw.riderDetails
    : Array.isArray(raw?.rider_details)
      ? raw.rider_details
      : Array.isArray(raw?.rider)
        ? raw.rider
        : Array.isArray(raw?.riders)
          ? raw.riders
          : Array.isArray(details?.riderDetails)
            ? details.riderDetails
            : Array.isArray(details?.rider)
              ? details.rider
              : [];

  return { details, sumInsuredList: rawSumInsured, riderList: rawRiders };
}

export function normalizeSubProduct(raw: any): SubProductItem {
  const { details, sumInsuredList, riderList } = extractSubProductParts(raw);

  const uuid = String(details?.uuid || details?.id || raw?.uuid || raw?.id || "");
  const rawStatus = String(details?.status ?? "ACTIVE").toUpperCase();
  const status: MasterStatus =
    rawStatus === "DEACTIVE" || rawStatus === "INACTIVE" || rawStatus === "0"
      ? "DEACTIVE"
      : "ACTIVE";

  const sum_insured_rows: SumInsuredRow[] = sumInsuredList.map(
    (s: any, idx: number) => ({
      local_id: String(s?.uuid || s?.sum_insured_uuid || `si-${idx}`),
      uuid: s?.uuid || s?.sum_insured_uuid || undefined,
      min_age: Number(s?.min_age ?? 0),
      max_age: Number(s?.max_age ?? 100),
      total_sum: String(s?.total_sum ?? s?.sum_insured ?? ""),
    })
  );

  const rider_rows: RiderRow[] = riderList
    .filter((r: any) => Boolean(r?.rider_name || r?.name))
    .map((r: any, idx: number) => ({
      local_id: String(r?.uuid || r?.rider_uuid || `rider-${idx}`),
      uuid: r?.uuid || r?.rider_uuid || undefined,
      rider_name: String(r?.rider_name || r?.name || "").trim(),
    }));

  const copayExistStr = String(
    details?.copayment_exist ??
      (Number(details?.is_copayment) === 1 ? "TRUE" : "FALSE")
  ).toUpperCase();
  const isCopaymentNum =
    Number(details?.is_copayment ?? (copayExistStr === "TRUE" ? 1 : 0)) || 0;

  return {
    id: String(details?.id ?? uuid),
    uuid,
    sub_product_name: String(
      details?.sub_product_name || details?.name || ""
    ).trim(),
    product_uuid: String(
      details?.product_uuid || details?.product?.uuid || ""
    ).trim(),
    product_id: details?.product_id ? String(details.product_id) : undefined,
    product_name: String(
      details?.product_name || details?.product?.product_name || ""
    ).trim(),
    insurance_company_name: String(
      details?.insurance_company_name ||
        details?.company_name ||
        details?.product?.insurance_company_name ||
        ""
    ).trim(),
    year: String(details?.year ?? "").trim(),
    pre_hospital: String(details?.pre_hospital ?? "").trim(),
    post_hospital: String(details?.post_hospital ?? "").trim(),
    copayment: String(details?.copayment ?? "").trim(),
    is_copayment: isCopaymentNum,
    copayment_exist: copayExistStr,
    is_rider:
      Boolean(details?.is_rider) ||
      rider_rows.length > 0 ||
      Boolean(details?.rider_name),
    new_irda:
      details?.new_irda !== undefined ? String(details.new_irda) : undefined,
    renewal_irda:
      details?.renewal_irda !== undefined
        ? String(details.renewal_irda)
        : undefined,
    new_orc:
      details?.new_orc !== undefined ? String(details.new_orc) : undefined,
    renewal_orc:
      details?.renewal_orc !== undefined
        ? String(details.renewal_orc)
        : undefined,
    new_payable:
      details?.new_payable !== undefined
        ? String(details.new_payable)
        : undefined,
    renewal_payable:
      details?.renewal_payable !== undefined
        ? String(details.renewal_payable)
        : undefined,
    rollover_irda:
      details?.rollover_irda !== undefined
        ? String(details.rollover_irda)
        : undefined,
    rollover_orc:
      details?.rollover_orc !== undefined
        ? String(details.rollover_orc)
        : undefined,
    rollover_payable:
      details?.rollover_payable !== undefined
        ? String(details.rollover_payable)
        : undefined,
    child_seperation_age:
      details?.child_seperation_age !== undefined
        ? String(details.child_seperation_age)
        : undefined,
    min_age:
      details?.min_age !== undefined
        ? String(details.min_age)
        : sum_insured_rows[0]
          ? String(sum_insured_rows[0].min_age)
          : undefined,
    max_age:
      details?.max_age !== undefined
        ? String(details.max_age)
        : sum_insured_rows[0]
          ? String(sum_insured_rows[0].max_age)
          : undefined,
    rider_name:
      details?.rider_name ||
      rider_rows.map((r) => r.rider_name).join(", ") ||
      undefined,
    sum_insured:
      typeof details?.sum_insured === "string" ||
      typeof details?.sum_insured === "number"
        ? String(details.sum_insured)
        : sum_insured_rows.map((s) => s.total_sum).join(", ") || undefined,
    toggle: details?.toggle,
    admin_id: details?.admin_id ? String(details.admin_id) : undefined,
    admin_user: details?.admin_user ? String(details.admin_user) : undefined,
    admin_state: details?.admin_state ? String(details.admin_state) : undefined,
    admin_time: details?.admin_time ? String(details.admin_time) : undefined,
    sum_insured_rows,
    rider_rows,
    status,
    created_at: details?.created_at || details?.createdAt || undefined,
    updated_at: details?.updated_at || details?.updatedAt || undefined,
    raw,
  };
}

/**
 * GET /sub_product — paginated list with status & search
 */
export async function getSubProducts(
  page = 1,
  per_page = 10,
  status?: MasterStatus | "ALL" | "",
  search?: string
): Promise<SubProductListResult> {
  const res = await apiClient.get<any>(MASTER_ENDPOINTS.SUB_PRODUCT, {
    params: {
      page,
      per_page,
      status: status && status !== "ALL" ? status : undefined,
      search: search?.trim() || undefined,
    },
  });

  if (!res.success) {
    throw new Error(res.message || "Failed to load sub products");
  }

  const payload = res.data;
  const resMeta = (res as any)?.meta || payload?.meta;

  const rawItems: any[] = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.sub_products)
        ? payload.sub_products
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
    items: rawItems.map(normalizeSubProduct),
    total,
    page,
    perPage: per_page,
    totalPages,
  };
}

/**
 * GET /sub_product/:id — fetch single sub-product including sumInsured & riderDetails
 */
export async function getSubProductById(id: string): Promise<SubProductItem> {
  const res = await apiClient.get<any>(`${MASTER_ENDPOINTS.SUB_PRODUCT}/${id}`);
  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load sub product details");
  }

  const raw = res.data?.data || res.data;
  const record = Array.isArray(raw) ? raw[0] : raw;
  if (!record || typeof record !== "object") {
    throw new Error("Sub product record not found");
  }

  return normalizeSubProduct(record);
}

/**
 * POST /sub_product — create a sub product
 */
export async function createSubProduct(payload: SubProductPayload) {
  const res = await apiClient.post<any>(MASTER_ENDPOINTS.SUB_PRODUCT, payload);
  if (!res.success) {
    const err = new Error(
      res.message || "Failed to create sub product"
    ) as Error & { fieldErrors?: Record<string, unknown> };
    err.fieldErrors = res.errors;
    throw err;
  }
  return res.data;
}

/**
 * PUT /sub_product/:id — update a sub product
 */
export async function updateSubProduct(id: string, payload: SubProductPayload) {
  const res = await apiClient.put<any>(
    `${MASTER_ENDPOINTS.SUB_PRODUCT}/${id}`,
    payload
  );
  if (!res.success) {
    const err = new Error(
      res.message || "Failed to update sub product"
    ) as Error & { fieldErrors?: Record<string, unknown> };
    err.fieldErrors = res.errors;
    throw err;
  }
  return res.data;
}

/**
 * PATCH /sub_product/:id — activate sub product
 */
export async function activateSubProduct(
  id: string,
  body: { status: "ACTIVE" } = { status: "ACTIVE" }
) {
  const res = await apiClient.patch<any>(
    `${MASTER_ENDPOINTS.SUB_PRODUCT}/${id}`,
    body
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to activate sub product");
  }
  return res.data;
}

/**
 * PATCH /sub_product/:id — deactivate sub product
 */
export async function deactivateSubProduct(
  id: string,
  body: { status: "DEACTIVE" } = { status: "DEACTIVE" }
) {
  const res = await apiClient.patch<any>(
    `${MASTER_ENDPOINTS.SUB_PRODUCT}/${id}`,
    body
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to deactivate sub product");
  }
  return res.data;
}

/**
 * DELETE /sub_product/sum_insured/:uuid
 */
export async function deleteSumInsured(uuid: string) {
  const res = await apiClient.delete<any>(
    `${MASTER_ENDPOINTS.SUM_INSURED}/${uuid}`
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to delete sum insured row");
  }
  return res.data;
}

/**
 * DELETE /sub_product/rider/:uuid
 */
export async function deleteRider(uuid: string) {
  const res = await apiClient.delete<any>(`${MASTER_ENDPOINTS.RIDER}/${uuid}`);
  if (!res.success) {
    throw new Error(res.message || "Failed to delete rider row");
  }
  return res.data;
}

/* -------------------------------------------------------------------------- */
/* TanStack React Query Hooks                                                  */
/* -------------------------------------------------------------------------- */

function invalidateSubProductQueries(
  queryClient: ReturnType<typeof useQueryClient>
) {
  void queryClient.invalidateQueries({
    queryKey: QUERY_KEYS.MASTER.SUB_PRODUCTS,
  });
  void queryClient.invalidateQueries({
    queryKey: QUERY_KEYS.MASTER.SUB_PRODUCTS_ALT,
  });
}

export function useSubProductsQuery(
  params: SubProductListParams,
  enabled = true
) {
  return useQuery({
    queryKey: QUERY_KEYS.MASTER.SUB_PRODUCT_LIST(params),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () =>
      getSubProducts(
        params.page,
        params.per_page,
        params.status,
        params.search
      ),
  });
}

export function useSubProductByIdQuery(id: string) {
  return useQuery({
    queryKey: QUERY_KEYS.MASTER.SUB_PRODUCT_DETAIL(id),
    enabled: Boolean(id),
    queryFn: () => getSubProductById(id),
  });
}

export function useCreateSubProductMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SubProductPayload) => createSubProduct(payload),
    onSuccess: () => invalidateSubProductQueries(queryClient),
  });
}

export function useUpdateSubProductMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: SubProductPayload }) =>
      updateSubProduct(id, payload),
    onSuccess: () => invalidateSubProductQueries(queryClient),
  });
}

export function useDeactivateSubProductMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      deactivateSubProduct(id, { status: "DEACTIVE" }),
    onSuccess: () => invalidateSubProductQueries(queryClient),
  });
}

export function useActivateSubProductMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => activateSubProduct(id, { status: "ACTIVE" }),
    onSuccess: () => invalidateSubProductQueries(queryClient),
  });
}
