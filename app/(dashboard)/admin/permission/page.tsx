import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { PermissionManagementClient } from "@/components/role-permission/permission-management-client";

export const metadata: Metadata = {
  title: "Permission Management",
  description: "Manage role-wide and person-wise permission overrides.",
};

export default function PermissionManagementPage() {
  return (
    <ProtectedRoute
      allowedRoles={[SystemRole.ADMIN, SystemRole.SUPER_ADMIN]}
      redirectTo="/dashboard"
    >
      <PermissionManagementClient />
    </ProtectedRoute>
  );
}
