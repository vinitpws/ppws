import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { CommissionFormClient } from "@/components/commission/master/commission-form-client";

export const metadata: Metadata = {
  title: "Edit Commission Rule",
  description: "Update an existing commission rule.",
};

export default async function EditCommissionPage({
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
      <CommissionFormClient mode="edit" commissionId={id} />
    </ProtectedRoute>
  );
}
