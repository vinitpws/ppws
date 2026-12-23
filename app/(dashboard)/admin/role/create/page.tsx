import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { RoleFormClient } from "@/components/role-permission/role-form-client";

export const metadata: Metadata = {
  title: "Create Role",
  description: "Create a new system or custom role with default accessible modules.",
};

export default function CreateRolePage() {
  return (
    <ProtectedRoute
      allowedRoles={[SystemRole.ADMIN, SystemRole.SUPER_ADMIN]}
      redirectTo="/dashboard"
    >
      <RoleFormClient mode="create" />
    </ProtectedRoute>
  );
}
