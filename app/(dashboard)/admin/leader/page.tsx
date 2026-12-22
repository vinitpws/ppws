import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { LeaderDashboardClient } from "@/components/leader/leaders/leader-dashboard-client";

export const metadata: Metadata = {
  title: "Leaders",
  description: "Manage regional leaders, hierarchy, KYC, and branch coverage.",
};

export default function LeadersPage() {
  return (
    <ProtectedRoute
      allowedRoles={[
        SystemRole.ADMIN,
        SystemRole.SUPER_ADMIN,
        SystemRole.INVENTORY_MANAGER,
        SystemRole.MARKETING_MANAGER,
      ]}
      redirectTo="/dashboard"
    >
      <LeaderDashboardClient />
    </ProtectedRoute>
  );
}
