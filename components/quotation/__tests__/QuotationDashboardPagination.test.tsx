import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

jest.mock("@tanstack/react-table", () => {
  return {
    tableFeatures: (f: any) => f,
    rowPaginationFeature: {},
    rowSortingFeature: {},
    columnFilteringFeature: {},
    columnVisibilityFeature: {},
    rowSelectionFeature: {},
    createPaginatedRowModel: () => ({}),
    createSortedRowModel: () => ({}),
    createFilteredRowModel: () => ({}),
    filterFn_includesString: () => true,
    sortFn_alphanumeric: () => 0,
    useTable: ({ data = [], columns = [] }: any) => {
      const leafCols = columns.map((col: any, idx: number) => ({
        id: col.id ?? col.accessorKey ?? `col-${idx}`,
        columnDef: col,
        getCanHide: () => false,
        getIsVisible: () => true,
        toggleVisibility: jest.fn(),
      }));
      const rows = (data as any[]).map((item, rIdx) => {
        const rowObj: any = {
          id: `row-${rIdx}`,
          index: rIdx,
          original: item,
          getValue: (key: string) => item?.[key],
          getVisibleCells: () =>
            leafCols.map((col: any) => ({
              id: `${rIdx}-${col.id}`,
              column: col,
              row: rowObj,
              getValue: () =>
                col.columnDef.accessorKey
                  ? item?.[col.columnDef.accessorKey]
                  : undefined,
            })),
          getAllCells: () => rowObj.getVisibleCells(),
        };
        return rowObj;
      });

      const FlexRender = ({ header, cell }: any) => {
        if (header) {
          const h = header.column?.columnDef?.header;
          return <>{typeof h === "function" ? h({ column: header.column }) : h}</>;
        }
        if (cell) {
          const c = cell.column?.columnDef?.cell;
          return (
            <>
              {typeof c === "function"
                ? c({ row: cell.row, column: cell.column, getValue: cell.getValue })
                : cell.getValue?.()}
            </>
          );
        }
        return null;
      };

      return {
        getRowModel: () => ({ rows }),
        getVisibleLeafColumns: () => leafCols,
        getAllLeafColumns: () => leafCols,
        getColumn: (id: string) => leafCols.find((c: any) => c.id === id),
        getHeaderGroups: () => [
          {
            id: "hg-0",
            headers: leafCols.map((col: any) => ({
              id: col.id,
              isPlaceholder: false,
              column: col,
            })),
          },
        ],
        FlexRender,
      };
    },
  };
});

import { QuotationDashboardClient } from "@/components/quotation/quotation-dashboard-client";
import { apiClient } from "@/lib/api/client";
import { AUTH_ENDPOINTS } from "@/lib/api/endpoints/auth.endpoints";
import { QUOTATION_ENDPOINTS } from "@/lib/api/endpoints/quotation.endpoints";

jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn(),
  }),
  usePathname: () => "/admin/quotations",
}));

jest.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    isAdmin: true,
    user: { uuid: "admin-user-1", full_name: "Admin User" },
  }),
}));

jest.mock("@/lib/api/client", () => ({
  apiClient: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

const mockedGet = apiClient.get as jest.MockedFunction<typeof apiClient.get>;

function makeRawQuotations(count: number, offset = 0) {
  return Array.from({ length: count }, (_, idx) => {
    const n = offset + idx + 1;
    return {
      uuid: `quote-uuid-${n}`,
      full_name: `CUSTOMER ${n}`,
      mobile: "9876543210",
      created_at: "2026-12-30T00:14:26.000Z",
      current_status: "IN_PROCESS",
      product_name: "My Health Care - Floater (8457)",
      product_category_name: "HEALTH",
      insurance_company_name: "BAJAJ GENERAL INSURANCE COMPANY",
      unique_code: `Q-HH-2026-${String(n).padStart(4, "0")}`,
      is_policy_start: false,
      status: "QUOTATION",
      created_by: "MITSU PANDYA",
      duration: "1",
      sum_insured: "1500000",
    };
  });
}

function renderWithQueryClient(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
    },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>
  );
}

describe("QuotationDashboardClient server-side pagination", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.sessionStorage.clear();
    window.sessionStorage.setItem("pwc_table_global_page_size", "500");
  });

  afterEach(() => {
    window.sessionStorage.clear();
  });

  it("shows 1624 total records across 163 pages (per_page=10) when backend returns meta.total_rows and advances Sr. No. on page 2", async () => {
    window.sessionStorage.setItem("pwc_table_global_page_size", "10");
    const page1Rows = makeRawQuotations(10, 0);
    const page2Rows = makeRawQuotations(10, 10);

    mockedGet.mockImplementation(async (endpoint: string, config?: any) => {
      if (endpoint === AUTH_ENDPOINTS.GETME) {
        return {
          success: true,
          statusCode: 200,
          data: { uuid: "admin-user-1", role_name: "Admin" },
        } as any;
      }
      if (endpoint === QUOTATION_ENDPOINTS.CARD_COUNT) {
        return {
          success: true,
          statusCode: 200,
          data: {
            total_quotation: 1624,
            in_process: 400,
            submitted: 100,
            lost: 1124,
            companies: [],
          },
        } as any;
      }
      if (endpoint === QUOTATION_ENDPOINTS.LIST_QUOTE_CUSTOMER) {
        const page = Number(config?.params?.page ?? 1);
        return {
          success: true,
          statusCode: 200,
          meta: { total_rows: 1624, total_pages: 163, page, per_page: 10 },
          data: page === 2 ? page2Rows : page1Rows,
        } as any;
      }
      return { success: true, statusCode: 200, data: null } as any;
    });

    renderWithQueryClient(<QuotationDashboardClient />);

    await waitFor(() => {
      expect(
        screen.getAllByText(
          (_, el) =>
            el?.tagName === "SPAN" &&
            /Showing\s+1\s+to\s+10\s+of\s+1624\s+records/i.test(
              el.textContent ?? ""
            )
        ).length
      ).toBeGreaterThan(0);
    });
    expect(
      screen.getAllByText(
        (_, el) =>
          el?.tagName === "SPAN" &&
          /Page\s+1\s+of\s+163/i.test(el.textContent ?? "")
      ).length
    ).toBeGreaterThan(0);

    const nextButtons = screen.getAllByRole("button", { name: "Next page" });
    fireEvent.click(nextButtons[0]);

    await waitFor(() => {
      expect(mockedGet).toHaveBeenCalledWith(
        QUOTATION_ENDPOINTS.LIST_QUOTE_CUSTOMER,
        expect.objectContaining({
          params: expect.objectContaining({ page: 2, per_page: 10 }),
        })
      );
    });

    await waitFor(() => {
      expect(
        screen.getAllByText(
          (_, el) =>
            el?.tagName === "SPAN" &&
            /Page\s+2\s+of\s+163/i.test(el.textContent ?? "")
        ).length
      ).toBeGreaterThan(0);
    });
    expect(
      screen.getByText("11", { selector: "td span.tabular-nums" })
    ).toBeInTheDocument();
  });

  it("falls back to countsQuery total (1624) when /quotation/quotation_dashboard omits total metadata at 500 per page", async () => {
    const page1Rows = makeRawQuotations(500, 0);

    mockedGet.mockImplementation(async (endpoint: string) => {
      if (endpoint === AUTH_ENDPOINTS.GETME) {
        return {
          success: true,
          statusCode: 200,
          data: { uuid: "admin-user-1", role_name: "Admin" },
        } as any;
      }
      if (endpoint === QUOTATION_ENDPOINTS.CARD_COUNT) {
        return {
          success: true,
          statusCode: 200,
          data: {
            total_quotation: 1624,
            in_process: 400,
            submitted: 100,
            lost: 1124,
            companies: [],
          },
        } as any;
      }
      if (endpoint === QUOTATION_ENDPOINTS.LIST_QUOTE_CUSTOMER) {
        return {
          success: true,
          statusCode: 200,
          data: page1Rows,
        } as any;
      }
      return { success: true, statusCode: 200, data: null } as any;
    });

    renderWithQueryClient(<QuotationDashboardClient />);

    await waitFor(() => {
      expect(
        screen.getAllByText(
          (_, el) =>
            el?.tagName === "SPAN" &&
            /Showing\s+1\s+to\s+500\s+of\s+1624\s+records/i.test(
              el.textContent ?? ""
            )
        ).length
      ).toBeGreaterThan(0);
    });
    expect(
      screen.getAllByText(
        (_, el) =>
          el?.tagName === "SPAN" &&
          /Page\s+1\s+of\s+4/i.test(el.textContent ?? "")
      ).length
    ).toBeGreaterThan(0);
  });
});
