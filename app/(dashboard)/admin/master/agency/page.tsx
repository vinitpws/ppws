import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { AgencyDashboardClient } from "@/components/master/agency-dashboard-client";

export const metadata: Metadata = {
  title: "Agency Dashboard",
  description:
    "Admin-only agency management, licensing, branch mapping, and operational status control.",
};

export default function AgencyDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={[SystemRole.ADMIN]} redirectTo="/dashboard">
      <AgencyDashboardClient />
    </ProtectedRoute>
  );
}
