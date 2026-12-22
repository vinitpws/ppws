import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { CommissionDashboardClient } from "@/components/commission/master/commission-dashboard-client";

export const metadata: Metadata = {
  title: "Commission Master",
  description: "Configure receivable and payable insurance commission rules.",
};

export default function CommissionMasterAliasPage() {
  return (
    <ProtectedRoute
      allowedRoles={[
        SystemRole.ADMIN,
        SystemRole.SUPER_ADMIN,
        SystemRole.FINANCE_MANAGER,
      ]}
      redirectTo="/dashboard"
    >
      <CommissionDashboardClient />
    </ProtectedRoute>
  );
}
