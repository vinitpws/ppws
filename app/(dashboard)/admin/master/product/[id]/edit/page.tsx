import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { ProductFormClient } from "@/components/master/product-form-client";

export const metadata: Metadata = {
  title: "Update Product",
  description: "Update an existing Prime Wealth Care insurance product.",
};

export default function EditProductPage() {
  return (
    <ProtectedRoute allowedRoles={[SystemRole.ADMIN]} redirectTo="/dashboard">
      <ProductFormClient mode="edit" />
    </ProtectedRoute>
  );
}
