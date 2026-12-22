import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { CommissionPlaceholderClient } from "@/components/commission/commission-placeholder-client";

export const metadata: Metadata = {
  title: "Commission Reports",
  description: "Brokerage analytics, TDS summaries, and advisor statements.",
};

export default function CommissionReportsPage() {
  return (
    <ProtectedRoute
      allowedRoles={[
        SystemRole.ADMIN,
        SystemRole.SUPER_ADMIN,
        SystemRole.FINANCE_MANAGER,
      ]}
      redirectTo="/dashboard"
    >
      <CommissionPlaceholderClient variant="reports" />
    </ProtectedRoute>
  );
}
