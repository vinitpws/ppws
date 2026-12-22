import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { ManagerFormClient } from "@/components/leader/managers/manager-form-client";

export const metadata: Metadata = {
  title: "Create Sales Manager",
  description: "Register a new Sales Manager.",
};

export default function CreateSaleManagerPage() {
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
      <ManagerFormClient variant="sales_manager" mode="create" />
    </ProtectedRoute>
  );
}
