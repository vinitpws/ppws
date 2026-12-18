import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { ProductFormClient } from "@/components/master/product-form-client";

export const metadata: Metadata = {
  title: "Create Product",
  description: "Add a new insurance product to Prime Wealth Care.",
};

export default function CreateProductPage() {
  return (
    <ProtectedRoute allowedRoles={[SystemRole.ADMIN]} redirectTo="/dashboard">
      <ProductFormClient mode="create" />
    </ProtectedRoute>
  );
}
