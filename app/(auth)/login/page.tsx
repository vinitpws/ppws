import { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { AuthPageShell } from "@/components/auth/auth-page-shell";

export const metadata: Metadata = {
  title: "Portal Sign In | Prime Wealth Care",
  description:
    "Sign in to access your authorized Prime Wealth Care insurance and wealth management workspace.",
};

export default function LoginPage() {
  return (
    <AuthPageShell>
      <LoginForm />
    </AuthPageShell>
  );
}
