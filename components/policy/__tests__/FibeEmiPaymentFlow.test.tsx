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
import { FibeOptionCard } from "@/components/policy/shared/fibe-option-card";
import { FibePaymentDetailsModal } from "@/components/policy/shared/fibe-payment-details-modal";
import { GcPayuSuccessCard } from "@/components/policy/gc/gc-payu-success-card";
import { BajajStep8Payment } from "@/components/policy/bajaj/steps/bajaj-step8-payment";
import {
  FIBE_EMPLOYMENT_OPTIONS,
  validateFibePaymentDetails,
  type FibeMemberOption,
  type FibePaymentFormValues,
} from "@/helpers/fibePayment.utils";
import {
  getBajajProposalById,
  saveBajajProposalStep,
} from "@/queries/policy/bajaj-proposal.queries";
import type { BajajProposalRecord } from "@/types/bajaj-proposal";

jest.mock("sonner", () => ({
  toast: {
    error: jest.fn(),
    success: jest.fn(),
    info: jest.fn(),
    warning: jest.fn(),
  },
}));

jest.mock("@/helpers/auto-fill.helper", () => ({
  getBajajStep8FibeAutoFillValues: (v: unknown) => v,
  useRegisterAutoFill: jest.fn(),
}));

jest.mock("@/queries/policy/policy.queries", () => ({
  getRiskManagerNameByUuid: jest.fn().mockResolvedValue("Rahul Sharma"),
}));

jest.mock("@/queries/policy/bajaj-proposal.queries", () => ({
  checkBajajFibeStatus: jest.fn().mockResolvedValue({
    status: "PENDING",
    loanId: "",
    raw: {},
  }),
  checkBajajPgStatus: jest.fn(),
  getBajajProposalById: jest.fn(),
  saveBajajProposalStep: jest.fn(),
}));

jest.mock("@/components/policy/gc/steps/policy-details/gc-payment-proof-modal", () => ({
  AnimatedScallopedSuccessBadge: () => <div data-testid="scalloped-badge" />,
  GcPaymentGatewayBadge: ({ paymentType }: { paymentType: string }) => (
    <span>{paymentType}</span>
  ),
  GcPaymentProofModal: () => null,
}));

jest.mock("@/components/policy/gc/steps/policy-details/gc-firecracker-celebration", () => ({
  GcFirecrackerCelebration: () => null,
}));

const mockedGetBajajProposalById = getBajajProposalById as jest.MockedFunction<
  typeof getBajajProposalById
>;
const mockedSaveBajajProposalStep =
  saveBajajProposalStep as jest.MockedFunction<typeof saveBajajProposalStep>;

const MEMBERS: FibeMemberOption[] = [
  {
    id: "m-1",
    uuid: "mem-uuid-1",
    name: "RAJESH SHARMA",
    relation: "SELF",
    dob: "15-08-1988",
    mobile: "9876543210",
    nomineeName: "PRIYA SHARMA",
    nomineeMobile: "9825012345",
    monthlyIncome: "55000",
  },
  {
    id: "m-2",
    uuid: "mem-uuid-2",
    name: "PRIYA SHARMA",
    relation: "SPOUSE",
    dob: "20-08-1992",
    mobile: "9811122233",
    nomineeName: "RAJESH SHARMA",
    nomineeMobile: "9876543210",
    monthlyIncome: "42000",
  },
];

function makeBajajProposal(overrides?: Partial<BajajProposalRecord>): BajajProposalRecord {
  return {
    policy_uuid: "bajaj-policy-1",
    bajaj_qno: "BQ-99100",
    proposal_number: "PROP-BJ-99",
    current_step: 8,
    payment_status: "PENDING",
    self_covered: true,
    step1: {
      client_member_uuid: "client-1",
      client_status: "Individual",
      business_type: "New",
      plan_type: "FAMILY",
      group_type: "new",
      group_uuid: "",
      group_name: "RAJESH SHARMA",
      group_code: "",
      first_name: "RAJESH",
      middle_name: "",
      last_name: "SHARMA",
      mobile: "9876543210",
      email: "rajesh@example.com",
      risk_manager_uuid: "rm-1",
      risk_manager_name: "Rahul Sharma",
      pincode: "390001",
      gender: "M",
      marital_status: "Married",
      dob: { day: "15", month: "08", year: "1988" },
      anniversary_date: { day: "", month: "", year: "" },
    },
    step3: {
      sub_product_uuid: "sub-1",
      sub_product_name: "My Health Care - Floater (8457)",
      policy_term: "1",
      sum_insured: "1500000",
      basic_premium: "18000",
      gst: "3240",
      final_premium: "21240",
    },
    members: [
      {
        id: "m-1",
        uuid: "mem-uuid-1",
        first_name: "RAJESH",
        middle_name: "",
        last_name: "SHARMA",
        relation: "SELF",
        dob: { day: "15", month: "08", year: "1988" },
        mobile_number: "9876543210",
        nominee_name: "PRIYA SHARMA",
        monthly_income: "55000",
      } as any,
      {
        id: "m-2",
        uuid: "mem-uuid-2",
        first_name: "PRIYA",
        middle_name: "",
        last_name: "SHARMA",
        relation: "SPOUSE",
        dob: { day: "20", month: "08", year: "1992" },
        mobile_number: "9811122233",
        nominee_name: "RAJESH SHARMA",
        monthly_income: "42000",
      } as any,
    ],
    step7_payment: {
      paymentUrl: "https://bagic.example/pay",
      quoteNo: "BQ-99100",
      transactionId: "TXN-BJ-1",
      amount: 21240,
    },
    raw: {},
    ...overrides,
  } as unknown as BajajProposalRecord;
}

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("Fibe EMI payment UI, validation, redirect & receipt", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the exact Fibe Option Card copy and invokes callbacks", () => {
    const onSelect = jest.fn();
    const onPayWithFibe = jest.fn();
    const onCheckFibeStatus = jest.fn();

    render(
      <FibeOptionCard
        brand="gc"
        selected
        onSelect={onSelect}
        onPayWithFibe={onPayWithFibe}
        onCheckFibeStatus={onCheckFibeStatus}
      />
    );

    expect(screen.getByText("FIBE EMI")).toBeInTheDocument();
    expect(screen.getByText("FIBE Instant EMI")).toBeInTheDocument();
    expect(
      screen.getByText("Flexible Monthly Installments")
    ).toBeInTheDocument();
    expect(screen.getByText("Instant Approval")).toBeInTheDocument();
    expect(screen.getByText("Paperless EMI")).toBeInTheDocument();
    expect(
      screen.getByText("Click below to configure applicant & pay with Fibe.")
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Pay with Fibe" }));
    expect(onPayWithFibe).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Check Fibe Status" }));
    expect(onCheckFibeStatus).toHaveBeenCalledTimes(1);
  });

  it("validates required Personal & Nominee fields and Salaried >= 15000 minimum income", () => {
    const baseEmpty: FibePaymentFormValues = {
      applicantType: "Self",
      selectedMemberId: "",
      name: "",
      mobile: "",
      nomineeName: "",
      nomineeMobile: "",
      employmentType: "salaried",
      monthlyIncome: "12000",
      consentChecked: true,
    };

    const errs = validateFibePaymentDetails(baseEmpty);
    expect(errs.name).toBe("Name is required");
    expect(errs.mobile).toBe("Mobile No. is required");
    expect(errs.nomineeName).toBe("Nominee Name is required");
    expect(errs.nomineeMobile).toBe("Nominee Mobile is required");
    expect(errs.monthlyIncome).toBe("Monthly income must be at least ₹15,000");

    expect(FIBE_EMPLOYMENT_OPTIONS.map((o) => o.value)).toEqual([
      "salaried",
      "Self-EMPLOYED",
      "businessman",
      "housewife",
    ]);
  });

  it("renders FibePaymentDetailsModal header, Other member auto-fill, ESPL links (?src=mobile on mobile), and disabled Proceed to Pay until consented", async () => {
    const originalInnerWidth = window.innerWidth;
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 390,
    });

    const onProceedToPay = jest.fn();

    render(
      <FibePaymentDetailsModal
        open={true}
        onOpenChange={jest.fn()}
        insurerCode="GC"
        insurerDisplayName="Generali Central (GC)"
        members={MEMBERS}
        selfDefaults={{
          name: "RAJESH SHARMA",
          mobile: "9876543210",
          nomineeName: "PRIYA SHARMA",
          nomineeMobile: "9825012345",
          monthlyIncome: "55000",
        }}
        onProceedToPay={onProceedToPay}
      />
    );

    expect(screen.getByText("Fibe Payment Details")).toBeInTheDocument();
    expect(screen.getByText("GC")).toBeInTheDocument();
    expect(
      screen.getByText("Complete applicant info to proceed")
    ).toBeInTheDocument();
    expect(screen.getByText("Selected Insurer Flow:")).toBeInTheDocument();
    expect(screen.getByText("Generali Central (GC)")).toBeInTheDocument();
    expect(screen.getByText(/Fibe EMI • GC/)).toBeInTheDocument();

    const proceedBtn = screen.getByRole("button", { name: /Proceed to Pay/i });
    expect(proceedBtn).toBeDisabled();

    // Consent links append ?src=mobile on mobile viewport
    const privacyLink = screen.getByRole("link", { name: "Privacy Policy" });
    const termsLink = screen.getByRole("link", { name: "Terms & Conditions" });
    expect(privacyLink).toHaveAttribute(
      "href",
      "https://earlysalary.in/privacy-policy/?src=mobile"
    );
    expect(termsLink).toHaveAttribute(
      "href",
      "https://earlysalary.in/terms-and-conditions/?src=mobile"
    );

    // Switch Applicant Type to "Other" -> shows Select Member -> click second member -> auto-fills fields
    fireEvent.click(screen.getByRole("radio", { name: "Other" }));
    expect(screen.getByText("Select Member")).toBeInTheDocument();
    fireEvent.click(screen.getByText("PRIYA SHARMA").closest("button")!);

    expect(screen.getByPlaceholderText("Enter Name")).toHaveValue(
      "PRIYA SHARMA"
    );
    expect(screen.getByPlaceholderText("Enter Mobile No.")).toHaveValue(
      "9811122233"
    );
    expect(screen.getByPlaceholderText("Enter Nominee Name")).toHaveValue(
      "RAJESH SHARMA"
    );

    // Enable consent checkbox -> Proceed to Pay becomes enabled and submits
    fireEvent.click(screen.getByRole("checkbox"));
    expect(proceedBtn).toBeEnabled();
    fireEvent.click(proceedBtn);

    await waitFor(() => {
      expect(onProceedToPay).toHaveBeenCalledWith(
        expect.objectContaining({
          applicantType: "Other",
          selectedMemberId: "m-2",
          name: "PRIYA SHARMA",
          mobile: "9811122233",
          nomineeName: "RAJESH SHARMA",
          consentChecked: true,
        }),
        expect.objectContaining({ id: "m-2", uuid: "mem-uuid-2" })
      );
    });

    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: originalInnerWidth,
    });
  });

  it("opens blank popup synchronously, submits step 8 FIBE payload, and redirects popup in BajajStep8Payment", async () => {
    const proposal = makeBajajProposal();
    mockedGetBajajProposalById.mockResolvedValue(proposal);
    mockedSaveBajajProposalStep.mockResolvedValue({
      status: "success",
      data: { fibe_url: "https://fibe.example/checkout/123" },
    });

    const mockPopup = {
      closed: false,
      close: jest.fn(),
      location: { href: "about:blank" },
    } as unknown as Window;
    const openSpy = jest.spyOn(window, "open").mockReturnValue(mockPopup);

    renderWithQuery(
      <BajajStep8Payment
        proposal={proposal}
        onBack={jest.fn()}
        onGoToStep4={jest.fn()}
        onPaymentConfirmed={jest.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Pay with Fibe" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Selected Insurer Flow:")).toBeInTheDocument();
    expect(within(dialog).getByText("Bajaj General")).toBeInTheDocument();
    expect(within(dialog).getByText(/Fibe EMI • BAJAJ/)).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("checkbox"));
    fireEvent.click(within(dialog).getByRole("button", { name: /Proceed to Pay/i }));

    await waitFor(() => {
      expect(openSpy).toHaveBeenCalledWith(
        "about:blank",
        "BajajPaymentChildWindow",
        expect.stringContaining("width=960")
      );
    });

    await waitFor(() => {
      expect(mockedSaveBajajProposalStep).toHaveBeenCalledWith(
        "bajaj-policy-1",
        expect.objectContaining({
          step: "8",
          payment_type: "FIBE",
          applicant_type: "Self",
          name: "RAJESH SHARMA",
          mobile: "9876543210",
          nominee_name: "PRIYA SHARMA",
          employment_type: "salaried",
        })
      );
    });

    await waitFor(() => {
      expect(mockPopup.location.href).toBe("https://fibe.example/checkout/123");
    });

    openSpy.mockRestore();
  });

  it("renders Fibe Success / Receipt view with DISBURSED badge, 4-column EMI strip, and receipt rows", () => {
    const { rerender } = render(
      <GcPayuSuccessCard
        brand="gc"
        receipt={{
          customerName: "RAJESH SHARMA",
          amount: 21240,
          transactionId: "FIBE-TXN-001",
          gatewayId: "LOAN-9001",
          paidAt: "2026-12-30T08:00:00Z",
          riskManager: "Rahul Sharma",
          paymentMode: "FIBE",
          fibeDetails: {
            fibe_esStatus: "ES_DISBURSED",
            fibe_order_status: "DISBURSED",
            fibe_emi_amount: "3540",
            fibe_emi_tenure: "6",
            fibe_downpayment_amount: "0",
            fibe_loan_id: "LOAN-9001",
            fibe_transaction_id: "FIBE-TXN-001",
            fibe_order_id: "ORD-7788",
            fibe_customer_refid: "CUST-REF-55",
          },
        }}
      />
    );

    expect(screen.getAllByText("DISBURSED").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("PREMIUM AMOUNT")).toBeInTheDocument();
    expect(screen.getByText("MONTHLY EMI")).toBeInTheDocument();
    expect(screen.getByText("TENURE")).toBeInTheDocument();
    expect(screen.getByText("DOWN PAYMENT")).toBeInTheDocument();
    expect(screen.getByText("6mo")).toBeInTheDocument();
    expect(screen.getByText("LOAN-9001")).toBeInTheDocument();
    expect(screen.getByText("FIBE-TXN-001")).toBeInTheDocument();
    expect(screen.getByText("ORD-7788")).toBeInTheDocument();
    expect(screen.getByText("CUST-REF-55")).toBeInTheDocument();
    expect(screen.getByText("Approved On")).toBeInTheDocument();

    // Pending status displays "Disbursement Pending"
    rerender(
      <GcPayuSuccessCard
        brand="bajaj"
        receipt={{
          customerName: "RAJESH SHARMA",
          amount: 21240,
          transactionId: "FIBE-TXN-002",
          gatewayId: "LOAN-9002",
          paidAt: "2026-12-30T08:00:00Z",
          riskManager: "Rahul Sharma",
          paymentMode: "FIBE",
          fibeDetails: {
            fibe_esStatus: "PENDING",
            fibe_order_status: "PENDING",
            fibe_application_no: "APP-4455",
          },
        }}
      />
    );
    expect(
      screen.getAllByText("Disbursement Pending").length
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("APP-4455")).toBeInTheDocument();
  });
});
