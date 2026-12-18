import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { ProductCategoryFormClient } from "@/components/master/product-category-form-client";

export const metadata: Metadata = {
  title: "Create Product Category",
  description: "Add a new Prime Wealth Care product category.",
};

export default function CreateProductCategoryPage() {
  return (
    <ProtectedRoute allowedRoles={[SystemRole.ADMIN]} redirectTo="/dashboard">
      <ProductCategoryFormClient mode="create" />
    </ProtectedRoute>
  );
}
