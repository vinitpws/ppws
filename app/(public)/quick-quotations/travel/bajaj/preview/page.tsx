import React, { Suspense } from "react";
import type { Metadata } from "next";
import { TravelQuotePreview } from "@/components/quotation/travel/bajaj/TravelQuotePreview";

export const metadata: Metadata = {
  title: "Bajaj Travel Quotation Preview | Prime Wealth Care",
};

export default function PublicBajajTravelPreviewPage() {
  return (
    <Suspense fallback={null}>
      <TravelQuotePreview isPublicMode />
    </Suspense>
  );
}
