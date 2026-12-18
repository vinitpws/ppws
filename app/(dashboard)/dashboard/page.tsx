import { Metadata } from "next";
import { DashboardWorkspace } from "@/components/dashboard/dashboard-workspace";

export const metadata: Metadata = {
  title: "Dashboard",
  description:
    "Prime Wealth Care insurance portfolio, policy renewals, premium collection, and commission overview.",
};

export default function DashboardPage() {
  return <DashboardWorkspace />;
}
