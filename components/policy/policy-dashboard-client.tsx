"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useTable } from "@tanstack/react-table";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { features } from "@/components/ui/data-table/data-table-features";
import { ManagementTableCard } from "@/components/ui/data-table/management-table-card";
import { PolicyKpiCards } from "@/components/policy/policy-kpi-cards";
import { PolicyCompanyFilterBar } from "@/components/policy/policy-company-filter-bar";
import {
  getPolicyColumns,
  POLICY_COLUMN_DEFS,
} from "@/components/policy/policy-columns";
import { PolicyMobileList } from "@/components/policy/policy-mobile-list";
import { PolicyDetailDrawer } from "@/components/policy/policy-detail-drawer";
import { PolicyFilterDrawer } from "@/components/policy/policy-filter-drawer";
import { usePolicyDashboardData } from "@/hooks/use-policy-dashboard-data";
import type { PolicyItem } from "@/types/policy";
import { Plus, RefreshCw } from "lucide-react";

export function PolicyDashboardClient() {
  const {
    canFilterByRm,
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
    previewTarget,
    setPreviewTarget,
    statusTarget,
    setStatusTarget,
    cloneTarget,
    setCloneTarget,
    pendingStatusId,
    pendingCloneId,
    isDeactivating,
    isCloning,
    handleConfirmStatusChange,
    handleConfirmClone,
    handleDownloadPdf,
    handleExportExcel,
    handleExportPdf,
  } = usePolicyDashboardData();

  const columns = useMemo(
    () =>
      getPolicyColumns({
        pageIndex: pagination.pageIndex,
        pageSize: pagination.pageSize,
        pendingStatusId,
        pendingCloneId,
        onViewDetails: setPreviewTarget,
        onRequestStatusToggle: (policy, nextStatus) =>
          setStatusTarget({ policy, nextStatus }),
        onRequestClone: setCloneTarget,
        onDownloadPdf: handleDownloadPdf,
      }),
    [
      pagination.pageIndex,
      pagination.pageSize,
      pendingStatusId,
      pendingCloneId,
      setPreviewTarget,
      setStatusTarget,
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
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/admin/policy/renew">
              <Button type="button" variant="outline" size="sm" className="gap-1.5">
                <RefreshCw className="h-3.5 w-3.5" />
                Renew Policy
              </Button>
            </Link>
            <Link href="/admin/new-policy/create">
              <Button
                type="button"
                variant="teal"
                size="sm"
                className="gap-1.5 font-semibold"
              >
                <Plus className="h-4 w-4" />
                Create Manual Policy
              </Button>
            </Link>
          </div>
        }
      />

      <div className="p-4 sm:p-6 space-y-5">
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
          <div className="overflow-hidden rounded-xl md:rounded-b-none border md:border-b-0 border-[var(--border)] bg-[var(--surface)]">
            <PolicyCompanyFilterBar
              searchInput={searchInput}
              onSearchChange={setSearchInput}
              onClearSearch={clearSearch}
              activeDrawerCount={activeDrawerCount}
              onOpenFilterDrawer={() => setFilterDrawerOpen(true)}
              onResetFilters={handleResetAllFilters}
              hasActiveFilters={hasActiveFilters}
              onExportExcel={handleExportExcel}
              onExportPdf={handleExportPdf}
              columns={POLICY_COLUMN_DEFS}
              getColumn={(id) => table.getColumn(id)}
            />
          </div>

          {/* Desktop & Tablet Data Table */}
          <div className="hidden md:block [&>div]:rounded-t-none [&>div]:border-t-0 [&_th]:px-5 [&_th]:whitespace-nowrap [&_td]:px-5">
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
              onRowClick={setPreviewTarget}
              getRowClassName={(row: PolicyItem) =>
                row.is_bajaj
                  ? "bg-sky-50/35 hover:bg-sky-50/75 dark:bg-sky-950/10 dark:hover:bg-sky-950/25"
                  : row.company_type === "GENERALI_CENTRAL"
                    ? "bg-rose-50/35 hover:bg-rose-50/75 dark:bg-rose-950/10 dark:hover:bg-rose-950/25"
                    : "hover:bg-[var(--table-row-hover)]"
              }
              errorTitle="Unable to load policies"
              emptyTitle="No policies found"
              emptyDescription="Adjust your search or open the filter drawer to refine results."
            />
          </div>

          {/* Mobile Responsive Card List */}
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
              onViewDetails={setPreviewTarget}
              onRequestStatusToggle={(policy, nextStatus) =>
                setStatusTarget({ policy, nextStatus })
              }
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

      {/* Right-to-Left Detail Drawer */}
      <PolicyDetailDrawer
        policy={previewTarget}
        open={Boolean(previewTarget)}
        onOpenChange={(open) => !open && setPreviewTarget(null)}
        onRequestStatusToggle={(policy, nextStatus) =>
          setStatusTarget({ policy, nextStatus })
        }
        onRequestClone={setCloneTarget}
        onDownloadPdf={handleDownloadPdf}
        isCloning={isCloning}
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
    </div>
  );
}
