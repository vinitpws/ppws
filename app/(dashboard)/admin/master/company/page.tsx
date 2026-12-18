import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { CompanyDashboardClient } from "@/components/master/company-dashboard-client";

export const metadata: Metadata = {
  title: "Company Management",
  description:
    "Admin-only insurance company management, logos, zone heads, and status control.",
};

export default function CompanyDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={[SystemRole.ADMIN]} redirectTo="/dashboard">
      <CompanyDashboardClient />
    </ProtectedRoute>
  );
}
