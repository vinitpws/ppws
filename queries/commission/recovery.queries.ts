import {
  useMutation,
  useQuery,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { COMMISSION_ENDPOINTS } from "@/lib/api/endpoints/commission.endpoints";
import { AUTH_ENDPOINTS } from "@/lib/api/endpoints/auth.endpoints";
import { QUERY_KEYS } from "@/queries/query-keys";
import {
  addMonthsYmd,
  normalizeToYmd,
  resolveCommissionStatus,
} from "@/lib/utils/commission-status";
import {
  listLeaderapi,
  listRiskManagerApi,
  listSaleManagerApi,
} from "@/queries/leader/leader.queries";
import { createLocalRowId } from "@/queries/commission/commission.queries";
import type {
  CommissionRecordStatus,
  CommissionTypeUpper,
  EmiPaidRecord,
  LoanStatus,
  RecoveryEmployeeType,
  RecoveryFormValues,
  RecoveryItem,
  RecoveryListParams,
  RecoveryListResult,
  RecoveryType,
  TdsSlabRow,
} from "@/types/commission";

export interface RecoveryPartyOption {
  label: string;
  value: string;
  subtitle?: string;
}

export function createEmptyEmiRecord(installment = "1"): EmiPaidRecord {
  return {
    local_id: createLocalRowId("emi"),
    emi_installment: installment,
    paid_emi_date: "",
  };
}

export function createEmptyTdsSlab(startDate = ""): TdsSlabRow {
  return {
    local_id: createLocalRowId("tds"),
    tds_percentage: "",
    start_date: startDate,
    end_date: "",
  };
}

function extractArray(payload: any): any[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.records)) return payload.records;
  if (Array.isArray(payload?.recoveries)) return payload.recoveries;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.rows)) return payload.rows;
  return [];
}

function normalizeEmiRecords(raw: any): EmiPaidRecord[] {
  const source = Array.isArray(raw?.emi_record)
    ? raw.emi_record
    : Array.isArray(raw?.emi_records)
      ? raw.emi_records
      : [];

  return source.map((r: any, idx: number) => ({
    local_id: String(r?.uuid || r?.id || `emi_${idx}`),
    emi_installment: String(
      r?.emi_installment ?? r?.installment_no ?? idx + 1
    ).trim(),
    paid_emi_date: normalizeToYmd(r?.paid_emi_date ?? r?.paid_date ?? r?.date),
  }));
}

function normalizeTdsSlabs(raw: any): TdsSlabRow[] {
  const source = Array.isArray(raw?.tds_change)
    ? raw.tds_change
    : Array.isArray(raw?.tds_slabs)
      ? raw.tds_slabs
      : Array.isArray(raw?.tds_history)
        ? raw.tds_history
        : [];

  if (source.length > 0) {
    return source.map((s: any, idx: number) => ({
      local_id: String(s?.uuid || s?.id || `tds_${idx}`),
      tds_percentage: String(
        s?.tds_percentage ?? s?.percentage ?? ""
      ).trim(),
      start_date: normalizeToYmd(s?.start_date),
      end_date: normalizeToYmd(s?.end_date),
    }));
  }

  if (raw?.tds_percentage !== undefined && raw?.tds_percentage !== null) {
    return [
      {
        local_id: "tds_0",
        tds_percentage: String(raw.tds_percentage),
        start_date: normalizeToYmd(raw?.start_date || raw?.loan_date),
        end_date: normalizeToYmd(raw?.end_date),
      },
    ];
  }

  return [];
}

export function normalizeRecoveryItem(raw: any): RecoveryItem {
  const uuid = String(raw?.uuid || raw?.id || raw?._id || "").trim();
  const rawCommissionType = String(raw?.commission_type || "PAYABLE")
    .trim()
    .toUpperCase();
  const commission_type: CommissionTypeUpper =
    rawCommissionType === "RECEIVABLE" ? "RECEIVABLE" : "PAYABLE";

  const rawRecoveryType = String(raw?.recovery_type || "loan")
    .trim()
    .toLowerCase();
  const recovery_type: RecoveryType =
    rawRecoveryType === "tds"
      ? "tds"
      : rawRecoveryType === "advance"
        ? "advance"
        : "loan";

  const company_uuid = String(
    raw?.company_uuid || raw?.company?.uuid || ""
  ).trim();
  const company_name = String(
    raw?.company_name ||
      raw?.insurance_company_name ||
      raw?.company?.insurance_company_name ||
      raw?.company?.name ||
      ""
  ).trim();

  const user_uuid = String(
    raw?.user_uuid || raw?.employee_uuid || raw?.user?.uuid || ""
  ).trim();
  const userFullName = [
    raw?.user?.first_name,
    raw?.user?.middle_name,
    raw?.user?.last_name,
  ]
    .filter((x) => typeof x === "string" && x.trim())
    .join(" ");
  const user_name = String(
    raw?.user_name ||
      raw?.employee_name ||
      raw?.leader_name ||
      raw?.risk_manager_name ||
      userFullName ||
      raw?.user?.name ||
      ""
  ).trim();

  const party_id =
    commission_type === "RECEIVABLE" ? company_uuid : user_uuid;
  const party_name =
    (commission_type === "RECEIVABLE" ? company_name : user_name) ||
    String(raw?.party_name || "—").trim();

  const loan_amount = Number(raw?.loan_amount ?? raw?.advance_amount ?? 0) || 0;
  const emi_tenure = Math.max(0, Number(raw?.emi_tenure ?? 0) || 0);
  const emi_record = normalizeEmiRecords(raw);
  const paid_emis =
    Number(raw?.paid_emis ?? emi_record.length ?? 0) || 0;
  const remaining_emis = Math.max(
    0,
    Number(
      raw?.remaining_emis ?? Math.max(0, Math.floor(emi_tenure) - Math.floor(paid_emis))
    ) || 0
  );
  const emi_amount =
    Number(raw?.emi_amount) ||
    (emi_tenure > 0 ? Math.round((loan_amount / emi_tenure) * 100) / 100 : 0);

  const computedPaid = Math.round(paid_emis * emi_amount * 100) / 100;
  const paid_amount =
    raw?.paid_amount !== undefined && raw?.paid_amount !== null
      ? Number(raw.paid_amount) || 0
      : computedPaid;
  const remaining_amount =
    raw?.remaining_amount !== undefined && raw?.remaining_amount !== null
      ? Number(raw.remaining_amount) || 0
      : Math.max(0, Math.round((loan_amount - paid_amount) * 100) / 100);

  const rawLoanStatus = String(raw?.loan_status || "ACTIVE")
    .trim()
    .toUpperCase();
  const loan_status: LoanStatus = rawLoanStatus === "PAID" ? "PAID" : "ACTIVE";

  const loan_date = normalizeToYmd(raw?.loan_date || raw?.advance_date);
  const end_date =
    normalizeToYmd(raw?.end_date) ||
    (loan_date && emi_tenure > 0 ? addMonthsYmd(loan_date, emi_tenure) : "");

  const tds_slabs = normalizeTdsSlabs(raw);
  const latestSlab = tds_slabs[tds_slabs.length - 1];
  const tds_percentage =
    Number(latestSlab?.tds_percentage ?? raw?.tds_percentage ?? 0) || 0;

  return {
    id: uuid,
    uuid,
    commission_type,
    recovery_type,
    employee_type: String(
      raw?.employee_type || raw?.user_type || raw?.role_type || "EMPLOYEE"
    )
      .trim()
      .toUpperCase(),
    company_uuid,
    company_name,
    user_uuid,
    user_name,
    party_id,
    party_name,
    remarks: String(raw?.remarks || "").trim(),
    loan_amount,
    paid_amount,
    remaining_amount,
    emi_tenure,
    emi_amount,
    paid_emis,
    remaining_emis,
    loan_date,
    end_date,
    loan_status,
    emi_record,
    tds_slabs,
    tds_percentage,
    advance_date: normalizeToYmd(raw?.advance_date || raw?.loan_date),
    status: resolveCommissionStatus(raw),
    created_at: raw?.created_at || raw?.createdAt || undefined,
    updated_at: raw?.updated_at || raw?.updatedAt || undefined,
    raw,
  };
}

export function mapRecoveryToFormValues(
  item: RecoveryItem
): RecoveryFormValues {
  const empTypeRaw = String(item.employee_type || "EMPLOYEE").toUpperCase();
  const employee_type: RecoveryEmployeeType =
    empTypeRaw === "RISK_MANAGER" ||
    empTypeRaw === "SALES_MANAGER" ||
    empTypeRaw === "LEADER"
      ? empTypeRaw
      : "EMPLOYEE";

  return {
    commission_type:
      item.commission_type === "RECEIVABLE" ? "receivable" : "payable",
    recovery_type: item.recovery_type,
    employee_type: item.commission_type === "PAYABLE" ? employee_type : "",
    party_id: item.party_id,
    remarks: item.remarks,
    loan_amount: item.loan_amount ? String(item.loan_amount) : "",
    emi_tenure: item.emi_tenure ? String(item.emi_tenure) : "",
    emi_amount: item.emi_amount ? item.emi_amount.toFixed(2) : "",
    paid_emis: String(item.paid_emis ?? 0),
    remaining_emis: String(item.remaining_emis ?? 0),
    loan_date: item.loan_date,
    end_date: item.end_date,
    loan_status: item.loan_status,
    show_emi_records: item.emi_record.length > 0,
    emi_record: item.emi_record,
    tds_slabs:
      item.tds_slabs.length > 0 ? item.tds_slabs : [createEmptyTdsSlab()],
    advance_amount: item.loan_amount ? String(item.loan_amount) : "",
    advance_date: item.advance_date || item.loan_date,
  };
}

export function serializeRecoveryPayload(
  values: RecoveryFormValues
): Record<string, any> {
  const commission_type: CommissionTypeUpper =
    values.commission_type === "receivable" ? "RECEIVABLE" : "PAYABLE";

  const base: Record<string, any> = {
    commission_type,
    recovery_type: values.recovery_type,
    remarks: values.remarks.trim(),
    ...(commission_type === "RECEIVABLE"
      ? { company_uuid: values.party_id }
      : {
          employee_type: values.employee_type || "EMPLOYEE",
          user_uuid: values.party_id,
        }),
  };

  if (values.recovery_type === "loan") {
    const loanAmount = Number(values.loan_amount || 0);
    const tenure = Math.max(0, Math.floor(Number(values.emi_tenure || 0)));
    const paidEmis = Math.max(0, Math.floor(Number(values.paid_emis || 0)));
    const emiAmount =
      tenure > 0 ? Number((loanAmount / tenure).toFixed(2)) : 0;
    const paidAmount = Number((paidEmis * emiAmount).toFixed(2));
    const remainingAmount = Math.max(
      0,
      Number((loanAmount - paidAmount).toFixed(2))
    );

    return {
      ...base,
      loan_amount: loanAmount,
      emi_tenure: tenure,
      emi_amount: emiAmount,
      paid_emis: paidEmis,
      remaining_emis: Math.max(0, tenure - paidEmis),
      paid_amount: paidAmount,
      remaining_amount: remainingAmount,
      loan_date: values.loan_date,
      end_date:
        values.end_date || addMonthsYmd(values.loan_date, tenure) || null,
      loan_status: values.loan_status,
      emi_record: values.show_emi_records
        ? values.emi_record.map((r) => ({
            emi_installment: Number(r.emi_installment),
            paid_emi_date: r.paid_emi_date,
          }))
        : [],
    };
  }

  if (values.recovery_type === "tds") {
    const slabs = values.tds_slabs.map((s) => ({
      tds_percentage: Number(s.tds_percentage),
      start_date: s.start_date,
      end_date: s.end_date.trim() ? s.end_date.trim() : null,
    }));
    const activeSlab = slabs[slabs.length - 1];
    return {
      ...base,
      tds_percentage: activeSlab?.tds_percentage ?? 0,
      tds_change: slabs,
    };
  }

  const advAmount = Number(values.advance_amount || 0);
  return {
    ...base,
    loan_amount: advAmount,
    advance_amount: advAmount,
    paid_amount: 0,
    remaining_amount: advAmount,
    loan_date: values.advance_date,
    advance_date: values.advance_date,
    loan_status: "ACTIVE",
  };
}

/* -------------------------------------------------------------------------- */
/* API Functions                                                              */
/* -------------------------------------------------------------------------- */

export async function getRecoveriesApi(
  params: RecoveryListParams
): Promise<RecoveryListResult> {
  const res = await apiClient.get<any>(
    COMMISSION_ENDPOINTS.COMMISSION_RECOVERY_LIST,
    {
      params: {
        page: params.page,
        limit: params.limit,
        commission_type: params.commission_type,
        recovery_type: params.recovery_type || undefined,
        company_uuid: params.company_uuid || undefined,
        user_uuid: params.user_uuid || undefined,
        loan_status: params.loan_status || undefined,
        status: params.status || undefined,
        search: params.search?.trim() || undefined,
      },
    }
  );

  if (!res.success) {
    throw new Error(res.message || "Failed to load recovery records");
  }

  const payload = res.data;
  const resMeta = (res as any)?.meta || payload?.meta;
  const rawItems = extractArray(payload);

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
        Math.ceil(total / Math.max(1, params.limit))
    ) || 1
  );

  return {
    items: rawItems.map(normalizeRecoveryItem),
    total,
    page: params.page,
    limit: params.limit,
    totalPages,
  };
}

export async function getRecoveryByIdApi(uuid: string): Promise<RecoveryItem> {
  const res = await apiClient.get<any>(
    `${COMMISSION_ENDPOINTS.COMMISSION_RECEIVABLE}/${encodeURIComponent(uuid)}`
  );
  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load recovery details");
  }

  const raw = res.data?.recovery || res.data?.data || res.data;
  const record = Array.isArray(raw) ? raw[0] : raw;
  if (!record || typeof record !== "object") {
    throw new Error("Recovery record not found");
  }
  return normalizeRecoveryItem(record);
}

export async function createRecoveryApi(payload: Record<string, any>) {
  const res = await apiClient.post<any>(
    COMMISSION_ENDPOINTS.COMMISSION_RECEIVABLE,
    payload
  );
  if (!res.success) {
    const err = new Error(
      res.message || "Failed to create recovery record"
    ) as Error & { fieldErrors?: Record<string, unknown> };
    err.fieldErrors = res.errors;
    throw err;
  }
  return res.data;
}

export async function updateRecoveryApi(
  uuid: string,
  payload: Record<string, any>
) {
  const res = await apiClient.post<any>(
    `${COMMISSION_ENDPOINTS.COMMISSION_RECEIVABLE}/${encodeURIComponent(uuid)}`,
    payload
  );
  if (!res.success) {
    const err = new Error(
      res.message || "Failed to update recovery record"
    ) as Error & { fieldErrors?: Record<string, unknown> };
    err.fieldErrors = res.errors;
    throw err;
  }
  return res.data;
}

export async function toggleRecoveryStatusApi(
  uuid: string,
  status: CommissionRecordStatus
) {
  const res = await apiClient.delete<any>(
    `${COMMISSION_ENDPOINTS.COMMISSION_RECEIVABLE}/${encodeURIComponent(uuid)}`,
    {
      params: { status },
    }
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to update recovery status");
  }
  return res.data;
}

export async function getRecoveryEmployeeOptionsApi(
  employeeType: RecoveryEmployeeType
): Promise<RecoveryPartyOption[]> {
  if (employeeType === "RISK_MANAGER") {
    const result = await listRiskManagerApi({
      page: 1,
      per_page: 250,
      status: "ACTIVE",
    });
    return result.items.map((item) => ({
      label: item.emp_code
        ? `${item.full_name} (${item.emp_code})`
        : item.full_name,
      value: item.uuid,
      subtitle: item.emp_code || item.department,
    }));
  }

  if (employeeType === "SALES_MANAGER") {
    const result = await listSaleManagerApi({
      page: 1,
      per_page: 250,
      status: "ACTIVE",
    });
    return result.items.map((item) => ({
      label: item.emp_code
        ? `${item.full_name} (${item.emp_code})`
        : item.full_name,
      value: item.uuid,
      subtitle: item.emp_code || item.department,
    }));
  }

  if (employeeType === "LEADER") {
    const result = await listLeaderapi({
      page: 1,
      per_page: 250,
      status: "ACTIVE",
    });
    return result.items.map((item) => ({
      label: item.emp_code
        ? `${item.full_name} (${item.emp_code})`
        : item.full_name,
      value: item.uuid,
      subtitle: item.emp_code || item.department,
    }));
  }

  // General EMPLOYEE list: try /users first, fall back to /user/ppl_list
  try {
    const res = await apiClient.get<any>(AUTH_ENDPOINTS.USERS, {
      params: { page: 1, per_page: 250, status: "ACTIVE" },
    });
    if (res.success) {
      const list = extractArray(res.data);
      if (list.length > 0) {
        return list
          .map((u: any) => {
            const uuid = String(u?.uuid || u?.id || "").trim();
            const name =
              [u?.first_name, u?.middle_name, u?.last_name]
                .filter((x) => typeof x === "string" && x.trim())
                .join(" ") ||
              String(u?.name || u?.full_name || u?.email || "").trim();
            const code = String(u?.emp_code || "").trim();
            return {
              label: code ? `${name} (${code})` : name,
              value: uuid,
              subtitle: code || u?.email,
            };
          })
          .filter((o) => Boolean(o.value && o.label));
      }
    }
  } catch {
    // Fallback below
  }

  const fallbackRes = await apiClient.get<any>(AUTH_ENDPOINTS.PPLUSERLIST, {
    params: { page: 1, per_page: 250 },
  });
  if (!fallbackRes.success) return [];
  return extractArray(fallbackRes.data)
    .map((u: any) => {
      const uuid = String(u?.uuid || u?.id || "").trim();
      const name =
        [u?.first_name, u?.middle_name, u?.last_name]
          .filter((x) => typeof x === "string" && x.trim())
          .join(" ") ||
        String(u?.name || u?.full_name || u?.email || "").trim();
      return {
        label: u?.emp_code ? `${name} (${u.emp_code})` : name,
        value: uuid,
        subtitle: u?.emp_code || u?.email,
      };
    })
    .filter((o) => Boolean(o.value && o.label));
}

/* -------------------------------------------------------------------------- */
/* React Query Hooks                                                          */
/* -------------------------------------------------------------------------- */

export function useRecoveriesQuery(
  params: RecoveryListParams,
  enabled = true
) {
  return useQuery({
    queryKey: QUERY_KEYS.COMMISSION.RECOVERY_LIST(params),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () => getRecoveriesApi(params),
  });
}

export function useRecoveryByIdQuery(uuid: string) {
  return useQuery({
    queryKey: QUERY_KEYS.COMMISSION.RECOVERY_DETAIL(uuid),
    enabled: Boolean(uuid),
    queryFn: () => getRecoveryByIdApi(uuid),
  });
}

export function useRecoveryEmployeeOptionsQuery(
  employeeType: RecoveryEmployeeType | "",
  enabled = true
) {
  return useQuery({
    queryKey: QUERY_KEYS.COMMISSION.EMPLOYEES(employeeType || "NONE"),
    enabled: enabled && Boolean(employeeType),
    staleTime: 2 * 60 * 1000,
    queryFn: () =>
      getRecoveryEmployeeOptionsApi(employeeType as RecoveryEmployeeType),
  });
}

export function useCreateRecoveryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: Record<string, any>) => createRecoveryApi(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.COMMISSION.RECOVERY_ALL,
      });
    },
  });
}

export function useUpdateRecoveryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      uuid,
      payload,
    }: {
      uuid: string;
      payload: Record<string, any>;
    }) => updateRecoveryApi(uuid, payload),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.COMMISSION.RECOVERY_ALL,
      });
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.COMMISSION.RECOVERY_DETAIL(variables.uuid),
      });
    },
  });
}

export function useToggleRecoveryStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      uuid,
      status,
    }: {
      uuid: string;
      status: CommissionRecordStatus;
    }) => toggleRecoveryStatusApi(uuid, status),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.COMMISSION.RECOVERY_ALL,
      });
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.COMMISSION.RECOVERY_DETAIL(variables.uuid),
      });
    },
  });
}
