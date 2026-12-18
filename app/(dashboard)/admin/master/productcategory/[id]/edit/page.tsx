import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { ProductCategoryFormClient } from "@/components/master/product-category-form-client";

export const metadata: Metadata = {
  title: "Update Product Category",
  description: "Update an existing Prime Wealth Care product category.",
};

export default function EditProductCategoryPage() {
  return (
    <ProtectedRoute allowedRoles={[SystemRole.ADMIN]} redirectTo="/dashboard">
      <ProductCategoryFormClient mode="edit" />
    </ProtectedRoute>
  );
}
