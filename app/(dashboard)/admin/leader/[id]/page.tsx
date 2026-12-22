import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { LeaderDetailClient } from "@/components/leader/leaders/leader-detail-client";

export const metadata: Metadata = {
  title: "Leader Details",
  description: "View leader personal, employment, KYC, and bank details.",
};

export default function LeaderDetailPage() {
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
      <LeaderDetailClient />
    </ProtectedRoute>
  );
}
