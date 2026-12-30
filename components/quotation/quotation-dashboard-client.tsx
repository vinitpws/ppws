"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useTable,
  type SortingState,
} from "@tanstack/react-table";
import { usePersistedPagination } from "@/hooks/use-persisted-pagination";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { features } from "@/components/ui/data-table/data-table-features";
import { ManagementTableCard } from "@/components/ui/data-table/management-table-card";
import { ColumnVisibilityPopover } from "@/components/ui/data-table/table-primitives";
import { QuotationMobileList } from "@/components/quotation/quotation-mobile-list";
import { QuotationKpiCards } from "@/components/quotation/quotation-kpi-cards";
import {
  formatQuotationDateEnIn,
  getQuotationColumns,
  getQuotationCompanyBadge,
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
import type {
  QuotationCardsCount,
  QuotationCompanyFilter,
  QuotationItem,
  QuotationStatusFilter,
} from "@/types/quotation";
import {
  ChevronDown,
  FileCheck2,
  FileSpreadsheet,
  Plane,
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

  const [newQuoteOpen, setNewQuoteOpen] = useState(false);
  const [statusFilter, setStatusFilter] =
    useState<QuotationStatusFilter>("ALL");
  const [companyFilter, setCompanyFilter] =
    useState<QuotationCompanyFilter>("PARALLEL");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const { pagination, setPagination, isPaginationReady } =
    usePersistedPagination("quotation_dashboard", 10);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<
    Record<string, boolean>
  >({});
  const [startingPolicyId, setStartingPolicyId] = useState<string | null>(null);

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

  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Role-based scoping: prefer cached auth user after mount; only call GET /user/me if missing
  const { user: authUser, role: authRole } = useAuth();
  const hasCachedUser = isMounted && Boolean(authUser?.uuid);
  const meQuery = useQuotationMeQuery(isMounted && !hasCachedUser);
  const isMeReady = isMounted && (hasCachedUser || meQuery.isSuccess);

  const isAdmin = useMemo(() => {
    const roles = hasCachedUser
      ? [
          ...(authUser?.user_roles || []),
          ...(authUser?.roles || []),
          ...(authRole ? [authRole] : []),
        ].map((r) => String(r).trim().toUpperCase())
      : (meQuery.data?.user_roles ?? []);
    return roles.includes("ADMIN") || roles.includes("SUPER_ADMIN");
  }, [hasCachedUser, authUser?.user_roles, authUser?.roles, authRole, meQuery.data?.user_roles]);

  const resolvedUserUuid = authUser?.uuid || meQuery.data?.uuid;
  const scopedUserUuid =
    isMeReady && !isAdmin ? resolvedUserUuid : undefined;

  const countsQuery = useQuotationCardsCountQuery(
    scopedUserUuid,
    isMeReady
  );

  const isServerPaginated = companyFilter === "PARALLEL";
  const requestPage = isServerPaginated ? pagination.pageIndex + 1 : 1;
  const requestPerPage = isServerPaginated
    ? pagination.pageSize
    : Math.max(pagination.pageSize, 1000);

  // Fetch quotation list with server-side pagination for All Quotations
  // and a full-batch fetch when filtering by company client-side
  const listQuery = useQuotationListQuery(
    {
      page: requestPage,
      per_page: requestPerPage,
      current_status: statusFilter === "ALL" ? undefined : statusFilter,
      search: debouncedSearch,
      user_uuid: scopedUserUuid,
    },
    isMeReady && isPaginationReady
  );

  const createPolicyMutation = useCreatePolicyMutation();

  const rawItems = listQuery.data?.items ?? [];
  const rawCount = listQuery.data?.rawCount ?? rawItems.length;

  const allItems = useMemo(() => {
    if (companyFilter === "BAJAJ") {
      return rawItems.filter((r) => r.is_bajaj);
    }
    if (companyFilter === "GENERALI_CENTRAL") {
      return rawItems.filter((r) => {
        const upper = (r.company_name || "").toUpperCase();
        return (
          !r.is_bajaj &&
          (upper.includes("GENERALI") || upper.includes("FUTURE"))
        );
      });
    }
    return rawItems;
  }, [rawItems, companyFilter]);

  const kpiTotal = useMemo(() => {
    const counts = countsQuery.data;
    if (!counts || debouncedSearch) return null;

    const pickStatusCount = (
      source:
        | Pick<
            QuotationCardsCount,
            "total_quotation" | "in_process" | "submitted" | "lost"
          >
        | null
        | undefined
    ): number | null => {
      if (!source) return null;
      if (statusFilter === "IN_PROCESS") return Number(source.in_process ?? 0);
      if (statusFilter === "SUBMITTED") return Number(source.submitted ?? 0);
      if (statusFilter === "LOST") return Number(source.lost ?? 0);
      return Number(source.total_quotation ?? 0);
    };

    if (companyFilter === "BAJAJ") {
      return pickStatusCount(counts.bajajCompanyCard);
    }
    if (companyFilter === "GENERALI_CENTRAL") {
      return pickStatusCount(counts.gcCompanyCard);
    }
    return pickStatusCount(counts);
  }, [countsQuery.data, debouncedSearch, statusFilter, companyFilter]);

  const safePageSize = Math.max(1, pagination.pageSize);
  const isClientSliced =
    !isServerPaginated || allItems.length > pagination.pageSize;

  const totalItems = useMemo(() => {
    if (isClientSliced) {
      return allItems.length;
    }
    if (listQuery.data?.hasExplicitTotal) {
      return Math.max(allItems.length, listQuery.data.total);
    }
    if (
      kpiTotal !== null &&
      (rawCount >= pagination.pageSize || pagination.pageIndex > 0) &&
      kpiTotal > allItems.length
    ) {
      return kpiTotal;
    }
    return allItems.length;
  }, [
    isClientSliced,
    allItems.length,
    listQuery.data?.hasExplicitTotal,
    listQuery.data?.total,
    kpiTotal,
    rawCount,
    pagination.pageSize,
    pagination.pageIndex,
  ]);

  const pageCount = useMemo(() => {
    if (isClientSliced) {
      return Math.max(1, Math.ceil(totalItems / safePageSize));
    }
    if (listQuery.data?.hasExplicitTotal) {
      return Math.max(
        1,
        listQuery.data.totalPages || Math.ceil(totalItems / safePageSize)
      );
    }
    return Math.max(1, Math.ceil(totalItems / safePageSize));
  }, [
    isClientSliced,
    totalItems,
    safePageSize,
    listQuery.data?.hasExplicitTotal,
    listQuery.data?.totalPages,
  ]);

  useEffect(() => {
    if (
      isPaginationReady &&
      listQuery.data &&
      !listQuery.isPlaceholderData &&
      pagination.pageIndex >= pageCount &&
      pageCount >= 1
    ) {
      setPagination((prev) => ({
        ...prev,
        pageIndex: Math.max(0, pageCount - 1),
      }));
    }
  }, [
    isPaginationReady,
    listQuery.data,
    listQuery.isPlaceholderData,
    pagination.pageIndex,
    pageCount,
    setPagination,
  ]);

  const displayItems = useMemo(() => {
    if (!isClientSliced) return allItems;
    const start = pagination.pageIndex * safePageSize;
    return allItems.slice(start, start + safePageSize);
  }, [isClientSliced, allItems, pagination.pageIndex, safePageSize]);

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
            : `/admin/generali-central-proposal/${result.policy_uuid}`;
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
    setCompanyFilter("PARALLEL");
    setSorting([]);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  const handleExportExcel = () => {
    downloadCsvFile(
      `quotations-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Quotation",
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
        getQuotationCompanyBadge(r).label,
        r.sum_insured,
        r.duration,
        r.current_status,
      ]),
      "Exported quotations to Excel CSV."
    );
  };

  const handleExportPdf = () => {
    const escapeHtml = (value: string | number | null | undefined) =>
      String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

    const formatSumInsured = (raw: string | number | null | undefined) => {
      const num = Number(raw);
      if (raw !== null && raw !== undefined && raw !== "" && !isNaN(num) && num > 0) {
        return `₹${num.toLocaleString("en-IN")}`;
      }
      return raw ? String(raw) : "—";
    };

    const bajajCount = allItems.filter((r) => r.is_bajaj).length;
    const generaliCount = allItems.filter(
      (r) => getQuotationCompanyBadge(r).label === "GENERALI"
    ).length;
    const statusLabel = statusFilter === "ALL" ? "All Statuses" : statusFilter;

    openPrintReportWindow({
      title: "Quotation Dashboard - Prime Wealthcare Solution",
      heading: "Quotation Dashboard",
      subtitle: `Total Quotations: ${allItems.length} • ${statusLabel}`,
      summaryItems: [
        { label: "Total Quotations", value: allItems.length },
        { label: "Bajaj General", value: bajajCount },
        { label: "Generali Central", value: generaliCount },
        { label: "Status Filter", value: statusLabel },
      ],
      headers: [
        "#",
        "Quotation",
        "Date",
        "Contact Name",
        "Mobile",
        "Product / Plan",
        "Company",
        "Sum Insured",
        "Duration",
      ],
      bodyRowsHtml: allItems
        .map((r, idx) => {
          const productName = r.product_name?.trim() || "N/A";
          const rawPlan = (r.plan_name || r.sub_product_name || "").trim();
          const hasPlan =
            Boolean(rawPlan) &&
            rawPlan !== "—" &&
            rawPlan.toUpperCase() !== "N/A" &&
            rawPlan.toLowerCase() !== productName.toLowerCase();

          return `
          <tr>
            <td class="nowrap text-center muted">${idx + 1}</td>
            <td class="nowrap mono"><strong>${escapeHtml(r.unique_code || "—")}</strong></td>
            <td class="nowrap">${escapeHtml(formatQuotationDateEnIn(r.created_at))}</td>
            <td><strong>${escapeHtml(r.full_name || "—")}</strong></td>
            <td class="nowrap mono">${escapeHtml(r.mobile || "—")}</td>
            <td>
              <div>${escapeHtml(productName)}</div>
              ${hasPlan ? `<div class="muted">Plan: ${escapeHtml(rawPlan)}</div>` : ""}
            </td>
            <td class="nowrap"><span class="badge ${getQuotationCompanyBadge(r).label === "BAJAJ" ? "badge-bajaj" : "badge-gc"}">${escapeHtml(getQuotationCompanyBadge(r).label)}</span></td>
            <td class="nowrap text-right"><strong>${escapeHtml(formatSumInsured(r.sum_insured))}</strong></td>
            <td class="nowrap">${escapeHtml(r.duration || "—")}</td>
          </tr>`;
        })
        .join(""),
      hasRows: allItems.length > 0,
      footerNote: "Prime Wealthcare Solution • Quotation Dashboard Report",
    });
  };

  const columns = useMemo(
    () =>
      getQuotationColumns({
        pageIndex: pagination.pageIndex,
        pageSize: pagination.pageSize,
        startingPolicyId,
        onViewDetails: handleViewDetails,
        onStartProposal: (row) => void handleStartProposal(row),
      }),
    [
      pagination.pageIndex,
      pagination.pageSize,
      startingPolicyId,
      handleViewDetails,
      handleStartProposal,
    ]
  );

  // Server-side pagination (with fallback client slicing for company-filtered or unpaginated responses)
  const table = useTable({
    features,
    data: displayItems,
    columns,
    manualPagination: true,
    pageCount,
    rowCount: totalItems,
    getRowId: (row, index) =>
      `${row.uuid || row.unique_code || row.id || "quote"}-${index}`,
    state: { pagination, sorting, columnVisibility },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
  });

  const hasFilters =
    Boolean(debouncedSearch) ||
    statusFilter !== "ALL" ||
    companyFilter !== "PARALLEL";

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
          <div className="flex flex-wrap lg:flex-nowrap items-center justify-end gap-1.5 sm:gap-2 w-full md:w-auto">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleExportExcel}
              className="h-8 px-2.5 text-[11.5px] sm:h-9 sm:px-3 sm:text-xs gap-1 sm:gap-1.5 whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span className="sm:hidden">Excel</span>
              <span className="hidden sm:inline">Export Excel</span>
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleExportPdf}
              className="h-8 px-2.5 text-[11.5px] sm:h-9 sm:px-3 sm:text-xs gap-1 sm:gap-1.5 whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span className="sm:hidden">PDF</span>
              <span className="hidden sm:inline">Export PDF</span>
            </Button>

            {/* NEW QUOTE Popover (portals cleanly outside single-row scroll container) */}
            <Popover open={newQuoteOpen} onOpenChange={setNewQuoteOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="teal"
                  size="sm"
                  className="h-8 px-2.5 text-[11.5px] sm:h-9 sm:px-3 sm:text-xs gap-1 sm:gap-1.5 font-semibold tracking-wide whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                  <span>NEW QUOTE</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-85 shrink-0" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                className="w-[min(18rem,calc(100vw-2rem))] p-1.5"
              >
                <Link
                  href="/admin/quotations/quick-quotations/create"
                  onClick={() => setNewQuoteOpen(false)}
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
                </Link>

                <Link
                  href="/admin/quotations/full-quotations/create"
                  onClick={() => setNewQuoteOpen(false)}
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
                </Link>

                <Link
                  href="/admin/quotation/travel/create/bajaj"
                  onClick={() => setNewQuoteOpen(false)}
                  className="mt-1 flex w-full items-start gap-3 rounded-lg p-2.5 text-left transition-colors hover:bg-[var(--section-teal)] cursor-pointer"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF3FA] text-[#205F99]">
                    <Plane className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      Travel Quotation
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                      International &amp; regional travel plans
                    </p>
                  </div>
                </Link>
              </PopoverContent>
            </Popover>
          </div>
        }
      />

      <div className="p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5">
        <QuotationKpiCards
          counts={countsQuery.data}
          isLoading={
            !isMounted ||
            (!hasCachedUser && meQuery.isLoading) ||
            countsQuery.isLoading
          }
          activeStatus={statusFilter}
          companyFilter={companyFilter}
          onSelectStatus={(next) => {
            setStatusFilter(next);
            setPagination((prev) => ({ ...prev, pageIndex: 0 }));
          }}
          onSelectCompanyFilter={(next) => {
            setCompanyFilter(next);
            setPagination((prev) => ({ ...prev, pageIndex: 0 }));
          }}
        />

        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
          <CardContent className="p-3 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex-1 w-full md:max-w-lg">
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
              <div className="hidden md:block">
                <ColumnVisibilityPopover
                  columns={QUOTATION_COLUMN_DEFS}
                  getColumn={(id) => table.getColumn(id)}
                />
              </div>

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

        {/* Desktop / Tablet Data Table */}
        <div className="hidden md:block">
          <ManagementTableCard
            table={table}
            isLoading={
              !isMounted ||
              !isPaginationReady ||
              (!hasCachedUser && meQuery.isLoading) ||
              listQuery.isLoading
            }
            isFetching={listQuery.isFetching}
            isError={(!hasCachedUser && meQuery.isError) || listQuery.isError}
            errorMessage={
              (((!hasCachedUser ? meQuery.error : null) || listQuery.error) as Error)
                ?.message
            }
            onRetry={() => {
              if (!hasCachedUser && meQuery.isError) void meQuery.refetch();
              void countsQuery.refetch();
              void listQuery.refetch();
            }}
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
            onRowClick={handleViewDetails}
            tableWrapperClassName="[&_th]:px-2 [&_td]:px-2 [&_td]:py-3 xl:[&_th]:px-2.5 xl:[&_td]:px-2.5 2xl:[&_th]:px-3.5 2xl:[&_td]:px-3.5 first:[&_th]:pl-3.5 first:[&_td]:pl-3.5 last:[&_th]:pr-3.5 last:[&_td]:pr-3.5"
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

        {/* Mobile & Small Tablet Responsive Card List */}
        <div className="block md:hidden">
          <QuotationMobileList
            items={(table.getRowModel().rows ?? []).map((r: any) => r.original)}
            isLoading={
              !isMounted ||
              !isPaginationReady ||
              (!hasCachedUser && meQuery.isLoading) ||
              listQuery.isLoading
            }
            isFetching={listQuery.isFetching}
            isError={(!hasCachedUser && meQuery.isError) || listQuery.isError}
            errorMessage={
              (((!hasCachedUser ? meQuery.error : null) || listQuery.error) as Error)
                ?.message
            }
            onRetry={() => {
              if (!hasCachedUser && meQuery.isError) void meQuery.refetch();
              void countsQuery.refetch();
              void listQuery.refetch();
            }}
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
            startingPolicyId={startingPolicyId}
            onViewDetails={handleViewDetails}
            onStartProposal={(row) => void handleStartProposal(row)}
          />
        </div>
      </div>
    </div>
  );
}
