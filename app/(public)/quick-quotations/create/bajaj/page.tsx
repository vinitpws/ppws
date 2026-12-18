import React, { Suspense } from "react";
import type { Metadata } from "next";
import { BajajQuickQuotationFormClient } from "@/components/quotation/quick/bajaj/bajaj-quick-form-client";

export const metadata: Metadata = {
  title: "Bajaj Quick Quotation | Prime Wealth Care",
};

export default function PublicBajajQuickQuotationPage() {
  return (
    <Suspense fallback={null}>
      <BajajQuickQuotationFormClient isPublicMode />
    </Suspense>
  );
}
