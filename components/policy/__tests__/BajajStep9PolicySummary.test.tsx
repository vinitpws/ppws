import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { BajajStep9PolicySummary } from "@/components/policy/bajaj/steps/bajaj-step9-summary";
import { BajajStep7InsuredMembers } from "@/components/policy/bajaj/steps/bajaj-step7-insured-members";
import {
  checkIsSelfCovered,
  createEmptyBajajMember,
  isProposerMember,
} from "@/components/policy/bajaj/bajaj-proposal.utils";
import type { BajajProposalRecord } from "@/types/bajaj-proposal";

jest.mock("next/navigation", () => ({
  usePathname: () => "/admin/bajaj-proposal/test-id",
}));

jest.mock("@/queries/policy/bajaj-proposal.queries", () => ({
  checkBajajScrutinyStatus: jest.fn(),
  fetchBajajPolicyPdf: jest.fn(),
}));

jest.mock("@/queries/policy/policy.queries", () => ({
  getRiskManagerNameByUuid: jest.fn().mockResolvedValue("Rahul Sharma"),
}));

jest.mock(
  "@/components/policy/gc/steps/policy-details/gc-firecracker-celebration",
  () => ({
    GcFirecrackerCelebration: () => null,
  })
);

jest.mock(
  "@/components/policy/gc/steps/policy-details/gc-policy-animated-logo",
  () => ({
    PolicyAnimatedLogo: () => <div data-testid="policy-animated-logo" />,
  })
);

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>
  );
}

function makeProposal(overrides: Partial<BajajProposalRecord> = {}): BajajProposalRecord {
  const proposer = createEmptyBajajMember(0);
  proposer.id = "m-prop";
  proposer.first_name = "RAJESH";
  proposer.last_name = "MEHTA";
  proposer.relation = "PROPOSER";
  proposer.is_head = true;
  proposer.is_proposer_only = true;
  proposer.gender = "M";
  proposer.marital_status = "M";
  proposer.dob = { day: "10", month: "05", year: "1982" };
  proposer.mobile_number = "9876500001";
  proposer.email = "rajesh@example.com";

  const spouse = createEmptyBajajMember(1);
  spouse.id = "m-spouse";
  spouse.first_name = "SUNITA";
  spouse.last_name = "MEHTA";
  spouse.relation = "SPOUSE";
  spouse.is_head = false;
  spouse.is_proposer_only = false;
  spouse.gender = "F";
  spouse.marital_status = "M";
  spouse.dob = { day: "15", month: "08", year: "1985" };
  spouse.sum_insured = "500000";
  spouse.height = "162";
  spouse.weight = "58";
  spouse.occupation = "Salaried";
  spouse.nominee_name = "RAJESH MEHTA";
  spouse.nominee_relation = "SPOUSE";

  return {
    policy_uuid: "uuid-bajaj-step9",
    proposal_number: "PROP-BAJ-9",
    policy_number: "OG-26-1001-8402-00099",
    bajaj_qno: "Q-999",
    current_step: 9,
    self_covered: false,
    is_manual: false,
    is_issued: true,
    is_kyc_done: true,
    payment_status: "SUCCESS",
    step1: {
      client_member_uuid: "",
      client_status: "NEW",
      business_type: "NEW",
      plan_type: "FAMILY",
      first_name: "RAJESH",
      middle_name: "",
      last_name: "MEHTA",
      group_type: "existing",
      group_uuid: "",
      group_name: "",
      group_code: "",
      disable_group: false,
      company_email: "rajesh@example.com",
      mobile: "9876500001",
      pincode: "400001",
      gender: "M",
      marital_status: "M",
      dob: { day: "10", month: "05", year: "1982" },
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
      bajaj_qno: "Q-999",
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
    members: [proposer, spouse],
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
      policy_number: "OG-26-1001-8402-00099",
      basic_premium: "14000",
      premium_amount: "16520",
      payment_type: "BAGIC",
      transaction_id: "TXN-1001",
      start_date: { day: "01", month: "01", year: "2026" },
      end_date: { day: "31", month: "12", year: "2026" },
      login_date: { day: "01", month: "01", year: "2026" },
      payment_screenshot: "",
      payment_screenshot_url: "",
      customer_ref_id: "",
      emi_amount: "",
      downpayment_amount: "",
      emi_tenure: "",
    },
    step5_data: null,
    step6: {
      verified: true,
      status: "VERIFIED",
      kyc_mobile_no: "9876500001",
      kyc_first_name: "RAJESH",
      kyc_middle_name: "",
      kyc_last_name: "MEHTA",
      kyc_premium_amount: "16520",
      kyc_quotation_no: "Q-999",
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

describe("checkIsSelfCovered & isProposerMember helpers", () => {
  it("detects non-self-covered when isselfcover === 'N', selfcoveredflag === 'N', or is_proposer === 'Y'", () => {
    expect(checkIsSelfCovered({ isselfcover: "N" })).toBe(false);
    expect(checkIsSelfCovered({ selfcoveredflag: "N" })).toBe(false);
    expect(checkIsSelfCovered({}, { is_proposer: "Y" })).toBe(false);
    expect(
      checkIsSelfCovered({ members: [{ bajaj_json_members: { is_proposer: "Y" } }] })
    ).toBe(false);
    expect(checkIsSelfCovered({ isselfcover: "Y", selfcoveredflag: "Y" })).toBe(
      true
    );
  });

  it("partitions proposer-only members accurately", () => {
    expect(isProposerMember({ isselfcover: "N" }, 1, true)).toBe(true);
    expect(isProposerMember({ is_proposer: "Y" }, 1, true)).toBe(true);
    expect(
      isProposerMember({ bajaj_json_members: { is_proposer: "Y" } }, 1, true)
    ).toBe(true);
    expect(isProposerMember({ relation: "PROPOSER" }, 1, true)).toBe(true);
    expect(isProposerMember({ relation: "SELF", is_head: true }, 0, false)).toBe(
      true
    );
    expect(isProposerMember({ relation: "SPOUSE", is_head: false }, 1, false)).toBe(
      false
    );
  });
});

describe("BajajStep9PolicySummary Proposer-Only vs Self-Covered", () => {
  it("handles isselfcover: 'N' with SP Details, proposer separation, and insured count excluding proposer", () => {
    const proposal = makeProposal({
      self_covered: false,
      raw: {
        isselfcover: "N",
        sp_name: "Vikram SP",
        sp_code: "SP-4421",
        sp_email: "sp@bajaj.example",
        sp_mobile: "9988776655",
        members: [
          {
            member_name: "RAJESH MEHTA",
            isselfcover: "N",
            is_proposer: "Y",
            relation: "SELF",
          },
          {
            member_name: "SUNITA MEHTA",
            isselfcover: "Y",
            relation: "SPOUSE",
          },
        ],
      },
    });

    renderWithQuery(
      <BajajStep9PolicySummary
        proposal={proposal}
        onRefreshProposal={jest.fn().mockResolvedValue(undefined)}
        onBackToPolicies={jest.fn()}
      />
    );

    // Self Covered InfoCell in Policy Details
    expect(screen.getByText("Self Covered")).toBeInTheDocument();
    expect(screen.getByText("No (Proposer Only)")).toBeInTheDocument();

    // SP Details card rendered above Proposer Details
    const spHeading = screen.getByText("SP Details");
    const proposerHeading = screen.getByText("Proposer Details");
    expect(spHeading).toBeInTheDocument();
    expect(screen.getByText("Vikram SP")).toBeInTheDocument();
    expect(screen.getByText("SP-4421")).toBeInTheDocument();
    expect(screen.getByText("sp@bajaj.example")).toBeInTheDocument();
    expect(screen.getByText("9988776655")).toBeInTheDocument();
    expect(
      spHeading.compareDocumentPosition(proposerHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    // Proposer Details badge
    const proposerBadges = screen.getAllByText(
      "Proposer not included in insured person"
    );
    expect(proposerBadges.length).toBeGreaterThanOrEqual(2);

    // Insured Members header shows count excluding proposer (1) + exclusion badge + (Floater)
    expect(screen.getByText(/Insured Members \(1\)/)).toBeInTheDocument();
    expect(
      screen.getByText("Proposer not included in insured coverage")
    ).toBeInTheDocument();
    expect(screen.getByText("(Floater)")).toBeInTheDocument();

    // Proposer-only card: P avatar, dashed amber border, None (Proposer Only), KYC + Personal visible, Vitals/Nominee hidden
    expect(screen.getByText("P")).toBeInTheDocument();
    expect(screen.getByText("None (Proposer Only)")).toBeInTheDocument();
    expect(screen.getByText("PROPOSER (Not Covered)")).toBeInTheDocument();

    // Insured member card (index 1, defaulted collapsed until clicked) has Insured Person 1 badge
    expect(screen.getByText("Insured Person 1")).toBeInTheDocument();
    expect(screen.queryByText("Primary Insured")).not.toBeInTheDocument();
    expect(screen.queryByText("Vitals & Occupation")).not.toBeInTheDocument();

    // Expanding the insured member reveals Vitals & Occupation + Nominee Details
    fireEvent.click(screen.getByText("Insured Person 1"));
    expect(screen.getByText("Vitals & Occupation")).toBeInTheDocument();
    expect(screen.getByText(/Nominee Details:/)).toBeInTheDocument();
  });

  it("handles isselfcover: 'Y' with green Proposer & Insured Person badge and insured count including proposer", () => {
    const selfMember = createEmptyBajajMember(0);
    selfMember.id = "m-self";
    selfMember.first_name = "ANIL";
    selfMember.last_name = "KAPOOR";
    selfMember.relation = "SELF";
    selfMember.is_head = true;
    selfMember.is_proposer_only = false;
    selfMember.sum_insured = "500000";
    selfMember.height = "174";
    selfMember.weight = "72";
    selfMember.occupation = "Business";
    selfMember.nominee_name = "MEENA KAPOOR";
    selfMember.nominee_relation = "SPOUSE";

    const spouseMember = createEmptyBajajMember(1);
    spouseMember.id = "m-spouse-2";
    spouseMember.first_name = "MEENA";
    spouseMember.last_name = "KAPOOR";
    spouseMember.relation = "SPOUSE";
    spouseMember.is_head = false;
    spouseMember.is_proposer_only = false;
    spouseMember.sum_insured = "500000";

    const proposal = makeProposal({
      self_covered: true,
      members: [selfMember, spouseMember],
      step1: {
        ...makeProposal().step1,
        plan_type: "INDIVIDUAL",
        first_name: "ANIL",
        last_name: "KAPOOR",
      },
      raw: {
        isselfcover: "Y",
        selfcoveredflag: "Y",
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

    expect(screen.getByText("Yes (Covered)")).toBeInTheDocument();
    expect(screen.getByText("Proposer & Insured Person")).toBeInTheDocument();
    expect(screen.getByText(/Insured Members \(2\)/)).toBeInTheDocument();
    expect(screen.getByText("each")).toBeInTheDocument();
    expect(
      screen.queryByText("Proposer not included in insured coverage")
    ).not.toBeInTheDocument();
    expect(screen.queryByText("SP Details")).not.toBeInTheDocument();

    expect(screen.getByText("Insured Person 1")).toBeInTheDocument();
    expect(screen.getByText("Primary Insured")).toBeInTheDocument();
    expect(screen.getByText("Insured Person 2")).toBeInTheDocument();

    // First insured card is expanded by default and shows Vitals & Nominee
    expect(screen.getByText("Vitals & Occupation")).toBeInTheDocument();
    expect(screen.getByText(/Nominee Details:/)).toBeInTheDocument();
  });

  it("aligns Step 7 BajajStep7InsuredMembers highlighting for proposer-only and insured persons", () => {
    const proposal = makeProposal({
      self_covered: false,
      raw: { isselfcover: "N" },
    });

    render(
      <BajajStep7InsuredMembers
        proposal={proposal}
        isOpen={true}
        onToggle={jest.fn()}
      />
    );

    expect(screen.getByText(/Insured Members \(1\)/)).toBeInTheDocument();
    expect(
      screen.getByText("Proposer not included in insured coverage")
    ).toBeInTheDocument();
    expect(screen.getByText("P")).toBeInTheDocument();
    expect(
      screen.getByText("Proposer not included in insured person")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Coverage: None (Proposer Only)")
    ).toBeInTheDocument();
    expect(screen.getByText("Insured Person 1")).toBeInTheDocument();
    expect(screen.getByText(/Sum Insured: ₹5,00,000/)).toBeInTheDocument();
  });
});
