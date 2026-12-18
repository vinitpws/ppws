import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { SubProductFormClient } from "@/components/master/sub-product-form-client";

export const metadata: Metadata = {
  title: "Create Sub Product",
  description: "Configure a new insurance sub product, sum insured, and riders.",
};

export default function CreateSubProductPage() {
  return (
    <ProtectedRoute allowedRoles={[SystemRole.ADMIN]} redirectTo="/dashboard">
      <SubProductFormClient mode="create" />
    </ProtectedRoute>
  );
}
