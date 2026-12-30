import React from "react";
import { render, screen } from "@testing-library/react";
import { QuickQuotationCompanyClient } from "@/components/quotation/quick/company-selection-client";
import { FullQuotationCompanyClient } from "@/components/quotation/full/company-selection-client";
import { RenewCompanySelection } from "@/components/policy/renew/renew-company-selection";
import { BajajCategoryModal } from "@/components/quotation/quick/bajaj/bajaj-category-modal";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
  usePathname: () => "/admin/quotations/quick-quotations/create",
}));

jest.mock("@/components/quotation/quick/quick-quote-paths", () => ({
  useQuickQuotePaths: () => ({
    isPublic: false,
    quotationHome: "/admin/quotations",
    gcForm: "/admin/quotations/quick-quotations/create/generali_central",
    bajajForm: "/admin/quotations/quick-quotations/create/bajaj",
    bajajTravelForm: "/admin/quotation/travel/create/bajaj",
  }),
}));

jest.mock("@/queries/quotation/quick-quotation.queries", () => ({
  useQuotationCompaniesQuery: () => ({
    isLoading: false,
    isError: false,
    data: [
      {
        uuid: "gc-1",
        insurance_company_name: "Generali Central Insurance Company",
        short_name: "GC",
        insurance_type: "HEALTH",
        isBajaj: false,
        isGenerali: true,
      },
      {
        uuid: "bajaj-1",
        insurance_company_name: "Bajaj General Insurance",
        short_name: "BAJAJ",
        insurance_type: "HEALTH",
        isBajaj: true,
        isGenerali: false,
      },
      {
        uuid: "other-1",
        insurance_company_name: "Future Partner Insurer",
        short_name: "FPI",
        insurance_type: "HEALTH",
        isBajaj: false,
        isGenerali: false,
      },
    ],
    refetch: jest.fn(),
  }),
}));

describe("Company & Category Selection Cards Coming Soon Ribbon and Borders", () => {
  it("renders diagonal Coming Soon ribbon and omits border-t-4 in QuickQuotationCompanyClient", () => {
    render(<QuickQuotationCompanyClient />);

    const comingSoonRibbon = screen.getByText("Coming Soon");
    expect(comingSoonRibbon).toBeInTheDocument();
    expect(comingSoonRibbon.className).toContain("rotate-45");

    const bajajBtn = screen
      .getByText("Bajaj General Insurance")
      .closest("button");
    const gcBtn = screen
      .getByText("Generali Central Insurance Company")
      .closest("button");
    expect(bajajBtn?.className).not.toContain("border-t-4");
    expect(gcBtn?.className).not.toContain("border-t-4");
  });

  it("renders diagonal Coming Soon ribbon and omits border-t-4 in FullQuotationCompanyClient", () => {
    render(<FullQuotationCompanyClient />);

    const comingSoonRibbon = screen.getByText("Coming Soon");
    expect(comingSoonRibbon).toBeInTheDocument();
    expect(comingSoonRibbon.className).toContain("rotate-45");

    const bajajBtn = screen
      .getByText("Bajaj General Insurance")
      .closest("button");
    const gcBtn = screen
      .getByText("Generali Central Insurance Company")
      .closest("button");
    expect(bajajBtn?.className).not.toContain("border-t-4");
    expect(gcBtn?.className).not.toContain("border-t-4");
  });

  it("renders diagonal Coming Soon ribbon for non-GC providers and omits border-t-4 in RenewCompanySelection", () => {
    render(<RenewCompanySelection />);

    const ribbons = screen.getAllByText("Coming Soon");
    expect(ribbons).toHaveLength(2);
    expect(ribbons[0].className).toContain("rotate-45");

    const gcHeading = screen.getByText("Generali Central Insurance Company");
    const gcCard = gcHeading.closest("div.rounded-2xl");
    expect(gcCard?.className).not.toContain("border-t-4");
  });

  it("renders diagonal Coming Soon ribbon on inactive lines in BajajCategoryModal", () => {
    render(
      <BajajCategoryModal
        open={true}
        onOpenChange={jest.fn()}
        companyName="Bajaj General Insurance"
        onSelectCategory={jest.fn()}
      />
    );

    const ribbons = screen.getAllByText("Coming Soon");
    expect(ribbons).toHaveLength(4);
    expect(ribbons[0].className).toContain("rotate-45");
    expect(screen.getAllByText("Active")).toHaveLength(2);
  });
});
