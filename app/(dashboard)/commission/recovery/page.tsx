import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { RecoveryDashboardClient } from "@/components/commission/recovery/recovery-dashboard-client";

export const metadata: Metadata = {
  title: "Commission Recovery",
  description: "Manage employee loans, TDS slabs, and advance recoveries.",
};

export default function RecoveryListPage() {
  return (
    <ProtectedRoute
      allowedRoles={[
        SystemRole.ADMIN,
        SystemRole.SUPER_ADMIN,
        SystemRole.FINANCE_MANAGER,
      ]}
      redirectTo="/dashboard"
    >
      <RecoveryDashboardClient />
    </ProtectedRoute>
  );
}
