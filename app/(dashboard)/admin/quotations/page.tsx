import { Metadata } from "next";
import { QuotationDashboardClient } from "@/components/quotation/quotation-dashboard-client";

export const metadata: Metadata = {
  title: "Quotation Dashboard",
  description:
    "View and manage full quotations, KPI counts, and start insurance proposals.",
};

export default function QuotationDashboardPage() {
  return <QuotationDashboardClient />;
}
