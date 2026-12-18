import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { AgencyFormClient } from "@/components/master/agency-form-client";

export const metadata: Metadata = {
  title: "Update Agency",
  description: "Update registered Prime Wealth Care insurance agency details.",
};

export default function EditAgencyPage() {
  return (
    <ProtectedRoute allowedRoles={[SystemRole.ADMIN]} redirectTo="/dashboard">
      <AgencyFormClient mode="edit" />
    </ProtectedRoute>
  );
}
