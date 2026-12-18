"use client"

import React, { useState, Suspense } from "react"
import Link from "next/link"
import Image from "next/image"
import { useSearchParams } from "next/navigation"
import {
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Shield,
  KeyRound,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Check,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useResetPasswordMutation } from "@/queries/auth/use-auth-query"
import { resetPasswordSchema } from "@/lib/validators/auth.schema"
import { validateWithZod } from "@/lib/validators/form-helper"

function ResetPasswordFormContent() {
  const searchParams = useSearchParams()
  const token = searchParams.get("token") || ""

  const logoUrl = process.env.NEXT_PUBLIC_LOGO_URL || "/Final-logo.svg"

  const [formData, setFormData] = useState({
    newPassword: "",
    confirmPassword: "",
  })

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [generalError, setGeneralError] = useState<string | null>(null)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [logoError, setLogoError] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)

  const resetMutation = useResetPasswordMutation()

  // Password criteria evaluation
  const hasMinLength = formData.newPassword.length >= 8
  const hasUppercase = /[A-Z]/.test(formData.newPassword)
  const hasLowercase = /[a-z]/.test(formData.newPassword)
  const hasNumber = /[0-9]/.test(formData.newPassword)
  const hasSpecial = /[^A-Za-z0-9]/.test(formData.newPassword)
  const passwordsMatch =
    formData.confirmPassword.length > 0 &&
    formData.newPassword === formData.confirmPassword

  const handleInputChange = (
    field: "newPassword" | "confirmPassword",
    value: string
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setGeneralError(null)
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev }
        delete copy[field]
        return copy
      })
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setGeneralError(null)

    // 1. Client-side Zod validation
    const validation = validateWithZod(resetPasswordSchema, {
      token,
      newPassword: formData.newPassword,
      confirmPassword: formData.confirmPassword,
    })

    if (!validation.isValid) {
      setErrors(validation.errors)
      if (validation.errors.newPassword) {
        setGeneralError(validation.errors.newPassword)
      } else if (validation.errors.confirmPassword) {
        setGeneralError(validation.errors.confirmPassword)
      }
      return
    }

    // 2. Dispatch reset password mutation
    resetMutation.mutate(
      {
        token,
        newPassword: formData.newPassword,
      },
      {
        onSuccess: () => {
          setIsSuccess(true)
          setGeneralError(null)
        },
        onError: (err: any) => {
          const detailList = err?.details || err?.data?.details
          if (Array.isArray(detailList) && detailList.length > 0) {
            const mappedErrors: Record<string, string> = {}
            detailList.forEach((item: any) => {
              if (item.field) {
                mappedErrors[item.field] = item.message
              }
            })
            setErrors((prev) => ({ ...prev, ...mappedErrors }))
            setGeneralError(detailList[0]?.message || err.message)
          } else {
            setGeneralError(
              err.message || "Failed to reset password. Please try again."
            )
          }
        },
      }
    )
  }

  return (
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

      {/* Success State */}
      {isSuccess ? (
        <div className="space-y-4 pt-2 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E8F5F2] text-[#16845B] shadow-inner">
            <CheckCircle2 className="h-9 w-9 stroke-[2.2]" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-extrabold tracking-tight text-[#173F5F] sm:text-2xl">
              Password Reset Successful
            </h2>
            <p className="mx-auto max-w-sm text-xs leading-relaxed text-[#64748B] sm:text-sm">
              Your password has been updated securely. You can now use your new
              credentials to access your dashboard.
            </p>
          </div>

          <div className="pt-3">
            <Link href="/login" className="block">
              <Button
                type="button"
                className="h-11 w-full cursor-pointer gap-2 rounded-lg border-0 bg-[#176B64] text-sm font-semibold text-white shadow-md transition-all !outline-none hover:bg-[#10534E] focus:ring-2 focus:ring-[#238F83] focus:!outline-none active:scale-[0.99] sm:h-12"
              >
                Sign In to Dashboard
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      ) : !token ? (
        /* Missing Token State */
        <div className="space-y-4 pt-2 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-[#B76E12] shadow-xs">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-bold tracking-tight text-[#173F5F]">
              Missing or Invalid Reset Token
            </h2>
            <p className="text-xs leading-relaxed text-[#64748B] sm:text-sm">
              The password reset link is invalid, incomplete, or has expired.
              Please request a fresh reset link to continue.
            </p>
          </div>

          <div className="space-y-2 pt-2">
            <Link href="/forgot-password" className="block">
              <Button
                type="button"
                className="h-11 w-full cursor-pointer gap-2 rounded-lg border-0 bg-[#176B64] text-sm font-semibold text-white shadow-md transition-all !outline-none hover:bg-[#10534E] focus:ring-2 focus:ring-[#238F83] focus:!outline-none active:scale-[0.99]"
              >
                Request New Reset Link
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 pt-1 text-xs font-semibold text-[#64748B] transition-colors hover:text-[#173F5F]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Sign In
            </Link>
          </div>
        </div>
      ) : (
        /* Active Reset Form */
        <>
          <div className="pt-4 text-center">
            <h1 className="text-xl font-extrabold tracking-tight text-[#173F5F] sm:text-2xl">
              Create New Password
            </h1>
            <p className="mt-1 text-xs text-[#64748B] sm:text-sm">
              Please choose a strong password matching the enterprise security
              criteria.
            </p>
          </div>

          {/* Granular Backend or Schema Error Alert */}
          {generalError && (
            <div className="animate-in fade-in mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/90 p-3.5 text-left text-xs text-rose-800 duration-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#C83E4D]" />
              <div>
                <p className="font-semibold text-rose-900">Validation Notice</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-rose-700">
                  {generalError}
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {/* New Password */}
            <div className="space-y-1.5 text-left">
              <label className="text-xs font-semibold tracking-wide text-[#173F5F]">
                New Password
              </label>
              <Input
                type={showNewPassword ? "text" : "password"}
                placeholder="Enter new password"
                value={formData.newPassword}
                onChange={(e) =>
                  handleInputChange("newPassword", e.target.value)
                }
                error={errors.newPassword}
                leftIcon={<Lock className="h-4 w-4 text-[#94A3B8]" />}
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    className="cursor-pointer rounded-lg p-1 text-[#94A3B8] transition-colors !outline-none hover:text-[#173F5F] focus:!outline-none"
                    aria-label={
                      showNewPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showNewPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                }
                autoComplete="new-password"
                disabled={resetMutation.isPending}
                className="h-11 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#173F5F] transition-all !outline-none placeholder:text-[#94A3B8] focus:border-[#205F99] focus:ring-2 focus:ring-[#205F99]/20 focus:!outline-none"
              />
              {errors.newPassword && (
                <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[#C83E4D]">
                  <span>⚠</span> {errors.newPassword}
                </p>
              )}
            </div>

            {/* Confirm New Password */}
            <div className="space-y-1.5 text-left">
              <label className="text-xs font-semibold tracking-wide text-[#173F5F]">
                Confirm New Password
              </label>
              <Input
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Re-enter new password"
                value={formData.confirmPassword}
                onChange={(e) =>
                  handleInputChange("confirmPassword", e.target.value)
                }
                error={errors.confirmPassword}
                leftIcon={<Lock className="h-4 w-4 text-[#94A3B8]" />}
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="cursor-pointer rounded-lg p-1 text-[#94A3B8] transition-colors !outline-none hover:text-[#173F5F] focus:!outline-none"
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                }
                autoComplete="new-password"
                disabled={resetMutation.isPending}
                className="h-11 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#173F5F] transition-all !outline-none placeholder:text-[#94A3B8] focus:border-[#205F99] focus:ring-2 focus:ring-[#205F99]/20 focus:!outline-none"
              />
              {errors.confirmPassword ? (
                <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[#C83E4D]">
                  <span>⚠</span> {errors.confirmPassword}
                </p>
              ) : passwordsMatch ? (
                <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[#16845B]">
                  <span>✓</span> Passwords match
                </p>
              ) : null}
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <Button
                type="submit"
                className="h-11 w-full cursor-pointer gap-2 rounded-lg border-0 bg-[#176B64] text-sm font-semibold text-white shadow-md transition-all !outline-none hover:bg-[#10534E] focus:ring-2 focus:ring-[#238F83] focus:!outline-none active:scale-[0.99] sm:h-12"
                isLoading={resetMutation.isPending}
              >
                Reset Password
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>

            {/* Return to Login */}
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
  )
}

export function ResetPasswordForm() {
  return (
    <Suspense
      fallback={
        <div className="w-full max-w-[440px] rounded-3xl border-0 bg-white/95 p-12 text-center shadow-2xl backdrop-blur-xl sm:max-w-[470px]">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-[#238F83] border-t-transparent" />
          <p className="text-xs font-medium text-slate-500">
            Loading security credentials...
          </p>
        </div>
      }
    >
      <ResetPasswordFormContent />
    </Suspense>
  )
}
