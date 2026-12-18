"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Mail, ArrowLeft, ArrowRight, CheckCircle2, Shield, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useForgotPasswordMutation } from "@/queries/auth/use-auth-query";
import { forgotPasswordSchema, ForgotPasswordFormData } from "@/lib/validators/auth.schema";
import { validateWithZod } from "@/lib/validators/form-helper";
import { AuthPageShell } from "@/components/auth/auth-page-shell";

export default function ForgotPasswordPage() {
  const logoUrl =
    process.env.NEXT_PUBLIC_LOGO_URL ||
    "/Final-logo.svg";

  const [formData, setFormData] = useState<ForgotPasswordFormData>({
    email: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const forgotMutation = useForgotPasswordMutation();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateWithZod(forgotPasswordSchema, formData);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    forgotMutation.mutate(formData, {
      onSuccess: () => {
        setSubmitted(true);
      },
    });
  };

  return (
    <AuthPageShell>
      <div className="relative z-10 w-full max-w-[440px] rounded-3xl border-0 bg-white/95 p-6 font-sans shadow-2xl shadow-black/25 backdrop-blur-xl sm:max-w-[470px] sm:p-8">
          {/* Brand Header: Large Logo & Tagline */}
          <div className="mb-6 flex flex-col items-center text-center">
            <Link
              href="/"
              className="inline-flex items-center justify-center transition-transform duration-200 hover:scale-[1.02]"
            >
              {!logoError && logoUrl ? (
                <Image
                  src={logoUrl}
                  alt="Prime Wealth Care"
                  width={400}
                  height={130}
                  className="mx-auto h-16 w-auto max-w-[260px] object-contain sm:h-20 sm:max-w-[300px]"
                  onError={() => setLogoError(true)}
                  priority
                  unoptimized
                />
              ) : (
                <div className="flex items-center justify-center gap-3.5">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#238F83] text-white shadow-md">
                    <Shield className="h-8 w-8 stroke-[2.2]" />
                  </div>
                  <div className="text-left">
                    <span className="block font-sans text-2xl leading-tight font-bold tracking-tight text-[#173F5F] sm:text-3xl">
                      Prime Wealth Care
                    </span>
                    <span className="mt-0.5 inline-block rounded-md bg-[#DDF2EC] px-2 py-0.5 text-xs font-bold tracking-widest text-[#176B64] uppercase">
                      Advisor Portal
                    </span>
                  </div>
                </div>
              )}
            </Link>
          </div>

          {submitted ? (
            /* Submitted State */
            <div className="space-y-4 pt-4 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E8F5F2] text-[#16845B] shadow-inner">
                <CheckCircle2 className="h-9 w-9 stroke-[2.2]" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xl font-extrabold tracking-tight text-[#173F5F] sm:text-2xl">
                  Recovery Link Dispatched
                </h2>
                <p className="mx-auto max-w-sm text-xs leading-relaxed text-[#64748B] sm:text-sm">
                  If an account with{" "}
                  <span className="font-semibold text-[#173F5F]">
                    {formData.email}
                  </span>{" "}
                  exists, you will receive password reset instructions with a
                  secure link shortly.
                </p>
              </div>

              <div className="space-y-2 pt-3">
                <Link href="/login" className="block">
                  <Button
                    type="button"
                    className="h-11 w-full cursor-pointer gap-2 rounded-lg border-0 bg-[#176B64] text-sm font-semibold text-white shadow-md transition-all hover:bg-[#10534E] active:scale-[0.99] !outline-none focus:!outline-none focus:ring-2 focus:ring-[#238F83] sm:h-12"
                  >
                    Return to Sign In
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="inline-block cursor-pointer pt-1 text-xs font-medium text-[#64748B] hover:text-[#173F5F]"
                >
                  Did not receive email? Try again
                </button>
              </div>
            </div>
          ) : (
            /* Input Form */
            <>
              <div className="pt-4 text-center">
                <h1 className="text-xl font-extrabold tracking-tight text-[#173F5F] sm:text-2xl">
                  Forgot Password?
                </h1>
                <p className="mt-1 text-xs text-[#64748B] sm:text-sm">
                  Enter your registered administrator email to receive a secure
                  password reset link.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="space-y-1.5 text-left">
                  <label className="flex items-center justify-between text-xs font-semibold tracking-wide text-[#173F5F]">
                    <span>Registered Email</span>
                    <span className="text-[10px] font-normal text-[#64748B]">
                      Official account
                    </span>
                  </label>
                  <Input
                    type="email"
                    placeholder="advisor@primewealthcare.com"
                    value={formData.email}
                    onChange={(e) => {
                      setFormData({ email: e.target.value });
                      if (errors.email) setErrors({});
                    }}
                    error={errors.email}
                    leftIcon={<Mail className="h-4 w-4 text-[#94A3B8]" />}
                    autoComplete="email"
                    disabled={forgotMutation.isPending}
                    className="h-11 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#173F5F] transition-all placeholder:text-[#94A3B8] focus:border-[#205F99] focus:ring-2 focus:ring-[#205F99]/20 !outline-none focus:!outline-none"
                  />
                  {errors.email && (
                    <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[#C83E4D]">
                      <span>⚠</span> {errors.email}
                    </p>
                  )}
                </div>

                <div className="pt-2">
                  <Button
                    type="submit"
                    className="h-11 w-full cursor-pointer gap-2 rounded-lg border-0 bg-[#176B64] text-sm font-semibold text-white shadow-md transition-all hover:bg-[#10534E] active:scale-[0.99] !outline-none focus:!outline-none focus:ring-2 focus:ring-[#238F83] sm:h-12"
                    isLoading={forgotMutation.isPending}
                  >
                    Send Recovery Link
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>

                <div className="pt-2 text-center">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] transition-colors hover:text-[#173F5F]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back to Sign In
                  </Link>
                </div>
              </form>
            </>
          )}

          {/* Footer copyright */}
          <div className="mt-5 text-center text-[11px] text-[#64748B]">
        © {new Date().getFullYear()} Prime Wealth Care. All rights reserved.
      </div>
    </div>
    </AuthPageShell>
  );
}
