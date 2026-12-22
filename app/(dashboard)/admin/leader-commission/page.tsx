import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { LeaderPlaceholderPage } from "@/components/leader/shared/leader-placeholder-page";

export const metadata: Metadata = {
  title: "Leaders Commission",
  description: "Leader override commissions and settlement tracking.",
};

export default function LeadersCommissionPage() {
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
        title="Leaders Commission"
        description="Calculate and settle leader override commissions across team policies."
        breadcrumbLabel="Leaders Commission"
        plannedFeatures={[
          "Hierarchy override slab computation",
          "Monthly & quarterly payout statements",
          "TDS deduction & net settlement ledger",
          "CSV / PDF commission dossier export",
        ]}
      />
    </ProtectedRoute>
  );
}
