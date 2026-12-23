import { Suspense } from "react";
import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { PermissionFormClient } from "@/components/role-permission/permission-form-client";

export const metadata: Metadata = {
  title: "Configure Permission",
  description: "Create or update role-wide and person-wise permission rules.",
};

export default function CreatePermissionPage() {
  return (
    <ProtectedRoute
      allowedRoles={[SystemRole.ADMIN, SystemRole.SUPER_ADMIN]}
      redirectTo="/dashboard"
    >
      <Suspense fallback={null}>
        <PermissionFormClient mode="create" />
      </Suspense>
    </ProtectedRoute>
  );
}
