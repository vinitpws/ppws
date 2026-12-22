import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { RecoveryFormClient } from "@/components/commission/recovery/recovery-form-client";

export const metadata: Metadata = {
  title: "Create Recovery",
  description: "Create a new loan, TDS, or advance recovery entry.",
};

export default function CreateRecoveryPage() {
  return (
    <ProtectedRoute
      allowedRoles={[
        SystemRole.ADMIN,
        SystemRole.SUPER_ADMIN,
        SystemRole.FINANCE_MANAGER,
      ]}
      redirectTo="/dashboard"
    >
      <RecoveryFormClient mode="create" initialType="payable" />
    </ProtectedRoute>
  );
}
