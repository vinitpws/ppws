import { Metadata } from "next";
import { GcProposalWizardClient } from "@/components/policy/gc/gc-proposal-wizard-client";
import { parseGcProposalViewStep } from "@/components/policy/gc/gc-proposal.utils";

export const metadata: Metadata = {
  title: "Generali Central Proposal",
  description:
    "9-step Generali Central health policy proposal creation, CKYC, payment, and issuance workflow.",
};

export default async function GeneraliCentralProposalPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ step?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const initialStep = parseGcProposalViewStep(query?.step);
  return (
    <GcProposalWizardClient
      policyUuid={id}
      mode="proposal"
      initialStep={initialStep}
    />
  );
}
