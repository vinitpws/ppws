import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { LeaderPlaceholderPage } from "@/components/leader/shared/leader-placeholder-page";

export const metadata: Metadata = {
  title: "Leaders Rankings",
  description: "Performance leaderboards and target attainment rankings.",
};

export default function LeadersRankingPage() {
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
        title="Leaders Rankings"
        description="Monitor top-performing leaders by premium volume, policy count, and persistence."
        breadcrumbLabel="Leaders Rankings"
        plannedFeatures={[
          "Monthly & YTD leaderboards",
          "Branch & zone-wise performance filters",
          "Target vs achievement progress tracking",
          "Contest & club qualification badges",
        ]}
      />
    </ProtectedRoute>
  );
}
