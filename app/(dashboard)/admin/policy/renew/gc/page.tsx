import React, { Suspense } from "react";
import { Metadata } from "next";
import { GcRenewParent } from "@/components/policy/renew/gc/gc-renew-parent";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";

export const metadata: Metadata = {
  title: "Generali Central Policy Renewal",
  description:
    "Standard and Manual Policy Renewal workflow for Generali Central Health Insurance.",
};

export default function GcRenewPage() {
  return (
    <Suspense
      fallback={
        <BrandLoaderOverlay
          open
          text="Loading Renewal Module..."
          subtext="Preparing Generali Central renewal wizard"
        />
      }
    >
      <GcRenewParent />
    </Suspense>
  );
}
