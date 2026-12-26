import React from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { QuotationLookupBar } from "@/components/quotation/QuotationLookupBar";
import {
  QUOTATION_LOOKUP_GUJARATI_PROMPT,
  QUOTATION_LOOKUP_PAGE_SIZE,
} from "@/helpers/quotationLookup";
import { QUOTATION_ENDPOINTS } from "@/lib/api/endpoints/quotation.endpoints";
import { apiClient } from "@/lib/api/client";
import { toast } from "sonner";

jest.mock("@/lib/api/client", () => ({
  apiClient: {
    get: jest.fn(),
  },
}));

jest.mock("sonner", () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
    warning: jest.fn(),
  },
}));

const mockedGet = apiClient.get as jest.MockedFunction<typeof apiClient.get>;

function makeRawQuotation(idx: number, overrides?: Record<string, any>) {
  const num = idx + 1;
  const isBajaj = idx % 2 === 0;
  return {
    Quotation_details: {
      uuid: `uuid-${num}`,
      unique_code: `QT-2026-${String(num).padStart(4, "0")}`,
      first_name: isBajaj ? "Rajesh" : "Priya",
      middle_name: "K",
      last_name: `Client${num}`,
      full_name: `${isBajaj ? "Rajesh" : "Priya"} K Client${num}`,
      mobile: `98765432${String(num % 100).padStart(2, "0")}`,
      email: `client${num}@example.com`,
      pin_code: "380015",
      insurance_company_name: isBajaj
        ? "BAJAJ GENERAL INSURANCE COMPANY"
        : "GENERALI CENTRAL INSURANCE COMPANY",
      product_name: isBajaj ? "BAJAJ HEALTH FLOATER" : "FG HEALTH ABSOLUTE",
      sub_product_name: isBajaj ? "MHCP Plan 9" : "Platinum",
      sum_insured: isBajaj ? "500000" : "1000000",
      duration: isBajaj ? "1" : "2",
      type: "FAMILY",
      ...overrides,
    },
    Quotation_members: [
      {
        uuid: `mem-${num}-1`,
        first_name: isBajaj ? "Rajesh" : "Priya",
        last_name: `Client${num}`,
        relation: "SELF",
        gender: isBajaj ? "M" : "F",
        dob: "15/05/1992",
        age: "34",
        height: "172",
        weight: "70",
        sum_insured: isBajaj ? "500000" : "1000000",
        is_head: true,
      },
    ],
  };
}

function renderWithQueryClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
  );
}

describe("QuotationLookupBar", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("renders initial Gujarati prompt card and keeps search/list hidden until Yes (હા) is clicked", () => {
    const onQuotationLoaded = jest.fn();
    renderWithQueryClient(
      <QuotationLookupBar onQuotationLoaded={onQuotationLoaded} />
    );

    expect(screen.getByText("Auto-Fill from Quotation")).toBeInTheDocument();
    expect(screen.getByText("Quick Prefill")).toBeInTheDocument();
    expect(
      screen.getByText(QUOTATION_LOOKUP_GUJARATI_PROMPT)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Yes (હા)" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "No (ના)" })
    ).toBeInTheDocument();

    expect(
      screen.queryByPlaceholderText(
        "Search by quotation number or client name..."
      )
    ).not.toBeInTheDocument();
    expect(mockedGet).not.toHaveBeenCalled();
  });

  it("renders all 5 required details per quotation option after clicking Yes (હા)", async () => {
    mockedGet.mockResolvedValueOnce({
      success: true,
      data: {
        data: [
          makeRawQuotation(0),
          makeRawQuotation(1),
        ],
        total_rows: 2,
      },
    });

    renderWithQueryClient(<QuotationLookupBar onQuotationLoaded={jest.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Yes (હા)" }));

    await waitFor(() => {
      expect(screen.getByText("QT-2026-0001")).toBeInTheDocument();
    });

    // 1. Quotation Number
    expect(screen.getByText("QT-2026-0001")).toBeInTheDocument();
    expect(screen.getByText("QT-2026-0002")).toBeInTheDocument();
    // 2. Company / Plan Label
    expect(screen.getByText("BAJAJ • MHCP Plan 9")).toBeInTheDocument();
    expect(screen.getByText("GENERALI • Platinum")).toBeInTheDocument();
    // 3. Client Name
    expect(screen.getByText("Rajesh K Client1")).toBeInTheDocument();
    expect(screen.getByText("Priya K Client2")).toBeInTheDocument();
    // 4. Sum Insured (INR formatted)
    expect(screen.getByText("₹5,00,000")).toBeInTheDocument();
    expect(screen.getByText("₹10,00,000")).toBeInTheDocument();
    // 5. Term Year / Duration
    expect(screen.getByText("1 Year")).toBeInTheDocument();
    expect(screen.getByText("2 Years")).toBeInTheDocument();

    expect(screen.getByText("End of quotation list")).toBeInTheDocument();
  });

  it("filters instantly and triggers debounced server-side search by client name or quotation number", async () => {
    jest.useFakeTimers();

    mockedGet.mockImplementation(async (endpoint, options) => {
      if (endpoint === QUOTATION_ENDPOINTS.LIST_QUOTE_CUSTOMER) {
        const search = String(options?.params?.search || "").trim();
        if (!search) {
          return {
            success: true,
            data: {
              data: [makeRawQuotation(0), makeRawQuotation(1)],
              total_rows: 2,
            },
          };
        }
        return {
          success: true,
          data: {
            data: [
              makeRawQuotation(8, {
                unique_code: "QT-2026-0099",
                full_name: "Amit Patel",
              }),
            ],
            total_rows: 1,
          },
        };
      }
      return { success: false, message: "Not found" };
    });

    renderWithQueryClient(<QuotationLookupBar onQuotationLoaded={jest.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Yes (હા)" }));

    await waitFor(() => {
      expect(screen.getByText("QT-2026-0001")).toBeInTheDocument();
    });

    const input = screen.getByPlaceholderText(
      "Search by quotation number or client name..."
    );

    // Client-side instant filter
    fireEvent.change(input, { target: { value: "Priya" } });
    expect(screen.queryByText("Rajesh K Client1")).not.toBeInTheDocument();
    expect(screen.getByText("Priya K Client2")).toBeInTheDocument();

    // Debounced server search (~350ms)
    fireEvent.change(input, { target: { value: "Amit" } });
    act(() => {
      jest.advanceTimersByTime(360);
    });

    await waitFor(() => {
      expect(mockedGet).toHaveBeenCalledWith(
        QUOTATION_ENDPOINTS.LIST_QUOTE_CUSTOMER,
        expect.objectContaining({
          params: expect.objectContaining({
            page: 1,
            per_page: QUOTATION_LOOKUP_PAGE_SIZE,
            search: "Amit",
          }),
        })
      );
    });

    await waitFor(() => {
      expect(screen.getByText("QT-2026-0099")).toBeInTheDocument();
    });
  });

  it("fetches full details on option click, calls onQuotationLoaded, shows confirmation banner and checkmark", async () => {
    const onQuotationLoaded = jest.fn();
    const detailRaw = makeRawQuotation(0);

    mockedGet.mockImplementation(async (endpoint) => {
      if (endpoint === QUOTATION_ENDPOINTS.LIST_QUOTE_CUSTOMER) {
        return {
          success: true,
          data: {
            data: [makeRawQuotation(0), makeRawQuotation(1)],
            total_rows: 2,
          },
        };
      }
      if (endpoint === `${QUOTATION_ENDPOINTS.CUSTOMER_DETAILS}/uuid-1`) {
        return {
          success: true,
          data: detailRaw,
        };
      }
      return { success: false, message: "Not found" };
    });

    renderWithQueryClient(
      <QuotationLookupBar onQuotationLoaded={onQuotationLoaded} />
    );

    fireEvent.click(screen.getByRole("button", { name: "Yes (હા)" }));

    await waitFor(() => {
      expect(screen.getByText("QT-2026-0001")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("option", { name: /QT-2026-0001/i }));

    await waitFor(() => {
      expect(mockedGet).toHaveBeenCalledWith(
        `${QUOTATION_ENDPOINTS.CUSTOMER_DETAILS}/uuid-1`
      );
    });

    await waitFor(() => {
      expect(onQuotationLoaded).toHaveBeenCalledTimes(1);
    });

    expect(onQuotationLoaded.mock.calls[0][0].unique_code).toBe("QT-2026-0001");
    expect(toast.success).toHaveBeenCalledWith(
      "Loaded QT-2026-0001 (Rajesh K Client1)"
    );

    // Confirmation banner is shown and dropdown list collapses
    expect(screen.getByText(/Loaded/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Change" })).toBeInTheDocument();
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    // Reopen list via Change and confirm loaded option has checkmark ✓
    fireEvent.click(screen.getByRole("button", { name: "Change" }));
    await waitFor(() => {
      expect(screen.getByRole("listbox")).toBeInTheDocument();
    });
    expect(screen.getByText("✓")).toBeInTheDocument();
  });

  it("supports Load more quotations pagination and collapses on No (ના)", async () => {
    const page1Items = Array.from({ length: 15 }, (_, idx) =>
      makeRawQuotation(idx)
    );
    const page2Items = [makeRawQuotation(15), makeRawQuotation(16)];

    mockedGet.mockImplementation(async (endpoint, options) => {
      if (endpoint === QUOTATION_ENDPOINTS.LIST_QUOTE_CUSTOMER) {
        const page = Number(options?.params?.page || 1);
        if (page === 1) {
          return {
            success: true,
            data: { data: page1Items, total_rows: 17 },
          };
        }
        return {
          success: true,
          data: { data: page2Items, total_rows: 17 },
        };
      }
      return { success: false, message: "Not found" };
    });

    renderWithQueryClient(<QuotationLookupBar onQuotationLoaded={jest.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Yes (હા)" }));

    await waitFor(() => {
      expect(screen.getByText("QT-2026-0001")).toBeInTheDocument();
    });
    expect(screen.queryByText("QT-2026-0016")).not.toBeInTheDocument();

    const loadMoreBtn = screen.getByRole("button", {
      name: "Load more quotations",
    });
    fireEvent.click(loadMoreBtn);

    await waitFor(() => {
      expect(screen.getByText("QT-2026-0016")).toBeInTheDocument();
      expect(screen.getByText("QT-2026-0017")).toBeInTheDocument();
    });
    expect(screen.getByText("End of quotation list")).toBeInTheDocument();

    // Collapsing via No (ના)
    fireEvent.click(screen.getByRole("button", { name: "No (ના)" }));
    expect(
      screen.queryByPlaceholderText(
        "Search by quotation number or client name..."
      )
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("supports direct Auto-Fill via Enter / button and shows inline error + toast when missing", async () => {
    const onQuotationLoaded = jest.fn();
    const detailRaw = makeRawQuotation(4, {
      unique_code: "QT-DIRECT-555",
      full_name: "Kiran Desai",
    });

    mockedGet.mockImplementation(async (endpoint, options) => {
      if (endpoint === QUOTATION_ENDPOINTS.LIST_QUOTE_CUSTOMER) {
        const search = String(options?.params?.search || "").trim();
        if (search === "QT-DIRECT-555") {
          return {
            success: true,
            data: { data: [detailRaw], total_rows: 1 },
          };
        }
        if (search === "QT-MISSING-999") {
          return {
            success: true,
            data: { data: [], total_rows: 0 },
          };
        }
        return {
          success: true,
          data: { data: [makeRawQuotation(0)], total_rows: 1 },
        };
      }
      if (endpoint === `${QUOTATION_ENDPOINTS.CUSTOMER_DETAILS}/uuid-5`) {
        return { success: true, data: detailRaw };
      }
      return { success: false, message: "Not found" };
    });

    renderWithQueryClient(
      <QuotationLookupBar onQuotationLoaded={onQuotationLoaded} />
    );

    fireEvent.click(screen.getByRole("button", { name: "Yes (હા)" }));
    await waitFor(() => {
      expect(screen.getByText("QT-2026-0001")).toBeInTheDocument();
    });

    const input = screen.getByPlaceholderText(
      "Search by quotation number or client name..."
    );

    // Missing quotation -> inline alert + toast.error
    fireEvent.change(input, { target: { value: "QT-MISSING-999" } });
    fireEvent.click(screen.getByRole("button", { name: "Auto-Fill" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        'No quotation found matching "QT-MISSING-999".'
      );
    });
    expect(toast.error).toHaveBeenCalled();

    // Valid code submitted via Enter key
    fireEvent.change(input, { target: { value: "QT-DIRECT-555" } });
    fireEvent.keyDown(input, { key: "Enter", code: "Enter" });

    await waitFor(() => {
      expect(onQuotationLoaded).toHaveBeenCalledTimes(1);
    });
    expect(onQuotationLoaded.mock.calls[0][0].unique_code).toBe("QT-DIRECT-555");
    expect(screen.getByText("QT-DIRECT-555")).toBeInTheDocument();
  });

  it("handles unpaginated single-page responses with progressive 15-item slicing on scroll near bottom", async () => {
    const all20Items = Array.from({ length: 20 }, (_, idx) =>
      makeRawQuotation(idx)
    );

    mockedGet.mockResolvedValueOnce({
      success: true,
      data: { data: all20Items },
    });

    renderWithQueryClient(<QuotationLookupBar onQuotationLoaded={jest.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Yes (હા)" }));

    await waitFor(() => {
      expect(screen.getByText("QT-2026-0015")).toBeInTheDocument();
    });
    expect(screen.queryByText("QT-2026-0016")).not.toBeInTheDocument();

    const listbox = screen.getByRole("listbox");
    Object.defineProperty(listbox, "scrollHeight", {
      value: 500,
      configurable: true,
    });
    Object.defineProperty(listbox, "clientHeight", {
      value: 256,
      configurable: true,
    });
    Object.defineProperty(listbox, "scrollTop", {
      value: 220,
      configurable: true,
    });

    fireEvent.scroll(listbox);

    await waitFor(() => {
      expect(screen.getByText("QT-2026-0016")).toBeInTheDocument();
      expect(screen.getByText("QT-2026-0020")).toBeInTheDocument();
    });
    expect(screen.getByText("End of quotation list")).toBeInTheDocument();
  });
});
