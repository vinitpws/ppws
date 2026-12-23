import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { ManagerFormClient } from "@/components/leader/managers/manager-form-client";

export const metadata: Metadata = {
  title: "Resume Employee Onboarding",
  description: "Resume incomplete employee onboarding.",
};

export default function ResumeEmployeePage() {
  return (
    <ProtectedRoute
      allowedRoles={[
        SystemRole.ADMIN,
        SystemRole.SUPER_ADMIN,
        SystemRole.INVENTORY_MANAGER,
      ]}
      redirectTo="/dashboard"
    >
      <ManagerFormClient variant="employee" mode="resume" />
    </ProtectedRoute>
  );
}
