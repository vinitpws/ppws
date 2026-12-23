import { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SystemRole } from "@/lib/constants/roles";
import { ReleaseManagementClient } from "@/components/release/release-management-client";

export const metadata: Metadata = {
  title: "APK Management",
  description: "Upload Android APKs and configure iOS distribution links.",
};

export default function ApkManagementPage() {
  return (
    <ProtectedRoute allowedRoles={[SystemRole.ADMIN]} redirectTo="/dashboard">
      <ReleaseManagementClient />
    </ProtectedRoute>
  );
}
