import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { QuotationKpiCards } from "@/components/quotation/quotation-kpi-cards";
import { getCardsCount } from "@/queries/quotation/quotation.queries";
import { apiClient } from "@/lib/api/client";

jest.mock("@/lib/api/client", () => ({
  apiClient: {
    get: jest.fn(),
  },
}));

const mockedGet = apiClient.get as jest.MockedFunction<typeof apiClient.get>;

describe("Quotation dashboard counts & KPI cards", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("parses quotation dashboard count response and extracts only GC and Bajaj companies", async () => {
    mockedGet.mockResolvedValueOnce({
      success: true,
      data: {
        status: "success",
        data: {
          total_quotation: 1607,
          in_process: 39,
          lost: 1564,
          submitted: 4,
          companies: [
            {
              insurance_company_uuid: null,
              insurance_company_name: null,
              total_quotation: 57,
              in_process: 0,
              lost: 57,
              submitted: 0,
            },
            {
              insurance_company_uuid: "c673e0c7-0531-4445-9b6c-f4d84cda0bb4",
              insurance_company_name: "GENERALI CENTRAL INSURANCE COMPANY",
              total_quotation: 966,
              in_process: 10,
              lost: 952,
              submitted: 4,
            },
            {
              insurance_company_uuid: "c38504e2-27aa-40c3-a870-0b4241d1b282",
              insurance_company_name: "BAJAJ GENERAL INSURANCE COMPANY",
              total_quotation: 575,
              in_process: 29,
              lost: 546,
              submitted: 0,
            },
            {
              insurance_company_uuid: "ad5dac58-bd5a-4ebe-9d06-45149ca09a0f",
              insurance_company_name: "CARE HEALTH INSURANCE CO. LTD.",
              total_quotation: 9,
              in_process: 0,
              lost: 9,
              submitted: 0,
            },
          ],
        },
      },
    });

    const counts = await getCardsCount();

    expect(counts.total_quotation).toBe(1607);
    expect(counts.in_process).toBe(39);
    expect(counts.lost).toBe(1564);
    expect(counts.submitted).toBe(4);
    expect(counts.gcCompanyCard?.total_quotation).toBe(966);
    expect(counts.bajajCompanyCard?.total_quotation).toBe(575);

    const onSelectStatus = jest.fn();
    const onSelectCompanyFilter = jest.fn();

    render(
      <QuotationKpiCards
        counts={counts}
        isLoading={false}
        activeStatus="ALL"
        companyFilter="PARALLEL"
        onSelectStatus={onSelectStatus}
        onSelectCompanyFilter={onSelectCompanyFilter}
      />
    );

    expect(screen.getAllByText("GC")).toHaveLength(4);
    expect(screen.getAllByText("BAJAJ")).toHaveLength(4);
    expect(screen.queryByText(/CARE/i)).not.toBeInTheDocument();
    expect(screen.queryByText("57")).not.toBeInTheDocument();
    expect(screen.queryByText("9")).not.toBeInTheDocument();

    // Clicking GC pill toggles company filter without triggering status card click
    fireEvent.click(screen.getAllByText("GC")[0]);
    expect(onSelectCompanyFilter).toHaveBeenCalledWith("GENERALI_CENTRAL");
    expect(onSelectStatus).not.toHaveBeenCalled();

    // Clicking BAJAJ pill toggles Bajaj filter
    fireEvent.click(screen.getAllByText("BAJAJ")[0]);
    expect(onSelectCompanyFilter).toHaveBeenCalledWith("BAJAJ");
  });
});
