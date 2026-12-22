import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { LeaderPlaceholderPage } from "@/components/leader/shared/leader-placeholder-page";

export const metadata: Metadata = {
  title: "Leaders Master",
  description: "Leader master configuration and tier rules.",
};

export default function LeadersMasterPage() {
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
      <LeaderPlaceholderPage
        title="Leaders Master"
        description="Configure leader tiers, regional hierarchies, and operational master rules."
        breadcrumbLabel="Leaders Master"
        plannedFeatures={[
          "Leader designation & hierarchy configuration",
          "Target & quota tier templates",
          "Regional & branch jurisdiction mapping",
          "Automated promotion & tier rules",
        ]}
      />
    </ProtectedRoute>
  );
}
