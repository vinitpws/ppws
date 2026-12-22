import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { CommissionDetailClient } from "@/components/commission/master/commission-detail-client";

export const metadata: Metadata = {
  title: "Commission Rule Details",
  description: "View commission rule schedules, splits, and age criteria.",
};

export default async function CommissionDetailPage({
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
      <CommissionDetailClient commissionId={id} />
    </ProtectedRoute>
  );
}
