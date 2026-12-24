import React, { Suspense } from "react";
import type { Metadata } from "next";
import { BajajQuickOrTravelEntry } from "@/components/quotation/quick/bajaj/bajaj-quick-or-travel-entry";

export const metadata: Metadata = {
  title: "Bajaj Quick Quotation | Prime Wealth Care",
};

export default function PublicBajajQuickQuotationPage() {
  return (
    <Suspense fallback={null}>
      <BajajQuickOrTravelEntry isPublicMode />
    </Suspense>
  );
}
