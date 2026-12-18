import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { PplDetailClient } from "@/components/ppl/ppl-detail-client";

export const metadata: Metadata = {
  title: "PPL Prospect Details",
  description:
    "Detailed PPL prospect pipeline stages, meetings, approach logs, and preview summary.",
};

export default function PplProspectDetailPage() {
  return (
    <ProtectedRoute allowedRoles={[SystemRole.ADMIN]} redirectTo="/dashboard">
      <PplDetailClient />
    </ProtectedRoute>
  );
}
