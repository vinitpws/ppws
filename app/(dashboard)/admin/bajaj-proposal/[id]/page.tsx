import { Metadata } from "next";
import { BajajProposalWizardClient } from "@/components/policy/bajaj/bajaj-proposal-wizard-client";
import { parseBajajProposalViewStep } from "@/components/policy/bajaj/bajaj-proposal.utils";

export const metadata: Metadata = {
  title: "Bajaj Health Proposal",
  description:
    "9-step Bajaj General Health Insurance proposal creation, CKYC, payment, and policy issuance workflow.",
};

export default async function BajajProposalPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ step?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const initialStep = parseBajajProposalViewStep(query?.step);
  return (
    <BajajProposalWizardClient policyUuid={id} initialStep={initialStep} />
  );
}
