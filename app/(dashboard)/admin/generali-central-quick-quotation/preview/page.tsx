import type { Metadata } from "next";
import { GCQuickQuotationPreviewClient } from "@/components/quotation/quick/gc/gc-quick-preview-client";

export const metadata: Metadata = {
  title: "Generali Central Quick Quotation Preview | Prime Wealth Care",
};

export default function GeneraliCentralQuickQuotationPreviewPage() {
  return <GCQuickQuotationPreviewClient />;
}
