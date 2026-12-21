"use client";

import React, { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { usePathname } from "next/navigation";
import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

export function Toaster({ ...props }: ToasterProps) {
  const { theme = "light", resolvedTheme } = useTheme();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Auth pages (login, forgot-password, reset-password) must ALWAYS show proper light theme toast
  const isAuthPage = Boolean(
    pathname?.startsWith("/login") ||
    pathname?.startsWith("/forgot-password") ||
    pathname?.startsWith("/reset-password") ||
    pathname?.startsWith("/auth")
  );

  const isDashboardPage =
    pathname === "/dashboard" || Boolean(pathname?.startsWith("/dashboard/"));

  const currentTheme = mounted ? (theme || resolvedTheme || "light") : "light";
  const isCyberpunk = isDashboardPage && currentTheme === "cyberpunk";
  const isChristmas = isDashboardPage && currentTheme === "christmas";
  const isSankranti = isDashboardPage && currentTheme === "sankranti";
  const isDark =
    !isAuthPage &&
    (currentTheme === "dark" ||
      (isDashboardPage &&
        (currentTheme === "cyberpunk" || currentTheme === "christmas")));
  const effectiveTheme: "light" | "dark" = isDark ? "dark" : "light";

  return (
    <Sonner
      theme={effectiveTheme}
      className="toaster group"
      position="top-right"
      closeButton
      richColors={false}
      toastOptions={{
        classNames: {
          toast: isCyberpunk
            ? "group toast group-[.toaster]:!bg-[#0C1029] group-[.toaster]:!text-[#F0F9FF] group-[.toaster]:!border-[#00F0FF]/40 group-[.toaster]:!shadow-[0_0_24px_rgba(0,240,255,0.22)] group-[.toaster]:!rounded-2xl font-sans text-sm"
            : isChristmas
              ? "group toast group-[.toaster]:!bg-[#0B1426]/95 group-[.toaster]:!text-[#F8FAFC] group-[.toaster]:!border-[#FACC15]/40 group-[.toaster]:!shadow-[0_12px_28px_rgba(0,0,0,0.65)] group-[.toaster]:!rounded-2xl font-sans text-sm"
              : isSankranti
                ? "group toast group-[.toaster]:!bg-[#FFFDF8] group-[.toaster]:!text-[#3B1A08] group-[.toaster]:!border-[#EA580C]/40 group-[.toaster]:!shadow-[0_8px_24px_rgba(234,88,12,0.15)] group-[.toaster]:!rounded-2xl font-sans text-sm"
                : isDark
                  ? "group toast group-[.toaster]:!bg-slate-900 group-[.toaster]:!text-slate-100 group-[.toaster]:!border-slate-800 group-[.toaster]:!shadow-2xl group-[.toaster]:!rounded-2xl font-sans text-sm"
                  : "group toast group-[.toaster]:!bg-white group-[.toaster]:!text-slate-900 group-[.toaster]:!border-slate-200 group-[.toaster]:!shadow-xl group-[.toaster]:!rounded-2xl font-sans text-sm",
          description: isCyberpunk
            ? "group-[.toast]:!text-[#8BA3D4] text-xs"
            : isChristmas
              ? "group-[.toast]:!text-[#CBD5E1] text-xs"
              : isSankranti
                ? "group-[.toast]:!text-[#854D27] text-xs"
                : isDark
                  ? "group-[.toast]:!text-slate-400 text-xs"
                  : "group-[.toast]:!text-slate-500 text-xs",
          actionButton:
            "group-[.toast]:!bg-[var(--teal-dark)] group-[.toast]:!text-white font-medium rounded-xl text-xs",
          cancelButton: isDark
            ? "group-[.toast]:!bg-slate-800 group-[.toast]:!text-slate-200 font-medium rounded-xl text-xs"
            : "group-[.toast]:!bg-slate-100 group-[.toast]:!text-slate-700 font-medium rounded-xl text-xs",
          closeButton: isDark
            ? "!bg-slate-800 !text-slate-300 !border-slate-700 hover:!bg-slate-700"
            : "!bg-slate-100 !text-slate-600 !border-slate-200 hover:!bg-slate-200",
          success: isCyberpunk
            ? "!border-[#00FFA3]/50 !bg-[#0C1029] !text-[#F0F9FF] [&_[data-icon]]:!text-[#00FFA3]"
            : isDark
              ? "!border-emerald-500/40 !bg-slate-900 !text-slate-100 [&_[data-icon]]:!text-emerald-400"
              : "!border-emerald-400/50 !bg-white !text-slate-900 [&_[data-icon]]:!text-emerald-600",
          error: isCyberpunk
            ? "!border-[#FF2A85]/60 !bg-[#0C1029] !text-[#F0F9FF] [&_[data-icon]]:!text-[#FF2E63]"
            : isDark
              ? "!border-rose-500/40 !bg-slate-900 !text-slate-100 [&_[data-icon]]:!text-rose-400"
              : "!border-rose-300/80 !bg-white !text-slate-900 [&_[data-icon]]:!text-rose-600",
          warning: isCyberpunk
            ? "!border-[#FFE600]/55 !bg-[#0C1029] !text-[#F0F9FF] [&_[data-icon]]:!text-[#FFE600]"
            : isDark
              ? "!border-amber-500/40 !bg-slate-900 !text-slate-100 [&_[data-icon]]:!text-amber-400"
              : "!border-amber-300/80 !bg-white !text-slate-900 [&_[data-icon]]:!text-amber-600",
          success: isCyberpunk
            ? "!border-[#00FFA3]/50 !bg-[#0C1029] !text-[#F0F9FF] [&_[data-icon]]:!text-[#00FFA3]"
            : isDark
              ? "!border-emerald-500/40 !bg-slate-900 !text-slate-100 [&_[data-icon]]:!text-emerald-400"
              : "!border-emerald-400/50 !bg-white !text-slate-900 [&_[data-icon]]:!text-emerald-600",
          error: isCyberpunk
            ? "!border-[#FF2A85]/60 !bg-[#0C1029] !text-[#F0F9FF] [&_[data-icon]]:!text-[#FF2E63]"
            : isDark
              ? "!border-rose-500/40 !bg-slate-900 !text-slate-100 [&_[data-icon]]:!text-rose-400"
              : "!border-rose-300/80 !bg-white !text-slate-900 [&_[data-icon]]:!text-rose-600",
          warning: isCyberpunk
            ? "!border-[#FFE600]/55 !bg-[#0C1029] !text-[#F0F9FF] [&_[data-icon]]:!text-[#FFE600]"
            : isDark
              ? "!border-amber-500/40 !bg-slate-900 !text-slate-100 [&_[data-icon]]:!text-amber-400"
              : "!border-amber-300/80 !bg-white !text-slate-900 [&_[data-icon]]:!text-amber-600",
          info: isDark
            ? "!border-sky-500/40 !bg-slate-900 !text-slate-100 [&_[data-icon]]:!text-sky-400"
            : "!border-sky-300/80 !bg-white !text-slate-900 [&_[data-icon]]:!text-sky-600",
        },
      }}
      {...props}
    />
  );
}
