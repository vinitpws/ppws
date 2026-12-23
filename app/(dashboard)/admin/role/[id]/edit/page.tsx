import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { RoleFormClient } from "@/components/role-permission/role-form-client";

export const metadata: Metadata = {
  title: "Update Role",
  description: "Update role details and default accessible modules.",
};

export default function EditRolePage() {
  return (
    <ProtectedRoute
      allowedRoles={[SystemRole.ADMIN, SystemRole.SUPER_ADMIN]}
      redirectTo="/dashboard"
    >
      <RoleFormClient mode="edit" />
    </ProtectedRoute>
  );
}
