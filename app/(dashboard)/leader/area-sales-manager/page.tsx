import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { LeaderPlaceholderPage } from "@/components/leader/shared/leader-placeholder-page";

export const metadata: Metadata = {
  title: "Area Sales Manager",
  description: "Area Sales Manager territory assignments and team overview.",
};

export default function AreaSalesManagerPage() {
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
        title="Area Sales Manager"
        description="Manage Area Sales Managers, territory clusters, and subordinate Sales/Risk Managers."
        breadcrumbLabel="Area Sales Manager"
        plannedFeatures={[
          "Area & territory cluster assignment",
          "Subordinate Sales & Risk Manager rollups",
          "Regional business volume dashboards",
          "Onboarding & KYC compliance tracking",
        ]}
      />
    </ProtectedRoute>
  );
}
