import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { CommissionPlaceholderClient } from "@/components/commission/commission-placeholder-client";

export const metadata: Metadata = {
  title: "Commission Payouts",
  description: "Advisor commission payout batches and settlement disbursements.",
};

export default function CommissionPayoutsPage() {
  return (
    <ProtectedRoute
      allowedRoles={[
        SystemRole.ADMIN,
        SystemRole.SUPER_ADMIN,
        SystemRole.FINANCE_MANAGER,
      ]}
      redirectTo="/dashboard"
    >
      <CommissionPlaceholderClient variant="payouts" />
    </ProtectedRoute>
  );
}
