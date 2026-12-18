import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { CompanyFormClient } from "@/components/master/company-form-client";

export const metadata: Metadata = {
  title: "Create Company",
  description: "Register a new Prime Wealth Care insurance partner company.",
};

export default function CreateCompanyPage() {
  return (
    <ProtectedRoute allowedRoles={[SystemRole.ADMIN]} redirectTo="/dashboard">
      <CompanyFormClient mode="create" />
    </ProtectedRoute>
  );
}
