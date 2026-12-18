import type { Metadata } from "next";
import { QuickQuotationCompanyClient } from "@/components/quotation/quick/company-selection-client";

export const metadata: Metadata = {
  title: "Quick Quotation | Prime Wealth Care",
};

export default function PublicQuickQuotationCompanyPage() {
  return <QuickQuotationCompanyClient isPublicMode />;
}
