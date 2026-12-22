import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { ManagerDetailClient } from "@/components/leader/managers/manager-detail-client";

export const metadata: Metadata = {
  title: "Sales Manager Details",
  description: "View Sales Manager profile, dossier PDF, and KYC documents.",
};

export default function SaleManagerDetailPage() {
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
      <ManagerDetailClient variant="sales_manager" />
    </ProtectedRoute>
  );
}
