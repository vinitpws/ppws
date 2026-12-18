import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { PplDashboardClient } from "@/components/ppl/ppl-dashboard-client";

export const metadata: Metadata = {
  title: "PPL Prospects Dashboard",
  description:
    "Admin-only PPL prospect pipeline, stage counts, RM filtering, and prospect tracking.",
};

export default function PplDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={[SystemRole.ADMIN]} redirectTo="/dashboard">
      <PplDashboardClient />
    </ProtectedRoute>
  );
}
