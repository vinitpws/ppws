import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { ProductDashboardClient } from "@/components/master/product-dashboard-client";

export const metadata: Metadata = {
  title: "Product Management",
  description: "Manage insurance products, categories, and partner companies.",
};

export default function ProductListPage() {
  return (
    <ProtectedRoute allowedRoles={[SystemRole.ADMIN]} redirectTo="/dashboard">
      <ProductDashboardClient />
    </ProtectedRoute>
  );
}
