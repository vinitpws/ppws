import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { SaleManagerDashboardClient } from "@/components/leader/managers/sale-manager-dashboard-client";

export const metadata: Metadata = {
  title: "Sales Managers",
  description: "Manage Sales Managers and assigned Risk Manager teams.",
};

export default function LeaderSaleManagerAliasPage() {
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
      <SaleManagerDashboardClient />
    </ProtectedRoute>
  );
}
