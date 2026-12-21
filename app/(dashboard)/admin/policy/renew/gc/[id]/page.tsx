import React, { Suspense } from "react";
import { Metadata } from "next";
import { GcRenewParent } from "@/components/policy/renew/gc/gc-renew-parent";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";

export const metadata: Metadata = {
  title: "Generali Central Policy Renewal",
  description:
    "Resume Standard or Manual Policy Renewal workflow for Generali Central Health Insurance.",
};

export default async function GcRenewWithIdPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense
      fallback={
        <BrandLoaderOverlay
          open
          text="Loading Renewal Details..."
          subtext="Fetching existing policy renewal record"
        />
      }
    >
      <GcRenewParent routePolicyUuid={id} />
    </Suspense>
  );
}
