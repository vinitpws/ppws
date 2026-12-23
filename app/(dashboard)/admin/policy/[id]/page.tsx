import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { PolicyDetailPageClient } from "@/components/policy/policy-detail-page-client";

export const metadata: Metadata = {
  title: "Policy Details",
  description: "View full insurance policy details and status actions.",
};

export default async function PolicyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <ProtectedRoute
      allowedRoles={[
        SystemRole.SUPER_ADMIN,
        SystemRole.ADMIN,
        SystemRole.INVENTORY_MANAGER,
        SystemRole.ORDER_MANAGER,
        SystemRole.MARKETING_MANAGER,
      ]}
      redirectTo="/dashboard"
    >
      <PolicyDetailPageClient policyId={id} />
    </ProtectedRoute>
  );
}
