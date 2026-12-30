import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { GcPolicyPaymentAndAddressSection } from "@/components/policy/gc/steps/policy-details/gc-policy-payment-card";
import { BajajStep9PolicySummary } from "@/components/policy/bajaj/steps/bajaj-step9-summary";
import { BajajStep5ManualPolicy } from "@/components/policy/bajaj/steps/bajaj-step41-manual";
import { Step9MemberCard } from "@/components/policy/bajaj/steps/step9-member-card";
import { BajajMemberNonStpSummaryBox } from "@/components/policy/bajaj/steps/bajaj-nonstp-summary-box";
import { createEmptyBajajMember } from "@/components/policy/bajaj/bajaj-proposal.utils";
import type { BajajProposalRecord } from "@/types/bajaj-proposal";
import type { GcStep2AddressValues, GcStep41Values } from "@/types/gc-proposal";

jest.mock("next/navigation", () => ({
  usePathname: () => "/admin/bajaj-proposal/test-id",
}));

jest.mock("@/queries/policy/bajaj-proposal.queries", () => ({
  checkBajajScrutinyStatus: jest.fn(),
  fetchBajajPolicyPdf: jest.fn(),
  useBajajUploadMutation: () => ({ mutateAsync: jest.fn(), isPending: false }),
  useBajajDeleteDocMutation: () => ({ mutateAsync: jest.fn(), isPending: false }),
}));

jest.mock("@/queries/policy/policy.queries", () => ({
  getRiskManagerNameByUuid: jest.fn().mockResolvedValue("Rahul Sharma"),
}));

jest.mock("@/components/policy/gc/steps/policy-details/gc-firecracker-celebration", () => ({
  GcFirecrackerCelebration: () => null,
}));

jest.mock("@/components/policy/gc/steps/policy-details/gc-policy-animated-logo", () => ({
  PolicyAnimatedLogo: () => <div data-testid="policy-animated-logo" />,
}));

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const emptyGcStep2: GcStep2AddressValues = {
  home: { flat_house_no: "12", area: "MG Road", landmark: "", city: "Mumbai", state: "MH", pincode: "400001" },
  work: { flat_house_no: "45", area: "BKC", landmark: "", city: "Mumbai", state: "MH", pincode: "400051" },
  same_as_home: false,
  reference_name: "",
  reference_mobile: "",
};

const emptyGcStep41: GcStep41Values = {
  premium_amount: "15000",
  payment_type: "FIBE",
  transaction_id: "TXN-FIBE-1",
  payment_screenshot: "",
  payment_screenshot_url: "",
  order_id: "ORD-1",
  emi_amount: "2500",
  downpayment_amount: "0",
  emi_tenure: "6",
  loan_id: "LN-1",
  policy_number: "FHA-10-26-0000400-00-000",
  start_date: { day: "01", month: "01", year: "2026" },
  end_date: { day: "31", month: "12", year: "2026" },
  login_date: { day: "01", month: "01", year: "2026" },
};

function makeBajajProposal(overrides: Partial<BajajProposalRecord> = {}): BajajProposalRecord {
  const baseMember = createEmptyBajajMember(0);
  baseMember.first_name = "AMIT";
  baseMember.last_name = "SHARMA";
  baseMember.sum_insured = "500000";

  return {
    policy_uuid: "uuid-1",
    proposal_number: "PROP-BAJ-1",
    policy_number: "OG-26-1001-8402-00001",
    bajaj_qno: "Q-123",
    current_step: 9,
    self_covered: true,
    is_manual: false,
    is_issued: true,
    is_kyc_done: true,
    payment_status: "PENDING",
    step1: {
      client_member_uuid: "",
      client_status: "NEW",
      business_type: "NEW",
      plan_type: "FAMILY",
      first_name: "AMIT",
      middle_name: "",
      last_name: "SHARMA",
      group_type: "existing",
      group_uuid: "",
      group_name: "",
      group_code: "",
      disable_group: false,
      company_email: "amit@example.com",
      mobile: "9876543210",
      pincode: "400001",
      gender: "M",
      marital_status: "M",
      dob: { day: "01", month: "01", year: "1990" },
      anniversary_date: { day: "", month: "", year: "" },
      risk_manager_uuid: "",
      risk_manager_name: "Rahul Sharma",
    },
    step2: {
      home_flat_no: "12",
      home_area: "MG Road",
      home_landmark: "",
      home_city: "Mumbai",
      home_state: "MH",
      home_pincode: "400001",
      work_flat_no: "45",
      work_area: "BKC",
      work_landmark: "",
      work_city: "Mumbai",
      work_state: "MH",
      work_pincode: "400051",
      same_as_home: false,
      zone: "A",
      zone_label: "Zone A",
      reference_name: "",
      reference_mobile_number: "",
    },
    step3: {
      company_name: "BAJAJ GENERAL INSURANCE COMPANY",
      product_uuid: "",
      product_name: "My Health Care Plan",
      sub_product_uuid: "",
      sub_product_name: "Plan 1",
      agency_uuid: "",
      pre_installment: "1",
      ped_waiting_period: "36",
      specific_disease_waiting: "12",
      bajaj_qno: "Q-123",
      roomRent: "Actual",
      voluntary_aggregate_deductible: "",
      voluntary_co_pay: "",
      consumable: "N",
      super_cumulative_bonus_options: "",
      cumulative_bonus_options: "NA",
      procedure_wise_sub_limit: "N",
      double_sum_insured_benefit: "N",
      pre_hospitalization: "60",
      post_hospitalization: "90",
      portability: {
        previousPolicyNumber: "",
        insurerName: "",
        previousPolicyStartDate: "",
        previousPolicyExpiryDate: "",
        sumInsuredInPreviousPolicy: "",
        cumulativeBonusInPreviousPolicy: "",
        noOfClaims: "",
        reasons_for_porting: "",
        other_reson_for_change: "",
      },
    },
    members: [baseMember],
    policy_rider_flags: {},
    policy_medical_conditions: {
      asthma: false,
      diabetes: false,
      hypertension: false,
      cholesterol: false,
      obesity: false,
      hypothyroidism: false,
      noneOfTheAbove: true,
    },
    step41: {
      policy_number: "OG-26-1001-8402-00001",
      basic_premium: "14000",
      premium_amount: "16520",
      payment_type: "FIBE",
      transaction_id: "TXN-1001",
      start_date: { day: "01", month: "01", year: "2026" },
      end_date: { day: "31", month: "12", year: "2026" },
      login_date: { day: "01", month: "01", year: "2026" },
      payment_screenshot: "",
      payment_screenshot_url: "",
      customer_ref_id: "LN-900",
      emi_amount: "2750",
      downpayment_amount: "0",
      emi_tenure: "6",
    },
    step5_data: null,
    step6: {
      verified: true,
      status: "VERIFIED",
      kyc_mobile_no: "9876543210",
      kyc_first_name: "AMIT",
      kyc_middle_name: "",
      kyc_last_name: "SHARMA",
      kyc_premium_amount: "16520",
      kyc_quotation_no: "Q-123",
      kyc_has_aadhaar: "yes",
      kyc_id_type: "AADHAAR",
      kyc_aadhaar_no: "",
      kyc_pan_no: "",
      kyc_doc_type: "AADHAAR",
      kyc_document_base64: "",
      otp_id: "",
      premiumFrequency: "B",
    },
    step7_payment: null,
    raw: {},
    ...overrides,
  };
}

describe("Payment Gateway Status across GC & Bajaj views", () => {
  it("renders Fibe ES_DISBURSED with green styling in GC Payment Card", () => {
    render(
      <GcPolicyPaymentAndAddressSection
        step2={emptyGcStep2}
        step41={emptyGcStep41}
        raw={{ payment_type: "FIBE", fibe_esStatus: "DISBURSED" }}
        paymentMode="FIBE"
        paymentStatus="PENDING"
        paymentAmount={15000}
        transactionId="TXN-FIBE-1"
        paymentDate="01 Jan 2026"
        paymentScreenshotUrl=""
        onPreview={jest.fn()}
        onOpenPaymentProof={jest.fn()}
      />
    );

    expect(screen.getByText("Payment Gateway Status")).toBeInTheDocument();
    const badges = screen.getAllByText("ES_DISBURSED");
    expect(badges.length).toBeGreaterThanOrEqual(2);
    expect(badges[0].className).toContain("emerald");
  });

  it("renders amber styling for PENDING/FAILED/CANCELLED/REJECTED in GC Payment Card", () => {
    render(
      <GcPolicyPaymentAndAddressSection
        step2={emptyGcStep2}
        step41={emptyGcStep41}
        raw={{ payment_type: "FIBE", es_status: "PENDING" }}
        paymentMode="FIBE"
        paymentStatus="PENDING"
        paymentAmount={15000}
        transactionId="TXN-FIBE-1"
        paymentDate="01 Jan 2026"
        paymentScreenshotUrl=""
        onPreview={jest.fn()}
        onOpenPaymentProof={jest.fn()}
      />
    );

    const badges = screen.getAllByText("PENDING");
    expect(badges.length).toBeGreaterThanOrEqual(2);
    expect(badges[0].className).toContain("amber");
  });

  it("renders resolved Fibe Payment Gateway Status in BajajStep9PolicySummary", () => {
    const proposal = makeBajajProposal({
      payment_status: "PENDING",
      raw: {
        payment_type: "FIBE",
        fibe_esStatus: "ES_DISBURSED",
        members: [],
      },
    });

    renderWithQuery(
      <BajajStep9PolicySummary
        proposal={proposal}
        onRefreshProposal={jest.fn().mockResolvedValue(undefined)}
        onBackToPolicies={jest.fn()}
      />
    );

    expect(screen.getByText("Payment Gateway Status")).toBeInTheDocument();
    const badges = screen.getAllByText("ES_DISBURSED");
    expect(badges.length).toBeGreaterThanOrEqual(3);
    expect(badges[0].className).toContain("emerald");
  });

  it("renders amber Payment Gateway Status for rejected/cancelled Fibe in BajajStep5ManualPolicy details", () => {
    const proposal = makeBajajProposal({
      payment_status: "PENDING",
      raw: {
        payment_type: "FIBE",
        payment_status: "CANCELLED",
        fibe_esStatus: "ES_DISBURSED",
      },
    });

    render(
      <BajajStep5ManualPolicy
        proposal={proposal}
        values={proposal.step41}
        forceView="details"
        onChange={jest.fn()}
        onBack={jest.fn()}
        onSubmitManual={jest.fn().mockResolvedValue(undefined)}
        onGoToPolicyList={jest.fn()}
        isSaving={false}
      />
    );

    expect(screen.getByText("Payment Gateway Status")).toBeInTheDocument();
    const badge = screen.getByText("CANCELLED");
    expect(badge.className).toContain("amber");
  });
});

describe("Bajaj Step9MemberCard & BajajMemberNonStpSummaryBox PED Section", () => {
  it("renders PED Declared (N), waiting periods, condition code badges, and formatted remarks when merged across sources", () => {
    const member = createEmptyBajajMember(0);
    member.first_name = "ROHAN";
    member.last_name = "MEHTA";
    member.sum_insured = "500000";

    const rawMember = {
      ped: {
        ped_details: "1:D,CD,OTHER:1:D,CD,OTHER: , 3.Do take insulin ; ",
      },
    };

    render(
      <Step9MemberCard
        member={member}
        rawMember={rawMember}
        index={0}
        pedWaitingPeriod="36"
        specificDiseaseWaiting="12"
        showSensitive={false}
        isExpanded={true}
        onToggleExpand={jest.fn()}
        onPreview={jest.fn()}
      />
    );

    expect(screen.getByText("PED Declared (1)")).toBeInTheDocument();
    expect(
      screen.getByText(/Pre-Existing Diseases \(PED\) & Medical Declarations/i)
    ).toBeInTheDocument();
    expect(screen.getByText("PED Waiting: 36 Months")).toBeInTheDocument();
    expect(screen.getByText("Specific Waiting: 12 Months")).toBeInTheDocument();

    expect(
      screen.getByText("Pre-Existing Diseases / Ailments")
    ).toBeInTheDocument();
    expect(screen.getByText("D")).toBeInTheDocument();
    expect(screen.getByText("Diabetes")).toBeInTheDocument();
    expect(screen.getByText("CD")).toBeInTheDocument();
    expect(screen.getByText("Cholesterol Disorder")).toBeInTheDocument();
    expect(screen.getByText("OTHER")).toBeInTheDocument();
    expect(screen.getByText("Other diseases")).toBeInTheDocument();

    expect(screen.getByText("3. Do take insulin")).toBeInTheDocument();
    expect(screen.queryByText(/1:D,CD,OTHER:/)).not.toBeInTheDocument();
  });

  it("renders No PED badge and empty-state message when no PED is declared", () => {
    const member = createEmptyBajajMember(0);
    member.first_name = "PRIYA";
    member.last_name = "PATEL";

    render(
      <Step9MemberCard
        member={member}
        index={0}
        showSensitive={false}
        isExpanded={true}
        onToggleExpand={jest.fn()}
        onPreview={jest.fn()}
      />
    );

    expect(screen.getByText("No PED")).toBeInTheDocument();
    expect(
      screen.getByText("No Pre-Existing Diseases or Medical Conditions Declared")
    ).toBeInTheDocument();
    expect(screen.queryByText(/PED Waiting:/)).not.toBeInTheDocument();
  });

  it("renders code tags and formatted remarks in BajajMemberNonStpSummaryBox", () => {
    const member = createEmptyBajajMember(0);
    member.has_pre_existing_disease = "Y";
    member.medical_questions = {
      q1_ailments: {
        answer: "Y",
        selected_codes: ["H", "O"],
        details: "1:H,O: ; 1.BP controlled , , 2.Diet plan : ",
      },
    };

    render(<BajajMemberNonStpSummaryBox member={member} />);

    expect(screen.getByText("H")).toBeInTheDocument();
    expect(screen.getByText("Hypertension")).toBeInTheDocument();
    expect(screen.getByText("O")).toBeInTheDocument();
    expect(screen.getByText("Obesity")).toBeInTheDocument();
    expect(
      screen.getByText("1. BP controlled, 2. Diet plan")
    ).toBeInTheDocument();
  });
});
