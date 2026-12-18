import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { SubProductFormClient } from "@/components/master/sub-product-form-client";

export const metadata: Metadata = {
  title: "Update Sub Product",
  description: "Update sub product benefits, sum insured, copayment, and riders.",
};

export default function EditSubProductPage() {
  return (
    <ProtectedRoute allowedRoles={[SystemRole.ADMIN]} redirectTo="/dashboard">
      <SubProductFormClient mode="edit" />
    </ProtectedRoute>
  );
}
