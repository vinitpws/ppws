import React, { Suspense } from "react";
import type { Metadata } from "next";
import { BajajTravelQuotation } from "@/components/quotation/travel/bajaj/BajajTravelQuotation";

export const metadata: Metadata = {
  title: "Bajaj Travel Quotation | Prime Wealth Care",
};

export default function PublicBajajTravelQuotationPage() {
  return (
    <Suspense fallback={null}>
      <BajajTravelQuotation isPublicMode />
    </Suspense>
  );
}
