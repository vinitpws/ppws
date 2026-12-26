"use client"

import * as React from "react"
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes"
import { usePathname } from "next/navigation"

function isThemeEnabledPath(pathname: string | null | undefined): boolean {
  if (!pathname) return true
  return !(
    pathname.startsWith("/login") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/reset-password") ||
    pathname.startsWith("/auth")
  )
}

function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      themes={["light", "dark", "cyberpunk", "christmas", "sankranti", "newyear"]}
      storageKey="pws-theme"
      disableTransitionOnChange
      {...props}
    >
      <DashboardThemeRouteSync />
      <ThemeHotkey />
      {children}
    </NextThemesProvider>
  )
}

function DashboardThemeRouteSync() {
  const pathname = usePathname()

  React.useEffect(() => {
    document.documentElement.dataset.dashboardRoute = isThemeEnabledPath(pathname)
      ? "true"
      : "false"
  }, [pathname])

  return null
}

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false
  }

  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  )
}

const THEME_CYCLE = ["light", "dark", "cyberpunk", "christmas", "sankranti", "newyear"] as const

function ThemeHotkey() {
  const { theme, resolvedTheme, setTheme } = useTheme()

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat) {
        return
      }

      if (event.metaKey || event.ctrlKey || event.altKey) {
        return
      }

      if (!event.key || event.key.toLowerCase() !== "d") {
        return
      }

      if (isTypingTarget(event.target)) {
        return
      }

      const active = (theme || resolvedTheme || "light") as (typeof THEME_CYCLE)[number]
      const currentIdx = THEME_CYCLE.indexOf(active)
      const nextTheme = THEME_CYCLE[(currentIdx + 1) % THEME_CYCLE.length]
      setTheme(nextTheme)
    }

    window.addEventListener("keydown", onKeyDown)

    return () => {
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [theme, resolvedTheme, setTheme])

  return null
}

export { ThemeProvider }
