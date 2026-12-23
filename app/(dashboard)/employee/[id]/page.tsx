import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { ManagerDetailClient } from "@/components/leader/managers/manager-detail-client";

export const metadata: Metadata = {
  title: "Employee Details",
  description: "View Employee profile, official dossier PDF, and KYC documents.",
};

export default function EmployeeDetailPage() {
  return (
    <ProtectedRoute
      allowedRoles={[
        SystemRole.ADMIN,
        SystemRole.SUPER_ADMIN,
        SystemRole.INVENTORY_MANAGER,
      ]}
      redirectTo="/dashboard"
    >
      <ManagerDetailClient variant="employee" />
    </ProtectedRoute>
  );
}
