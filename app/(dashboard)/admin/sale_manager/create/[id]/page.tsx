import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { ManagerFormClient } from "@/components/leader/managers/manager-form-client";

export const metadata: Metadata = {
  title: "Resume Sales Manager Onboarding",
  description: "Resume incomplete Sales Manager onboarding.",
};

export default function ResumeSaleManagerPage() {
  return (
    <ProtectedRoute
      allowedRoles={[
        SystemRole.ADMIN,
        SystemRole.SUPER_ADMIN,
        SystemRole.INVENTORY_MANAGER,
        SystemRole.MARKETING_MANAGER,
      ]}
      redirectTo="/dashboard"
    >
      <ManagerFormClient variant="sales_manager" mode="resume" />
    </ProtectedRoute>
  );
}
