import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { EmployeeDashboardClient } from "@/components/employee/employee-dashboard-client";

export const metadata: Metadata = {
  title: "Employee Management",
  description: "Manage employees, branch & department assignments, and KYC.",
};

export default function EmployeeManagementPage() {
  return (
    <ProtectedRoute
      allowedRoles={[
        SystemRole.ADMIN,
        SystemRole.SUPER_ADMIN,
        SystemRole.INVENTORY_MANAGER,
      ]}
      redirectTo="/dashboard"
    >
      <EmployeeDashboardClient />
    </ProtectedRoute>
  );
}
