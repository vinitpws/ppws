import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { SubProductDashboardClient } from "@/components/master/sub-product-dashboard-client";

export const metadata: Metadata = {
  title: "Sub Product",
  description: "Manage sub products, sum insured tiers, copayment, and riders.",
};

export default function SubProductListPage() {
  return (
    <ProtectedRoute allowedRoles={[SystemRole.ADMIN]} redirectTo="/dashboard">
      <SubProductDashboardClient />
    </ProtectedRoute>
  );
}
