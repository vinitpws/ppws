import { Metadata } from "next";
import { GcProposalWizardClient } from "@/components/policy/gc/gc-proposal-wizard-client";
import { parseGcProposalViewStep } from "@/components/policy/gc/gc-proposal.utils";

export const metadata: Metadata = {
  title: "Generali Central Manual Policy",
  description:
    "9-step Generali Central manual policy creation and verification workflow.",
};

export default async function GeneraliCentralManualPage({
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
      mode="manual"
      initialStep={initialStep}
    />
  );
}
