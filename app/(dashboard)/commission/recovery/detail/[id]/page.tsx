import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { RecoveryDetailClient } from "@/components/commission/recovery/recovery-detail-client";

export const metadata: Metadata = {
  title: "Recovery Details",
  description: "Inspect loan EMI schedule, TDS slabs, or advance recovery.",
};

export default async function RecoveryDetailPage({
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
      <RecoveryDetailClient recoveryId={id} />
    </ProtectedRoute>
  );
}
