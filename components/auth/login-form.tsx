"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Shield,
  KeyRound,
  Zap,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useLoginMutation } from "@/queries/auth/use-auth-query"
import { getDeviceInfo } from "@/lib/device/device-detector"
import { getSavedLoginCredentials } from "@/lib/auth/session"
import { loginSchema, LoginFormData } from "@/lib/validators/auth.schema"
import { validateWithZod } from "@/lib/validators/form-helper"

export function LoginForm() {
  const logoUrl = process.env.NEXT_PUBLIC_LOGO_URL || "/Final-logo.svg"

  const [formData, setFormData] = useState<LoginFormData>({
    email: "",
    password: "",
    rememberMe: false,
  })

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [showPassword, setShowPassword] = useState(false)
  const [logoError, setLogoError] = useState(false)

  const loginMutation = useLoginMutation()

  useEffect(() => {
    const saved = getSavedLoginCredentials()
    if (!saved) return

    setFormData((prev) => {
      if (prev.email || prev.password) return prev
      return {
        ...prev,
        email: saved.email,
        password: saved.password,
      }
    })
  }, [])

  const handleInputChange = (field: keyof LoginFormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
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

    // 1. Validate with Zod schema
    const validation = validateWithZod(loginSchema, formData)
    if (!validation.isValid) {
      setErrors(validation.errors)
      return
    }

    // 2. Safe device detection during event execution
    const { deviceName, deviceType } = getDeviceInfo()

    // 3. Dispatch login mutation
    loginMutation.mutate({
      email: formData.email,
      password: formData.password,
      deviceName,
      deviceType,
    })
  }

  return (
    <div className="relative z-10 w-full max-w-[420px] rounded-3xl border border-white/40 bg-white/95 p-6 font-sans shadow-2xl shadow-[#173F5F]/30 backdrop-blur-xl sm:max-w-[440px] sm:p-8">
      {/* Brand Header: Proper Large Logo & Tagline */}
      <div className="flex flex-col items-center text-center">
        {/* Proper Large Logo */}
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

      {/* Access Title Header */}
      <div className="pt-4 text-center">
        <h1 className="text-xl font-extrabold tracking-tight text-[#173F5F] sm:text-2xl">
          Sign In to Portal
        </h1>
        <p className="mt-1 text-xs text-[#64748B] sm:text-sm">
          Enter your authorized email and password to access Prime Wealth Care.
        </p>
      </div>

      {/* Login Form */}
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {/* Email field */}
        <div className="space-y-1.5 text-left">
          <label className="flex items-center justify-between text-xs font-semibold tracking-wide text-[#173F5F]">
            <span>Email Address</span>
            <span className="text-[10px] font-normal text-[#64748B]">
              Official account
            </span>
          </label>
          <Input
            type="email"
            placeholder="advisor@primewealthcare.com"
            value={formData.email}
            onChange={(e) => handleInputChange("email", e.target.value)}
            error={errors.email}
            leftIcon={<Mail className="h-4 w-4 text-[#94A3B8]" />}
            autoComplete="email"
            disabled={loginMutation.isPending}
            className="h-11 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#173F5F] transition-all placeholder:text-[#94A3B8] focus:border-[#205F99] focus:ring-2 focus:ring-[#205F99]/20 !outline-none focus:!outline-none"
          />
          {errors.email && (
            <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[#C83E4D]">
              <span>⚠</span> {errors.email}
            </p>
          )}
        </div>

        {/* Password field */}
        <div className="space-y-1.5 text-left">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold tracking-wide text-[#173F5F]">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="rounded-sm text-xs font-medium text-[#205F99] transition-colors hover:text-[#174875] hover:underline !outline-none focus:!outline-none focus:text-[#174875]"
            >
              Forgot password?
            </Link>
          </div>
          <Input
            type={showPassword ? "text" : "password"}
            placeholder="••••••••••••"
            value={formData.password}
            onChange={(e) => handleInputChange("password", e.target.value)}
            error={errors.password}
            leftIcon={<Lock className="h-4 w-4 text-[#94A3B8]" />}
            rightIcon={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="cursor-pointer rounded-lg p-1 text-[#94A3B8] transition-colors hover:text-[#173F5F] !outline-none focus:!outline-none"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            }
            autoComplete="current-password"
            disabled={loginMutation.isPending}
            className="h-11 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#173F5F] transition-all placeholder:text-[#94A3B8] focus:border-[#205F99] focus:ring-2 focus:ring-[#205F99]/20 !outline-none focus:!outline-none"
          />
          {errors.password && (
            <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[#C83E4D]">
              <span>⚠</span> {errors.password}
            </p>
          )}
        </div>

        {/* Remember Me Option */}
        <div className="flex items-center justify-between pt-0.5">
          <label className="flex cursor-pointer items-center gap-2 select-none">
            <input
              type="checkbox"
              checked={formData.rememberMe}
              onChange={(e) =>
                handleInputChange("rememberMe", e.target.checked)
              }
              className="h-4 w-4 cursor-pointer rounded border-[#CBD5E1] text-[#205F99] accent-[#205F99] !outline-none focus:!outline-none focus:ring-2 focus:ring-[#205F99]"
            />
            <span className="text-xs font-medium text-[#475569]">
              Keep me signed in for 30 days
            </span>
          </label>
        </div>

        {/* Login Submit Button */}
        <div className="pt-2">
          <Button
            type="submit"
            className="h-11 w-full cursor-pointer gap-2 rounded-lg border-0 bg-[#176B64] text-sm font-semibold text-white shadow-md transition-all hover:bg-[#10534E] active:scale-[0.99] !outline-none focus:!outline-none focus:ring-2 focus:ring-[#238F83] sm:h-12"
            isLoading={loginMutation.isPending}
          >
            Log In to Dashboard
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>

        {/* Public Quick Quotation CTA */}
        <div className="pt-2">
          <div className="relative flex items-center py-2">
            <div className="flex-grow border-t border-[#E2E8F0]" />
            <span className="mx-3 shrink-0 text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
              Or Instant Quote
            </span>
            <div className="flex-grow border-t border-[#E2E8F0]" />
          </div>

          <Link
            href="/quick-quotations/create"
            className="group flex w-full items-center justify-between rounded-xl border border-[#BFDBFE] bg-[#EAF3FA] px-4 py-3 text-left transition-colors hover:border-[#205F99] hover:bg-[#DCECF8]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#205F99] text-white">
                <Zap className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs sm:text-sm font-bold text-[#173F5F]">
                  Create Quick Quotation
                </p>
                <p className="text-[11px] text-[#475569]">
                  Instant Generali &amp; Bajaj quote without login
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-[#205F99] transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </form>
      {/* Footer copyright */}
      <div className="mt-5 text-center text-[11px] text-[#64748B]">
        © {new Date().getFullYear()} Prime Wealth Care. All rights reserved.
      </div>
    </div>
  )
}
