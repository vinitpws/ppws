import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { ManagerDetailClient } from "@/components/leader/managers/manager-detail-client";

export const metadata: Metadata = {
  title: "Risk Manager Details",
  description: "View Risk Manager profile, dossier PDF, and KYC documents.",
};

export default function RiskManagerDetailPage() {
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
      <ManagerDetailClient variant="risk_manager" />
    </ProtectedRoute>
  );
}
