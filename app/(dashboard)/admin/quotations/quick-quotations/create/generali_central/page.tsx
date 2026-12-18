import React, { Suspense } from "react";
import type { Metadata } from "next";
import { GCQuickQuotationFormClient } from "@/components/quotation/quick/gc/gc-quick-form-client";

export const metadata: Metadata = {
  title: "Generali Central Quick Quotation | Prime Wealth Care",
};

export default function GCQuickQuotationCreatePage() {
  return (
    <Suspense fallback={null}>
      <GCQuickQuotationFormClient />
    </Suspense>
  );
}
