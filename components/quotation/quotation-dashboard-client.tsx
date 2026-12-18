"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  useTable,
  type PaginationState,
  type SortingState,
} from "@tanstack/react-table";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { features } from "@/components/ui/data-table/data-table-features";
import { ManagementTableCard } from "@/components/ui/data-table/management-table-card";
import { ColumnVisibilityPopover } from "@/components/ui/data-table/table-primitives";
import { QuotationKpiCards } from "@/components/quotation/quotation-kpi-cards";
import {
  formatQuotationDateEnIn,
  getQuotationColumns,
  QUOTATION_COLUMN_DEFS,
} from "@/components/quotation/quotation-columns";
import {
  saveQuotationRouteState,
  useCreatePolicyMutation,
  useQuotationCardsCountQuery,
  useQuotationListQuery,
  useQuotationMeQuery,
} from "@/queries/quotation/quotation.queries";
import { downloadCsvFile, openPrintReportWindow } from "@/lib/utils/export";
import type { QuotationItem, QuotationStatusFilter } from "@/types/quotation";
import {
  ChevronDown,
  FileCheck2,
  FileSpreadsheet,
  Plus,
  Printer,
  RotateCcw,
  Search,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";

export function QuotationDashboardClient() {
  const router = useRouter();
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const [newQuoteOpen, setNewQuoteOpen] = useState(false);
  const [statusFilter, setStatusFilter] =
    useState<QuotationStatusFilter>("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<
    Record<string, boolean>
  >({});
  const [startingPolicyId, setStartingPolicyId] = useState<string | null>(null);

  // Close NEW QUOTE dropdown on outside click
  useEffect(() => {
    if (!newQuoteOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setNewQuoteOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [newQuoteOpen]);

  // 500ms debounce: triggers search when length >= 3, resets to "" otherwise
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

  // Role-based scoping via getMeApi()
  const meQuery = useQuotationMeQuery();
  const isAdmin = Boolean(meQuery.data?.user_roles.includes("ADMIN"));
  const scopedUserUuid =
    meQuery.isSuccess && !isAdmin ? meQuery.data?.uuid : undefined;

  const countsQuery = useQuotationCardsCountQuery(
    scopedUserUuid,
    meQuery.isSuccess
  );

  // Fetch quotation list for client-side pagination
  const listQuery = useQuotationListQuery(
    {
      page: 1,
      per_page: 500,
      current_status: statusFilter === "ALL" ? undefined : statusFilter,
      search: debouncedSearch,
      user_uuid: scopedUserUuid,
    },
    meQuery.isSuccess
  );

  const createPolicyMutation = useCreatePolicyMutation();

  const allItems = listQuery.data?.items ?? [];

  const handleViewDetails = useCallback(
    (row: QuotationItem) => {
      saveQuotationRouteState(row.uuid, { createdBy: row.created_by });
      router.push(`/admin/quotations/quotationdetails/${row.uuid}`);
    },
    [router]
  );

  const handleStartProposal = useCallback(
    async (row: QuotationItem) => {
      try {
        setStartingPolicyId(row.uuid);
        const result = await createPolicyMutation.mutateAsync({
          quotation_uuid: row.uuid,
          company_type: row.company_type,
        });
        toast.success("Proposal initialized successfully.");
        const target =
          row.company_type === "BAJAJ"
            ? `/admin/bajaj-proposal/${result.policy_uuid}`
            : `/admin/quotation/proposal/${result.policy_uuid}`;
        router.push(target);
      } catch (err: any) {
        toast.error(err?.message || "Failed to start proposal.");
      } finally {
        setStartingPolicyId(null);
      }
    },
    [createPolicyMutation, router]
  );

  const handleResetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setStatusFilter("ALL");
    setSorting([]);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  const handleExportExcel = () => {
    downloadCsvFile(
      `quotations-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Quotation #",
        "Date",
        "Contact Name",
        "Mobile",
        "Product",
        "Company",
        "Sum Insured",
        "Duration",
        "Status",
      ],
      allItems.map((r) => [
        r.unique_code,
        formatQuotationDateEnIn(r.created_at),
        r.full_name,
        r.mobile,
        r.product_name || "N/A",
        r.is_bajaj ? "BAJAJ" : "GENERALI",
        r.sum_insured,
        r.duration,
        r.current_status,
      ]),
      "Exported quotations to Excel CSV."
    );
  };

  const handleExportPdf = () => {
    openPrintReportWindow({
      title: "Quotation Dashboard - Prime Wealth Care",
      heading: "Prime Wealth Care — Quotation Dashboard",
      subtitle: `Generated on ${new Date().toLocaleString()} | Total quotations: ${allItems.length}`,
      headers: [
        "#",
        "Quotation #",
        "Date",
        "Contact Name",
        "Mobile",
        "Product",
        "Company",
        "Sum Insured",
        "Duration",
      ],
      bodyRowsHtml: allItems
        .map(
          (r, idx) => `
          <tr>
            <td>${idx + 1}</td>
            <td><strong>${r.unique_code}</strong></td>
            <td>${formatQuotationDateEnIn(r.created_at)}</td>
            <td>${r.full_name}</td>
            <td>${r.mobile}</td>
            <td>${r.product_name || "N/A"}</td>
            <td>${r.is_bajaj ? "BAJAJ" : "GENERALI"}</td>
            <td>${r.sum_insured}</td>
            <td>${r.duration}</td>
          </tr>`
        )
        .join(""),
      hasRows: allItems.length > 0,
    });
  };

  const columns = useMemo(
    () =>
      getQuotationColumns({
        startingPolicyId,
        onViewDetails: handleViewDetails,
        onStartProposal: (row) => void handleStartProposal(row),
      }),
    [startingPolicyId, handleViewDetails, handleStartProposal]
  );

  // Client-side pagination + sorting over fetched quotations
  const table = useTable({
    features,
    data: allItems,
    columns,
    state: { pagination, sorting, columnVisibility },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
  });

  const clientPageCount = Math.max(
    1,
    Math.ceil(allItems.length / Math.max(1, pagination.pageSize))
  );
  const hasFilters = Boolean(debouncedSearch) || statusFilter !== "ALL";

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title="Quotation Dashboard"
        description="View all full quotations"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Quote" },
          { label: "Quotation Dashboard" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleExportExcel}
              className="gap-1.5"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export Excel
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleExportPdf}
              className="gap-1.5"
            >
              <Printer className="h-4 w-4" />
              Export PDF
            </Button>

            {/* NEW QUOTE Dropdown with backdrop click-outside close */}
            <div ref={dropdownRef} className="relative">
              {newQuoteOpen && (
                <div
                  className="fixed inset-0 z-30"
                  aria-hidden="true"
                  onClick={() => setNewQuoteOpen(false)}
                />
              )}
              <Button
                type="button"
                variant="teal"
                size="sm"
                onClick={() => setNewQuoteOpen((prev) => !prev)}
                className="relative z-40 gap-1.5 font-semibold tracking-wide"
              >
                <Plus className="h-4 w-4" />
                <span>NEW QUOTE</span>
                <ChevronDown className="h-3.5 w-3.5 opacity-85" />
              </Button>

              {newQuoteOpen && (
                <div className="absolute right-0 mt-2 z-50 w-72 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-xl animate-in fade-in-0 zoom-in-95 duration-150">
                  <button
                    type="button"
                    onClick={() => {
                      setNewQuoteOpen(false);
                      router.push("/admin/quotations/quick-quotations/create");
                    }}
                    className="flex w-full items-start gap-3 rounded-lg p-2.5 text-left transition-colors hover:bg-[var(--section-teal)] cursor-pointer"
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--section-teal)] text-[var(--teal-dark)]">
                      <Zap className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        Quick Quotation
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                        Fast quote with essential details
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setNewQuoteOpen(false);
                      router.push("/admin/quotations/full-quotations/create");
                    }}
                    className="mt-1 flex w-full items-start gap-3 rounded-lg p-2.5 text-left transition-colors hover:bg-[var(--section-teal)] cursor-pointer"
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--section-blue)] text-[var(--primary)]">
                      <FileCheck2 className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        Full Quotation
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                        Comprehensive quote with all detail
                      </p>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </div>
        }
      />

      <div className="p-6 space-y-5">
        <QuotationKpiCards
          counts={countsQuery.data}
          isLoading={meQuery.isLoading || countsQuery.isLoading}
          activeStatus={statusFilter}
          onSelectStatus={(next) => {
            setStatusFilter(next);
            setPagination((prev) => ({ ...prev, pageIndex: 0 }));
          }}
        />

        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
          <CardContent className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex-1 max-w-lg">
              <Input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by name, contact number and quotation number..."
                leftIcon={
                  <Search className="h-4 w-4 text-[var(--text-muted)]" />
                }
                rightIcon={
                  searchInput ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchInput("");
                        setDebouncedSearch("");
                        setPagination((prev) =>
                          prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }
                        );
                      }}
                      className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      aria-label="Clear quotation search"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ) : null
                }
              />
              {searchInput.trim().length > 0 &&
                searchInput.trim().length < 3 && (
                  <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    Type at least 3 characters to filter quotations.
                  </p>
                )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <ColumnVisibilityPopover
                columns={QUOTATION_COLUMN_DEFS}
                getColumn={(id) => table.getColumn(id)}
              />

              {hasFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFilters}
                  className="gap-1.5 text-[var(--error)] hover:bg-[var(--error)]/10 hover:text-[var(--error)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <ManagementTableCard
          table={table}
          isLoading={meQuery.isLoading || listQuery.isLoading}
          isFetching={listQuery.isFetching}
          isError={meQuery.isError || listQuery.isError}
          errorMessage={
            ((meQuery.error || listQuery.error) as Error)?.message
          }
          onRetry={() => {
            if (meQuery.isError) void meQuery.refetch();
            void countsQuery.refetch();
            void listQuery.refetch();
          }}
          pageIndex={pagination.pageIndex}
          pageSize={pagination.pageSize}
          pageCount={clientPageCount}
          totalItems={allItems.length}
          onPageChange={(newIdx) =>
            setPagination((prev) => ({ ...prev, pageIndex: newIdx }))
          }
          onPageSizeChange={(newSize) =>
            setPagination({ pageIndex: 0, pageSize: newSize })
          }
          onRowClick={handleViewDetails}
          getRowClassName={(row: QuotationItem) =>
            row.is_bajaj
              ? "hover:bg-sky-50/75 dark:hover:bg-sky-950/25"
              : "hover:bg-rose-50/75 dark:hover:bg-rose-950/25"
          }
          errorTitle="Unable to load quotations"
          emptyTitle="No quotations found"
          emptyDescription="Adjust your search or status filter, or create a new quotation."
        />
      </div>
    </div>
  );
}
