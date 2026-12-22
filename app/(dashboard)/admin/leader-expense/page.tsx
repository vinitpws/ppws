import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { LeaderPlaceholderPage } from "@/components/leader/shared/leader-placeholder-page";

export const metadata: Metadata = {
  title: "Leaders Expense",
  description: "Track and approve leader travel and operational expenses.",
};

export default function LeadersExpensePage() {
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
        title="Leaders Expense"
        description="Manage leader expense claims, reimbursements, and approval workflows."
        breadcrumbLabel="Leaders Expense"
        plannedFeatures={[
          "Travel & field expense claim submissions",
          "Multi-level manager approval workflow",
          "Receipt attachment & S3 verification",
          "Monthly reimbursement payout exports",
        ]}
      />
    </ProtectedRoute>
  );
}
