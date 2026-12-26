import {
  useInfiniteQuery,
  useQuery,
  keepPreviousData,
} from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { PROSPECT_ENDPOINTS } from "@/lib/api/endpoints/prospect.endpoints";
import { AUTH_ENDPOINTS } from "@/lib/api/endpoints/auth.endpoints";
import { sanitizeNonUuidText } from "@/lib/regex";
import { QUERY_KEYS } from "@/queries/query-keys";
import {
  PPL_STAGES,
  PplApproachLogItem,
  PplDashboardCounts,
  PplListParams,
  PplListResult,
  PplMeetingItem,
  PplProspect,
  PplStage,
  PplStageCounts,
  PplStageDetail,
  PplUserItem,
} from "@/types/ppl";

const ROUTE_STATE_PREFIX = "pwc_ppl_rm_";

export function savePplRouteRmState(
  id: string,
  rmInfo: { assigned_rm?: string; assigned_rm_uuid?: string }
) {
  if (typeof window === "undefined" || !id) return;
  try {
    sessionStorage.setItem(
      `${ROUTE_STATE_PREFIX}${id}`,
      JSON.stringify(rmInfo)
    );
  } catch {
    // Ignore storage failures
  }
}

export function readPplRouteRmState(
  id: string
): { assigned_rm?: string; assigned_rm_uuid?: string } | null {
  if (typeof window === "undefined" || !id) return null;
  try {
    const raw = sessionStorage.getItem(`${ROUTE_STATE_PREFIX}${id}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function formatFullName(...parts: unknown[]): string {
  return parts
    .filter((p): p is string => typeof p === "string" && p.trim().length > 0)
    .map((p) => p.trim())
    .join(" ");
}

function normalizeStageName(rawStage: unknown, step?: number): PplStage {
  if (typeof rawStage === "string" && rawStage.trim()) {
    const match = PPL_STAGES.find(
      (s) => s.toLowerCase() === rawStage.trim().toLowerCase()
    );
    if (match) return match;
  }
  if (typeof step === "number" && step >= 1 && step <= PPL_STAGES.length) {
    return PPL_STAGES[step - 1];
  }
  return "Suspect";
}

function normalizeCounts(raw: any, items: PplProspect[] = [], totalFallback = 0): PplStageCounts {
  const src =
    raw?.counts ||
    raw?.stage_counts ||
    raw?.status_counts ||
    raw?.stageCounts ||
    raw?.summary ||
    raw;

  const hasExplicitStageCounts =
    src &&
    typeof src === "object" &&
    ("Suspect" in src ||
      "suspect" in src ||
      "Prospect" in src ||
      "prospect" in src ||
      "Meeting" in src ||
      "meeting" in src ||
      "Approach" in src ||
      "approach" in src ||
      "Closing" in src ||
      "closing" in src ||
      "Sell" in src ||
      "sell" in src);

  if (hasExplicitStageCounts) {
    const Suspect = Number(src.Suspect ?? src.suspect ?? 0) || 0;
    const Prospect = Number(src.Prospect ?? src.prospect ?? 0) || 0;
    const Meeting = Number(src.Meeting ?? src.meeting ?? 0) || 0;
    const Approach = Number(src.Approach ?? src.approach ?? 0) || 0;
    const Closing = Number(src.Closing ?? src.closing ?? 0) || 0;
    const Sell = Number(src.Sell ?? src.sell ?? 0) || 0;
    const explicitAll = Number(src.All ?? src.all ?? src.total ?? totalFallback);

    return {
      All:
        explicitAll > 0
          ? explicitAll
          : Suspect + Prospect + Meeting + Approach + Closing + Sell,
      Suspect,
      Prospect,
      Meeting,
      Approach,
      Closing,
      Sell,
    };
  }

  // Derive stage counts from returned items if backend does not return a separate counts map
  const derived: PplStageCounts = {
    All: totalFallback || items.length,
    Suspect: 0,
    Prospect: 0,
    Meeting: 0,
    Approach: 0,
    Closing: 0,
    Sell: 0,
  };

  for (const item of items) {
    const stage = PPL_STAGES.find(
      (s) =>
        s.toLowerCase() === String(item.current_stage || "").toLowerCase() ||
        s.toLowerCase() === String(item.prospect_status || "").toLowerCase()
    );
    if (stage) {
      derived[stage] += 1;
    }
  }

  return derived;
}

function buildStages(
  raw: any,
  currentStage: PplStage,
  currentStep: number
): PplStageDetail[] {
  const rawStages = Array.isArray(raw?.stages)
    ? raw.stages
    : Array.isArray(raw?.stage_history)
      ? raw.stage_history
      : [];

  return PPL_STAGES.map((stage, idx) => {
    const stepNum = idx + 1;
    const matched = rawStages.find(
      (s: any) =>
        String(s?.stage || s?.name || "")
          .trim()
          .toLowerCase() === stage.toLowerCase()
    );
    const ratingKey = `${stage.toLowerCase()}_rating`;
    const rating =
      Number(matched?.rating ?? raw?.[ratingKey] ?? raw?.rating ?? 0) ||
      undefined;

    return {
      stage,
      completed: Boolean(matched?.completed) || stepNum < currentStep,
      isCurrent: stage === currentStage || stepNum === currentStep,
      rating,
      remarks: matched?.remarks || matched?.notes || undefined,
      updatedAt: matched?.updated_at || matched?.updatedAt || undefined,
    };
  });
}

export function normalizePplProspect(raw: any): PplProspect {
  const id = String(raw?.uuid || raw?.id || raw?._id || "");
  const fullName =
    raw?.prospect_name ||
    raw?.full_name ||
    raw?.name ||
    formatFullName(raw?.first_name, raw?.middle_name, raw?.last_name) ||
    "Unnamed Prospect";

  const stepFromRaw = Number(
    raw?.current_step ?? raw?.step ?? raw?.stage_step ?? 0
  );
  const currentStage = normalizeStageName(
    raw?.current_stage || raw?.stage || raw?.prospect_status,
    stepFromRaw > 0 ? stepFromRaw : undefined
  );
  const stageIndex = PPL_STAGES.indexOf(currentStage);
  const currentStep =
    stepFromRaw > 0 ? stepFromRaw : stageIndex >= 0 ? stageIndex + 1 : 1;
  const totalSteps = Number(raw?.total_steps ?? PPL_STAGES.length) || 6;

  const assignedRm =
    raw?.assigned_rm_name ||
    raw?.assigned_rm?.name ||
    (typeof raw?.assigned_rm === "string" ? raw.assigned_rm : "") ||
    raw?.rm_name ||
    raw?.rm?.name ||
    formatFullName(raw?.rm?.first_name, raw?.rm?.middle_name, raw?.rm?.last_name) ||
    formatFullName(
      raw?.user_first_name,
      raw?.user_middle_name,
      raw?.user_last_name
    ) ||
    raw?.user_name ||
    raw?.created_by_name ||
    raw?.user?.admin_user ||
    formatFullName(
      raw?.user?.first_name,
      raw?.user?.middle_name,
      raw?.user?.last_name
    ) ||
    "Unassigned";

  const assignedRmUuid =
    raw?.assigned_rm_uuid ||
    raw?.user_uuid ||
    raw?.rm_uuid ||
    raw?.user?.uuid ||
    undefined;

  const rawMeetings: any[] = Array.isArray(raw?.meetings)
    ? raw.meetings
    : Array.isArray(raw?.meeting_logs)
      ? raw.meeting_logs
      : [];

  const meetings: PplMeetingItem[] = rawMeetings.map((m, i) => ({
    id: String(m?.uuid || m?.id || `meeting-${i}`),
    title: m?.title || m?.subject || m?.meeting_type || "Prospect Meeting",
    meeting_date: m?.meeting_date || m?.date || m?.scheduled_at || "",
    meeting_time: m?.meeting_time || m?.time || "",
    meeting_type: m?.meeting_type || m?.mode || "In-Person",
    location: m?.location || m?.venue || "",
    status: m?.status || "Scheduled",
    notes: m?.notes || m?.remarks || m?.summary || "",
    rating: Number(m?.rating || 0) || undefined,
  }));

  const rawApproaches: any[] = Array.isArray(raw?.approach_logs)
    ? raw.approach_logs
    : Array.isArray(raw?.approaches)
      ? raw.approaches
      : Array.isArray(raw?.activity_logs)
        ? raw.activity_logs
        : [];

  const approach_logs: PplApproachLogItem[] = rawApproaches.map((a, i) => ({
    id: String(a?.uuid || a?.id || `approach-${i}`),
    stage: a?.stage || currentStage,
    channel: a?.channel || a?.mode || a?.type || "Follow-up",
    date: a?.date || a?.created_at || a?.logged_at || "",
    outcome: a?.outcome || a?.status || "Completed",
    rating: Number(a?.rating || 0) || undefined,
    remarks: a?.remarks || a?.notes || a?.description || "",
    created_by: sanitizeNonUuidText(a?.created_by || a?.user_name, assignedRm),
  }));

  return {
    id,
    uuid: id,
    name: fullName,
    mobile: String(raw?.mobile || raw?.phone || raw?.contact_no || "—"),
    email: String(raw?.email || raw?.email_id || "—"),
    lead_source: String(
      raw?.lead_source || raw?.source || raw?.reference_by || "Direct"
    ),
    assigned_rm: assignedRm,
    assigned_rm_uuid: assignedRmUuid,
    current_stage: currentStage,
    current_step: currentStep,
    total_steps: totalSteps,
    prospect_status: String(
      raw?.prospect_status || raw?.status || currentStage || "Active"
    ),
    activity_type:
      String(
        raw?.activity_type ||
          raw?.last_activity_type ||
          raw?.meeting_type ||
          meetings[0]?.meeting_type ||
          approach_logs[0]?.channel ||
          ""
      ).trim() || undefined,
    created_at: String(
      raw?.created_at ||
        raw?.createdAt ||
        (raw?.date
          ? raw?.time
            ? `${raw.date}T${raw.time}`
            : raw.date
          : "") ||
        ""
    ),
    suspect_date:
      raw?.suspect_date || raw?.suspect_at || undefined,
    prospect_date:
      raw?.prospect_date || raw?.prospect_at || undefined,
    approach_date:
      raw?.approach_date || raw?.approach_at || undefined,
    meeting_date:
      raw?.meeting_date ||
      raw?.meeting_at ||
      meetings[0]?.meeting_date ||
      undefined,
    closing_date:
      raw?.closing_date || raw?.closing_at || undefined,
    sell_date:
      raw?.sell_date || raw?.sell_at || undefined,
    city: raw?.city || raw?.district || undefined,
    state: raw?.state || undefined,
    address: raw?.address || raw?.area || raw?.flat || undefined,
    pincode: raw?.pincode || undefined,
    age: raw?.age || undefined,
    gender: raw?.gender || undefined,
    occupation: raw?.occupation || undefined,
    annual_income: raw?.annual_income || raw?.income || undefined,
    product_interest: raw?.product_interest || raw?.product_name || undefined,
    sum_insured: raw?.sum_insured || undefined,
    expected_premium: raw?.expected_premium || raw?.premium || undefined,
    remarks: raw?.remarks || raw?.notes || undefined,
    rating: Number(raw?.rating ?? raw?.star_count ?? 0) || undefined,
    star_count: Number(raw?.star_count ?? raw?.rating ?? 0) || 0,
    stages: buildStages(raw, currentStage, currentStep),
    meetings,
    approach_logs,
    raw,
  };
}

function normalizePplUser(raw: any): PplUserItem {
  const uuid = String(raw?.uuid || raw?.id || "");
  const name =
    sanitizeNonUuidText(
      raw?.name ||
        raw?.full_name ||
        raw?.admin_user ||
        formatFullName(raw?.first_name, raw?.middle_name, raw?.last_name) ||
        raw?.office_email ||
        raw?.email
    ) || "User";

  return {
    uuid,
    id: uuid,
    name,
    email: raw?.office_email || raw?.email || undefined,
    mobile: raw?.office_mobile || raw?.mobile || undefined,
    emp_code: raw?.emp_code || undefined,
    branch: Array.isArray(raw?.user_branches)
      ? raw.user_branches[0]
      : raw?.branch_name || undefined,
  };
}

export async function getPplCountApi(
  userUuid?: string,
  fromDate?: string,
  toDate?: string
): Promise<PplDashboardCounts> {
  const res = await apiClient.get<any>(PROSPECT_ENDPOINTS.PPL_DASHBOARD, {
    params: {
      user_uuid: userUuid || undefined,
      from_date: fromDate || undefined,
      to_date: toDate || undefined,
    },
  });

  if (!res.success) {
    throw new Error(res.message || "Failed to load PPL dashboard counts");
  }

  const d = res.data?.data ?? res.data ?? {};
  return {
    all: Number(d?.total_prospect ?? d?.total ?? 0) || 0,
    suspect: Number(d?.suspect?.count ?? 0) || 0,
    prospect: Number(d?.prospect?.count ?? 0) || 0,
    meeting: Number(d?.meeting?.count ?? 0) || 0,
    approach: Number(d?.approach?.count ?? 0) || 0,
    closing: Number(d?.closing?.count ?? 0) || 0,
    sell: Number(d?.sell?.count ?? 0) || 0,
  };
}

export function usePplCount(
  userUuid?: string,
  fromDate?: string,
  toDate?: string,
  enabled = true
) {
  return useQuery({
    queryKey: QUERY_KEYS.PPL.COUNT(userUuid, fromDate, toDate),
    enabled,
    staleTime: 0,
    gcTime: 0,
    queryFn: () => getPplCountApi(userUuid, fromDate, toDate),
  });
}

export async function getPplRmListApi(
  params: PplListParams
): Promise<PplListResult> {
  const normalizedStatus = params.prospect_status?.trim();
  const queryParams: Record<string, string | number | boolean | undefined> = {
    page: params.page,
    per_page: params.per_page,
    prospect_status:
      normalizedStatus &&
      normalizedStatus.toUpperCase() !== "ALL"
        ? normalizedStatus
        : undefined,
    search: params.search?.trim() || undefined,
    user_uuid: params.user_uuid || undefined,
    from_date: params.from_date || undefined,
    to_date: params.to_date || undefined,
  };

  const res = await apiClient.get<any>(PROSPECT_ENDPOINTS.PPLLIST, {
    params: queryParams,
  });

  if (!res.success) {
    throw new Error(res.message || "Failed to load PPL prospects");
  }

  const payload = res.data;
  const resMeta = (res as any)?.meta || payload?.meta;
  const rawItems: any[] = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.prospects)
        ? payload.prospects
        : Array.isArray(payload?.rows)
          ? payload.rows
          : [];

  const totalFromMeta =
    resMeta?.total_rows ??
    resMeta?.total ??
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
        Math.ceil(total / params.per_page)
    ) || 1
  );

  const normalizedItems = rawItems.map(normalizePplProspect);

  return {
    items: normalizedItems,
    total,
    page: params.page,
    perPage: params.per_page,
    totalPages,
    counts: normalizeCounts(
      (res as any)?.counts || (res as any)?.stage_counts ? res : payload,
      normalizedItems,
      total
    ),
  };
}

export function usePplListQuery(params: PplListParams, enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.PPL.LIST(params),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () => getPplRmListApi(params),
  });
}

export function usePplRmList({
  pageIndex,
  pageSize,
  prospectStatus,
  search,
  userUuid,
  fromDate,
  toDate,
  enabled = true,
}: {
  pageIndex: number;
  pageSize: number;
  prospectStatus?: string;
  search?: string;
  userUuid?: string;
  fromDate?: string;
  toDate?: string;
  enabled?: boolean;
}) {
  return usePplListQuery(
    {
      page: pageIndex + 1,
      per_page: pageSize,
      prospect_status: prospectStatus,
      search,
      user_uuid: userUuid,
      from_date: fromDate,
      to_date: toDate,
    },
    enabled
  );
}

export function useInfinitePplUsersQuery(search: string, enabled = true) {
  return useInfiniteQuery({
    queryKey: QUERY_KEYS.PPL.USERS(search),
    initialPageParam: 1,
    enabled,
    queryFn: async ({ pageParam = 1 }) => {
      const perPage = 20;
      const res = await apiClient.get<any>(AUTH_ENDPOINTS.PPLUSERLIST, {
        params: {
          page: pageParam,
          per_page: perPage,
          search: search.trim() || undefined,
        },
      });

      if (!res.success) {
        throw new Error(res.message || "Failed to load PPL users");
      }

      const payload = res.data;
      const resMeta = (res as any)?.meta || payload?.meta;
      const rawUsers: any[] = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.data)
          ? payload.data
          : Array.isArray(payload?.users)
            ? payload.users
            : Array.isArray(payload?.rows)
              ? payload.rows
              : [];

      const totalPages = Number(
        resMeta?.total_pages ??
          resMeta?.totalPages ??
          payload?.total_pages ??
          payload?.totalPages ??
          payload?.pagination?.totalPages ??
          (resMeta?.total_rows && (resMeta?.per_page || perPage)
            ? Math.ceil(
                Number(resMeta.total_rows) /
                  Number(resMeta.per_page || perPage)
              )
            : 0)
      );

      const hasMore =
        totalPages > 0 ? pageParam < totalPages : rawUsers.length >= perPage;

      return {
        users: rawUsers.map(normalizePplUser),
        nextPage: hasMore ? pageParam + 1 : undefined,
      };
    },
    getNextPageParam: (lastPage) => lastPage.nextPage,
  });
}

export function usePplDetailQuery(id: string) {
  return useQuery({
    queryKey: QUERY_KEYS.PPL.DETAIL(id),
    enabled: Boolean(id),
    queryFn: async (): Promise<PplProspect | null> => {
      const res = await apiClient.get<any>(
        `${PROSPECT_ENDPOINTS.PPL_DETAILS}/${id}`
      );

      if (!res.success || !res.data) {
        if (res.statusCode === 404) return null;
        throw new Error(res.message || "Failed to fetch prospect details");
      }

      const raw = res.data?.prospect || res.data?.data || res.data;
      if (!raw || (typeof raw === "object" && Object.keys(raw).length === 0)) {
        return null;
      }

      const normalized = normalizePplProspect(raw);
      const routeState = readPplRouteRmState(id);
      if (
        routeState?.assigned_rm &&
        (!normalized.assigned_rm || normalized.assigned_rm === "Unassigned")
      ) {
        normalized.assigned_rm = routeState.assigned_rm;
        normalized.assigned_rm_uuid =
          normalized.assigned_rm_uuid || routeState.assigned_rm_uuid;
      }

      return normalized;
    },
  });
}
