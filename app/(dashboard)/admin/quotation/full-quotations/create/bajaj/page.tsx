import React, { Suspense } from "react";
import type { Metadata } from "next";
import { BajajFullQuotationFormClient } from "@/components/quotation/full/bajaj/bajaj-full-form-client";

export const metadata: Metadata = {
  title: "Bajaj Full Quotation | Prime Wealthcare",
};

export default function BajajFullQuotationSingularRoutePage() {
  return (
    <Suspense fallback={null}>
      <BajajFullQuotationFormClient />
    </Suspense>
  );
}
