import { Suspense } from "react";
import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { PermissionFormClient } from "@/components/role-permission/permission-form-client";

export const metadata: Metadata = {
  title: "Edit Permission",
  description: "Edit saved permission matrix rule.",
};

export default function EditPermissionPage() {
  return (
    <ProtectedRoute
      allowedRoles={[SystemRole.ADMIN, SystemRole.SUPER_ADMIN]}
      redirectTo="/dashboard"
    >
      <Suspense fallback={null}>
        <PermissionFormClient mode="edit" />
      </Suspense>
    </ProtectedRoute>
  );
}
