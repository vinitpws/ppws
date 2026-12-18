import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { ProductCategoryDashboardClient } from "@/components/master/product-category-dashboard-client";

export const metadata: Metadata = {
  title: "Product Category",
  description: "Manage insurance product categories and visibility.",
};

export default function ProductCategoryListPage() {
  return (
    <ProtectedRoute allowedRoles={[SystemRole.ADMIN]} redirectTo="/dashboard">
      <ProductCategoryDashboardClient />
    </ProtectedRoute>
  );
}
