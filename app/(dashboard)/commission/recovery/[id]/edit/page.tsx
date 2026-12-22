import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { RecoveryFormClient } from "@/components/commission/recovery/recovery-form-client";

export const metadata: Metadata = {
  title: "Edit Recovery",
  description: "Update an existing loan, TDS, or advance recovery entry.",
};

export default async function EditRecoveryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <ProtectedRoute
      allowedRoles={[
        SystemRole.ADMIN,
        SystemRole.SUPER_ADMIN,
        SystemRole.FINANCE_MANAGER,
      ]}
      redirectTo="/dashboard"
    >
      <RecoveryFormClient mode="edit" recoveryId={id} />
    </ProtectedRoute>
  );
}
