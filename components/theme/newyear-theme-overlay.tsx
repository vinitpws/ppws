"use client";

import React, { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { usePathname } from "next/navigation";

interface FloatingBalloonSpec {
  id: number;
  leftPct: number;
  bodyColor: string;
  midColor: string;
  shineColor: string;
  stringColor: string;
  label?: string;
  sizeClass: string;
  durationSec: number;
  delaySec: number;
  driftPx: number;
}

interface BuntingLetterCard {
  char: string;
  bg: string;
  border: string;
  text: string;
  isSpacer?: boolean;
  isYear?: boolean;
}

const BUNTING_CARDS: BuntingLetterCard[] = [
  { char: "H", bg: "#1E1B4B", border: "#FACC15", text: "#FEF08A" },
  { char: "A", bg: "#BE123C", border: "#FDE047", text: "#FFFFFF" },
  { char: "P", bg: "#047857", border: "#FACC15", text: "#FEF9C3" },
  { char: "P", bg: "#B45309", border: "#FEF08A", text: "#FFFFFF" },
  { char: "Y", bg: "#6D28D9", border: "#FACC15", text: "#FEF08A" },
  { char: " ", bg: "transparent", border: "transparent", text: "", isSpacer: true },
  { char: "N", bg: "#1D4ED8", border: "#FACC15", text: "#FFFFFF" },
  { char: "E", bg: "#BE123C", border: "#FDE047", text: "#FEF08A" },
  { char: "W", bg: "#1E1B4B", border: "#FACC15", text: "#FFFFFF" },
  { char: " ", bg: "transparent", border: "transparent", text: "", isSpacer: true },
  { char: "Y", bg: "#047857", border: "#FACC15", text: "#FEF08A" },
  { char: "E", bg: "#6D28D9", border: "#FDE047", text: "#FFFFFF" },
  { char: "A", bg: "#B45309", border: "#FEF08A", text: "#FFFFFF" },
  { char: "R", bg: "#1E1B4B", border: "#FACC15", text: "#FEF08A" },
  { char: " ", bg: "transparent", border: "transparent", text: "", isSpacer: true },
  { char: "2", bg: "#F59E0B", border: "#FFFFFF", text: "#1E1B4B", isYear: true },
  { char: "0", bg: "#FACC15", border: "#FFFFFF", text: "#1E1B4B", isYear: true },
  { char: "2", bg: "#F59E0B", border: "#FFFFFF", text: "#1E1B4B", isYear: true },
  { char: "7", bg: "#FACC15", border: "#FFFFFF", text: "#1E1B4B", isYear: true },
];

const FLOATING_BALLOONS: FloatingBalloonSpec[] = [
  {
    id: 1,
    leftPct: 4,
    bodyColor: "#F59E0B",
    midColor: "#B45309",
    shineColor: "#FEF9C3",
    stringColor: "#92400E",
    label: "2027",
    sizeClass: "h-22 w-15 sm:h-26 sm:w-18",
    durationSec: 12.5,
    delaySec: -1,
    driftPx: 20,
  },
  {
    id: 2,
    leftPct: 14,
    bodyColor: "#EC4899",
    midColor: "#9D174D",
    shineColor: "#FCE7F3",
    stringColor: "#BE185D",
    label: "★",
    sizeClass: "h-17 w-12 sm:h-21 sm:w-15",
    durationSec: 15,
    delaySec: -5.5,
    driftPx: -18,
  },
  {
    id: 3,
    leftPct: 24,
    bodyColor: "#3B82F6",
    midColor: "#1D4ED8",
    shineColor: "#DBEAFE",
    stringColor: "#1E40AF",
    sizeClass: "h-19 w-13 sm:h-23 sm:w-16",
    durationSec: 13.5,
    delaySec: -8.5,
    driftPx: 24,
  },
  {
    id: 4,
    leftPct: 35,
    bodyColor: "#10B981",
    midColor: "#047857",
    shineColor: "#D1FAE5",
    stringColor: "#065F46",
    label: "★",
    sizeClass: "h-16 w-11 sm:h-20 sm:w-14",
    durationSec: 16,
    delaySec: -2.5,
    driftPx: -20,
  },
  {
    id: 5,
    leftPct: 48,
    bodyColor: "#8B5CF6",
    midColor: "#5B21B6",
    shineColor: "#EDE9FE",
    stringColor: "#4C1D95",
    label: "2027",
    sizeClass: "h-21 w-15 sm:h-25 sm:w-17",
    durationSec: 14,
    delaySec: -10.5,
    driftPx: 16,
  },
  {
    id: 6,
    leftPct: 60,
    bodyColor: "#EF4444",
    midColor: "#B91C1C",
    shineColor: "#FEE2E2",
    stringColor: "#991B1B",
    sizeClass: "h-17 w-12 sm:h-20 sm:w-14",
    durationSec: 15.5,
    delaySec: -4,
    driftPx: -22,
  },
  {
    id: 7,
    leftPct: 72,
    bodyColor: "#FACC15",
    midColor: "#CA8A04",
    shineColor: "#FEFCE8",
    stringColor: "#A16207",
    label: "★",
    sizeClass: "h-20 w-14 sm:h-24 sm:w-16",
    durationSec: 12,
    delaySec: -7,
    driftPx: 18,
  },
  {
    id: 8,
    leftPct: 83,
    bodyColor: "#0EA5E9",
    midColor: "#0369A1",
    shineColor: "#E0F2FE",
    stringColor: "#075985",
    label: "2027",
    sizeClass: "h-18 w-13 sm:h-22 sm:w-15",
    durationSec: 14.5,
    delaySec: -1.5,
    driftPx: -16,
  },
  {
    id: 9,
    leftPct: 92,
    bodyColor: "#F43F5E",
    midColor: "#BE123C",
    shineColor: "#FFE4E6",
    stringColor: "#9F1239",
    sizeClass: "h-16 w-11 sm:h-20 sm:w-14",
    durationSec: 13.8,
    delaySec: -9.5,
    driftPx: -14,
  },
  {
    id: 10,
    leftPct: 20,
    bodyColor: "#14B8A6",
    midColor: "#0F766E",
    shineColor: "#CCFBF1",
    stringColor: "#115E59",
    label: "★",
    sizeClass: "h-15 w-11 sm:h-18 sm:w-13",
    durationSec: 16.5,
    delaySec: -12,
    driftPx: 15,
  },
];

const CONFETTI_BURST_SPECS = [
  { cx: "-54px", cy: "-108px", color: "#FACC15", w: 9, h: 4, delay: "0s" },
  { cx: "-22px", cy: "-132px", color: "#EC4899", w: 6, h: 11, delay: "0.04s" },
  { cx: "14px", cy: "-142px", color: "#38BDF8", w: 9, h: 5, delay: "0.01s" },
  { cx: "52px", cy: "-120px", color: "#10B981", w: 7, h: 7, delay: "0.07s" },
  { cx: "78px", cy: "-94px", color: "#A855F7", w: 10, h: 4, delay: "0.03s" },
  { cx: "-68px", cy: "-80px", color: "#F97316", w: 7, h: 7, delay: "0.08s" },
  { cx: "36px", cy: "-100px", color: "#EF4444", w: 8, h: 4, delay: "0.05s" },
  { cx: "-6px", cy: "-152px", color: "#FDE047", w: 6, h: 10, delay: "0.02s" },
  { cx: "66px", cy: "-136px", color: "#F43F5E", w: 6, h: 6, delay: "0.06s" },
  { cx: "-38px", cy: "-145px", color: "#22C55E", w: 8, h: 4, delay: "0.04s" },
];

const FALLING_CONFETTI = Array.from({ length: 20 }, (_, i) => {
  const colors = ["#FACC15", "#EC4899", "#38BDF8", "#10B981", "#8B5CF6", "#F97316"];
  return {
    id: i,
    leftPct: ((i * 5.1 + 3) % 94) + 3,
    color: colors[i % colors.length],
    width: i % 2 === 0 ? 7 : 5,
    height: i % 3 === 0 ? 11 : 6,
    durationSec: 7 + (i % 5) * 1.4,
    delaySec: -((i * 1.1) % 9),
    driftPx: (i % 2 === 0 ? 1 : -1) * (18 + (i % 4) * 8),
  };
});

function PartyBalloonSvg({
  idSuffix,
  bodyColor,
  midColor,
  shineColor,
  stringColor,
  label,
  className,
}: {
  idSuffix: string;
  bodyColor: string;
  midColor: string;
  shineColor: string;
  stringColor: string;
  label?: string;
  className?: string;
}) {
  const gradId = `nyBalloonGrad_${idSuffix}`;
  return (
    <svg
      viewBox="0 0 76 136"
      className={`${className || "h-22 w-15"} drop-shadow-[0_10px_16px_rgba(30,27,75,0.22)]`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradId} cx="34%" cy="28%" r="70%">
          <stop offset="0%" stopColor={shineColor} />
          <stop offset="32%" stopColor={bodyColor} />
          <stop offset="100%" stopColor={midColor} />
        </radialGradient>
      </defs>

      {/* Curly Ribbon String */}
      <path
        d="M38 82 C31 94, 46 103, 35 115 C28 123, 43 129, 36 135"
        fill="none"
        stroke={stringColor}
        strokeWidth="1.9"
        strokeLinecap="round"
        opacity="0.88"
      />
      {/* Knot & Metallic Gold Collar */}
      <polygon points="34,77 42,77 39,83 37,83" fill={midColor} />
      <rect x="33" y="75" width="10" height="3.2" rx="1.5" fill="#FACC15" />

      {/* 3D Glossy Balloon Body */}
      <path
        d="M38 6 C57 6, 69 23, 68 43 C67 61, 52 74, 38 76 C24 74, 9 61, 8 43 C7 23, 19 6, 38 6 Z"
        fill={`url(#${gradId})`}
        stroke="rgba(255,255,255,0.5)"
        strokeWidth="1.4"
      />
      {/* Specular Crescent Shine */}
      <path
        d="M21 20 C16 29, 16 39, 19 48"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="4.2"
        strokeLinecap="round"
        opacity="0.65"
      />
      <circle cx="24" cy="14" r="2.4" fill="#FFFFFF" opacity="0.8" />

      {label && (
        <text
          x="38"
          y="48"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize={label.length > 2 ? "12" : "16"}
          fontWeight="900"
          letterSpacing="0.5"
          style={{ textShadow: "0 1px 2px rgba(0,0,0,0.35)" }}
        >
          {label}
        </text>
      )}
    </svg>
  );
}

function ChampagneBottlePopSvg({
  mirrored = false,
  idPrefix,
}: {
  mirrored?: boolean;
  idPrefix: string;
}) {
  return (
    <div
      className={
        mirrored
          ? "relative h-36 w-32 sm:h-52 sm:w-48 -scale-x-100"
          : "relative h-36 w-32 sm:h-52 sm:w-48"
      }
      aria-hidden="true"
    >
      {/* Multi-color Confetti Bursting from Bottle Neck */}
      <div className="pointer-events-none absolute left-[64px] top-[28px] sm:left-[92px] sm:top-[42px]">
        {CONFETTI_BURST_SPECS.map((c, idx) => (
          <span
            key={idx}
            className="newyear-confetti-piece absolute rounded-[2px]"
            style={
              {
                width: `${c.w}px`,
                height: `${c.h}px`,
                backgroundColor: c.color,
                animationDelay: c.delay,
                "--cx": c.cx,
                "--cy": c.cy,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      <svg
        viewBox="0 0 210 215"
        className="h-full w-full overflow-visible drop-shadow-[0_12px_22px_rgba(30,27,75,0.32)]"
      >
        <defs>
          <linearGradient
            id={`nyBottleGlass_${idPrefix}`}
            x1="0"
            y1="0"
            x2="1"
            y2="0"
          >
            <stop offset="0%" stopColor="#052E16" />
            <stop offset="28%" stopColor="#15803D" />
            <stop offset="60%" stopColor="#14532D" />
            <stop offset="100%" stopColor="#052E16" />
          </linearGradient>
          <linearGradient
            id={`nyGoldFoil_${idPrefix}`}
            x1="0"
            y1="0"
            x2="1"
            y2="0"
          >
            <stop offset="0%" stopColor="#B45309" />
            <stop offset="35%" stopColor="#FDE047" />
            <stop offset="70%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#92400E" />
          </linearGradient>
          <linearGradient
            id={`nyFizzGrad_${idPrefix}`}
            x1="0"
            y1="1"
            x2="0"
            y2="0"
          >
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="55%" stopColor="#FFFBEB" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.15" />
          </linearGradient>
        </defs>

        {/* Celebration Champagne Flute beside bottle */}
        <g transform="translate(124, 108) rotate(-8)">
          <path
            d="M12 0 L34 0 L30 34 C29 44, 17 44, 16 34 Z"
            fill="rgba(255,255,255,0.72)"
            stroke="#F59E0B"
            strokeWidth="1.8"
          />
          <path
            d="M14 14 L32 14 L29 33 C28 41, 18 41, 17 33 Z"
            fill="#FDE047"
            opacity="0.88"
          />
          <circle cx="21" cy="24" r="1.4" fill="#FFFFFF" />
          <circle cx="26" cy="19" r="1.2" fill="#FFFFFF" />
          <line x1="23" y1="42" x2="23" y2="74" stroke="#F59E0B" strokeWidth="2.4" />
          <ellipse cx="23" cy="75" rx="12" ry="3.5" fill="#FDE047" stroke="#B45309" strokeWidth="1.4" />
        </g>

        {/* Luxury Champagne Bottle */}
        <g transform="translate(18, 22) rotate(28, 76, 120)">
          <g className="newyear-bottle-shake">
            {/* Golden Fizz & Effervescent Spray */}
            <g className="newyear-fizz-spray">
              <path
                d="M70 30 C58 8, 63 -24, 76 -52 C84 -24, 92 8, 82 30 Z"
                fill={`url(#nyFizzGrad_${idPrefix})`}
              />
              <circle cx="66" cy="4" r="6" fill="#FFFBEB" opacity="0.95" />
              <circle cx="84" cy="0" r="5" fill="#FDE047" opacity="0.95" />
              <circle cx="75" cy="-18" r="7" fill="#FFFFFF" opacity="0.92" />
              <circle cx="64" cy="-34" r="4" fill="#FACC15" />
              <circle cx="88" cy="-30" r="4.5" fill="#FEF08A" />
              <circle cx="76" cy="-54" r="4.8" fill="#FFFFFF" />
              <circle cx="58" cy="-52" r="2.8" fill="#FDE047" />
              <circle cx="94" cy="-48" r="3" fill="#FFFBEB" />
            </g>

            {/* Popped Mushroom Cork + Wire Muselet */}
            <g className="newyear-cork-launch">
              <rect
                x="68"
                y="14"
                width="16"
                height="18"
                rx="3.5"
                fill="#D97706"
                stroke="#78350F"
                strokeWidth="1.6"
              />
              <ellipse
                cx="76"
                cy="14"
                rx="10"
                ry="4.8"
                fill="#F59E0B"
                stroke="#78350F"
                strokeWidth="1.5"
              />
              <ellipse cx="76" cy="12" rx="6" ry="2.2" fill="#FDE047" />
              <line x1="70" y1="22" x2="82" y2="22" stroke="#FDE68A" strokeWidth="1.5" />
            </g>

            {/* Bottle Silhouette */}
            <path
              d="M67 34 L85 34 L90 74 C98 84, 104 96, 104 112 L104 170 C104 177, 98 182, 90 182 L62 182 C54 182, 48 177, 48 170 L48 112 C48 96, 54 84, 62 74 Z"
              fill={`url(#nyBottleGlass_${idPrefix})`}
              stroke="#052E16"
              strokeWidth="2.2"
            />

            {/* Gold Foil Neck Wrap + Red Wax Seal Band */}
            <path
              d="M66 34 L86 34 L90 72 L62 72 Z"
              fill={`url(#nyGoldFoil_${idPrefix})`}
              stroke="#92400E"
              strokeWidth="1.5"
            />
            <rect x="61" y="68" width="30" height="6" rx="2" fill="#BE123C" stroke="#FDE047" strokeWidth="1.1" />
            <rect
              x="64"
              y="31"
              width="24"
              height="6.5"
              rx="3"
              fill="#FDE047"
              stroke="#92400E"
              strokeWidth="1.4"
            />

            {/* Glass Specular Reflections */}
            <path
              d="M56 106 L56 168"
              stroke="#4ADE80"
              strokeWidth="4.5"
              strokeLinecap="round"
              opacity="0.45"
            />
            <path
              d="M63 114 L63 164"
              stroke="#FFFFFF"
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity="0.35"
            />

            {/* Luxury Embossed Label "2027 GRAND CHEERS" */}
            <rect
              x="54"
              y="104"
              width="44"
              height="52"
              rx="5"
              fill="#FFFBEB"
              stroke="#F59E0B"
              strokeWidth="2.4"
            />
            <rect x="57" y="108" width="38" height="44" rx="3" fill="none" stroke="#D97706" strokeWidth="0.9" strokeDasharray="2 1.5" />
            <rect x="58" y="110" width="36" height="5" rx="1.5" fill="#BE123C" />
            <text
              x="76"
              y="130"
              textAnchor="middle"
              fill="#1E1B4B"
              fontSize="12.5"
              fontWeight="900"
            >
              2027
            </text>
            <text
              x="76"
              y="141"
              textAnchor="middle"
              fill="#B45309"
              fontSize="6.5"
              fontWeight="800"
              letterSpacing="0.8"
            >
              HAPPY NY
            </text>
            <circle cx="76" cy="147" r="2.2" fill="#F59E0B" />
          </g>
        </g>
      </svg>
    </div>
  );
}

function FireworkBurstSvg({
  color,
  secondaryColor,
  className,
  delay = "0s",
}: {
  color: string;
  secondaryColor: string;
  className?: string;
  delay?: string;
}) {
  return (
    <svg
      viewBox="0 0 120 120"
      style={{ animationDelay: delay }}
      className={`newyear-firework-burst ${className || "h-24 w-24"}`}
      aria-hidden="true"
    >
      {Array.from({ length: 12 }, (_, i) => {
        const angle = (i * 30 * Math.PI) / 180;
        const x2 = 60 + Math.cos(angle) * 46;
        const y2 = 60 + Math.sin(angle) * 46;
        const xMid = 60 + Math.cos(angle) * 20;
        const yMid = 60 + Math.sin(angle) * 20;
        const c = i % 2 === 0 ? color : secondaryColor;
        return (
          <g key={i}>
            <line
              x1={xMid}
              y1={yMid}
              x2={x2}
              y2={y2}
              stroke={c}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeDasharray="3 3"
            />
            <circle cx={x2} cy={y2} r="3.2" fill={c} />
          </g>
        );
      })}
      <circle cx="60" cy="60" r="4.5" fill="#FEF08A" />
    </svg>
  );
}

function HappyNewYearLetterBunting() {
  return (
    <div
      aria-label="Happy New Year 2027"
      className="newyear-ribbon-banner fixed left-0 right-0 top-[58px] sm:top-[64px] z-40 pointer-events-none select-none flex justify-center px-2"
    >
      <div className="relative flex flex-col items-center max-w-full">
        {/* Curved Golden Garland String */}
        <svg
          viewBox="0 0 760 22"
          preserveAspectRatio="none"
          className="h-3.5 w-[96vw] max-w-[740px] overflow-visible"
          aria-hidden="true"
        >
          <path
            d="M 8 4 Q 380 20 752 4"
            fill="none"
            stroke="#D97706"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M 8 3.2 Q 380 19.2 752 3.2"
            fill="none"
            stroke="#FEF08A"
            strokeWidth="1"
            strokeDasharray="4 4"
            strokeLinecap="round"
          />
        </svg>

        {/* Letter-by-Letter Hanging Ribbon Cards */}
        <div className="-mt-1.5 flex flex-wrap items-start justify-center gap-0.5 sm:gap-1.5">
          {BUNTING_CARDS.map((item, idx) => {
            if (item.isSpacer) {
              return (
                <span
                  key={`sp-${idx}`}
                  className="w-1.5 sm:w-2.5 shrink-0"
                  aria-hidden="true"
                />
              );
            }

            // Slight vertical curve matching the garland arc
            const distFromCenter = Math.abs(idx - (BUNTING_CARDS.length - 1) / 2);
            const dropPx = Math.max(0, Math.round(6 - distFromCenter * 0.55));

            return (
              <div
                key={`bunting-${idx}`}
                className="newyear-bunting-card relative flex flex-col items-center"
                style={{
                  marginTop: `${dropPx}px`,
                  animationDelay: `${-(idx * 0.22).toFixed(2)}s`,
                }}
              >
                {/* Gold Clasp Ring */}
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full border border-[#B45309] bg-[#FDE047] -mb-0.5 z-10 shadow-2xs"
                />

                {/* Individual Hanging Letter Ribbon Card */}
                <span
                  style={{
                    backgroundColor: item.bg,
                    borderColor: item.border,
                    color: item.text,
                    clipPath: item.isYear
                      ? "polygon(0% 0%, 100% 0%, 100% 84%, 50% 100%, 0% 84%)"
                      : "polygon(0% 0%, 100% 0%, 100% 86%, 50% 100%, 0% 86%)",
                  }}
                  className="flex h-7 w-5 sm:h-9 sm:w-7 items-center justify-center border-t-2 pb-1 text-[10px] sm:text-xs font-black tracking-tight shadow-[0_4px_10px_rgba(30,27,75,0.28)]"
                >
                  {item.char}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function CornerBalloonBouquet({ side }: { side: "left" | "right" }) {
  return (
    <div
      className={
        side === "left"
          ? "newyear-balloon-sway pointer-events-none absolute bottom-14 sm:bottom-20 left-1 sm:left-6 flex items-end -space-x-5 sm:-space-x-4 opacity-95"
          : "newyear-balloon-sway pointer-events-none absolute bottom-14 sm:bottom-20 right-1 sm:right-6 flex items-end -space-x-5 sm:-space-x-4 opacity-95"
      }
      style={{ animationDelay: side === "right" ? "-2s" : "0s" }}
      aria-hidden="true"
    >
      <PartyBalloonSvg
        idSuffix={`bouquet-${side}-1`}
        bodyColor={side === "left" ? "#EC4899" : "#3B82F6"}
        midColor={side === "left" ? "#9D174D" : "#1D4ED8"}
        shineColor={side === "left" ? "#FCE7F3" : "#DBEAFE"}
        stringColor={side === "left" ? "#BE185D" : "#1E40AF"}
        className="h-16 w-11 sm:h-22 sm:w-15 -rotate-14"
      />
      <PartyBalloonSvg
        idSuffix={`bouquet-${side}-2`}
        bodyColor="#F59E0B"
        midColor="#B45309"
        shineColor="#FEF9C3"
        stringColor="#92400E"
        label="2027"
        className="h-20 w-14 sm:h-26 sm:w-18 z-10 -translate-y-2"
      />
      <PartyBalloonSvg
        idSuffix={`bouquet-${side}-3`}
        bodyColor={side === "left" ? "#8B5CF6" : "#10B981"}
        midColor={side === "left" ? "#5B21B6" : "#047857"}
        shineColor={side === "left" ? "#EDE9FE" : "#D1FAE5"}
        stringColor={side === "left" ? "#4C1D95" : "#065F46"}
        label="★"
        className="h-16 w-11 sm:h-22 sm:w-15 rotate-12"
      />
    </div>
  );
}

function NewYearOverlayInner() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
    >
      {/* 1. Upper-Side Letter-by-Letter "HAPPY NEW YEAR 2027" Ribbon Garland */}
      <HappyNewYearLetterBunting />

      {/* 2. Sky Celebration Fireworks (Left & Right) */}
      <FireworkBurstSvg
        color="#FACC15"
        secondaryColor="#EC4899"
        className="fixed left-4 top-28 sm:left-16 sm:top-24 h-20 w-20 sm:h-28 sm:w-28"
        delay="0s"
      />
      <FireworkBurstSvg
        color="#38BDF8"
        secondaryColor="#A855F7"
        className="fixed right-4 top-32 sm:right-16 sm:top-24 h-20 w-20 sm:h-28 sm:w-28"
        delay="-2.1s"
      />

      {/* 3. Drifting Celebration Confetti Streamers */}
      {FALLING_CONFETTI.map((c) => (
        <span
          key={c.id}
          className="newyear-confetti-fall rounded-[2px]"
          style={
            {
              left: `${c.leftPct}%`,
              width: `${c.width}px`,
              height: `${c.height}px`,
              backgroundColor: c.color,
              animationDuration: `${c.durationSec}s`,
              animationDelay: `${c.delaySec}s`,
              "--cf-drift": `${c.driftPx}px`,
            } as React.CSSProperties
          }
        />
      ))}

      {/* 4. Floating 3D Party Balloons */}
      {FLOATING_BALLOONS.map((b) => (
        <div
          key={b.id}
          className="newyear-balloon-float"
          style={
            {
              left: `${b.leftPct}%`,
              animationDuration: `${b.durationSec}s`,
              animationDelay: `${b.delaySec}s`,
              "--ny-drift": `${b.driftPx}px`,
            } as React.CSSProperties
          }
        >
          <PartyBalloonSvg
            idSuffix={`float-${b.id}`}
            bodyColor={b.bodyColor}
            midColor={b.midColor}
            shineColor={b.shineColor}
            stringColor={b.stringColor}
            label={b.label}
            className={b.sizeClass}
          />
        </div>
      ))}

      {/* 5. Corner Balloon Bouquets (Both Sides) */}
      <CornerBalloonBouquet side="left" />
      <CornerBalloonBouquet side="right" />

      {/* 6. Popping Luxury Champagne Bottles & Flutes (Both Sides on All Screens) */}
      <div className="absolute -bottom-2 -left-1 sm:left-4">
        <ChampagneBottlePopSvg idPrefix="left" />
      </div>
      <div className="absolute -bottom-2 -right-1 sm:right-4">
        <ChampagneBottlePopSvg idPrefix="right" mirrored />
      </div>
    </div>
  );
}

export function NewYearThemeOverlay() {
  const { theme, resolvedTheme } = useTheme();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isAuthPage = Boolean(
    pathname?.startsWith("/login") ||
      pathname?.startsWith("/forgot-password") ||
      pathname?.startsWith("/reset-password") ||
      pathname?.startsWith("/auth")
  );

  const activeTheme = mounted ? (theme || resolvedTheme || "light") : "light";

  if (!mounted || activeTheme !== "newyear" || isAuthPage) {
    return null;
  }

  return <NewYearOverlayInner />;
}
