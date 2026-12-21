"use client";

import React from "react";
import { motion } from "motion/react";

/**
 * Animated company emblem for Step 9 policy creation success.
 * Renders expanding brand pulse halos, a counter-rotating crimson celebratory ring,
 * the crisp PWS logo mark, an animated verification checkmark, and floating micro-sparkles.
 */
export function GcPolicyAnimatedLogo() {
  return (
    <div className="relative flex h-24 w-24 items-center justify-center select-none">
      {/* Expanding outer celebration rings */}
      <motion.span
        aria-hidden="true"
        initial={{ scale: 0.75, opacity: 0.65 }}
        animate={{ scale: [0.85, 1.35], opacity: [0.55, 0] }}
        transition={{
          duration: 2.2,
          repeat: Infinity,
          ease: "easeOut",
        }}
        className="absolute inset-0 rounded-full border-2 border-[#C83E4D]/35"
      />
      <motion.span
        aria-hidden="true"
        initial={{ scale: 0.75, opacity: 0.45 }}
        animate={{ scale: [0.9, 1.5], opacity: [0.4, 0] }}
        transition={{
          duration: 2.2,
          delay: 0.65,
          repeat: Infinity,
          ease: "easeOut",
        }}
        className="absolute inset-0 rounded-full border border-[#F59E0B]/40"
      />

      {/* Slowly rotating celebratory dashed orbit */}
      <motion.svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        animate={{ rotate: 360 }}
        transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
        className="absolute inset-0 h-full w-full"
      >
        <circle
          cx="50"
          cy="50"
          r="45"
          fill="none"
          stroke="#C83E4D"
          strokeOpacity="0.35"
          strokeWidth="2"
          strokeDasharray="8 6"
          strokeLinecap="round"
        />
      </motion.svg>

      {/* Center brand emblem circle */}
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
        className="relative flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#C83E4D]/25 bg-white shadow-md dark:bg-[var(--surface)]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/icons/loader-logo.png"
          alt="Company Brand Logo"
          className="h-11 w-11 object-contain"
        />

        {/* Animated bottom-right verified badge */}
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{
            delay: 0.28,
            type: "spring",
            stiffness: 340,
            damping: 16,
          }}
          className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#C83E4D] text-white shadow-xs dark:border-[var(--surface)]"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-3.5 w-3.5 fill-none stroke-current"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <motion.path
              d="M5 13l4 4L19 7"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 0.42, duration: 0.35, ease: "easeOut" }}
            />
          </svg>
        </motion.span>
      </motion.div>

      {/* Subtle orbiting twinkle sparks */}
      <motion.span
        aria-hidden="true"
        animate={{ scale: [0.8, 1.3, 0.8], opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
        className="absolute right-2 top-1.5 h-2 w-2 rounded-full bg-[#C83E4D]"
      />
      <motion.span
        aria-hidden="true"
        animate={{ scale: [1.2, 0.7, 1.2], opacity: [0.9, 0.4, 0.9] }}
        transition={{ duration: 2.1, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-2 left-1.5 h-1.5 w-1.5 rounded-full bg-[#F59E0B]"
      />
    </div>
  );
}
