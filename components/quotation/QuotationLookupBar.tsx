"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isMobileOrTouchViewport } from "@/components/ui/select";
import { useDebounce } from "@/hooks/use-debounce";
import {
  dedupeQuotations,
  fetchQuotationLookupDetails,
  fetchQuotationLookupPage,
  filterLoadedQuotations,
  formatLookupDuration,
  formatLookupInr,
  getCompanyPlanLabel,
  QUOTATION_LOOKUP_GUJARATI_PROMPT,
  QUOTATION_LOOKUP_PAGE_SIZE,
  resolveAndFetchQuotationByCode,
} from "@/helpers/quotationLookup";
import { cn } from "@/lib/utils";
import type { QuotationCompanyType, QuotationItem } from "@/types/quotation";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileSearch,
  Loader2,
  Search,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";

export interface QuotationLookupBarProps {
  onQuotationLoaded: (quotation: QuotationItem) => void;
  companyType?: QuotationCompanyType;
  userUuid?: string;
  className?: string;
  disabled?: boolean;
}

export function QuotationLookupBar({
  onQuotationLoaded,
  companyType,
  userUuid,
  className,
  disabled = false,
}: QuotationLookupBarProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isListOpen, setIsListOpen] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [visibleLimit, setVisibleLimit] = useState(QUOTATION_LOOKUP_PAGE_SIZE);
  const [loadedQuotation, setLoadedQuotation] = useState<QuotationItem | null>(
    null
  );
  const [isFetchingDetail, setIsFetchingDetail] = useState(false);
  const [selectingUuid, setSelectingUuid] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const listScrollRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const debouncedSearch = useDebounce(searchInput, 350);
  const normalizedDebouncedSearch = debouncedSearch.trim();

  // Reset progressive client-side slice whenever server search changes
  useEffect(() => {
    setVisibleLimit(QUOTATION_LOOKUP_PAGE_SIZE);
  }, [normalizedDebouncedSearch]);

  const lookupQuery = useInfiniteQuery({
    queryKey: [
      "quotation",
      "lookup",
      {
        search: normalizedDebouncedSearch,
        userUuid: userUuid || "",
      },
    ],
    enabled: isExpanded && !disabled,
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      fetchQuotationLookupPage({
        page: Number(pageParam) || 1,
        pageSize: QUOTATION_LOOKUP_PAGE_SIZE,
        search: normalizedDebouncedSearch || undefined,
        userUuid,
      }),
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage.hasMore) return undefined;
      return allPages.length + 1;
    },
    staleTime: 60 * 1000,
  });

  const allLoadedItems = useMemo(() => {
    const pages = lookupQuery.data?.pages ?? [];
    return dedupeQuotations(pages.flatMap((page) => page.items));
  }, [lookupQuery.data?.pages]);

  const filteredItems = useMemo(
    () => filterLoadedQuotations(allLoadedItems, searchInput),
    [allLoadedItems, searchInput]
  );

  const displayedItems = useMemo(
    () => filteredItems.slice(0, visibleLimit),
    [filteredItems, visibleLimit]
  );

  const hasMoreClientSlice = filteredItems.length > visibleLimit;
  const hasNextServerPage = Boolean(lookupQuery.hasNextPage);
  const canLoadMore = hasMoreClientSlice || hasNextServerPage;

  const isBajajAccent = companyType === "BAJAJ";
  const isGcAccent = companyType === "GENERALI_CENTRAL";

  const activeYesClass = isBajajAccent
    ? "border-[#205F99] bg-[#205F99] text-white hover:bg-[#174875]"
    : isGcAccent
      ? "border-[#C83E4D] bg-[#C83E4D] text-white hover:bg-[#A32937]"
      : "border-[var(--primary)] bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]";

  const handleToggleYes = () => {
    if (disabled) return;
    setErrorMessage(null);
    setIsExpanded(true);
    setIsListOpen(true);
    if (!isMobileOrTouchViewport()) {
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    }
  };

  const handleToggleNo = () => {
    if (disabled) return;
    setErrorMessage(null);
    setIsExpanded(false);
    setIsListOpen(false);
  };

  const handleChangeQuotation = () => {
    if (disabled) return;
    setErrorMessage(null);
    setIsExpanded(true);
    setIsListOpen(true);
    if (!isMobileOrTouchViewport()) {
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    }
  };

  const handleLoadMore = async () => {
    if (hasMoreClientSlice) {
      setVisibleLimit((prev) => prev + QUOTATION_LOOKUP_PAGE_SIZE);
      return;
    }
    if (hasNextServerPage && !lookupQuery.isFetchingNextPage) {
      setVisibleLimit((prev) => prev + QUOTATION_LOOKUP_PAGE_SIZE);
      await lookupQuery.fetchNextPage();
    }
  };

  const handleListScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom < 48 && canLoadMore && !lookupQuery.isFetchingNextPage) {
      void handleLoadMore();
    }
  };

  const applyLoadedQuotation = (fullQuotation: QuotationItem) => {
    setLoadedQuotation(fullQuotation);
    setErrorMessage(null);
    setIsListOpen(false);
    onQuotationLoaded(fullQuotation);
    toast.success(
      `Loaded ${fullQuotation.unique_code} (${fullQuotation.full_name})`
    );
  };

  const handleSelectOption = async (item: QuotationItem) => {
    if (disabled || isFetchingDetail) return;
    setErrorMessage(null);
    setIsFetchingDetail(true);
    setSelectingUuid(item.uuid);
    try {
      const fullQuotation = await fetchQuotationLookupDetails(item.uuid);
      applyLoadedQuotation(fullQuotation);
    } catch (err: any) {
      const msg = err?.message || "Failed to load quotation details.";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setIsFetchingDetail(false);
      setSelectingUuid(null);
    }
  };

  const handleDirectAutoFill = async () => {
    if (disabled || isFetchingDetail) return;
    const trimmed = searchInput.trim();
    if (!trimmed) {
      const msg = "Please enter a quotation number or select a quotation.";
      setErrorMessage(msg);
      setIsListOpen(true);
      toast.error(msg);
      return;
    }

    setErrorMessage(null);
    setIsFetchingDetail(true);
    try {
      const fullQuotation = await resolveAndFetchQuotationByCode(
        trimmed,
        allLoadedItems,
        userUuid
      );
      applyLoadedQuotation(fullQuotation);
    } catch (err: any) {
      const msg = err?.message || "Unable to find or load quotation.";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setIsFetchingDetail(false);
    }
  };

  const isSearching =
    lookupQuery.isFetching &&
    !lookupQuery.isLoading &&
    !lookupQuery.isFetchingNextPage;

  return (
    <section
      aria-label="Auto-Fill from Quotation"
      className={cn(
        "rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs overflow-hidden",
        isBajajAccent
          ? "border-t-2 border-t-[#205F99]"
          : isGcAccent
            ? "border-t-2 border-t-[#C83E4D]"
            : "border-t-2 border-t-[var(--primary)]",
        className
      )}
    >
      {/* Top Prompt Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 px-4 py-3.5 sm:px-5 sm:py-4">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <span
            className={cn(
              "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border shadow-2xs",
              isBajajAccent
                ? "border-[#BFDBFE] bg-[#EAF3FA] text-[#205F99] dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300"
                : isGcAccent
                  ? "border-[#FECDD3] bg-[#FDF2F4] text-[#C83E4D] dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300"
                  : "border-[var(--border)] bg-[var(--section-teal)] text-[var(--primary)]"
            )}
          >
            <FileSearch className="h-4.5 w-4.5" />
          </span>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm sm:text-[15px] font-bold tracking-tight text-[var(--text-primary)]">
                Auto-Fill from Quotation
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                <Sparkles className="h-3 w-3" />
                Quick Prefill
              </span>
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {QUOTATION_LOOKUP_GUJARATI_PROMPT}
            </p>
          </div>
        </div>

        {/* Yes / No Segmented Toggle Controls */}
        <div className="grid grid-cols-2 lg:inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/80 p-1 w-full lg:w-auto shrink-0">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={disabled}
            aria-pressed={isExpanded}
            onClick={handleToggleYes}
            className={cn(
              "h-8 px-4 text-xs font-semibold rounded-lg border transition-all cursor-pointer",
              isExpanded
                ? cn(activeYesClass, "shadow-2xs")
                : "border-transparent bg-transparent text-[var(--text-secondary)] hover:bg-[var(--surface)]/70 hover:text-[var(--text-primary)]"
            )}
          >
            Yes (હા)
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={disabled}
            aria-pressed={!isExpanded}
            onClick={handleToggleNo}
            className={cn(
              "h-8 px-4 text-xs font-semibold rounded-lg border transition-all cursor-pointer",
              !isExpanded
                ? "border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] shadow-2xs dark:bg-slate-800 dark:text-slate-100"
                : "border-transparent bg-transparent text-[var(--text-secondary)] hover:bg-[var(--surface)]/70 hover:text-[var(--text-primary)]"
            )}
          >
            No (ના)
          </Button>
        </div>
      </div>

      {/* Loaded Confirmation Banner */}
      {loadedQuotation && (
        <div className="flex items-center justify-between gap-3 flex-nowrap border-t border-emerald-200/90 bg-emerald-50/90 px-4 py-2.5 sm:px-5 dark:border-emerald-800/70 dark:bg-emerald-950/35">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                  Loaded
                </span>
                <span className="inline-flex items-center rounded-md border border-emerald-300/80 bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-900 shadow-2xs dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-100">
                  {loadedQuotation.unique_code}
                </span>
              </div>
              <p className="mt-0.5 text-xs font-semibold text-emerald-950 dark:text-emerald-100 break-words leading-snug">
                {loadedQuotation.full_name}
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={disabled || isFetchingDetail}
            onClick={handleChangeQuotation}
            className="h-8 px-3 shrink-0 rounded-lg text-xs font-semibold border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-100 shadow-2xs dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-200 cursor-pointer"
          >
            Change
          </Button>
        </div>
      )}

      {/* Expanded Search & Scrollable Quotation List */}
      {isExpanded && (
        <div className="border-t border-[var(--border)] bg-[var(--surface-muted)]/40 px-4 py-3.5 sm:px-5 space-y-3">
          {/* Search Controls Row */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative flex-1 flex items-center">
              <Input
                ref={searchInputRef}
                type="text"
                value={searchInput}
                disabled={disabled || isFetchingDetail}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setErrorMessage(null);
                  if (!isListOpen) setIsListOpen(true);
                }}
                onFocus={() => setIsListOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleDirectAutoFill();
                  }
                }}
                placeholder="Search by quotation number or client name..."
                leftIcon={<Search className="h-4 w-4 text-[var(--text-muted)]" />}
                className="h-10 pr-20 bg-[var(--surface)]"
              />

              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {searchInput && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearchInput("");
                      setErrorMessage(null);
                      setIsListOpen(true);
                      searchInputRef.current?.focus();
                    }}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}

                <button
                  type="button"
                  aria-label={
                    isListOpen
                      ? "Collapse quotation list"
                      : "Expand quotation list"
                  }
                  aria-expanded={isListOpen}
                  onClick={() => setIsListOpen((prev) => !prev)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {isListOpen ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="button"
              variant={
                isBajajAccent ? "blue" : isGcAccent ? "crimson" : "default"
              }
              disabled={disabled || isFetchingDetail}
              isLoading={isFetchingDetail && !selectingUuid}
              onClick={() => void handleDirectAutoFill()}
              className="h-10 px-4 text-xs font-semibold shrink-0"
            >
              Auto-Fill
            </Button>
          </div>

          {/* Inline Error Message */}
          {errorMessage && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Dropdown Scrollable List */}
          {isListOpen && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xs overflow-hidden">
              {/* Status Strip when Searching */}
              {isSearching && (
                <div className="flex items-center gap-2 border-b border-[var(--border)] bg-[var(--surface-muted)]/60 px-3.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Searching quotations...</span>
                </div>
              )}

              <div
                ref={listScrollRef}
                onScroll={handleListScroll}
                role="listbox"
                aria-label="Quotation results"
                className="max-h-64 overflow-y-auto divide-y divide-[var(--border)]"
              >
                {lookupQuery.isLoading ? (
                  <div className="flex items-center justify-center gap-2 py-8 text-xs text-[var(--text-secondary)]">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Loading quotations...</span>
                  </div>
                ) : lookupQuery.isError ? (
                  <div className="px-4 py-6 text-center space-y-2">
                    <p className="text-xs font-medium text-[var(--error)]">
                      {(lookupQuery.error as Error)?.message ||
                        "Failed to load quotations."}
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void lookupQuery.refetch()}
                      className="h-7 text-xs"
                    >
                      Retry
                    </Button>
                  </div>
                ) : displayedItems.length === 0 ? (
                  <div className="px-4 py-6 text-center text-xs text-[var(--text-secondary)]">
                    {searchInput.trim()
                      ? `No quotations found matching "${searchInput.trim()}".`
                      : "No quotations available."}
                  </div>
                ) : (
                  displayedItems.map((item, idx) => {
                    const isSelected =
                      loadedQuotation?.uuid === item.uuid ||
                      (Boolean(loadedQuotation?.unique_code) &&
                        loadedQuotation?.unique_code === item.unique_code);
                    const isRowLoading = selectingUuid === item.uuid;
                    const companyPlanLabel = getCompanyPlanLabel(item);
                    const sumInsuredText = formatLookupInr(item.sum_insured);
                    const durationText = formatLookupDuration(item.duration);

                    return (
                      <button
                        key={`${item.uuid || item.unique_code || "quote"}-${idx}`}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        disabled={isFetchingDetail}
                        onClick={() => void handleSelectOption(item)}
                        className={cn(
                          "w-full text-left px-3.5 py-2.5 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer",
                          isSelected
                            ? "bg-emerald-50/80 hover:bg-emerald-50 dark:bg-emerald-950/30"
                            : "hover:bg-[var(--surface-muted)]/70"
                        )}
                      >
                        {/* Left: Quotation Number, Company/Plan Badge, Client Name */}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {/* 1. Quotation Number (monospace pill badge) */}
                            <span className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--text-primary)]">
                              {item.unique_code}
                            </span>

                            {/* 2. Company / Plan Label */}
                            <span
                              className={cn(
                                "inline-flex items-center rounded-md border px-2 py-0.5 text-[10.5px] font-semibold",
                                item.is_bajaj
                                  ? "border-[#BFDBFE] bg-[#EAF3FA] text-[#205F99] dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300"
                                  : "border-[#FECDD3] bg-[#FDF2F4] text-[#C83E4D] dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300"
                              )}
                            >
                              {companyPlanLabel}
                            </span>
                          </div>

                          {/* 3. Client Name with User icon */}
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)] truncate">
                            <User className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                            <span className="truncate">{item.full_name}</span>
                          </div>
                        </div>

                        {/* Right: Sum Insured, Duration, Selected Checkmark */}
                        <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto pt-1 sm:pt-0 border-t sm:border-t-0 border-[var(--border)]/60 shrink-0">
                          <div className="flex items-center gap-2 sm:block sm:text-right">
                            {/* 4. Sum Insured */}
                            <div className="text-xs font-bold text-[var(--text-primary)] tabular-nums">
                              {sumInsuredText}
                            </div>
                            <span className="text-[var(--text-muted)] sm:hidden">
                              •
                            </span>
                            {/* 5. Term Year / Duration */}
                            <div className="text-[11px] font-medium text-[var(--text-secondary)]">
                              {durationText}
                            </div>
                          </div>

                          <div className="w-5 flex items-center justify-center shrink-0">
                            {isRowLoading ? (
                              <Loader2 className="h-4 w-4 animate-spin text-[var(--primary)]" />
                            ) : isSelected ? (
                              <span
                                aria-label="Selected"
                                className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-[11px] font-bold text-white"
                              >
                                ✓
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}

                {/* Pagination Footer */}
                {displayedItems.length > 0 && (
                  <div className="bg-[var(--surface-muted)]/30 px-3.5 py-2 text-center">
                    {canLoadMore ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={lookupQuery.isFetchingNextPage}
                        onClick={() => void handleLoadMore()}
                        className="h-7 text-xs font-semibold text-[var(--primary)]"
                      >
                        {lookupQuery.isFetchingNextPage ? (
                          <>
                            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                            Loading more...
                          </>
                        ) : (
                          "Load more quotations"
                        )}
                      </Button>
                    ) : (
                      !lookupQuery.isFetching && (
                        <p className="text-[11px] font-medium text-[var(--text-muted)]">
                          End of quotation list
                        </p>
                      )
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
