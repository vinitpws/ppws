"use client";

import React from "react";
import { motion } from "motion/react";

interface PolicyAnimatedLogoProps {
  accentColor?: string;
  scallopColor?: string;
  logoSrc?: string;
  logoAlt?: string;
  isCancelled?: boolean;
}

/**
 * Animated company emblem for Step 9 policy creation success,
 * matching the 12-point rotating scalloped starburst seal from Payment Proof
 * with the insurer's proper logo centered inside and an animated verification badge.
 */
export function PolicyAnimatedLogo({
  accentColor = "#C83E4D",
  scallopColor = "#FADCE0",
  logoSrc = "/icons/loader-logo.png",
  logoAlt = "Company Brand Logo",
  isCancelled = false,
}: PolicyAnimatedLogoProps) {
  // 12-point scalloped / starburst outer seal path around (50, 50)
  const points: string[] = [];
  const spikes = 12;
  const outerR = 47;
  const innerR = 39.5;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI * i) / spikes - Math.PI / 2;
    const x = 50 + r * Math.cos(angle);
    const y = 50 + r * Math.sin(angle);
    points.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }

  return (
    <div className="relative flex h-24 w-24 items-center justify-center select-none">
      {/* Subtle pulse glow matching Payment Proof */}
      <motion.span
        aria-hidden="true"
        animate={{ scale: [0.92, 1.2, 0.92], opacity: [0.35, 0.08, 0.35] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        style={{ backgroundColor: `${accentColor}40` }}
        className="absolute inset-1 rounded-full"
      />

      {/* Rotating 12-point scalloped starburst outer seal */}
      <motion.svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        initial={{ scale: 0.6, opacity: 0, rotate: -30 }}
        animate={{ scale: 1, opacity: 1, rotate: 360 }}
        transition={{
          scale: { type: "spring", stiffness: 240, damping: 18 },
          opacity: { duration: 0.25 },
          rotate: { duration: 18, repeat: Infinity, ease: "linear" },
        }}
        className="absolute inset-0 h-full w-full"
      >
        <polygon
          points={points.join(" ")}
          fill={scallopColor}
          strokeLinejoin="round"
        />
      </motion.svg>

      {/* Center crisp white logo badge */}
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{
          delay: 0.08,
          type: "spring",
          stiffness: 280,
          damping: 18,
        }}
        style={{ borderColor: `${accentColor}35` }}
        className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full border-2 bg-white p-1.5 shadow-sm dark:bg-[var(--surface)]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoSrc}
          alt={logoAlt}
          className="h-9 w-9 rounded-full object-contain"
        />

        {/* Animated bottom-right verification / status checkmark */}
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{
            delay: 0.26,
            type: "spring",
            stiffness: 340,
            damping: 16,
          }}
          style={{ backgroundColor: accentColor }}
          className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-white shadow-xs dark:border-[var(--surface)]"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-3.5 w-3.5 fill-none stroke-current"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {isCancelled ? (
              <motion.path
                d="M7 7l10 10M17 7L7 17"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.4, duration: 0.35, ease: "easeOut" }}
              />
            ) : (
              <motion.path
                d="M5 13l4 4L19 7"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.4, duration: 0.35, ease: "easeOut" }}
              />
            )}
          </svg>
        </motion.span>
      </motion.div>
    </div>
  );
}

export function GcPolicyAnimatedLogo() {
  return (
    <PolicyAnimatedLogo
      accentColor="#C83E4D"
      scallopColor="#FADCE0"
      logoSrc="/icons/gc_logo.png"
      logoAlt="Generali Central"
    />
  );
}
