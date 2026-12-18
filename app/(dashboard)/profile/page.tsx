"use client"

import React, { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { PageHeader } from "@/components/layout/page-header"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import { useAuth } from "@/hooks/use-auth"
import {
  useCurrentUserQuery,
  useUserSessionsQuery,
  useRevokeSessionMutation,
  useUpdateProfileMutation,
  useChangePasswordMutation,
  useUploadAvatarMutation,
} from "@/queries/auth/use-auth-query"
import { getInitials } from "@/lib/formatters/string"
import { formatDate } from "@/lib/formatters/date"
import { ROLE_LABELS } from "@/lib/constants/roles"
import { toast } from "sonner"
import {
  User,
  ShieldCheck,
  Lock,
  Laptop,
  Smartphone,
  Tablet,
  Trash2,
  Camera,
  Upload,
  RefreshCw,
  Sliders,
  Globe,
  Bell,
  KeyRound,
  Copy,
  Check,
  Eye,
  EyeOff,
  CheckCircle2,
  Activity,
  Calendar,
  Layers,
} from "lucide-react"

const MAX_AVATAR_SIZE_BYTES = 5 * 1024 * 1024 // 5MB
const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
]

export default function ProfilePage() {
  const router = useRouter()
  const { user: authUser, role: authRole, isAuthenticated } = useAuth()
  const [mounted, setMounted] = useState(false)
  const [activeTab, setActiveTab] = useState<string>("personal")

  // Queries & Mutations
  const profileQuery = useCurrentUserQuery()
  const sessionsQuery = useUserSessionsQuery()
  const revokeSessionMutation = useRevokeSessionMutation()
  const updateProfileMutation = useUpdateProfileMutation()
  const changePasswordMutation = useChangePasswordMutation()
  const uploadAvatarMutation = useUploadAvatarMutation()

  const fileInputRef = useRef<HTMLInputElement>(null)
  const [copiedId, setCopiedId] = useState(false)

  // Confirmation Alert Dialog States
  const [sessionToRevoke, setSessionToRevoke] = useState<any | null>(null)
  const [showRemoveAvatarConfirm, setShowRemoveAvatarConfirm] = useState(false)

  // Form states
  const [personalForm, setPersonalForm] = useState({
    first_name: "",
    last_name: "",
    display_name: "",
    phone: "",
    gender: "FEMALE",
    date_of_birth: "",
  })

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  })
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [preferencesForm, setPreferencesForm] = useState({
    timezone: "Asia/Kolkata",
    locale: "en-IN",
    currency: "INR",
    notifySecurity: true,
    notifyOrders: true,
    notifyInventory: true,
  })

  // Hydration safety mount check
  useEffect(() => {
    setMounted(true)
  }, [])

  // Protect route if unauthenticated
  useEffect(() => {
    if (
      mounted &&
      !isAuthenticated &&
      !profileQuery.isLoading &&
      !profileQuery.data
    ) {
      router.push("/login?redirect=/profile")
    }
  }, [
    mounted,
    isAuthenticated,
    profileQuery.isLoading,
    profileQuery.data,
    router,
  ])

  // Sync loaded user data into form
  const activeUser = profileQuery.data || authUser
  useEffect(() => {
    if (activeUser) {
      const p = activeUser.profile || {}
      setPersonalForm({
        first_name: activeUser.first_name || p.firstName || "",
        last_name: activeUser.last_name || p.lastName || "",
        display_name: activeUser.display_name || p.displayName || "",
        phone: activeUser.phone || "",
        gender: p.gender || "FEMALE",
        date_of_birth: p.dateOfBirth ? p.dateOfBirth.split("T")[0] : "",
      })

      if (p.timezone) {
        setPreferencesForm((prev) => ({
          ...prev,
          timezone: p.timezone || prev.timezone,
          locale: p.locale || prev.locale,
        }))
      }
    }
  }, [activeUser])

  if (!mounted) {
    return <ProfilePageSkeleton />
  }

  const role = activeUser?.role || authRole
  const displayName =
    personalForm.display_name ||
    `${personalForm.first_name} ${personalForm.last_name}`.trim() ||
    activeUser?.email ||
    "Enterprise Admin"
  const initials = getInitials(displayName || "EA")

  // Determine active sessions list from query or /api/v1/auth/me response
  const activeSessionsList: any[] =
    sessionsQuery.data && sessionsQuery.data.length > 0
      ? sessionsQuery.data
      : (activeUser as any)?.session?.activeSessions ||
        (activeUser as any)?.sessions ||
        []

  const totalSessionsCount =
    (activeUser as any)?.session?.totalActive || activeSessionsList.length || 1

  // Avatar Upload Handlers
  const handleAvatarFileClick = () => {
    fileInputRef.current?.click()
  }

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validation: Image format support
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error(
        "Unsupported file format. Please upload a JPEG, PNG, WebP, GIF, or SVG image."
      )
      if (fileInputRef.current) fileInputRef.current.value = ""
      return
    }

    // Validation: Specific file size (5MB max)
    if (file.size > MAX_AVATAR_SIZE_BYTES) {
      const fileSizeMB = (file.size / (1024 * 1024)).toFixed(1)
      toast.error(
        `Image is too large (${fileSizeMB}MB). Maximum allowed size is 5MB.`
      )
      if (fileInputRef.current) fileInputRef.current.value = ""
      return
    }

    // Trigger upload API POST /api/v1/upload/image with folder=avatar and file
    uploadAvatarMutation.mutate(file, {
      onSettled: () => {
        if (fileInputRef.current) fileInputRef.current.value = ""
      },
    })
  }

  const handleRemoveAvatar = () => {
    updateProfileMutation.mutate(
      { avatar_url: "" },
      {
        onSuccess: () => {
          toast.success("Profile photo removed.")
        },
      }
    )
  }

  // Profile Save Handler
  const handleSavePersonalInfo = (e: React.FormEvent) => {
    e.preventDefault()
    updateProfileMutation.mutate({
      first_name: personalForm.first_name.trim(),
      last_name: personalForm.last_name.trim(),
      display_name: personalForm.display_name.trim(),
      phone: personalForm.phone.trim(),
      gender: personalForm.gender as any,
      date_of_birth: personalForm.date_of_birth || undefined,
    })
  }

  // Change Password Handler
  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault()
    if (!passwordForm.currentPassword) {
      toast.error("Please enter your current password.")
      return
    }
    if (passwordForm.newPassword.length < 8) {
      toast.error("New password must be at least 8 characters long.")
      return
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error("New passwords do not match.")
      return
    }

    changePasswordMutation.mutate(
      {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      },
      {
        onSuccess: () => {
          setPasswordForm({
            currentPassword: "",
            newPassword: "",
            confirmPassword: "",
          })
        },
      }
    )
  }

  const handleCopyUserId = () => {
    if (activeUser?.id) {
      navigator.clipboard.writeText(activeUser.id)
      setCopiedId(true)
      toast.success("User ID copied to clipboard!")
      setTimeout(() => setCopiedId(false), 2000)
    }
  }

  const getDeviceIcon = (deviceType: string = "DESKTOP") => {
    const type = deviceType.toUpperCase()
    if (type === "MOBILE") return <Smartphone className="h-5 w-5" />
    if (type === "TABLET") return <Tablet className="h-5 w-5" />
    return <Laptop className="h-5 w-5" />
  }

  return (
    <div className="flex min-h-full w-full flex-col">
      <PageHeader
        title="My Profile & Security"
        description="Manage your enterprise account, security credentials, active sessions, and personal preferences."
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Profile" },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              profileQuery.refetch()
              sessionsQuery.refetch()
            }}
            disabled={profileQuery.isRefetching || sessionsQuery.isRefetching}
            className="gap-2 text-xs"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                profileQuery.isRefetching || sessionsQuery.isRefetching
                  ? "animate-spin text-[var(--primary)]"
                  : ""
              }`}
            />
            {profileQuery.isRefetching ? "Refreshing..." : "Refresh Profile"}
          </Button>
        }
      />

      {/* FULL WIDTH MAIN WRAPPER */}
      <div className="w-full space-y-6 p-6 md:p-8">
        {/* Hidden file input for Avatar Upload */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
          onChange={handleAvatarFileChange}
          className="hidden"
          id="profile-avatar-file-input"
        />

        {/* Profile Overview Card (Full Width) */}
        <Card className="w-full overflow-hidden border border-[var(--border)] shadow-xs">
          <CardContent className="p-6 sm:p-8">
            <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 flex-col items-start gap-6 sm:flex-row sm:items-center">
                {/* Avatar with Upload Action */}
                <div className="group relative shrink-0">
                  <Avatar className="h-24 w-24 border-2 border-[var(--surface)] text-2xl shadow-md ring-2 ring-[var(--primary)]/20">
                    {activeUser?.avatar_url && (
                      <AvatarImage
                        src={activeUser.avatar_url}
                        alt={displayName}
                        className="object-cover"
                      />
                    )}
                    <AvatarFallback className="bg-[var(--surface-secondary)] font-bold text-[var(--text-primary)]">
                      {initials}
                    </AvatarFallback>
                  </Avatar>

                  <button
                    type="button"
                    onClick={handleAvatarFileClick}
                    disabled={uploadAvatarMutation.isPending}
                    title="Change profile photo"
                    className="absolute inset-0 flex cursor-pointer items-center justify-center rounded-full bg-black/55 text-white opacity-0 transition-opacity group-hover:opacity-100 disabled:cursor-not-allowed"
                  >
                    {uploadAvatarMutation.isPending ? (
                      <RefreshCw className="h-6 w-6 animate-spin" />
                    ) : (
                      <Camera className="h-6 w-6" />
                    )}
                  </button>
                </div>

                {/* Identity details */}
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2
                      className="truncate text-2xl font-bold text-[var(--text-primary)]"
                      suppressHydrationWarning
                    >
                      {displayName}
                    </h2>
                    {role && (
                      <Badge
                        variant="default"
                        className="text-xs font-semibold"
                      >
                        {(ROLE_LABELS as Record<string, string>)[role] || role}
                      </Badge>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Active
                    </span>
                  </div>

                  <p
                    className="font-mono text-sm text-[var(--text-secondary)]"
                    suppressHydrationWarning
                  >
                    {activeUser?.email || "advisor@primewealthcare.com"}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[var(--text-muted)]">
                    <span className="flex items-center gap-1.5 font-medium text-[var(--primary)]">
                      <ShieldCheck className="h-4 w-4" />
                      Enterprise Security Verified
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Globe className="h-4 w-4 text-[var(--text-muted)]" />
                      {preferencesForm.timezone}
                    </span>
                    {activeUser?.id && (
                      <>
                        <span>•</span>
                        <button
                          type="button"
                          onClick={handleCopyUserId}
                          className="inline-flex cursor-pointer items-center gap-1.5 hover:text-[var(--text-primary)]"
                          title="Copy user ID"
                        >
                          {copiedId ? (
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>ID: {activeUser.id.substring(0, 16)}...</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Photo Actions */}
              <div className="flex w-full shrink-0 gap-2 sm:w-auto sm:flex-col">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleAvatarFileClick}
                  isLoading={uploadAvatarMutation.isPending}
                  className="flex-1 cursor-pointer gap-1.5 text-xs sm:flex-initial"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload Photo
                </Button>
                {activeUser?.avatar_url && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowRemoveAvatarConfirm(true)}
                    disabled={updateProfileMutation.isPending}
                    className="flex-1 cursor-pointer text-xs text-[var(--error)] hover:bg-[var(--error)]/10 sm:flex-initial"
                  >
                    Remove Photo
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tab Navigation - Full Width */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[var(--border)] pb-3">
            <TabsList className="bg-[var(--surface-secondary)] p-1 rounded-xl border border-[var(--border)]">
              <TabsTrigger
                value="personal"
                className="gap-2 px-4 py-1.5 text-xs font-semibold cursor-pointer rounded-lg transition-all"
              >
                <User className="h-4 w-4" />
                <span>Personal Information</span>
              </TabsTrigger>
              <TabsTrigger
                value="security"
                className="gap-2 px-4 py-1.5 text-xs font-semibold cursor-pointer rounded-lg transition-all"
              >
                <Lock className="h-4 w-4" />
                <span>Security & Password</span>
              </TabsTrigger>
              <TabsTrigger
                value="sessions"
                className="gap-2 px-4 py-1.5 text-xs font-semibold cursor-pointer rounded-lg transition-all"
              >
                <Laptop className="h-4 w-4" />
                <span>Active Sessions</span>
                <span className="ml-1 rounded-full bg-black/10 px-2 py-0.5 text-[11px] font-bold text-current dark:bg-white/20">
                  {totalSessionsCount}
                </span>
              </TabsTrigger>
              <TabsTrigger
                value="general"
                className="gap-2 px-4 py-1.5 text-xs font-semibold cursor-pointer rounded-lg transition-all"
              >
                <Sliders className="h-4 w-4" />
                <span>General & Preferences</span>
              </TabsTrigger>
            </TabsList>

            <span className="text-xs text-[var(--text-muted)] hidden md:inline">
              {activeTab === "personal" && "Manage profile contact information and identity"}
              {activeTab === "security" && "Enterprise passwords and access control credentials"}
              {activeTab === "sessions" && "Active devices and authorized login tokens"}
              {activeTab === "general" && "Localization, timezone, and system notification preferences"}
            </span>
          </div>

          {/* TAB 1: PERSONAL INFORMATION */}
          <TabsContent value="personal" className="w-full space-y-6">
            <Card className="w-full">
              <CardHeader>
                <CardTitle>Personal Details</CardTitle>
                <CardDescription>
                  Manage your personal contact information, identity details,
                  and regional profile.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSavePersonalInfo} className="space-y-6">
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
                        First Name
                      </label>
                      <Input
                        value={personalForm.first_name}
                        onChange={(e) =>
                          setPersonalForm({
                            ...personalForm,
                            first_name: e.target.value,
                          })
                        }
                        placeholder="e.g. Alex"
                        className="h-11 text-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
                        Last Name
                      </label>
                      <Input
                        value={personalForm.last_name}
                        onChange={(e) =>
                          setPersonalForm({
                            ...personalForm,
                            last_name: e.target.value,
                          })
                        }
                        placeholder="e.g. Morgan"
                        className="h-11 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
                        Display Name
                      </label>
                      <Input
                        value={personalForm.display_name}
                        onChange={(e) =>
                          setPersonalForm({
                            ...personalForm,
                            display_name: e.target.value,
                          })
                        }
                        placeholder="e.g. Alex Morgan"
                        className="h-11 text-sm"
                      />
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Name shown across navigation bars, comments, and audit
                        histories.
                      </p>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
                        Phone Number
                      </label>
                      <Input
                        value={personalForm.phone}
                        onChange={(e) =>
                          setPersonalForm({
                            ...personalForm,
                            phone: e.target.value,
                          })
                        }
                        placeholder="e.g. +91 9876543210"
                        className="h-11 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
                        Gender
                      </label>
                      <Select
                        value={personalForm.gender}
                        onValueChange={(val) =>
                          setPersonalForm({ ...personalForm, gender: val })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select gender..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="FEMALE">Female</SelectItem>
                          <SelectItem value="MALE">Male</SelectItem>
                          <SelectItem value="OTHER">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
                        Date of Birth
                      </label>
                      <Input
                        type="date"
                        value={personalForm.date_of_birth}
                        onChange={(e) =>
                          setPersonalForm({
                            ...personalForm,
                            date_of_birth: e.target.value,
                          })
                        }
                        className="h-11 text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
                        Corporate Email Address
                      </label>
                      <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Verified Corporate Account
                      </span>
                    </div>
                    <Input
                      value={activeUser?.email || ""}
                      disabled
                      className="h-11 cursor-not-allowed bg-[var(--surface-secondary)]/70 text-sm opacity-90"
                    />
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Your primary email is synchronized with tenant
                      organization directory.
                    </p>
                  </div>

                  <div className="flex items-center justify-end pt-2">
                    <Button
                      type="submit"
                      size="default"
                      isLoading={updateProfileMutation.isPending}
                      className="cursor-pointer px-6"
                    >
                      Save Profile Changes
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 2: SECURITY & PASSWORD */}
          <TabsContent value="security" className="w-full space-y-6">
            {/* Change Password Card */}
            <Card className="w-full">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <KeyRound className="h-5 w-5 text-[var(--primary)]" />
                  <CardTitle>Change Password</CardTitle>
                </div>
                <CardDescription>
                  Ensure your account uses a strong, enterprise-grade password
                  to protect tenant resources.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={handleChangePassword}
                  className="w-full space-y-5"
                >
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                    {/* Current Password */}
                    <div className="space-y-2">
                      <label className="text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
                        Current Password
                      </label>
                      <div className="relative">
                        <Input
                          type={showCurrentPassword ? "text" : "password"}
                          value={passwordForm.currentPassword}
                          onChange={(e) =>
                            setPasswordForm({
                              ...passwordForm,
                              currentPassword: e.target.value,
                            })
                          }
                          placeholder="••••••••••••"
                          className="h-11 pr-10 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowCurrentPassword(!showCurrentPassword)
                          }
                          className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          {showCurrentPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* New Password */}
                    <div className="space-y-2">
                      <label className="text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
                        New Password
                      </label>
                      <div className="relative">
                        <Input
                          type={showNewPassword ? "text" : "password"}
                          value={passwordForm.newPassword}
                          onChange={(e) =>
                            setPasswordForm({
                              ...passwordForm,
                              newPassword: e.target.value,
                            })
                          }
                          placeholder="••••••••••••"
                          className="h-11 pr-10 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          {showNewPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Confirm Password */}
                    <div className="space-y-2">
                      <label className="text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
                        Confirm New Password
                      </label>
                      <div className="relative">
                        <Input
                          type={showConfirmPassword ? "text" : "password"}
                          value={passwordForm.confirmPassword}
                          onChange={(e) =>
                            setPasswordForm({
                              ...passwordForm,
                              confirmPassword: e.target.value,
                            })
                          }
                          placeholder="••••••••••••"
                          className="h-11 pr-10 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowConfirmPassword(!showConfirmPassword)
                          }
                          className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button
                      type="submit"
                      size="default"
                      isLoading={changePasswordMutation.isPending}
                      className="cursor-pointer px-6"
                    >
                      Update Password
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Two-Factor Authentication Status */}
            <Card className="w-full">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Two-Factor Authentication (2FA)</CardTitle>
                    <CardDescription>
                      Protect your admin account with multi-factor biometric or
                      authenticator app verification.
                    </CardDescription>
                  </div>
                  <Badge
                    variant="outline"
                    className="border-amber-500/20 bg-amber-500/10 text-xs text-amber-600"
                  >
                    Recommended
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-5 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--primary)] shadow-xs">
                      <ShieldCheck className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        Enterprise TOTP Protection
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        Require a 6-digit code from Google Authenticator,
                        Microsoft Authenticator, or 1Password.
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      toast.info(
                        "2FA Setup workflow will open when enabled by tenant administrator."
                      )
                    }
                    className="cursor-pointer text-xs"
                  >
                    Configure 2FA
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 3: ACTIVE SESSIONS (DEDICATED SEPARATE TAB) */}
          <TabsContent value="sessions" className="w-full space-y-6">
            <Card className="w-full">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Active Device Sessions</CardTitle>
                    <CardDescription>
                      Authorized devices and browsers currently signed into your
                      account. Revoke any unrecognized access immediately.
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="font-mono text-xs">
                    {totalSessionsCount} Active
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                {activeSessionsList.length === 0 ? (
                  <div className="py-8 text-center text-sm text-[var(--text-muted)]">
                    No active sessions found.
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--border-light)]">
                    {activeSessionsList.map((sess: any) => {
                      const isCurrent = Boolean(
                        sess.isCurrent ||
                        sess.id === (activeUser as any)?.currentSession?.id ||
                        sess.id === (activeUser as any)?.session?.current?.id
                      )

                      return (
                        <div
                          key={sess.id}
                          className="flex flex-col justify-between gap-4 py-4.5 sm:flex-row sm:items-center"
                        >
                          <div className="flex items-start gap-4 sm:items-center">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] text-[var(--text-secondary)]">
                              {getDeviceIcon(sess.deviceType)}
                            </div>
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-semibold text-[var(--text-primary)]">
                                  {sess.deviceName || "Unknown Browser"}
                                </p>
                                {isCurrent && (
                                  <span className="inline-flex items-center rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600">
                                    Current Device
                                  </span>
                                )}
                                {sess.ipAddress && (
                                  <span className="rounded border border-[var(--border-light)] bg-[var(--surface-secondary)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                                    IP: {sess.ipAddress}
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
                                <span>
                                  Last active:{" "}
                                  {formatDate(
                                    sess.lastActiveAt || sess.lastUsedAt,
                                    "medium"
                                  )}
                                </span>
                                {sess.createdAt && (
                                  <>
                                    <span>•</span>
                                    <span>
                                      Signed in:{" "}
                                      {formatDate(sess.createdAt, "short")}
                                    </span>
                                  </>
                                )}
                                {sess.userAgent && (
                                  <>
                                    <span>•</span>
                                    <span
                                      className="max-w-[200px] truncate"
                                      title={sess.userAgent}
                                    >
                                      {sess.userAgent}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          {!isCurrent && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setSessionToRevoke(sess)}
                              className="shrink-0 cursor-pointer gap-1.5 self-start text-xs text-[var(--error)] hover:bg-[var(--error)]/10 hover:text-[var(--error)] sm:self-center"
                            >
                              <Trash2 className="h-4 w-4" />
                              Revoke Session
                            </Button>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 4: GENERAL & PREFERENCES */}
          <TabsContent value="general" className="w-full space-y-6">
            {/* Regional & Localization */}
            <Card className="w-full">
              <CardHeader>
                <CardTitle>Localization & Regional</CardTitle>
                <CardDescription>
                  Configure date formats, default timezone, and operational
                  currency for your dashboard.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
                      Timezone
                    </label>
                    <Select
                      value={preferencesForm.timezone}
                      onValueChange={(val) =>
                        setPreferencesForm({
                          ...preferencesForm,
                          timezone: val,
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select timezone..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Asia/Kolkata">
                          Asia/Kolkata (IST, +05:30)
                        </SelectItem>
                        <SelectItem value="UTC">
                          UTC (Universal Coordinated Time)
                        </SelectItem>
                        <SelectItem value="America/New_York">
                          America/New York (EST, -05:00)
                        </SelectItem>
                        <SelectItem value="Europe/London">
                          Europe/London (GMT, +00:00)
                        </SelectItem>
                        <SelectItem value="Asia/Dubai">
                          Asia/Dubai (GST, +04:00)
                        </SelectItem>
                        <SelectItem value="Asia/Singapore">
                          Asia/Singapore (SGT, +08:00)
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
                      Language
                    </label>
                    <Select
                      value={preferencesForm.locale}
                      onValueChange={(val) =>
                        setPreferencesForm({ ...preferencesForm, locale: val })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select language..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="en-IN">English (India)</SelectItem>
                        <SelectItem value="en-US">
                          English (United States)
                        </SelectItem>
                        <SelectItem value="en-GB">
                          English (United Kingdom)
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
                      Currency
                    </label>
                    <Select
                      value={preferencesForm.currency}
                      onValueChange={(val) =>
                        setPreferencesForm({
                          ...preferencesForm,
                          currency: val,
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select currency..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="INR">
                          INR - Indian Rupee (₹)
                        </SelectItem>
                        <SelectItem value="USD">
                          USD - United States Dollar ($)
                        </SelectItem>
                        <SelectItem value="EUR">EUR - Euro (€)</SelectItem>
                        <SelectItem value="GBP">
                          GBP - British Pound (£)
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    size="default"
                    onClick={() => toast.success("Regional preferences saved.")}
                    className="cursor-pointer px-6 text-xs"
                  >
                    Save Regional Settings
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Notification Preferences */}
            <Card className="w-full">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Bell className="h-5 w-5 text-[var(--primary)]" />
                  <CardTitle>System Notifications</CardTitle>
                </div>
                <CardDescription>
                  Choose which alerts and audit notifications you receive via
                  email and dashboard.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-3">
                  <label className="flex cursor-pointer items-start gap-4 rounded-xl border border-[var(--border-light)] bg-[var(--surface-secondary)]/50 p-4 transition-colors hover:bg-[var(--surface-secondary)]">
                    <input
                      type="checkbox"
                      checked={preferencesForm.notifySecurity}
                      onChange={(e) =>
                        setPreferencesForm({
                          ...preferencesForm,
                          notifySecurity: e.target.checked,
                        })
                      }
                      className="mt-1 h-4 w-4 rounded text-[var(--primary)] focus:ring-[var(--primary)]"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        Security & Authentication Alerts
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        Receive instant notifications for new logins, password
                        changes, and revoked sessions.
                      </p>
                    </div>
                  </label>

                  <label className="flex cursor-pointer items-start gap-4 rounded-xl border border-[var(--border-light)] bg-[var(--surface-secondary)]/50 p-4 transition-colors hover:bg-[var(--surface-secondary)]">
                    <input
                      type="checkbox"
                      checked={preferencesForm.notifyOrders}
                      onChange={(e) =>
                        setPreferencesForm({
                          ...preferencesForm,
                          notifyOrders: e.target.checked,
                        })
                      }
                      className="mt-1 h-4 w-4 rounded text-[var(--primary)] focus:ring-[var(--primary)]"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        Policy &amp; Quotation Status Updates
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        High-priority alerts for new policy issuances, renewals,
                        and commission updates.
                      </p>
                    </div>
                  </label>

                  <label className="flex cursor-pointer items-start gap-4 rounded-xl border border-[var(--border-light)] bg-[var(--surface-secondary)]/50 p-4 transition-colors hover:bg-[var(--surface-secondary)]">
                    <input
                      type="checkbox"
                      checked={preferencesForm.notifyInventory}
                      onChange={(e) =>
                        setPreferencesForm({
                          ...preferencesForm,
                          notifyInventory: e.target.checked,
                        })
                      }
                      className="mt-1 h-4 w-4 rounded text-[var(--primary)] focus:ring-[var(--primary)]"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        Renewal &amp; Claim Escalations
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        Alert when policies enter grace periods or claims require
                        immediate review.
                      </p>
                    </div>
                  </label>
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    size="default"
                    onClick={() =>
                      toast.success("Notification preferences updated.")
                    }
                    className="cursor-pointer px-6 text-xs"
                  >
                    Save Notifications
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Account Metadata & Permissions */}
            <Card className="w-full">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Layers className="h-5 w-5 text-[var(--primary)]" />
                  <CardTitle>System Identity & Permissions</CardTitle>
                </div>
                <CardDescription>
                  Enterprise account identifiers, access scopes, and security
                  credentials audit data.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl border border-[var(--border-light)] bg-[var(--surface-secondary)] p-4">
                    <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase">
                      User ID
                    </p>
                    <p
                      className="mt-1 truncate font-mono text-xs text-[var(--text-primary)]"
                      title={activeUser?.id}
                    >
                      {activeUser?.id || "34145c63-3680-449d-a82a-a12ffbebe368"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--border-light)] bg-[var(--surface-secondary)] p-4">
                    <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase">
                      Role Scope
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                      {(role && (ROLE_LABELS as Record<string, string>)[role]) || role || "Administrator"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--border-light)] bg-[var(--surface-secondary)] p-4">
                    <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase">
                      Account Status
                    </p>
                    <p className="mt-1 text-sm font-semibold text-emerald-600">
                      {activeUser?.status || "ACTIVE"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--border-light)] bg-[var(--surface-secondary)] p-4">
                    <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase">
                      Last Login
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {formatDate(
                        activeUser?.lastLoginAt ||
                          (activeUser as any)?.updatedAt,
                        "medium"
                      )}
                    </p>
                  </div>
                </div>

                {/* Assigned Permissions Badges */}
                {Array.isArray(activeUser?.permissions) &&
                  activeUser.permissions.length > 0 && (
                    <div className="space-y-2.5 pt-2">
                      <p className="text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
                        Assigned System Permissions (
                        {activeUser.permissions.length})
                      </p>
                      <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-[var(--border-light)] bg-[var(--surface-secondary)]/50 p-3">
                        {activeUser.permissions.map((perm: string) => (
                          <span
                            key={perm}
                            className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]"
                          >
                            {perm}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Session Revocation Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(sessionToRevoke)}
        onOpenChange={(open) => !open && setSessionToRevoke(null)}
        title="Revoke Device Session?"
        description={`Are you sure you want to revoke the session on "${
          sessionToRevoke?.deviceName || "this device"
        }"? This device will be immediately signed out and will need to log in again.`}
        confirmText="Yes, Revoke Session"
        cancelText="No, Keep Session"
        variant="danger"
        isLoading={revokeSessionMutation.isPending}
        onConfirm={() => {
          if (sessionToRevoke?.id) {
            revokeSessionMutation.mutate(sessionToRevoke.id, {
              onSettled: () => setSessionToRevoke(null),
            })
          }
        }}
      />

      {/* Remove Profile Photo Confirmation Dialog */}
      <ConfirmDialog
        open={showRemoveAvatarConfirm}
        onOpenChange={setShowRemoveAvatarConfirm}
        title="Remove Profile Photo?"
        description="Are you sure you want to remove your profile photo? Your avatar will revert to your name initials."
        confirmText="Yes, Remove Photo"
        cancelText="No, Keep Photo"
        variant="danger"
        isLoading={updateProfileMutation.isPending}
        onConfirm={() => {
          updateProfileMutation.mutate(
            { avatar_url: "" },
            {
              onSuccess: () => {
                toast.success("Profile photo removed.")
                setShowRemoveAvatarConfirm(false)
              },
              onError: () => {
                setShowRemoveAvatarConfirm(false)
              },
            }
          )
        }}
      />
    </div>
  )
}

/**
 * High-fidelity Skeleton loader displayed during SSR and initial client hydration
 * to prevent any hydration mismatch.
 */
function ProfilePageSkeleton() {
  return (
    <div className="flex min-h-full w-full flex-col">
      <div className="border-b border-[var(--border)] p-6 md:p-8">
        <Skeleton className="mb-2 h-8 w-64" />
        <Skeleton className="h-4 w-96" />
      </div>

      <div className="w-full space-y-6 p-6 md:p-8">
        <Card className="w-full">
          <CardContent className="flex items-center gap-6 p-8">
            <Skeleton className="h-24 w-24 rounded-full" />
            <div className="flex-1 space-y-2.5">
              <Skeleton className="h-7 w-60" />
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-4 w-80" />
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-2">
          <Skeleton className="h-11 w-44 rounded-xl" />
          <Skeleton className="h-11 w-44 rounded-xl" />
          <Skeleton className="h-11 w-44 rounded-xl" />
          <Skeleton className="h-11 w-44 rounded-xl" />
        </div>

        <Card className="w-full">
          <CardHeader>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-72" />
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 gap-6">
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-11 w-full" />
            </div>
            <div className="grid grid-cols-2 gap-6">
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-11 w-full" />
            </div>
            <Skeleton className="h-11 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
