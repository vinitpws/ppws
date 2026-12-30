import React from "react";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BajajQuickQuotationPreviewClient } from "@/components/quotation/quick/bajaj/bajaj-quick-preview-client";
import type { BajajPreviewSessionState } from "@/types/quick-quotation";

const mockReplace = jest.fn();
const mockPush = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace, push: mockPush }),
  usePathname: () => "/admin/bajaj-quick-quotation/preview",
}));

const mockUser = {
  displayName: "Mitsu Pandya",
  email: "mitsu@example.com",
  phone: "9876543210",
};

jest.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    user: mockUser,
    isAuthenticated: true,
    role: "ADMIN",
  }),
}));

jest.mock("@/queries/quotation/quick-quotation.queries", () => {
  const actual = jest.requireActual("@/queries/quotation/quick-quotation.queries");
  return {
    ...actual,
    readBajajPreviewSession: jest.fn(),
    saveBajajPreviewSession: jest.fn(),
    saveBajajFormDraft: jest.fn(),
    getQuotationSumInsured: jest.fn().mockResolvedValue([]),
    useCreateQuickQuotationMutation: () => ({
      isPending: false,
      mutateAsync: jest.fn(),
    }),
  };
});

import { readBajajPreviewSession } from "@/queries/quotation/quick-quotation.queries";

describe("BajajQuickPreviewClient balanced two-column layout", () => {
  it("renders rich Policy Coverage & Active Riders on the left and Premium Summary + Members on the right", () => {
    const session: BajajPreviewSessionState = {
      formData: {
        company_uuid: "comp-bajaj",
        category_uuid: "cat-health",
        business_type: "NEW BUSINESS",
        family_type: "INDIVIDUAL",
        product_uuid: "prod-8456",
        sub_product_uuid: "sub-plan9",
        pincode: "380024",
        city: "Ahmedabad",
        state: "Gujarat",
        zone: "1",
        duration: "1",
        sum_insured: "1500000",
        payment_frequency: "FULL",
        policy_start_date: "30/12/2026",
        policy_end_date: "29/12/2027",
        ped_waiting_period: "36",
        pre_hospitalization_expense: "60",
        post_hospitalization_expense: "90",
        specific_disease_waiting_period: "12",
        roomRent: "Actual",
        selected_riders: [],
        rider_flags: {},
        members: [
          {
            id: "m1",
            name: "Self",
            age: "30",
            dob: "30/01/1996",
            gender: "M",
            relation: "SELF",
            sum_insured: "1500000",
          },
          {
            id: "m2",
            name: "Spouse",
            age: "29",
            dob: "18/12/1997",
            gender: "F",
            relation: "SPOUSE",
            sum_insured: "1500000",
          },
        ],
      },
      originalPayload: {},
      quotationData: {},
      parsedQuote: {
        quotationNumber: "Q-12345",
        transactionId: "TX-1",
        basePremium: 36375,
        loadingAmount: 0,
        discountAmount: 1344,
        netPremium: 35031,
        taxAmount: 0,
        finalPremium: 35031,
        totalPremium: 35031,
        errorMessage: "",
        raw: {},
      },
      sumInsuredOptions: [
        { uuid: "si-15", label: "₹15,00,000", value: "1500000", sum_insured: "1500000" },
      ],
      subProducts: [
        { uuid: "sub-plan9", sub_product_name: "PLAN 9" },
        { uuid: "sub-plan1", sub_product_name: "PLAN 1" },
      ],
      productName: "My Health Care - Individual (8456)",
      productCode: "8456",
      subProductName: "PLAN 9",
      selectedRiderLabels: [
        "Air Ambulance",
        "Consumable Plus",
        "Health Limitless",
      ],
      updatedAt: new Date().toISOString(),
    };

    (readBajajPreviewSession as jest.Mock).mockReturnValue(session);

    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={qc}>
        <BajajQuickQuotationPreviewClient />
      </QueryClientProvider>
    );

    expect(
      screen.getByText("Policy Coverage, Waiting Periods & Location")
    ).toBeInTheDocument();
    expect(screen.queryByText("Select Plan Variant")).not.toBeInTheDocument();
    expect(
      screen.getByText("Active Riders & Add-On Covers")
    ).toBeInTheDocument();
    expect(screen.getByText("Premium Summary")).toBeInTheDocument();
    expect(screen.getByText("Insured Members Details")).toBeInTheDocument();
    expect(screen.getByText("60 / 90 Days")).toBeInTheDocument();
  });
});
