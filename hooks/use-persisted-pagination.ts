"use client";

import { useCallback, useEffect, useState } from "react";
import type { PaginationState, Updater } from "@tanstack/react-table";

const STORAGE_PREFIX = "pwc_table_pagination:";
const GLOBAL_PAGE_SIZE_KEY = "pwc_table_global_page_size";

interface StoredPagination {
  pageIndex?: number;
  pageSize?: number;
}

/**
 * Persists TanStack Table `pagination` (`pageIndex` and `pageSize`) in
 * `sessionStorage` per table key (with a global `pageSize` fallback) so
 * navigating to detail/edit pages and returning preserves the selected row count.
 */
export function usePersistedPagination(
  tableKey: string,
  defaultPageSize = 10
) {
  const [pagination, setPaginationState] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: defaultPageSize,
  });
  const [isPaginationReady, setIsPaginationReady] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let nextPageIndex = 0;
    let nextPageSize = defaultPageSize;

    try {
      const rawTable = window.sessionStorage.getItem(
        `${STORAGE_PREFIX}${tableKey}`
      );
      if (rawTable) {
        const parsed = JSON.parse(rawTable) as StoredPagination;
        if (
          typeof parsed.pageSize === "number" &&
          Number.isFinite(parsed.pageSize) &&
          parsed.pageSize > 0
        ) {
          nextPageSize = parsed.pageSize;
        }
        if (
          typeof parsed.pageIndex === "number" &&
          Number.isFinite(parsed.pageIndex) &&
          parsed.pageIndex >= 0
        ) {
          nextPageIndex = parsed.pageIndex;
        }
      } else {
        const rawGlobalSize = window.sessionStorage.getItem(GLOBAL_PAGE_SIZE_KEY);
        const parsedSize = Number(rawGlobalSize);
        if (Number.isFinite(parsedSize) && parsedSize > 0) {
          nextPageSize = parsedSize;
        }
      }
    } catch {
      // Ignore storage read errors
    }

    setPaginationState({
      pageIndex: nextPageIndex,
      pageSize: nextPageSize,
    });
    setIsPaginationReady(true);
  }, [tableKey, defaultPageSize]);

  const setPagination = useCallback(
    (updater: Updater<PaginationState>) => {
      setPaginationState((prev) => {
        const next =
          typeof updater === "function" ? updater(prev) : updater;
        if (typeof window !== "undefined") {
          try {
            window.sessionStorage.setItem(
              `${STORAGE_PREFIX}${tableKey}`,
              JSON.stringify(next)
            );
            window.sessionStorage.setItem(
              GLOBAL_PAGE_SIZE_KEY,
              String(next.pageSize)
            );
          } catch {
            // Ignore storage write errors
          }
        }
        return next;
      });
    },
    [tableKey]
  );

  return { pagination, setPagination, isPaginationReady };
}
