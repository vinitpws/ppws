"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { PaginationState, SortingState } from "@tanstack/react-table";
import { useQuotationMeQuery } from "@/queries/quotation/quotation.queries";
import { useQuotationCompaniesQuery } from "@/queries/quotation/quick-quotation.queries";
import {
  useClonePolicyMutation,
  useDeactivePolicyMutation,
  usePolicyCardsCountQuery,
  usePolicyListQuery,
  usePolicyRiskManagersQuery,
} from "@/queries/policy/policy.queries";
import {
  exportPoliciesToExcel,
  exportPoliciesToPdf,
} from "@/helpers/policy.helper";
import type { PolicyDrawerFilterDraft } from "@/components/policy/policy-filter-drawer";
import type {
  PolicyActiveStatus,
  PolicyDashboardFilters,
  PolicyItem,
  PolicyStatusFilter,
} from "@/types/policy";
import { toast } from "sonner";

export const INITIAL_POLICY_FILTERS: PolicyDashboardFilters = {
  statusFilter: "ALL",
  companyUuid: "",
  rmUuid: "",
  activeStatus: "ALL",
  datePreset: "all",
  fromDate: "",
  toDate: "",
};

export const POLICY_INITIAL_COLUMN_VISIBILITY: Record<string, boolean> = {
  unique_code: true,
  created_at: true,
  full_name: true,
  company_name: true,
  product_name: true,
  total_premium: true,
  rm_name: true,
  current_status: true,
  status: true,
};

export function usePolicyDashboardData() {
  const [filters, setFilters] = useState<PolicyDashboardFilters>(
    INITIAL_POLICY_FILTERS
  );
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<
    Record<string, boolean>
  >(POLICY_INITIAL_COLUMN_VISIBILITY);

  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [previewTarget, setPreviewTarget] = useState<PolicyItem | null>(null);
  const [statusTarget, setStatusTarget] = useState<{
    policy: PolicyItem;
    nextStatus: PolicyActiveStatus;
  } | null>(null);
  const [cloneTarget, setCloneTarget] = useState<PolicyItem | null>(null);
  const [pendingStatusId, setPendingStatusId] = useState<string | null>(null);
  const [pendingCloneId, setPendingCloneId] = useState<string | null>(null);

  // 500ms debounced search
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === debouncedSearch) return;

    const timer = setTimeout(() => {
      setDebouncedSearch(trimmed);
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
  const isLeader =
    userRoles.includes("LEADER") || userRoles.includes("SALES_MANAGER");
  const canFilterByRm = isAdmin || isLeader;

  // Non-ADMIN/non-LEADER (RM) users are strictly scoped to their own UUID
  const effectiveRmUuid = useMemo(() => {
    if (!meQuery.isSuccess) return undefined;
    if (!canFilterByRm) return meQuery.data?.uuid || undefined;
    return filters.rmUuid || undefined;
  }, [meQuery.isSuccess, meQuery.data?.uuid, canFilterByRm, filters.rmUuid]);

  const countsQuery = usePolicyCardsCountQuery(
    {
      user_uuid: effectiveRmUuid,
      company_uuid: filters.companyUuid || undefined,
      from_date: filters.fromDate || undefined,
      to_date: filters.toDate || undefined,
    },
    meQuery.isSuccess
  );

  const listQuery = usePolicyListQuery(
    {
      page: pagination.pageIndex + 1,
      per_page: pagination.pageSize,
      current_status:
        filters.statusFilter === "ALL" ? undefined : filters.statusFilter,
      search: debouncedSearch,
      user_uuid: effectiveRmUuid,
      company_uuid: filters.companyUuid || undefined,
      status: filters.activeStatus,
      from_date: filters.fromDate || undefined,
      to_date: filters.toDate || undefined,
    },
    meQuery.isSuccess
  );

  const companiesQuery = useQuotationCompaniesQuery();
  const riskManagersQuery = usePolicyRiskManagersQuery(
    meQuery.isSuccess && canFilterByRm
  );

  const deactiveMutation = useDeactivePolicyMutation();
  const cloneMutation = useClonePolicyMutation();

  const items = listQuery.data?.items ?? [];
  const totalItems = listQuery.data?.total ?? 0;
  const pageCount = listQuery.data?.totalPages ?? 1;

  const setStatusFilter = useCallback((statusFilter: PolicyStatusFilter) => {
    setFilters((prev) => ({ ...prev, statusFilter }));
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  }, []);

  const updateFilter = useCallback(
    <K extends keyof PolicyDashboardFilters>(
      key: K,
      value: PolicyDashboardFilters[K]
    ) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    },
    []
  );

  const clearSearch = useCallback(() => {
    setSearchInput("");
    setDebouncedSearch("");
    setPagination((prev) =>
      prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }
    );
  }, []);

  const applyDrawerFilters = useCallback((next: PolicyDrawerFilterDraft) => {
    setFilters((prev) => ({
      ...prev,
      companyUuid: next.companyUuid,
      rmUuid: next.rmUuid,
      activeStatus: next.activeStatus,
      datePreset: next.datePreset,
      fromDate: next.fromDate,
      toDate: next.toDate,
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

  const activeDrawerCount = useMemo(
    () =>
      (filters.companyUuid ? 1 : 0) +
      (canFilterByRm && filters.rmUuid ? 1 : 0) +
      (filters.activeStatus !== "ALL" ? 1 : 0) +
      (filters.datePreset !== "all" || filters.fromDate || filters.toDate
        ? 1
        : 0),
    [filters, canFilterByRm]
  );

  const handleResetFilters = useCallback(() => {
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

  const handleConfirmStatusChange = useCallback(async () => {
    if (!statusTarget) return;
    const { policy, nextStatus } = statusTarget;
    try {
      setPendingStatusId(policy.uuid);
      await deactiveMutation.mutateAsync({
        uuid: policy.uuid,
        status: nextStatus,
      });
      toast.success(
        nextStatus === "DEACTIVE"
          ? `Policy ${policy.policy_number || policy.unique_code} deactivated.`
          : `Policy ${policy.policy_number || policy.unique_code} activated.`
      );
      setStatusTarget(null);
      if (previewTarget?.uuid === policy.uuid) {
        setPreviewTarget((prev) =>
          prev ? { ...prev, status: nextStatus } : null
        );
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to update policy status.");
    } finally {
      setPendingStatusId(null);
    }
  }, [statusTarget, deactiveMutation, previewTarget?.uuid]);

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

  const companies = companiesQuery.data ?? [];
  const riskManagers = riskManagersQuery.data ?? [];

  const activeFilterSummary = useMemo(() => {
    const parts: string[] = [];
    if (filters.statusFilter !== "ALL") {
      parts.push(`Stage: ${filters.statusFilter.replace("_", " ")}`);
    }
    if (filters.companyUuid) {
      const comp = companies.find((c) => c.uuid === filters.companyUuid);
      parts.push(
        `Insurer: ${comp?.short_name || comp?.insurance_company_name || "Selected"}`
      );
    }
    if (canFilterByRm && filters.rmUuid) {
      const rm = riskManagers.find((r) => r.uuid === filters.rmUuid);
      parts.push(`RM: ${rm?.name || "Selected"}`);
    }
    if (filters.activeStatus !== "ALL") {
      parts.push(`Status: ${filters.activeStatus}`);
    }
    if (filters.fromDate || filters.toDate) {
      parts.push(
        `Date: ${filters.fromDate || "Start"} to ${filters.toDate || "End"}`
      );
    }
    if (debouncedSearch) {
      parts.push(`Search: "${debouncedSearch}"`);
    }
    return parts;
  }, [filters, companies, riskManagers, canFilterByRm, debouncedSearch]);

  return {
    // Role & auth state
    isAdmin,
    isLeader,
    canFilterByRm,
    meQuery,

    // Filters & search
    filters,
    searchInput,
    setSearchInput,
    debouncedSearch,
    clearSearch,
    setStatusFilter,
    updateFilter,
    filterDrawerOpen,
    setFilterDrawerOpen,
    applyDrawerFilters,
    resetDrawerFilters,
    activeDrawerCount,
    handleResetFilters,
    activeFilterSummary,
    hasActiveFilters: activeFilterSummary.length > 0,

    // Pagination, sorting, column visibility
    pagination,
    setPagination,
    sorting,
    setSorting,
    columnVisibility,
    setColumnVisibility,

    // Data & query states
    counts: countsQuery.data,
    isCountsLoading: meQuery.isLoading || countsQuery.isLoading,
    items,
    totalItems,
    pageCount,
    isLoading: meQuery.isLoading || listQuery.isLoading,
    isFetching: listQuery.isFetching,
    isError: meQuery.isError || listQuery.isError,
    errorMessage: ((meQuery.error || listQuery.error) as Error)?.message,
    handleRetry,

    // Filter options
    companies,
    isCompaniesLoading: companiesQuery.isLoading,
    riskManagers,
    isRiskManagersLoading: riskManagersQuery.isLoading,

    // Row actions & dialogs
    previewTarget,
    setPreviewTarget,
    statusTarget,
    setStatusTarget,
    cloneTarget,
    setCloneTarget,
    pendingStatusId,
    pendingCloneId,
    isDeactivating: deactiveMutation.isPending,
    isCloning: cloneMutation.isPending,
    handleConfirmStatusChange,
    handleConfirmClone,
    handleDownloadPdf,
    handleExportExcel,
    handleExportPdf,
  };
}
