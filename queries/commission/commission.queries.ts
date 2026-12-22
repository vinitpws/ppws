import {
  useMutation,
  useQuery,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { COMMISSION_ENDPOINTS } from "@/lib/api/endpoints/commission.endpoints";
import { QUERY_KEYS } from "@/queries/query-keys";
import {
  normalizeToYmd,
  resolveCommissionAgeCriteria,
  resolveCommissionStatus,
} from "@/lib/utils/commission-status";
import { getRequiredSplitYearCount } from "@/components/commission/master/commission-validation";
import type {
  CommissionFormValues,
  CommissionListParams,
  CommissionPercentageMode,
  CommissionPolicyType,
  CommissionRangeType,
  CommissionRuleItem,
  CommissionTypeUpper,
  FixPercentageRow,
  RangePercentageRow,
  YearSplitValues,
} from "@/types/commission";

let uidCounter = 0;
export function createLocalRowId(prefix = "row"): string {
  uidCounter += 1;
  return `${prefix}_${Date.now()}_${uidCounter}`;
}

export function createEmptyFixRow(): FixPercentageRow {
  return {
    local_id: createLocalRowId("fix"),
    percentage: "",
    start_date: "",
    end_date: "",
  };
}

export function createEmptyRangeRow(): RangePercentageRow {
  return {
    local_id: createLocalRowId("rng"),
    range_type: "PREMIUM",
    range_from: "",
    range_to: "",
    range_percentage: "",
    start_date: "",
    end_date: "",
  };
}

export const DEFAULT_YEAR_SPLIT: YearSplitValues = {
  first_year: "100",
  second_year: "100",
  third_year: "100",
  fourth_year: "100",
  fifth_year: "100",
};

function extractArray(payload: any): any[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.commissions)) return payload.commissions;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.rows)) return payload.rows;
  return [];
}

function normalizeFixRows(raw: any): FixPercentageRow[] {
  const source = Array.isArray(raw?.fix_percentage_range)
    ? raw.fix_percentage_range
    : Array.isArray(raw?.fix_ranges)
      ? raw.fix_ranges
      : Array.isArray(raw?.fix_percentage)
        ? raw.fix_percentage
        : [];

  return source.map((item: any, idx: number) => ({
    local_id: String(item?.uuid || item?.id || `fix_${idx}`),
    percentage: String(
      item?.fix_percentage ?? item?.percentage ?? ""
    ).trim(),
    start_date: normalizeToYmd(item?.start_date),
    end_date: normalizeToYmd(item?.end_date),
  }));
}

function normalizeRangeRows(raw: any): RangePercentageRow[] {
  const source = Array.isArray(raw?.range_wise_percentage)
    ? raw.range_wise_percentage
    : Array.isArray(raw?.ranges)
      ? raw.ranges
      : [];

  return source.map((item: any, idx: number) => {
    const rawRangeType = String(item?.range_type || "PREMIUM")
      .trim()
      .toUpperCase();
    const range_type: CommissionRangeType =
      rawRangeType === "SUM_INSURED" || rawRangeType === "SUM INSURED"
        ? "SUM_INSURED"
        : "PREMIUM";
    return {
      local_id: String(item?.uuid || item?.id || `rng_${idx}`),
      range_type,
      range_from: String(item?.range_from ?? item?.from ?? "").trim(),
      range_to: String(item?.range_to ?? item?.to ?? "").trim(),
      range_percentage: String(
        item?.range_percentage ?? item?.percentage ?? ""
      ).trim(),
      start_date: normalizeToYmd(item?.start_date),
      end_date: normalizeToYmd(item?.end_date),
    };
  });
}

function normalizeYearSplit(raw: any): {
  isSplit: boolean;
  values: YearSplitValues;
} {
  const split =
    raw?.percentage_split_master && typeof raw.percentage_split_master === "object"
      ? raw.percentage_split_master
      : raw?.year_split && typeof raw.year_split === "object"
        ? raw.year_split
        : null;

  const isSplit = Boolean(
    split &&
      (split.is_split === true ||
        split.is_split === 1 ||
        split.first_year !== undefined ||
        raw?.is_split_commission === true)
  );

  return {
    isSplit,
    values: {
      first_year: String(split?.first_year ?? "100"),
      second_year: String(split?.second_year ?? "100"),
      third_year: String(split?.third_year ?? "100"),
      fourth_year: String(split?.fourth_year ?? "100"),
      fifth_year: String(split?.fifth_year ?? "100"),
    },
  };
}

export function normalizeCommissionRule(raw: any): CommissionRuleItem {
  const uuid = String(raw?.uuid || raw?.id || raw?._id || "").trim();
  const rawType = String(raw?.commission_type || "RECEIVABLE")
    .trim()
    .toUpperCase();
  const commission_type: CommissionTypeUpper =
    rawType === "PAYABLE" ? "PAYABLE" : "RECEIVABLE";

  const fixRows = normalizeFixRows(raw);
  const rangeRows = normalizeRangeRows(raw);

  const rawPctType = String(raw?.percentage_type || "")
    .trim()
    .toLowerCase();
  const percentage_type: CommissionPercentageMode =
    rawPctType === "range" || (rawPctType !== "fix" && rangeRows.length > 0 && fixRows.length === 0)
      ? "range"
      : "fix";

  const rawPolicyType = String(raw?.policy_type || "NEW")
    .trim()
    .toUpperCase() as CommissionPolicyType;

  const { isSplit, values: year_split } = normalizeYearSplit(raw);
  const ageInfo = resolveCommissionAgeCriteria(raw);

  return {
    id: uuid,
    uuid,
    commission_type,
    company_uuid: String(
      raw?.company_uuid ||
        raw?.insurance_company_uuid ||
        raw?.company_id ||
        raw?.company?.uuid ||
        ""
    ).trim(),
    company_name: String(
      raw?.company_name ||
        raw?.insurance_company_name ||
        raw?.company?.insurance_company_name ||
        raw?.company?.name ||
        ""
    ).trim(),
    product_category_uuid: String(
      raw?.product_category_uuid ||
        raw?.category_uuid ||
        raw?.product_category_id ||
        raw?.product_category?.uuid ||
        ""
    ).trim(),
    product_category_name: String(
      raw?.product_category_name ||
        raw?.category_name ||
        raw?.product_category?.product_category_name ||
        raw?.product_category?.name ||
        ""
    ).trim(),
    product_uuid: String(
      raw?.product_uuid || raw?.product_id || raw?.product?.uuid || ""
    ).trim(),
    product_name: String(
      raw?.product_name || raw?.product?.product_name || raw?.product?.name || ""
    ).trim(),
    policy_type: rawPolicyType || "NEW",
    percentage_type,
    fix_percentage_range: fixRows,
    range_wise_percentage: rangeRows,
    is_split_commission: isSplit,
    year_split,
    age_criteria: ageInfo.enabled,
    max_age: ageInfo.maxAge,
    age_band_percentage: ageInfo.ageBandPercentage,
    status: resolveCommissionStatus(raw),
    created_at: raw?.created_at || raw?.createdAt || undefined,
    updated_at: raw?.updated_at || raw?.updatedAt || undefined,
    raw,
  };
}

export function mapCommissionRuleToFormValues(
  item: CommissionRuleItem
): CommissionFormValues {
  return {
    commission_type:
      item.commission_type === "PAYABLE" ? "payable" : "receivable",
    company_id: item.company_uuid,
    product_category_id: item.product_category_uuid,
    product_id: item.product_uuid,
    policy_type: item.policy_type,
    percentage_type: item.percentage_type,
    fix_rows:
      item.fix_percentage_range.length > 0
        ? item.fix_percentage_range
        : [createEmptyFixRow()],
    range_rows:
      item.range_wise_percentage.length > 0
        ? item.range_wise_percentage
        : [createEmptyRangeRow()],
    is_split_commission: item.is_split_commission,
    year_split: item.year_split,
    age_criteria: item.age_criteria,
    max_age: item.max_age,
    age_band_percentage: item.age_band_percentage,
  };
}

export function serializeCommissionPayload(
  values: CommissionFormValues,
  companyName?: string
): Record<string, any> {
  const commission_type: CommissionTypeUpper =
    values.commission_type === "payable" ? "PAYABLE" : "RECEIVABLE";
  const splitCount = getRequiredSplitYearCount(companyName);

  const percentage_split_master = values.is_split_commission
    ? {
        first_year: Number(values.year_split.first_year || 0),
        second_year: Number(values.year_split.second_year || 0),
        third_year: Number(values.year_split.third_year || 0),
        ...(splitCount === 5
          ? {
              fourth_year: Number(values.year_split.fourth_year || 0),
              fifth_year: Number(values.year_split.fifth_year || 0),
            }
          : {}),
        is_split: true,
      }
    : null;

  return {
    commission_type,
    company_uuid: values.company_id,
    insurance_company_uuid: values.company_id,
    product_category_uuid: values.product_category_id,
    product_uuid: values.product_id,
    policy_type: values.policy_type,
    percentage_type: values.percentage_type,
    fix_percentage_range:
      values.percentage_type === "fix"
        ? values.fix_rows.map((r) => ({
            fix_percentage: Number(r.percentage),
            start_date: r.start_date,
            end_date: r.end_date.trim() ? r.end_date.trim() : null,
          }))
        : [],
    range_wise_percentage:
      values.percentage_type === "range"
        ? values.range_rows.map((r) => ({
            range_type: r.range_type,
            range_from: Number(r.range_from),
            range_to: Number(r.range_to),
            range_percentage: Number(r.range_percentage),
            start_date: r.start_date,
            end_date: r.end_date.trim() ? r.end_date.trim() : null,
          }))
        : [],
    is_split_commission: values.is_split_commission,
    percentage_split_master,
    age_criteria: values.age_criteria,
    is_age_criteria: values.age_criteria,
    max_age: values.age_criteria ? Number(values.max_age) : null,
    age_band_percentage: values.age_criteria
      ? Number(values.age_band_percentage)
      : null,
    age_percentage: values.age_criteria
      ? Number(values.age_band_percentage)
      : null,
  };
}

/* -------------------------------------------------------------------------- */
/* API Functions                                                              */
/* -------------------------------------------------------------------------- */

export async function getCommissionsApi(
  params: CommissionListParams
): Promise<CommissionRuleItem[]> {
  const res = await apiClient.get<any>(COMMISSION_ENDPOINTS.COMMISSION, {
    params: {
      commission_type: params.commission_type,
      company_uuid: params.company_uuid || undefined,
      product_category_uuid: params.product_category_uuid || undefined,
      product_uuid: params.product_uuid || undefined,
      policy_type: params.policy_type || undefined,
      status:
        params.status && params.status !== "ALL" ? params.status : undefined,
    },
  });

  if (!res.success) {
    throw new Error(res.message || "Failed to load commission rules");
  }

  return extractArray(res.data).map(normalizeCommissionRule);
}

export async function getCommissionByIdApi(
  uuid: string
): Promise<CommissionRuleItem> {
  const res = await apiClient.get<any>(
    `${COMMISSION_ENDPOINTS.COMMISSION}/${encodeURIComponent(uuid)}`
  );
  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load commission details");
  }

  const raw = res.data?.commission || res.data?.data || res.data;
  const record = Array.isArray(raw) ? raw[0] : raw;
  if (!record || typeof record !== "object") {
    throw new Error("Commission rule not found");
  }
  return normalizeCommissionRule(record);
}

export async function createCommissionApi(payload: Record<string, any>) {
  const res = await apiClient.post<any>(COMMISSION_ENDPOINTS.COMMISSION, payload);
  if (!res.success) {
    const err = new Error(
      res.message || "Failed to create commission rule"
    ) as Error & { fieldErrors?: Record<string, unknown> };
    err.fieldErrors = res.errors;
    throw err;
  }
  return res.data;
}

export async function updateCommissionApi(
  uuid: string,
  payload: Record<string, any>
) {
  const res = await apiClient.put<any>(
    `${COMMISSION_ENDPOINTS.COMMISSION}/${encodeURIComponent(uuid)}`,
    payload
  );
  if (!res.success) {
    const err = new Error(
      res.message || "Failed to update commission rule"
    ) as Error & { fieldErrors?: Record<string, unknown> };
    err.fieldErrors = res.errors;
    throw err;
  }
  return res.data;
}

export async function deleteCommissionApi(uuid: string) {
  const res = await apiClient.delete<any>(
    `${COMMISSION_ENDPOINTS.COMMISSION}/${encodeURIComponent(uuid)}`
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to delete commission rule");
  }
  return res.data;
}

/* -------------------------------------------------------------------------- */
/* React Query Hooks                                                          */
/* -------------------------------------------------------------------------- */

export function useCommissionsQuery(
  params: CommissionListParams,
  enabled = true
) {
  return useQuery({
    queryKey: QUERY_KEYS.COMMISSION.LIST(params),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () => getCommissionsApi(params),
  });
}

export function useCommissionByIdQuery(uuid: string) {
  return useQuery({
    queryKey: QUERY_KEYS.COMMISSION.DETAIL(uuid),
    enabled: Boolean(uuid),
    queryFn: () => getCommissionByIdApi(uuid),
  });
}

export function useCreateCommissionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: Record<string, any>) => createCommissionApi(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.COMMISSION.ALL,
      });
    },
  });
}

export function useUpdateCommissionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      uuid,
      payload,
    }: {
      uuid: string;
      payload: Record<string, any>;
    }) => updateCommissionApi(uuid, payload),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.COMMISSION.ALL,
      });
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.COMMISSION.DETAIL(variables.uuid),
      });
    },
  });
}

export function useDeleteCommissionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (uuid: string) => deleteCommissionApi(uuid),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.COMMISSION.ALL,
      });
    },
  });
}
