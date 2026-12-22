import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { LeaderFormClient } from "@/components/leader/leaders/leader-form-client";

export const metadata: Metadata = {
  title: "Create Leader",
  description: "Register a new Prime Wealth Care leader.",
};

export default function CreateLeaderPage() {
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
      <LeaderFormClient mode="create" />
    </ProtectedRoute>
  );
}
