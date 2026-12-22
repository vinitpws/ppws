import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { RiskManagerDashboardClient } from "@/components/leader/managers/risk-manager-dashboard-client";

export const metadata: Metadata = {
  title: "Risk Managers",
  description: "Manage Risk Managers, onboarding, and KYC compliance.",
};

export default function RiskManagersPage() {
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
      <RiskManagerDashboardClient />
    </ProtectedRoute>
  );
}
