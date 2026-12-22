import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { LeaderFormClient } from "@/components/leader/leaders/leader-form-client";

export const metadata: Metadata = {
  title: "Edit Leader",
  description: "Update leader profile, documents, and bank details.",
};

export default function EditLeaderPage() {
  return (
    <ProtectedRoute
      allowedRoles={[
        SystemRole.ADMIN,
        SystemRole.SUPER_ADMIN,
        SystemRole.INVENTORY_MANAGER,
        SystemRole.MARKETING_MANAGER,
      ]}
      redirectTo="/dashboard"
    >
      <LeaderFormClient mode="edit" />
    </ProtectedRoute>
  );
}
