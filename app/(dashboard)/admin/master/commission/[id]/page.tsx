import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { CommissionFormClient } from "@/components/commission/master/commission-form-client";
import { CommissionDetailClient } from "@/components/commission/master/commission-detail-client";

export const metadata: Metadata = {
  title: "Commission Rule",
  description: "Create or inspect a commission rule.",
};

export default async function CommissionTypeOrDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const normalized = (id || "").trim().toLowerCase();
  const isTypeCreate = normalized === "payable" || normalized === "receivable";

  return (
    <ProtectedRoute
      allowedRoles={[
        SystemRole.ADMIN,
        SystemRole.SUPER_ADMIN,
        SystemRole.FINANCE_MANAGER,
      ]}
      redirectTo="/dashboard"
    >
      {isTypeCreate ? (
        <CommissionFormClient
          mode="create"
          initialType={normalized === "payable" ? "payable" : "receivable"}
        />
      ) : (
        <CommissionDetailClient commissionId={id} />
      )}
    </ProtectedRoute>
  );
}
