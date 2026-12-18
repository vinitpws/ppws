import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { BranchDashboardClient } from "@/components/master/branch-dashboard-client";

export const metadata: Metadata = {
  title: "Branch Dashboard",
  description: "Manage and monitor all Prime Wealth Care branch offices.",
};

export default function BranchDashboardPage() {
  return (
    <ProtectedRoute
      allowedRoles={[SystemRole.ADMIN, SystemRole.SUPER_ADMIN]}
      redirectTo="/dashboard"
    >
      <BranchDashboardClient />
    </ProtectedRoute>
  );
}
