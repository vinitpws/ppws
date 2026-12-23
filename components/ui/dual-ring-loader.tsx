"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface DualRingLoaderProps {
  size?: "sm" | "md" | "lg";
  text?: string;
  subtext?: string;
  showLogo?: boolean;
  darkSurface?: boolean;
  className?: string;
}

/**
 * Animated dual-ring loader matching the clean frosted emblem style:
 * larger crisp counter-rotating rings with no white inner background box,
 * framing the transparent PWS mark directly over a soft aqua glow.
 */
export function DualRingLoader({
  size = "md",
  text,
  subtext,
  showLogo = true,
  darkSurface = false,
  className,
}: DualRingLoaderProps) {
  const sizeMap = {
    sm: { ring: 56, border: 2.5, logoBox: 32 },
    md: { ring: 88, border: 3, logoBox: 48 },
    lg: { ring: 120, border: 3.5, logoBox: 66 },
  };

  const { ring, border, logoBox } = sizeMap[size];

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-4",
        className
      )}
    >
      {/* Subtle Aqua Halo */}
      <div
        className="relative flex items-center justify-center rounded-full"
        style={{
          width: ring + 16,
          height: ring + 16,
          background:
            "radial-gradient(circle, rgba(20,184,166,0.18) 0%, rgba(20,184,166,0) 70%)",
        }}
      >
        <div
          className="dual-ring-container"
          style={{ width: ring, height: ring }}
        >
          {/* Outer Ring — Clockwise */}
          <div
            className="dual-ring dual-ring-outer"
            style={{
              width: ring,
              height: ring,
              borderWidth: border,
            }}
          />
          {/* Inner Ring — Counter-Clockwise */}
          <div
            className="dual-ring dual-ring-inner"
            style={{
              width: ring * 0.78,
              height: ring * 0.78,
              borderWidth: border,
            }}
          />

          {/* Transparent Center Brand Emblem (No white background box) */}
          {showLogo && (
            <div
              className="relative z-10 flex items-center justify-center pointer-events-none"
              style={{ width: logoBox, height: logoBox }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/loader-logo.png"
                alt="Prime Wealth Care"
                className="h-full w-full object-contain"
              />
            </div>
          )}
        </div>
      </div>

      {(text || subtext) && (
        <div className="text-center space-y-0.5 max-w-xs">
          {text && (
            <p
              className={cn(
                "text-sm font-semibold tracking-tight",
                darkSurface ? "text-white" : "text-[var(--text-primary)]"
              )}
            >
              {text}
            </p>
          )}
          {subtext && (
            <p
              className={cn(
                "text-xs",
                darkSurface ? "text-sky-100/85" : "text-[var(--text-secondary)]"
              )}
            >
              {subtext}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Full-screen overlay with floating GPU-composited dual-ring emblem (no heavy viewport backdrop blur).
 */
export function BrandLoaderOverlay({
  open,
  text,
  subtext,
}: {
  open: boolean;
  text?: string;
  subtext?: string;
}) {
  if (!open) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--background)]/75 p-4 will-change-transform"
    >
      <DualRingLoader
        size="lg"
        text={text}
        subtext={subtext}
        showLogo
      />
    </div>
  );
}
