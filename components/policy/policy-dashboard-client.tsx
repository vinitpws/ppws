"use client";

import React, { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useTable } from "@tanstack/react-table";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import { features } from "@/components/ui/data-table/data-table-features";
import { ManagementTableCard } from "@/components/ui/data-table/management-table-card";
import { PolicyKpiCards } from "@/components/policy/policy-kpi-cards";
import { PolicyCompanyFilterBar } from "@/components/policy/policy-company-filter-bar";
import {
  getPolicyColumns,
  POLICY_COLUMN_DEFS,
} from "@/components/policy/policy-columns";
import { PolicyMobileList } from "@/components/policy/policy-mobile-list";
import { PolicyFilterDrawer } from "@/components/policy/policy-filter-drawer";
import { CancelPolicyDialog } from "@/components/policy/cancel-policy-dialog";
import { parseGcProposalViewStep } from "@/components/policy/gc/gc-proposal.utils";
import { parseBajajProposalViewStep } from "@/components/policy/bajaj/bajaj-proposal.utils";
import { usePolicyDashboardData } from "@/hooks/use-policy-dashboard-data";
import { getGcProposalById } from "@/queries/policy/gc-proposal.queries";
import { getBajajProposalById } from "@/queries/policy/bajaj-proposal.queries";
import type { PolicyItem } from "@/types/policy";
import { Plus, RefreshCw } from "lucide-react";
import { toast } from "sonner";

export function PolicyDashboardClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [openingPolicy, setOpeningPolicy] = useState<{
    uuid: string;
    label: string;
  } | null>(null);
  const openingPolicyId = openingPolicy?.uuid ?? null;
  const {
    canFilterByRm,
    canManageStatus,
    filters,
    searchInput,
    setSearchInput,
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
    hasActiveFilters,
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
    isCountsLoading,
    items,
    totalItems,
    pageCount,
    isLoading,
    isFetching,
    isError,
    errorMessage,
    handleRetry,
    companies,
    isCompaniesLoading,
    riskManagers,
    isRiskManagersLoading,
    statusTarget,
    setStatusTarget,
    cancelTarget,
    setCancelTarget,
    cloneTarget,
    setCloneTarget,
    pendingStatusId,
    pendingCloneId,
    isDeactivating,
    isCloning,
    handleRequestStatusAction,
    handleConfirmStatusChange,
    handleConfirmCancelPolicy,
    handleConfirmClone,
    handleDownloadPdf,
    handleExportExcel,
    handleExportPdf,
  } = usePolicyDashboardData();

  const visibleFilterChips = useMemo(
    () => activeFilterSummary.filter((chip) => chip !== "Status: PENDING"),
    [activeFilterSummary]
  );

  const openCompanyPolicyPage = useCallback(
    async (policy: PolicyItem) => {
      if (openingPolicyId || !policy.uuid) return;

      const isBajaj =
        policy.is_bajaj ||
        policy.company_type === "BAJAJ" ||
        policy.company_name.toUpperCase().includes("BAJAJ");

      const isGenerali =
        policy.company_type === "GENERALI_CENTRAL" ||
        policy.company_name.toUpperCase().includes("GENERALI") ||
        policy.company_name.toUpperCase().includes("FUTURE");

      if (!isBajaj && !isGenerali) {
        router.push(`/admin/policy/${policy.uuid}`);
        return;
      }

      try {
        setOpeningPolicy({
          uuid: policy.uuid,
          label: isBajaj ? "Bajaj General Policy" : "Generali Central Policy",
        });

        if (isBajaj) {
          const proposal = await queryClient.fetchQuery({
            queryKey: ["bajaj-proposal", policy.uuid],
            queryFn: () => getBajajProposalById(policy.uuid),
            staleTime: 30 * 1000,
          });
          const resolvedStep =
            proposal.is_issued || Boolean(policy.policy_number)
              ? 9
              : proposal.current_step ||
                parseBajajProposalViewStep(policy.step) ||
                1;
          router.push(`/admin/bajaj-proposal/${policy.uuid}?step=${resolvedStep}`);
          return;
        }

        const isGcRenew = (policy.business_type || "")
          .toLowerCase()
          .includes("renew");

        if (isGcRenew) {
          const rawStep = String(policy.step || "").trim();
          const renewStep = policy.policy_number
            ? policy.is_manual
              ? 5
              : 4
            : rawStep === "4.1" && policy.is_manual
              ? "4.1"
              : Math.max(
                  1,
                  Math.min(policy.is_manual ? 5 : 4, Number(rawStep) || 1)
                );
          router.push(
            `/admin/policy/renew/gc/${policy.uuid}?step=${renewStep}${
              policy.is_manual ? "&manual=true" : ""
            }`
          );
          return;
        }

        const proposal = await queryClient.fetchQuery({
          queryKey: ["gc-proposal", policy.uuid],
          queryFn: () => getGcProposalById(policy.uuid),
          staleTime: 30 * 1000,
        });
        const resolvedStep =
          proposal.is_issued || Boolean(policy.policy_number)
            ? 9
            : proposal.current_step ||
              parseGcProposalViewStep(policy.step) ||
              1;
        const basePath = policy.is_manual
          ? `/admin/generali-central-manual/${policy.uuid}`
          : `/admin/generali-central-proposal/${policy.uuid}`;
        router.push(`${basePath}?step=${resolvedStep}`);
      } catch (err: any) {
        toast.error(err?.message || "Failed to fetch policy details.");
      } finally {
        setOpeningPolicy(null);
      }
    },
    [openingPolicyId, queryClient, router]
  );

  const columns = useMemo(
    () =>
      getPolicyColumns({
        pageIndex: pagination.pageIndex,
        pageSize: pagination.pageSize,
        pendingStatusId,
        pendingCloneId,
        openingPolicyId,
        canManageStatus,
        onViewDetails: (policy) => void openCompanyPolicyPage(policy),
        onRequestStatusToggle: handleRequestStatusAction,
        onRequestClone: setCloneTarget,
        onDownloadPdf: handleDownloadPdf,
      }),
    [
      pagination.pageIndex,
      pagination.pageSize,
      pendingStatusId,
      pendingCloneId,
      openingPolicyId,
      canManageStatus,
      openCompanyPolicyPage,
      handleRequestStatusAction,
      setCloneTarget,
      handleDownloadPdf,
    ]
  );

  const table = useTable({
    features,
    data: items,
    columns,
    manualPagination: true,
    manualSorting: true,
    pageCount,
    rowCount: totalItems,
    state: { pagination, sorting, columnVisibility },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
  });

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title="Policy Dashboard"
        description="Monitor proposal, active, deactivated, and cancelled policies across insurers and risk managers."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Policy" },
          { label: "Policy Dashboard" },
        ]}
        actions={
          <div className="flex flex-nowrap items-center justify-end gap-2 w-full sm:w-auto overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <Link href="/admin/policy/renew" className="shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8.5 px-2.5 text-xs sm:h-9 sm:px-3 gap-1.5 whitespace-nowrap justify-center"
              >
                <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                <span>Renew Policy</span>
              </Button>
            </Link>
            <Link href="/admin/new-policy/create" className="shrink-0">
              <Button
                type="button"
                variant="teal"
                size="sm"
                className="h-8.5 px-2.5 text-xs sm:h-9 sm:px-3 gap-1.5 font-semibold whitespace-nowrap justify-center"
              >
                <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span>Create Manual Policy</span>
              </Button>
            </Link>
          </div>
        }
      />

      <div className="p-3 sm:p-4 2xl:p-6 space-y-3 sm:space-y-4 2xl:space-y-5">
        <PolicyKpiCards
          activeCardStat={activeCardStat}
          selectedCompanyStat={selectedCompanyStat}
          gcCompanyCard={gcCompanyCard}
          bajajCompanyCard={bajajCompanyCard}
          isLoading={isCountsLoading}
          activeStatus={filters.statusFilter}
          companyFilter={filters.companyFilter}
          onSelectStatus={setStatusFilter}
          onSelectCompanyFilter={setCompanyFilter}
        />

        {/* Table Section with Integrated Compact Search / Export / Filter Drawer Toolbar */}
        <div className="space-y-0">
          <div className="overflow-hidden rounded-xl md:rounded-b-none border md:border-b-0 border-[var(--border)] bg-[var(--surface)] shadow-2xs md:shadow-none">
            <PolicyCompanyFilterBar
              searchInput={searchInput}
              onSearchChange={setSearchInput}
              onClearSearch={clearSearch}
              activeDrawerCount={activeDrawerCount}
              activeFilterChips={visibleFilterChips}
              onOpenFilterDrawer={() => setFilterDrawerOpen(true)}
              onResetFilters={handleResetAllFilters}
              hasActiveFilters={hasActiveFilters}
              onExportExcel={handleExportExcel}
              onExportPdf={handleExportPdf}
              columns={POLICY_COLUMN_DEFS}
              getColumn={(id) => table.getColumn(id)}
            />
          </div>

          {/* Desktop & MacBook 13" Data Table (Sticky Actions column on right for zero-scroll access) */}
          <div className="hidden md:block [&>div]:rounded-t-none [&>div]:border-t [&>div]:border-t-[var(--border-light)] [&_th]:h-9 [&_th]:px-2.5 [&_th]:whitespace-nowrap [&_td]:px-2.5 [&_td]:py-2 xl:[&_th]:px-3 xl:[&_td]:px-3 2xl:[&_th]:h-11 2xl:[&_th]:px-4 2xl:[&_td]:px-4 2xl:[&_td]:py-3 [&_th:last-child]:sticky [&_th:last-child]:right-0 [&_th:last-child]:z-20 [&_thead_th:last-child]:z-30 [&_th:last-child]:bg-[var(--surface-secondary)] [&_th:last-child]:shadow-[-6px_0_12px_-6px_rgba(15,23,42,0.12)] [&_td:not([colspan]):last-child]:sticky [&_td:not([colspan]):last-child]:right-0 [&_td:not([colspan]):last-child]:z-10 [&_td:not([colspan]):last-child]:shadow-[-6px_0_12px_-6px_rgba(15,23,42,0.1)]">
            <ManagementTableCard
              table={table}
              isLoading={isLoading}
              isFetching={isFetching}
              isError={isError}
              errorMessage={errorMessage}
              onRetry={handleRetry}
              pageIndex={pagination.pageIndex}
              pageSize={pagination.pageSize}
              pageCount={pageCount}
              totalItems={totalItems}
              onPageChange={(newIdx) =>
                setPagination((prev) => ({ ...prev, pageIndex: newIdx }))
              }
              onPageSizeChange={(newSize) =>
                setPagination({ pageIndex: 0, pageSize: newSize })
              }
              onRowClick={(policy) => void openCompanyPolicyPage(policy)}
              getRowClassName={(row: PolicyItem) =>
                row.is_bajaj
                  ? "hover:bg-sky-50/75 dark:hover:bg-sky-950/25 [&>td:not([colspan]):last-child]:bg-[var(--surface)] [&>td:not([colspan]):last-child]:transition-colors [&>td:not([colspan]):last-child]:duration-150 [&:hover>td:not([colspan]):last-child]:bg-[#f4fbff] dark:[&:hover>td:not([colspan]):last-child]:bg-[#0f2030]"
                  : row.company_type === "GENERALI_CENTRAL"
                    ? "hover:bg-rose-50/75 dark:hover:bg-rose-950/25 [&>td:not([colspan]):last-child]:bg-[var(--surface)] [&>td:not([colspan]):last-child]:transition-colors [&>td:not([colspan]):last-child]:duration-150 [&:hover>td:not([colspan]):last-child]:bg-[#fff4f5] dark:[&:hover>td:not([colspan]):last-child]:bg-[#201423]"
                    : "hover:bg-[var(--table-row-hover)] [&>td:not([colspan]):last-child]:bg-[var(--surface)] [&>td:not([colspan]):last-child]:transition-colors [&>td:not([colspan]):last-child]:duration-150 [&:hover>td:not([colspan]):last-child]:bg-[var(--table-row-hover)]"
              }
              errorTitle="Unable to load policies"
              emptyTitle="No policies found"
              emptyDescription="Adjust your search or open the filter drawer to refine results."
            />
          </div>

          {/* Mobile & Small Tablet Responsive Card List */}
          <div className="block md:hidden pt-3">
            <PolicyMobileList
              items={items}
              isLoading={isLoading}
              isFetching={isFetching}
              isError={isError}
              errorMessage={errorMessage}
              onRetry={handleRetry}
              pageIndex={pagination.pageIndex}
              pageSize={pagination.pageSize}
              pageCount={pageCount}
              totalItems={totalItems}
              onPageChange={(newIdx) =>
                setPagination((prev) => ({ ...prev, pageIndex: newIdx }))
              }
              onPageSizeChange={(newSize) =>
                setPagination({ pageIndex: 0, pageSize: newSize })
              }
              pendingStatusId={pendingStatusId}
              pendingCloneId={pendingCloneId}
              openingPolicyId={openingPolicyId}
              canManageStatus={canManageStatus}
              onViewDetails={(policy) => void openCompanyPolicyPage(policy)}
              onRequestStatusToggle={handleRequestStatusAction}
              onRequestClone={setCloneTarget}
              onDownloadPdf={handleDownloadPdf}
            />
          </div>
        </div>
      </div>

      {/* Right-to-Left Filter Drawer */}
      <PolicyFilterDrawer
        open={filterDrawerOpen}
        onOpenChange={setFilterDrawerOpen}
        filters={filters}
        canFilterByRm={canFilterByRm}
        companies={companies}
        isCompaniesLoading={isCompaniesLoading}
        riskManagers={riskManagers}
        isRiskManagersLoading={isRiskManagersLoading}
        onApply={applyDrawerFilters}
        onReset={resetDrawerFilters}
      />

      {/* Cancel Policy Modal */}
      <CancelPolicyDialog
        policy={cancelTarget}
        open={Boolean(cancelTarget)}
        isSubmitting={isDeactivating}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
        onConfirm={handleConfirmCancelPolicy}
      />

      {/* Deactivate / Activate Policy Confirmation */}
      <ConfirmDialog
        open={Boolean(statusTarget)}
        onOpenChange={(open) => !open && setStatusTarget(null)}
        title={
          statusTarget?.nextStatus === "DEACTIVE"
            ? "Deactivate Policy?"
            : "Activate Policy?"
        }
        description={
          statusTarget?.nextStatus === "DEACTIVE"
            ? `Are you sure you want to deactivate policy ${statusTarget?.policy.policy_number || statusTarget?.policy.unique_code || ""}? It will be marked as DEACTIVE.`
            : `Are you sure you want to activate policy ${statusTarget?.policy.policy_number || statusTarget?.policy.unique_code || ""}?`
        }
        confirmText={
          statusTarget?.nextStatus === "DEACTIVE"
            ? "Yes, Deactivate"
            : "Yes, Activate"
        }
        cancelText="No, Cancel"
        variant={statusTarget?.nextStatus === "DEACTIVE" ? "danger" : "info"}
        isLoading={isDeactivating}
        onConfirm={handleConfirmStatusChange}
      />

      {/* Clone Policy Confirmation */}
      <ConfirmDialog
        open={Boolean(cloneTarget)}
        onOpenChange={(open) => !open && setCloneTarget(null)}
        title="Clone Policy?"
        description={`Create a cloned copy of policy ${cloneTarget?.policy_number || cloneTarget?.unique_code || ""} for ${cloneTarget?.full_name || "this customer"}?`}
        confirmText="Yes, Clone Policy"
        cancelText="No, Cancel"
        variant="info"
        isLoading={isCloning}
        onConfirm={handleConfirmClone}
      />
      <BrandLoaderOverlay
        open={Boolean(openingPolicy)}
        text={
          openingPolicy ? `Loading ${openingPolicy.label}...` : "Loading Policy..."
        }
        subtext="Fetching policy details and current step"
      />
    </div>
  );
}
