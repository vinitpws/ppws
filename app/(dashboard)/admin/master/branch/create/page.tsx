import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { BranchFormClient } from "@/components/master/branch-form-client";

export const metadata: Metadata = {
  title: "Create Branch",
  description: "Register a new Prime Wealth Care branch office.",
};

export default function CreateBranchPage() {
  return (
    <ProtectedRoute
      allowedRoles={[SystemRole.ADMIN, SystemRole.SUPER_ADMIN]}
      redirectTo="/dashboard"
    >
      <BranchFormClient mode="create" />
    </ProtectedRoute>
  );
}
