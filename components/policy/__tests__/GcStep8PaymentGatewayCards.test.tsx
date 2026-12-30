import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";

if (typeof global.ResizeObserver === "undefined") {
  global.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}
import { Step8Payment } from "@/components/policy/gc/steps/step8-payment";
import {
  fetchGcPaymentStatus,
  getGcProposalById,
} from "@/queries/policy/gc-proposal.queries";
import type { GcProposalRecord } from "@/types/gc-proposal";

const fibeMutateAsync = jest.fn();
const mockedSaveGcProposalStep = jest.fn();

jest.mock("sonner", () => ({
  toast: {
    error: jest.fn(),
    success: jest.fn(),
    info: jest.fn(),
    warning: jest.fn(),
  },
}));

jest.mock("@/helpers/auto-fill.helper", () => ({
  getGcStep8FibeAutoFillValues: (v: unknown) => v,
  useRegisterAutoFill: jest.fn(),
}));

jest.mock("@/queries/policy/policy.queries", () => ({
  getRiskManagerNameByUuid: jest.fn().mockResolvedValue("Rahul Sharma"),
}));

jest.mock("@/queries/policy/gc-proposal.queries", () => ({
  ...jest.requireActual("@/queries/policy/gc-proposal.queries"),
  confirmGcPayuDirectPayment: jest.fn(),
  fetchGcPaymentStatus: jest.fn().mockResolvedValue({ paid: false }),
  getGcProposalById: jest.fn(),
  initiateGcPayuDirectCheckout: jest.fn(),
  saveGcProposalStep: (...args: any[]) => mockedSaveGcProposalStep(...args),
  useGcFibeStatusMutation: () => ({
    mutateAsync: fibeMutateAsync,
    isPending: false,
  }),
  useGcPayuLinkMutation: () => ({
    mutateAsync: jest.fn(),
    isPending: false,
  }),
}));

const mockedGetGcProposalById = getGcProposalById as jest.MockedFunction<
  typeof getGcProposalById
>;
const mockedFetchGcPaymentStatus = fetchGcPaymentStatus as jest.MockedFunction<
  typeof fetchGcPaymentStatus
>;

function makeMockProposal(): GcProposalRecord {
  return {
    policy_uuid: "policy-uuid-1",
    quote_uuid: "quote-uuid-1",
    proposal_number: "PROP-12345",
    current_step: 8,
    is_paid: false,
    is_issued: false,
    is_non_stp: false,
    step1: {
      client_member_uuid: "client-1",
      client_status: "Individual",
      business_type: "New",
      plan_type: "INDIVIDUAL",
      group_type: "new",
      group_uuid: "",
      group_name: "YASH SHIVA",
      group_code: "",
      first_name: "YASH",
      middle_name: "",
      last_name: "SHIVA",
      mobile: "9876543210",
      email: "yash@example.com",
      rm_uuid: "rm-1",
      rm_name: "Rahul Sharma",
      pincode: "390001",
      gender: "M",
      marital_status: "Single",
      dob: { day: "01", month: "01", year: "1995" },
      anniversary_date: { day: "", month: "", year: "" },
      disable_group: false,
    },
    step3: {
      agency_uuid: "agency-1",
      agency_name: "Test Agency",
      sub_product_uuid: "sub-1",
      sub_product_name: "FG Health Absolute",
      policy_term: "1",
      sum_insured: "2500000",
      total_premium: 15000,
    },
    step7: {
      premium_summary: {
        final_premium: 15000,
      },
    },
    members: [
      {
        nominees: [{ nominee_name: "Nominee One" }],
      },
    ],
    step8: {},
    raw: {
      risk_manager_name: "Rahul Sharma",
    },
  } as unknown as GcProposalRecord;
}

function renderWithQueryClient(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
    },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>
  );
}

describe("Step8Payment gateway cards & per-card refresh buttons", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedGetGcProposalById.mockResolvedValue(makeMockProposal());
    mockedFetchGcPaymentStatus.mockResolvedValue({
      paid: false,
      status: "PENDING",
    } as any);
    fibeMutateAsync.mockResolvedValue({
      status: "PENDING",
      isPaid: false,
      isLoanApproved: false,
      isUnderwritingPending: false,
      isRejected: false,
      message: "Pending",
    } as any);
  });

  afterEach(() => {
    window.history.replaceState({}, "", "/");
  });

  it("renders enlarged styled PayU & Fibe logos and puts Refresh buttons inside their respective cards (not outer side)", async () => {
    renderWithQueryClient(
      <Step8Payment
        proposal={makeMockProposal()}
        onPaymentSuccess={jest.fn()}
        onBack={jest.fn()}
        onGoToStep4={jest.fn()}
        onNext={jest.fn()}
      />
    );

    const cards = screen.getAllByRole("radio");
    expect(cards).toHaveLength(2);
    const [payuCard, fibeCard] = cards;
    const radioGroup = screen.getByRole("radiogroup", { name: "Payment Gateway" });
    expect(radioGroup.parentElement).not.toHaveClass("rounded-2xl");
    expect(radioGroup.parentElement).not.toHaveClass("border");

    // Enlarged logos inside their cards
    const payuLogo = within(payuCard).getByLabelText("PayU");
    const fibeLogo = within(fibeCard).getByLabelText("Fibe");
    expect(payuLogo).toHaveClass("h-14");
    expect(fibeLogo).toHaveClass("h-14");

    // Dedicated refresh buttons live inside each respective card
    const refreshPayuBtn = within(payuCard).getByRole("button", {
      name: /Refresh PayU Status/i,
    });
    const refreshFibeBtn = within(fibeCard).getByRole("button", {
      name: /Check Fibe Status/i,
    });
    expect(refreshPayuBtn).toBeInTheDocument();
    expect(refreshFibeBtn).toBeInTheDocument();

    // Outer combined Check Payment Status button should no longer be rendered
    expect(
      screen.queryByRole("button", {
        name: /Check Payment Status \((PayU only|Fibe EMI)\)/i,
      })
    ).not.toBeInTheDocument();

    // Clicking Refresh PayU Status checks PayU status
    fireEvent.click(refreshPayuBtn);
    await waitFor(() => {
      expect(mockedGetGcProposalById).toHaveBeenCalledWith("policy-uuid-1");
    });

    // Clicking Refresh Fibe Status directly triggers Fibe status mutation
    fireEvent.click(refreshFibeBtn);
    await waitFor(() => {
      expect(fibeMutateAsync).toHaveBeenCalledTimes(1);
    });
  });

  it("hides payment option cards when payment fails, renders only GcPayuFailedCard, and restores cards on Try Again", async () => {
    window.history.replaceState({}, "", "/?Response=Error&TID=368071327144");

    renderWithQueryClient(
      <Step8Payment
        proposal={makeMockProposal()}
        onPaymentSuccess={jest.fn()}
        onBack={jest.fn()}
        onGoToStep4={jest.fn()}
        onNext={jest.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("Payment Failed")).toBeInTheDocument();
    });
    expect(screen.getByText("368071327144")).toBeInTheDocument();

    // Gateway selection cards must NOT be rendered alongside the failed card
    expect(
      screen.queryByRole("radiogroup", { name: "Payment Gateway" })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Refresh PayU Status/i })
    ).not.toBeInTheDocument();

    // Clicking Try Again resets failed state and brings back both gateway option cards
    fireEvent.click(screen.getByRole("button", { name: /Try Again/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("radiogroup", { name: "Payment Gateway" })
      ).toBeInTheDocument();
    });
    expect(screen.queryByText("Payment Failed")).not.toBeInTheDocument();
  });

  it("opens Fibe Payment Details inside a centered Dialog instead of a Drawer", async () => {
    renderWithQueryClient(
      <Step8Payment
        proposal={makeMockProposal()}
        onPaymentSuccess={jest.fn()}
        onBack={jest.fn()}
        onGoToStep4={jest.fn()}
        onNext={jest.fn()}
      />
    );

    const applyBtn = screen.getByRole("button", { name: /Pay with Fibe/i });
    fireEvent.click(applyBtn);

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(
      within(dialog).getByText("Fibe Payment Details")
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: /Proceed to Pay/i })
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: /Cancel/i })
    ).toBeInTheDocument();
    expect(within(dialog).getByAltText("GC")).toHaveAttribute(
      "src",
      "/icons/gc_logo.png"
    );

    mockedSaveGcProposalStep.mockResolvedValueOnce({
      status: "success",
      data: { fibe_url: "https://fibe.example/gc/1" },
    });
    const mockPopup = {
      closed: false,
      close: jest.fn(),
      location: { href: "about:blank" },
    } as unknown as Window;
    const openSpy = jest.spyOn(window, "open").mockReturnValue(mockPopup);

    fireEvent.click(within(dialog).getByRole("checkbox"));
    fireEvent.click(
      within(dialog).getByRole("button", { name: /Proceed to Pay/i })
    );

    await waitFor(() => {
      expect(mockedSaveGcProposalStep).toHaveBeenCalledWith(
        "policy-uuid-1",
        expect.objectContaining({
          step: "8",
          company_type: "GENERALI_CENTRAL",
          client_member_uuid: "client-1",
          payment_type: "FIBE",
          applicant_type: "Self",
          name: "YASH SHIVA",
          mobile: "9876543210",
          nominee_name: "NOMINEE ONE",
          nominee_mobile: "9876543210",
          employment_type: "SALARIED",
        })
      );
    });
    expect(mockPopup.location.href).toBe("https://fibe.example/gc/1");
    openSpy.mockRestore();
  });
});
