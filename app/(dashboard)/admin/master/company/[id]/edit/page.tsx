import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { CompanyFormClient } from "@/components/master/company-form-client";

export const metadata: Metadata = {
  title: "Update Company",
  description: "Update an existing Prime Wealth Care insurance partner company.",
};

export default function EditCompanyPage() {
  return (
    <ProtectedRoute allowedRoles={[SystemRole.ADMIN]} redirectTo="/dashboard">
      <CompanyFormClient mode="edit" />
    </ProtectedRoute>
  );
}
