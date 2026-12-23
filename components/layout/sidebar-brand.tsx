"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

interface SidebarBrandProps {
  isCollapsed?: boolean;
  onNavigate?: () => void;
}

/**
 * Brand logo header displaying `/Final-logo.svg` in expanded mode and
 * its cropped emblem mark in collapsed desktop icon-only mode.
 */
export function SidebarBrand({
  isCollapsed = false,
  onNavigate,
}: SidebarBrandProps) {
  const [logoError, setLogoError] = useState(false);

  return (
    <Link
      href="/dashboard"
      onClick={onNavigate}
      aria-label="Prime Wealth Care Dashboard"
      className={cn(
        "flex items-center transition-all duration-200 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-border)] rounded-lg",
        isCollapsed ? "justify-center w-11 h-11" : "justify-center w-full px-1"
      )}
    >
      {!logoError ? (
        isCollapsed ? (
          <div
            className="h-10 w-10 overflow-hidden shrink-0 flex items-center justify-center rounded-lg bg-[var(--surface)] p-1 border border-[var(--border)] shadow-2xs"
            title="Prime Wealth Care"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/pws-mark.png"
              alt="Prime Wealth Care"
              className="h-full w-full object-contain select-none"
              onError={() => setLogoError(true)}
            />
          </div>
        ) : (
          <div className="flex items-center justify-center w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/Final-logo.svg"
              alt="Prime Wealth Care"
              className="h-10 sm:h-11 2xl:h-12 w-auto max-w-[200px] 2xl:max-w-[232px] object-contain object-center select-none"
              onError={() => setLogoError(true)}
            />
          </div>
        )
      ) : (
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--teal)] text-white shadow-xs">
            <ShieldCheck className="h-5 w-5" />
          </div>
          {!isCollapsed && (
            <div className="flex flex-col leading-tight">
              <span className="text-sm font-bold tracking-tight text-[var(--text-primary)]">
                Prime Wealth Care
              </span>
              <span className="text-[10px] font-medium text-[var(--teal-dark)]">
                Insurance &amp; Wealth
              </span>
            </div>
          )}
        </div>
      )}
    </Link>
  );
}
