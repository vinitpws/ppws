import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { CommissionFormClient } from "@/components/commission/master/commission-form-client";

export const metadata: Metadata = {
  title: "Create Commission Rule",
  description: "Create a new receivable or payable commission rule.",
};

export default async function CreateCommissionByTypePage({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  const { type } = await params;
  const initialType =
    type?.toLowerCase() === "payable" ? "payable" : "receivable";

  return (
    <ProtectedRoute
      allowedRoles={[
        SystemRole.ADMIN,
        SystemRole.SUPER_ADMIN,
        SystemRole.FINANCE_MANAGER,
      ]}
      redirectTo="/dashboard"
    >
      <CommissionFormClient mode="create" initialType={initialType} />
    </ProtectedRoute>
  );
}
