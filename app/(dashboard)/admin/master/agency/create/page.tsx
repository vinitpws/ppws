import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { AgencyFormClient } from "@/components/master/agency-form-client";

export const metadata: Metadata = {
  title: "Create Agency",
  description: "Register new Prime Wealth Care insurance agency.",
};

export default function CreateAgencyPage() {
  return (
    <ProtectedRoute allowedRoles={[SystemRole.ADMIN]} redirectTo="/dashboard">
      <AgencyFormClient mode="create" />
    </ProtectedRoute>
  );
}
