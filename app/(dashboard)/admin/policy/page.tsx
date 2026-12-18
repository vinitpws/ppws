import { Metadata } from "next";
import { PolicyDashboardClient } from "@/components/policy/policy-dashboard-client";

export const metadata: Metadata = {
  title: "Policy Dashboard",
  description:
    "View, filter, clone, export, and manage insurance policies across insurers and risk managers.",
};

export default function PolicyDashboardPage() {
  return <PolicyDashboardClient />;
}
