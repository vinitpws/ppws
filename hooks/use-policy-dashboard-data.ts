"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { SortingState } from "@tanstack/react-table";
import { usePersistedPagination } from "@/hooks/use-persisted-pagination";
import { useQuotationMeQuery } from "@/queries/quotation/quotation.queries";
import { useQuotationCompaniesQuery } from "@/queries/quotation/quick-quotation.queries";
import {
  useClonePolicyMutation,
  useDeactivePolicyMutation,
  useMissingRiskManagerNamesQueries,
  usePolicyCardsCountQuery,
  usePolicyListQuery,
  usePolicyRiskManagersQuery,
} from "@/queries/policy/policy.queries";
import {
  exportPoliciesToExcel,
  exportPoliciesToPdf,
  findSelectedCompanyStat,
  mapStatusFilterToApiParams,
} from "@/helpers/policy.helper";
import type { PolicyDrawerFilterDraft } from "@/components/policy/policy-filter-drawer";
import type {
  PolicyActiveStatus,
  PolicyCompanyFilter,
  PolicyDashboardFilters,
  PolicyItem,
  PolicyStatusAction,
  PolicyStatusFilter,
} from "@/types/policy";
import type { CancelPolicySubmitValues } from "@/components/policy/cancel-policy-dialog";
import { toast } from "sonner";

export const INITIAL_POLICY_FILTERS: PolicyDashboardFilters = {
  statusFilter: "PENDING",
  companyFilter: "PARALLEL",
  rmUuid: "",
  businessType: "",
  paymentType: "",
  tenure: "",
  datePreset: "all",
  startDate: "",
  endDate: "",
};

export const POLICY_INITIAL_COLUMN_VISIBILITY: Record<string, boolean> = {
  sr_no: true,
  policy_number: true,
  full_name: true,
  product_name: true,
  product_category_name: true,
  business_type: true,
  rm_name: true,
  login_date: true,
  source: true,
  step: true,
  status: true,
  total_premium: true,
  company_name: true,
  payment_mode: true,
  clone: true,
};

export function usePolicyDashboardData() {
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState<PolicyDashboardFilters>(
    INITIAL_POLICY_FILTERS
  );
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const { pagination, setPagination, isPaginationReady } =
    usePersistedPagination("policy_dashboard", 10);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<
    Record<string, boolean>
  >(POLICY_INITIAL_COLUMN_VISIBILITY);

  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [statusTarget, setStatusTarget] = useState<{
    policy: PolicyItem;
    nextStatus: PolicyActiveStatus;
  } | null>(null);
  const [cancelTarget, setCancelTarget] = useState<PolicyItem | null>(null);
  const [cloneTarget, setCloneTarget] = useState<PolicyItem | null>(null);
  const [pendingStatusId, setPendingStatusId] = useState<string | null>(null);
  const [pendingCloneId, setPendingCloneId] = useState<string | null>(null);

  // 500ms debounced search: triggers only when trimmed length >= 3, resets to "" otherwise
  useEffect(() => {
    const trimmed = searchInput.trim();
    const targetQuery = trimmed.length >= 3 ? trimmed : "";
    if (targetQuery === debouncedSearch) return;

    const timer = setTimeout(() => {
      setDebouncedSearch(targetQuery);
      setPagination((prev) =>
        prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }
      );
    }, 500);

    return () => clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  // Role check: ADMIN / LEADER vs RM
  const meQuery = useQuotationMeQuery();
  const userRoles = meQuery.data?.user_roles ?? [];
  const isAdmin =
    userRoles.includes("ADMIN") || userRoles.includes("SUPER_ADMIN");
  const isAdminOrLeader = isAdmin || userRoles.includes("LEADER");

  const storedUserUuid =
    typeof window !== "undefined"
      ? localStorage.getItem("user_uuid") || ""
      : "";
  const currentUserUuid = meQuery.data?.uuid || storedUserUuid;

  // ADMIN / LEADER pass selected RM (when not "ALL"/empty), others scope strictly to their own UUID
  const effectiveUserUuid = useMemo(() => {
    if (!meQuery.isSuccess) return undefined;
    if (isAdminOrLeader) {
      return filters.rmUuid && filters.rmUuid !== "ALL"
        ? filters.rmUuid
        : undefined;
    }
    return currentUserUuid || undefined;
  }, [meQuery.isSuccess, isAdminOrLeader, filters.rmUuid, currentUserUuid]);

  const companiesQuery = useQuotationCompaniesQuery();
  const riskManagersQuery = usePolicyRiskManagersQuery(
    meQuery.isSuccess && isAdminOrLeader
  );

  const companies = companiesQuery.data ?? [];
  const riskManagers = riskManagersQuery.data ?? [];

  const countsQuery = usePolicyCardsCountQuery(
    {
      currentUserUuid,
      isAdmin: isAdminOrLeader,
      appliedStartDate: filters.startDate,
      appliedEndDate: filters.endDate,
      appliedRiskManager: filters.rmUuid || "ALL",
      appliedPaymentType: filters.paymentType,
      appliedTenure: filters.tenure,
      statusFilter: filters.statusFilter,
      appliedBusinessType: filters.businessType,
    },
    {
      user_uuid: effectiveUserUuid,
      start_date: filters.startDate || undefined,
      end_date: filters.endDate || undefined,
      payment_type: filters.paymentType || undefined,
      tenure: filters.tenure || undefined,
      status_filter: filters.statusFilter,
      business_type: filters.businessType || undefined,
    },
    meQuery.isSuccess
  );

  const statusApiParams = useMemo(
    () => mapStatusFilterToApiParams(filters.statusFilter),
    [filters.statusFilter]
  );

  // Resolve company filter to company_uuid if user picked a partner company UUID
  const resolvedCompanyUuid = useMemo(() => {
    if (
      !filters.companyFilter ||
      filters.companyFilter === "PARALLEL" ||
      filters.companyFilter === "ALL" ||
      filters.companyFilter === "BAJAJ" ||
      filters.companyFilter === "GENERALI_CENTRAL"
    ) {
      return undefined;
    }
    return filters.companyFilter;
  }, [filters.companyFilter]);

  const activeSort = sorting[0];

  const listQuery = usePolicyListQuery(
    {
      page: pagination.pageIndex + 1,
      per_page: pagination.pageSize,
      ipp_type: statusApiParams.ipp_type,
      status: statusApiParams.status,
      search: debouncedSearch,
      user_uuid: effectiveUserUuid,
      company_filter:
        filters.companyFilter === "BAJAJ" ||
        filters.companyFilter === "GENERALI_CENTRAL"
          ? filters.companyFilter
          : undefined,
      company_uuid: resolvedCompanyUuid,
      business_type: filters.businessType || undefined,
      payment_type: filters.paymentType || undefined,
      tenure: filters.tenure || undefined,
      start_date: filters.startDate || undefined,
      end_date: filters.endDate || undefined,
      field_name: activeSort?.id || undefined,
      order_type: activeSort ? (activeSort.desc ? "desc" : "asc") : undefined,
    },
    meQuery.isSuccess && isPaginationReady
  );

  const deactiveMutation = useDeactivePolicyMutation();
  const cloneMutation = useClonePolicyMutation();

  const rawItems = useMemo(
    () => listQuery.data?.items ?? [],
    [listQuery.data?.items]
  );

  const baseRmMap = useMemo(() => {
    const map = new Map<string, string>();
    if (meQuery.data?.uuid && meQuery.data?.full_name) {
      map.set(meQuery.data.uuid, meQuery.data.full_name);
    }
    for (const rm of riskManagers) {
      if (rm.uuid && rm.name) {
        map.set(rm.uuid, rm.name);
      }
    }
    return map;
  }, [meQuery.data?.uuid, meQuery.data?.full_name, riskManagers]);

  // Only fetch /riskmanager/:uuid when a row has risk_manager_uuid and no resolved name
  const missingRmUuids = useMemo(() => {
    if (isAdminOrLeader && !riskManagersQuery.isSuccess && !riskManagersQuery.isError) {
      return [];
    }
    const set = new Set<string>();
    for (const item of rawItems) {
      if (item.rm_uuid && !item.rm_name && !baseRmMap.has(item.rm_uuid)) {
        set.add(item.rm_uuid);
      }
    }
    return Array.from(set);
  }, [
    rawItems,
    baseRmMap,
    isAdminOrLeader,
    riskManagersQuery.isSuccess,
    riskManagersQuery.isError,
  ]);

  const missingRmQueries = useMissingRiskManagerNamesQueries(
    missingRmUuids,
    meQuery.isSuccess
  );

  const rmNameByUuid = useMemo(() => {
    const map = new Map<string, string>(baseRmMap);
    missingRmUuids.forEach((uuid, idx) => {
      const name = missingRmQueries[idx]?.data;
      if (name) map.set(uuid, name);
    });
    return map;
  }, [baseRmMap, missingRmUuids, missingRmQueries]);

  const items = useMemo(
    () =>
      rawItems.map((item) => {
        if (item.rm_name) return item;
        const resolved = item.rm_uuid
          ? rmNameByUuid.get(item.rm_uuid)
          : undefined;
        return resolved ? { ...item, rm_name: resolved } : item;
      }),
    [rawItems, rmNameByUuid]
  );

  const totalItems = listQuery.data?.total ?? 0;
  const pageCount = listQuery.data?.totalPages ?? 1;

  // Company stats & override
  const combinedCardCounts = countsQuery.data?.combinedCardCounts;
  const companiesStatsList = countsQuery.data?.companiesStatsList ?? [];
  const gcCompanyCard = countsQuery.data?.gcCompanyCard ?? null;
  const bajajCompanyCard = countsQuery.data?.bajajCompanyCard ?? null;

  const selectedCompanyStat = useMemo(
    () =>
      findSelectedCompanyStat(
        filters.companyFilter,
        companiesStatsList,
        gcCompanyCard,
        bajajCompanyCard
      ),
    [filters.companyFilter, companiesStatsList, gcCompanyCard, bajajCompanyCard]
  );

  const activeCardStat = selectedCompanyStat ?? combinedCardCounts;

  const setStatusFilter = useCallback(
    (statusFilter: PolicyStatusFilter) => {
      setFilters((prev) => ({ ...prev, statusFilter }));
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
      void queryClient.invalidateQueries({ queryKey: ["policies"] });
      void queryClient.invalidateQueries({ queryKey: ["policyCardsCount"] });
    },
    [queryClient]
  );

  const setCompanyFilter = useCallback(
    (companyFilter: PolicyCompanyFilter) => {
      setFilters((prev) => ({ ...prev, companyFilter }));
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
      void queryClient.invalidateQueries({ queryKey: ["policies"] });
    },
    [queryClient]
  );

  const applyDrawerFilters = useCallback((next: PolicyDrawerFilterDraft) => {
    setFilters((prev) => ({
      ...prev,
      companyFilter: next.companyFilter,
      rmUuid: next.rmUuid,
      businessType: next.businessType,
      paymentType: next.paymentType,
      tenure: next.tenure,
      datePreset: next.datePreset,
      startDate: next.startDate,
      endDate: next.endDate,
    }));
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  }, []);

  const resetDrawerFilters = useCallback(() => {
    setFilters((prev) => ({
      ...INITIAL_POLICY_FILTERS,
      statusFilter: prev.statusFilter,
    }));
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  }, []);

  const clearSearch = useCallback(() => {
    setSearchInput("");
    setDebouncedSearch("");
    setPagination((prev) =>
      prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }
    );
  }, []);

  const handleResetAllFilters = useCallback(() => {
    setSearchInput("");
    setDebouncedSearch("");
    setFilters(INITIAL_POLICY_FILTERS);
    setSorting([]);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  }, []);

  const handleRetry = useCallback(() => {
    if (meQuery.isError) void meQuery.refetch();
    void countsQuery.refetch();
    void listQuery.refetch();
  }, [meQuery, countsQuery, listQuery]);

  const handleRequestStatusAction = useCallback(
    (policy: PolicyItem, nextStatus: PolicyStatusAction) => {
      if (nextStatus === "CANCELLED") {
        setCancelTarget(policy);
        return;
      }
      if (nextStatus !== policy.status) {
        setStatusTarget({ policy, nextStatus });
      }
    },
    []
  );

  const handleConfirmStatusChange = useCallback(async () => {
    if (!statusTarget) return;
    const { policy, nextStatus } = statusTarget;
    try {
      setPendingStatusId(policy.uuid);
      await deactiveMutation.mutateAsync({
        uuid: policy.uuid,
        status: nextStatus,
      });
      toast.success("Policy status updated successfully");
      setStatusTarget(null);
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to update policy status."
      );
    } finally {
      setPendingStatusId(null);
    }
  }, [statusTarget, deactiveMutation]);

  const handleConfirmCancelPolicy = useCallback(
    async (values: CancelPolicySubmitValues) => {
      if (!cancelTarget) return;
      const target = cancelTarget;
      try {
        setPendingStatusId(target.uuid);
        await deactiveMutation.mutateAsync({
          uuid: target.uuid,
          status: "CANCELLED",
          cancelDetails: values,
        });
        toast.success("Policy status updated successfully");
        setCancelTarget(null);
      } catch (err: any) {
        toast.error(
          err?.response?.data?.message ||
            err?.message ||
            "Failed to cancel policy."
        );
      } finally {
        setPendingStatusId(null);
      }
    },
    [cancelTarget, deactiveMutation]
  );

  const handleConfirmClone = useCallback(async () => {
    if (!cloneTarget) return;
    try {
      setPendingCloneId(cloneTarget.uuid);
      await cloneMutation.mutateAsync(cloneTarget.uuid);
      toast.success(
        `Policy ${cloneTarget.policy_number || cloneTarget.unique_code} cloned successfully.`
      );
      setCloneTarget(null);
    } catch (err: any) {
      toast.error(err?.message || "Failed to clone policy.");
    } finally {
      setPendingCloneId(null);
    }
  }, [cloneTarget, cloneMutation]);

  const handleDownloadPdf = useCallback((policy: PolicyItem) => {
    if (policy.pdf_url) {
      window.open(policy.pdf_url, "_blank", "noopener,noreferrer");
      return;
    }
    toast.info("Policy PDF is not yet generated for this record.");
  }, []);

  const handleExportExcel = useCallback(() => {
    exportPoliciesToExcel(items);
  }, [items]);

  const handleExportPdf = useCallback(() => {
    exportPoliciesToPdf(items);
  }, [items]);

  const activeDrawerCount = useMemo(
    () =>
      (filters.companyFilter !== "PARALLEL" && filters.companyFilter !== "ALL"
        ? 1
        : 0) +
      (isAdminOrLeader && filters.rmUuid && filters.rmUuid !== "ALL" ? 1 : 0) +
      (filters.businessType ? 1 : 0) +
      (filters.paymentType ? 1 : 0) +
      (filters.tenure ? 1 : 0) +
      (filters.datePreset !== "all" || filters.startDate || filters.endDate
        ? 1
        : 0),
    [filters, isAdminOrLeader]
  );

  const activeFilterSummary = useMemo(() => {
    const parts: string[] = [];
    if (filters.statusFilter !== "ALL") {
      parts.push(`Status: ${filters.statusFilter}`);
    }
    if (filters.companyFilter !== "PARALLEL" && filters.companyFilter !== "ALL") {
      const matched = companies.find((c) => c.uuid === filters.companyFilter);
      parts.push(
        `Company: ${
          matched?.short_name ||
          matched?.insurance_company_name ||
          filters.companyFilter.replace("_", " ")
        }`
      );
    }
    if (isAdminOrLeader && filters.rmUuid && filters.rmUuid !== "ALL") {
      const rm = riskManagers.find((r) => r.uuid === filters.rmUuid);
      parts.push(`RM: ${rm?.name || "Selected"}`);
    }
    if (filters.businessType) parts.push(`Business: ${filters.businessType}`);
    if (filters.paymentType) parts.push(`Payment: ${filters.paymentType}`);
    if (filters.tenure) parts.push(`Tenure: ${filters.tenure} Yr`);
    if (filters.startDate || filters.endDate) {
      parts.push(
        `Date: ${filters.startDate || "Start"} to ${filters.endDate || "End"}`
      );
    }
    if (debouncedSearch) parts.push(`Search: "${debouncedSearch}"`);
    return parts;
  }, [filters, companies, riskManagers, isAdminOrLeader, debouncedSearch]);

  return {
    canFilterByRm: isAdminOrLeader,
    canManageStatus: isAdmin,
    meQuery,
    filters,
    searchInput,
    setSearchInput,
    debouncedSearch,
    clearSearch,
    setStatusFilter,
    setCompanyFilter,
    filterDrawerOpen,
    setFilterDrawerOpen,
    applyDrawerFilters,
    resetDrawerFilters,
    activeDrawerCount,
    handleResetAllFilters,
    activeFilterSummary,
    hasActiveFilters: activeFilterSummary.length > 0,

    pagination,
    setPagination,
    sorting,
    setSorting,
    columnVisibility,
    setColumnVisibility,

    activeCardStat,
    selectedCompanyStat,
    gcCompanyCard,
    bajajCompanyCard,
    isCountsLoading: meQuery.isLoading || countsQuery.isLoading,

    items,
    totalItems,
    pageCount,
    isLoading: meQuery.isLoading || listQuery.isLoading,
    isFetching: listQuery.isFetching,
    isError: meQuery.isError || listQuery.isError,
    errorMessage: ((meQuery.error || listQuery.error) as Error)?.message,
    handleRetry,

    companies,
    isCompaniesLoading: companiesQuery.isLoading,
    riskManagers,
    isRiskManagersLoading: riskManagersQuery.isLoading,

    statusTarget,
    setStatusTarget,
    cancelTarget,
    setCancelTarget,
    cloneTarget,
    setCloneTarget,
    pendingStatusId,
    pendingCloneId,
    isDeactivating: deactiveMutation.isPending,
    isCloning: cloneMutation.isPending,
    handleRequestStatusAction,
    handleConfirmStatusChange,
    handleConfirmCancelPolicy,
    handleConfirmClone,
    handleDownloadPdf,
    handleExportExcel,
    handleExportPdf,
  };
}
