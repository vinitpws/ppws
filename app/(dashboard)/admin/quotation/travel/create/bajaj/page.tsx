import React, { Suspense } from "react";
import type { Metadata } from "next";
import { BajajQuickQuotationFormClient } from "@/components/quotation/quick/bajaj/bajaj-quick-form-client";

export const metadata: Metadata = {
  title: "Bajaj Travel Quick Quotation | Prime Wealth Care",
};

export default function BajajTravelQuickQuotationPage() {
  return (
    <Suspense fallback={null}>
      <BajajQuickQuotationFormClient />
    </Suspense>
  );
}
