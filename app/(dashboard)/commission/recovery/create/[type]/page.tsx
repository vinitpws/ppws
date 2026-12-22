import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { RecoveryFormClient } from "@/components/commission/recovery/recovery-form-client";

export const metadata: Metadata = {
  title: "Create Recovery",
  description: "Create a new payable or receivable recovery entry.",
};

export default async function CreateRecoveryByTypePage({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  const { type } = await params;
  const initialType =
    type?.toLowerCase() === "receivable" ? "receivable" : "payable";

  return (
    <ProtectedRoute
      allowedRoles={[
        SystemRole.ADMIN,
        SystemRole.SUPER_ADMIN,
        SystemRole.FINANCE_MANAGER,
      ]}
      redirectTo="/dashboard"
    >
      <RecoveryFormClient mode="create" initialType={initialType} />
    </ProtectedRoute>
  );
}
