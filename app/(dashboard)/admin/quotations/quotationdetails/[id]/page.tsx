import { Metadata } from "next";
import { QuotationDetailClient } from "@/components/quotation/quotation-detail-client";

export const metadata: Metadata = {
  title: "Quotation Details",
  description:
    "View complete quotation customer details, coverage breakdown, insured members, and riders.",
};

export default function QuotationDetailsPage() {
  return <QuotationDetailClient />;
}
