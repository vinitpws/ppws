import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { GcPaymentProofModal } from "@/components/policy/gc/steps/policy-details/gc-payment-proof-modal";
import { GcPayuSuccessCard } from "@/components/policy/gc/gc-payu-success-card";
import type { GcProposalRecord } from "@/types/gc-proposal";
import type { BajajProposalRecord } from "@/types/bajaj-proposal";

jest.mock("next/navigation", () => ({
  usePathname: () => "/admin/generali-central-proposal/test-id",
}));

jest.mock("@/queries/policy/gc-proposal.queries", () => ({
  useGcProposalQuery: () => ({
    data: null,
    isLoading: false,
  }),
}));

jest.mock("@/queries/policy/bajaj-proposal.queries", () => ({
  getBajajProposalById: jest.fn(),
}));

jest.mock("@/queries/policy/policy.queries", () => ({
  getRiskManagerNameByUuid: jest.fn().mockResolvedValue("Rahul Sharma"),
}));

jest.mock("@/components/policy/gc/steps/policy-details/gc-policy-animated-logo", () => ({
  PolicyAnimatedLogo: () => <div data-testid="policy-animated-logo" />,
}));

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const SAMPLE_UUID = "c673e0c7-0531-4445-9b6c-f4d84cda0bb4";

describe("GcPaymentProofModal", () => {
  it("renders Risk Manager directly under client name in the upper header and omits duplicate bottom row", () => {
    const proposal = {
      policy_uuid: SAMPLE_UUID,
      proposal_number: "PROP-GC-1001",
      raw: {
        insurance_company_name: "GENERALI CENTRAL INSURANCE COMPANY",
        payment_type: "PAYU",
        payment_status: "SUCCESS",
        payment_amount: 14500,
        customer_name: "Amit Patel",
        transaction_id: "TXN-889900",
        risk_manager_name: "Priya Mehta",
      },
      step1: {},
      step3: {
        company_name: "GENERALI CENTRAL INSURANCE COMPANY",
      },
    } as unknown as GcProposalRecord;

    renderWithQuery(
      <GcPaymentProofModal open={true} onOpenChange={jest.fn()} proposal={proposal} />
    );

    const clientLine = screen.getByText(/Payment for client/i);
    const rmLabel = screen.getByText("Risk Manager:");
    const rmValue = screen.getByText("Priya Mehta");

    expect(clientLine).toBeInTheDocument();
    expect(rmLabel).toBeInTheDocument();
    expect(rmValue).toBeInTheDocument();

    // Risk Manager appears after client line in DOM (right beneath it in the header)
    expect(
      clientLine.compareDocumentPosition(rmValue) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    // Bottom detail section no longer duplicates "Risk Manager / Agent" or "Risk Manager" row
    expect(screen.queryByText("Risk Manager / Agent")).not.toBeInTheDocument();
    expect(screen.getAllByText(/Risk Manager/i)).toHaveLength(1);
  });

  it("masks raw UUIDs from transaction, proposal/policy number, and risk manager fields", () => {
    const proposal = {
      policy_uuid: SAMPLE_UUID,
      raw: {
        insurance_company_name: "BAJAJ GENERAL INSURANCE COMPANY",
        payment_type: "BAGIC",
        payment_status: "SUCCESS",
        payment_amount: 9900,
        customer_name: "Neha Shah",
        transaction_id: SAMPLE_UUID,
        pg_transaction_id: SAMPLE_UUID,
        proposal_id: SAMPLE_UUID,
        risk_manager: SAMPLE_UUID,
      },
      step1: {},
      step3: {
        company_name: "BAJAJ GENERAL INSURANCE COMPANY",
      },
    } as unknown as GcProposalRecord;

    renderWithQuery(
      <GcPaymentProofModal
        open={true}
        onOpenChange={jest.fn()}
        proposal={proposal}
        brand="bajaj"
      />
    );

    expect(screen.getByText("Neha Shah")).toBeInTheDocument();
    expect(screen.queryByText(SAMPLE_UUID)).not.toBeInTheDocument();
  });

  it("renders Risk Manager under client name for Bajaj proposal in GcPaymentProofModal", () => {
    const bajajProposal = {
      policy_uuid: SAMPLE_UUID,
      policy_number: "OG-26-1001-8402-00001",
      bajaj_qno: "BQ-9911",
      raw: {
        insurance_company_name: "BAJAJ GENERAL INSURANCE COMPANY",
        payment_type: "BAGIC",
        payment_status: "SUCCESS",
        payment_amount: 12500,
        customer_name: "Rohan Desai",
        transaction_id: "BAJ-TXN-771",
      },
      step1: {
        risk_manager_name: "Karan Joshi",
      },
      step3: {
        company_name: "BAJAJ GENERAL INSURANCE COMPANY",
      },
      step41: {},
    } as unknown as BajajProposalRecord;

    renderWithQuery(
      <GcPaymentProofModal
        open={true}
        onOpenChange={jest.fn()}
        brand="bajaj"
        bajajProposal={bajajProposal}
      />
    );

    const clientLine = screen.getByText(/Payment for client/i);
    const rmValue = screen.getByText("Karan Joshi");
    expect(
      clientLine.compareDocumentPosition(rmValue) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(screen.getAllByText(/Risk Manager/i)).toHaveLength(1);
    expect(screen.queryByText(SAMPLE_UUID)).not.toBeInTheDocument();
  });

  it("renders Risk Manager under client name and strips UUIDs in Bajaj GcPayuSuccessCard", () => {
    render(
      <GcPayuSuccessCard
        brand="bajaj"
        receipt={{
          customerName: "Sonal Kapoor",
          amount: 18500,
          transactionId: SAMPLE_UUID,
          gatewayId: "PG-5522",
          proposalNumber: SAMPLE_UUID,
          paidAt: "2026-12-26T10:00:00Z",
          riskManager: "Vikram Rao",
        }}
      />
    );

    const clientLine = screen.getByText(/Payment for client/i);
    const rmValue = screen.getByText("Vikram Rao");
    expect(
      clientLine.compareDocumentPosition(rmValue) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(screen.getAllByText(/Risk Manager/i)).toHaveLength(1);
    expect(screen.queryByText(SAMPLE_UUID)).not.toBeInTheDocument();
    expect(screen.queryByText("Proposal Number")).not.toBeInTheDocument();
  });
});
