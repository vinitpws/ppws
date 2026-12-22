import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { ManagerFormClient } from "@/components/leader/managers/manager-form-client";

export const metadata: Metadata = {
  title: "Update Sales Manager",
  description: "Update Sales Manager profile and onboarding steps.",
};

export default function UpdateSaleManagerPage() {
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
      <ManagerFormClient variant="sales_manager" mode="update" />
    </ProtectedRoute>
  );
}
