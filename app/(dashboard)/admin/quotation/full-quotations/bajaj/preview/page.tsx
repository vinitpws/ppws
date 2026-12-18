import type { Metadata } from "next";
import { BajajFullQuotationPreviewClient } from "@/components/quotation/full/bajaj/bajaj-full-preview-client";

export const metadata: Metadata = {
  title: "Bajaj Full Quotation Preview | Prime Wealthcare",
};

export default function BajajFullQuotationPreviewSingularPage() {
  return <BajajFullQuotationPreviewClient />;
}
