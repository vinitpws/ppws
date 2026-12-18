import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { BranchFormClient } from "@/components/master/branch-form-client";

export const metadata: Metadata = {
  title: "Update Branch",
  description: "Update existing Prime Wealth Care branch office details.",
};

export default function EditBranchPage() {
  return (
    <ProtectedRoute
      allowedRoles={[SystemRole.ADMIN, SystemRole.SUPER_ADMIN]}
      redirectTo="/dashboard"
    >
      <BranchFormClient mode="edit" />
    </ProtectedRoute>
  );
}
