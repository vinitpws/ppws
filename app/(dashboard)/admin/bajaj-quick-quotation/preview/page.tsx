import type { Metadata } from "next";
import { BajajQuickQuotationPreviewClient } from "@/components/quotation/quick/bajaj/bajaj-quick-preview-client";

export const metadata: Metadata = {
  title: "Bajaj Quick Quotation Preview | Prime Wealth Care",
};

export default function BajajQuickQuotationPreviewPage() {
  return <BajajQuickQuotationPreviewClient />;
}
