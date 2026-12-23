import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { ManagerFormClient } from "@/components/leader/managers/manager-form-client";

export const metadata: Metadata = {
  title: "Update Employee",
  description: "Update employee details, KYC documents, and bank information.",
};

export default function UpdateEmployeePage() {
  return (
    <ProtectedRoute
      allowedRoles={[
        SystemRole.ADMIN,
        SystemRole.SUPER_ADMIN,
        SystemRole.INVENTORY_MANAGER,
      ]}
      redirectTo="/dashboard"
    >
      <ManagerFormClient variant="employee" mode="update" />
    </ProtectedRoute>
  );
}
