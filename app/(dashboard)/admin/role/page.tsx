import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { RoleManagementClient } from "@/components/role-permission/role-management-client";

export const metadata: Metadata = {
  title: "Role Management",
  description: "Configure roles and default module permissions.",
};

export default function RoleManagementPage() {
  return (
    <ProtectedRoute
      allowedRoles={[SystemRole.ADMIN, SystemRole.SUPER_ADMIN]}
      redirectTo="/dashboard"
    >
      <RoleManagementClient />
    </ProtectedRoute>
  );
}
