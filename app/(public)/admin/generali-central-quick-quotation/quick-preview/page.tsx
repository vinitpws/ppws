import type { Metadata } from "next";
import { GCQuickQuotationPreviewClient } from "@/components/quotation/quick/gc/gc-quick-preview-client";

export const metadata: Metadata = {
  title: "Generali Central Quick Preview | Prime Wealth Care",
};

export default function PublicGeneraliCentralQuickPreviewPage() {
  return <GCQuickQuotationPreviewClient isPublicMode />;
}
