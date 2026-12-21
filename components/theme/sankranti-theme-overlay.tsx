"use client";

import React, { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { usePathname } from "next/navigation";

interface FreeKiteSpec {
  id: number;
  className: string;
  bodyColor: string;
  trimColor: string;
  tailColor: string;
  sizeClass: string;
  durationSec: number;
  delaySec: number;
}

const FREE_KITES: FreeKiteSpec[] = [
  {
    id: 1,
    className: "sankranti-free-kite-1",
    bodyColor: "#F97316",
    trimColor: "#FDE047",
    tailColor: "#EA580C",
    sizeClass: "h-10 w-10 sm:h-12 sm:w-12",
    durationSec: 16,
    delaySec: -2,
  },
  {
    id: 2,
    className: "sankranti-free-kite-2",
    bodyColor: "#E11D48",
    trimColor: "#FFFFFF",
    tailColor: "#FB7185",
    sizeClass: "h-9 w-9 sm:h-11 sm:w-11",
    durationSec: 19,
    delaySec: -7,
  },
  {
    id: 3,
    className: "sankranti-free-kite-3",
    bodyColor: "#0EA5E9",
    trimColor: "#FACC15",
    tailColor: "#38BDF8",
    sizeClass: "h-11 w-11 sm:h-13 sm:w-13",
    durationSec: 17,
    delaySec: -11,
  },
  {
    id: 4,
    className: "sankranti-free-kite-4",
    bodyColor: "#8B5CF6",
    trimColor: "#F472B6",
    tailColor: "#A78BFA",
    sizeClass: "h-9 w-9 sm:h-10 sm:w-10",
    durationSec: 21,
    delaySec: -4,
  },
  {
    id: 5,
    className: "sankranti-free-kite-5",
    bodyColor: "#10B981",
    trimColor: "#FDE047",
    tailColor: "#34D399",
    sizeClass: "h-10 w-10 sm:h-12 sm:w-12",
    durationSec: 18,
    delaySec: -13,
  },
  {
    id: 6,
    className: "sankranti-free-kite-6",
    bodyColor: "#EAB308",
    trimColor: "#DC2626",
    tailColor: "#F59E0B",
    sizeClass: "h-8 w-8 sm:h-10 sm:w-10",
    durationSec: 23,
    delaySec: -16,
  },
  {
    id: 7,
    className: "sankranti-free-kite-7",
    bodyColor: "#EC4899",
    trimColor: "#38BDF8",
    tailColor: "#F43F5E",
    sizeClass: "h-9 w-9 sm:h-11 sm:w-11",
    durationSec: 20,
    delaySec: -9,
  },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeInOut(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function PatangSvg({
  bodyColor,
  trimColor,
  tailColor,
  className = "h-12 w-12",
  knotRef,
  looseThreadRef,
}: {
  bodyColor: string;
  trimColor: string;
  tailColor: string;
  className?: string;
  knotRef?: React.RefObject<SVGCircleElement | null>;
  looseThreadRef?: React.RefObject<SVGPathElement | null>;
}) {
  return (
    <svg
      viewBox="0 0 84 114"
      className={`${className} drop-shadow-[0_8px_14px_rgba(124,45,18,0.22)]`}
      aria-hidden="true"
    >
      {/* Diamond Patang Body */}
      <polygon
        points="42,4 76,38 42,72 8,38"
        fill={bodyColor}
        stroke="#FFFFFF"
        strokeWidth="2"
      />
      <polygon points="42,4 76,38 42,72" fill={trimColor} opacity="0.28" />
      <line x1="42" y1="4" x2="42" y2="72" stroke="#78350F" strokeWidth="1.5" />
      <path
        d="M10,38 Q42,23 74,38"
        fill="none"
        stroke="#78350F"
        strokeWidth="1.5"
      />
      <circle
        cx="42"
        cy="38"
        r="4.5"
        fill={trimColor}
        stroke="#FFFFFF"
        strokeWidth="1.2"
      />
      <polygon
        points="42,70 33,82 51,82"
        fill={trimColor}
        stroke="#FFFFFF"
        strokeWidth="1.2"
      />
      <path
        d="M42,82 Q35,91 43,99 Q49,105 40,111"
        fill="none"
        stroke={tailColor}
        strokeWidth="2.4"
        strokeLinecap="round"
        className="sankranti-tail-flutter"
      />
      {/* Trailing cut Manja thread (visible only after kite is cut) */}
      {looseThreadRef && (
        <path
          ref={looseThreadRef}
          d="M42,42 Q28,60 36,80 T24,108"
          fill="none"
          stroke="rgba(255,255,255,0.85)"
          strokeWidth="1.3"
          strokeDasharray="3 2"
          style={{ opacity: 0 }}
        />
      )}
      <circle ref={knotRef} cx="42" cy="42" r="2.2" fill="#FFFFFF" />
    </svg>
  );
}

/**
 * Detailed anatomically proportioned male Uttarayan kite flyer standing on terrace.
 */
function KiteFlyerLeftSvg({
  handRef,
}: {
  handRef: React.RefObject<SVGCircleElement | null>;
}) {
  return (
    <svg
      viewBox="0 0 180 205"
      className="h-32 w-auto sm:h-40 md:h-44 drop-shadow-[0_10px_18px_rgba(67,20,7,0.28)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="leftKurtaGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient id="leftWallGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FED7AA" />
          <stop offset="100%" stopColor="#FDBA74" />
        </linearGradient>
      </defs>

      {/* Terracotta Rooftop Wall & Ledge */}
      <rect x="6" y="176" width="168" height="28" rx="4" fill="url(#leftWallGrad)" stroke="#C2410C" strokeWidth="2" />
      <rect x="2" y="172" width="176" height="8" rx="3" fill="#FFEDD5" stroke="#EA580C" strokeWidth="1.5" />
      <line x1="34" y1="184" x2="72" y2="184" stroke="#EA580C" strokeWidth="1.4" opacity="0.45" />
      <line x1="108" y1="191" x2="152" y2="191" stroke="#EA580C" strokeWidth="1.4" opacity="0.45" />

      {/* Ground Shadow */}
      <ellipse cx="78" cy="172" rx="34" ry="5" fill="#9A3412" opacity="0.22" />

      {/* Back Leg & Front Leg (relaxed wide stance) */}
      <path
        d="M71 120 L63 147 L56 169"
        fill="none"
        stroke="#1E293B"
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M89 120 L97 146 L104 169"
        fill="none"
        stroke="#334155"
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Trousers highlight fold */}
      <path d="M90 123 L97 146" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />

      {/* Sneakers */}
      <path d="M47 169 C47 164, 61 163, 64 168 L64 173 L46 173 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.6" />
      <path d="M97 168 C100 163, 114 164, 115 169 L115 173 L96 173 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.6" />
      <line x1="48" y1="171" x2="63" y2="171" stroke="#EA580C" strokeWidth="2" />
      <line x1="97" y1="171" x2="114" y2="171" stroke="#EA580C" strokeWidth="2" />

      {/* Left Rear Arm Holding Firki Spool */}
      <path
        d="M62 72 L45 92 L36 104"
        fill="none"
        stroke="#EA580C"
        strokeWidth="11"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Hand & Fingers */}
      <circle cx="34" cy="106" r="5.5" fill="#F1B88E" stroke="#C27D52" strokeWidth="1" />

      {/* Colorful Firki (Kite Spool) */}
      <g transform="translate(15, 92) rotate(-14)">
        <line x1="0" y1="16" x2="36" y2="16" stroke="#78350F" strokeWidth="3.2" strokeLinecap="round" />
        <ellipse cx="7" cy="16" rx="2.8" ry="11" fill="#FDE047" stroke="#9A3412" strokeWidth="1.2" />
        <rect x="8" y="6" width="20" height="20" rx="2.5" fill="#0284C7" stroke="#FFFFFF" strokeWidth="1.3" />
        <ellipse cx="29" cy="16" rx="2.8" ry="11" fill="#FDE047" stroke="#9A3412" strokeWidth="1.2" />
        <line x1="10" y1="11" x2="26" y2="11" stroke="#FDE047" strokeWidth="2" />
        <line x1="10" y1="16" x2="26" y2="16" stroke="#FFFFFF" strokeWidth="1.8" />
        <line x1="10" y1="21" x2="26" y2="21" stroke="#FDE047" strokeWidth="2" />
      </g>

      {/* Torso / Sculpted Festive Kurta */}
      <path
        d="M60 66 C60 61, 98 61, 100 66 L104 114 C104 121, 96 125, 80 125 C64 125, 57 121, 57 114 Z"
        fill="url(#leftKurtaGrad)"
        stroke="#9A3412"
        strokeWidth="1.6"
      />
      {/* Kurta Collar & Festive Gold Placket */}
      <path d="M74 63 L80 82 L86 63" fill="none" stroke="#FEF08A" strokeWidth="2.4" strokeLinejoin="round" />
      <line x1="80" y1="68" x2="80" y2="90" stroke="#FDE047" strokeWidth="2.2" />
      {/* Draped Scarf / Khes */}
      <path
        d="M62 66 Q58 95 66 116"
        fill="none"
        stroke="#FACC15"
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.9"
      />

      {/* Neck */}
      <rect x="74" y="51" width="11" height="14" rx="4" fill="#E8A97E" />

      {/* Head (3/4 profile tilted up toward sky) */}
      <g transform="rotate(-10 80 42)">
        <ellipse cx="81" cy="40" rx="13" ry="14.5" fill="#F1B88E" stroke="#C27D52" strokeWidth="1.2" />
        {/* Ear */}
        <ellipse cx="68" cy="42" rx="3" ry="4.5" fill="#E8A97E" stroke="#C27D52" strokeWidth="1" />
        {/* Hair with volume */}
        <path
          d="M68 38 C67 24, 86 21, 94 31 C90 29, 79 29, 73 36 Z"
          fill="#1E293B"
        />
        <path d="M70 30 Q82 22 93 29" fill="none" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
        {/* Sunglasses */}
        <path d="M81 36 H94 V41 C94 43, 88 44, 82 41 Z" fill="#0F172A" stroke="#38BDF8" strokeWidth="0.9" />
        <line x1="69" y1="38" x2="81" y2="38" stroke="#0F172A" strokeWidth="1.6" />
        {/* Nose & Cheerful Smile */}
        <path d="M93 41 L96 44 L92 45" fill="none" stroke="#B46A42" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M85 48 Q90 51 93 48" fill="none" stroke="#9A3412" strokeWidth="1.5" strokeLinecap="round" />
      </g>

      {/* Right Active Arm Pulling Manja String */}
      <g className="sankranti-arm-pull">
        <path
          d="M95 70 L114 55 L130 37"
          fill="none"
          stroke="#EA580C"
          strokeWidth="10.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Wrist & Fingers */}
        <path
          d="M126 41 L133 34"
          stroke="#F1B88E"
          strokeWidth="7.5"
          strokeLinecap="round"
        />
        <circle cx="135" cy="32" r="5" fill="#F1B88E" stroke="#C27D52" strokeWidth="1" />
        {/* Anchor node for live Manja string */}
        <circle ref={handRef} cx="137" cy="30" r="2.2" fill="#FFFFFF" opacity="0.9" />
      </g>
    </svg>
  );
}

/**
 * Detailed anatomically proportioned female/right-side Uttarayan kite flyer standing on terrace.
 */
function KiteFlyerRightSvg({
  handRef,
}: {
  handRef: React.RefObject<SVGCircleElement | null>;
}) {
  return (
    <svg
      viewBox="0 0 180 205"
      className="h-32 w-auto sm:h-40 md:h-44 drop-shadow-[0_10px_18px_rgba(3,105,161,0.28)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="rightKurtiGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F43F5E" />
          <stop offset="100%" stopColor="#BE123C" />
        </linearGradient>
        <linearGradient id="rightWallGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="100%" stopColor="#7DD3FC" />
        </linearGradient>
      </defs>

      {/* Sky-Blue Terracotta Terrace Parapet */}
      <rect x="6" y="176" width="168" height="28" rx="4" fill="url(#rightWallGrad)" stroke="#0369A1" strokeWidth="2" />
      <rect x="2" y="172" width="176" height="8" rx="3" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.5" />
      <line x1="28" y1="184" x2="70" y2="184" stroke="#0284C7" strokeWidth="1.4" opacity="0.4" />
      <line x1="106" y1="191" x2="146" y2="191" stroke="#0284C7" strokeWidth="1.4" opacity="0.4" />

      {/* Ground Shadow */}
      <ellipse cx="102" cy="172" rx="34" ry="5" fill="#0369A1" opacity="0.2" />

      {/* Legs & Jeans */}
      <path
        d="M91 122 L83 148 L77 169"
        fill="none"
        stroke="#312E81"
        strokeWidth="11"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M109 122 L117 148 L124 169"
        fill="none"
        stroke="#1E1B4B"
        strokeWidth="11"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Sneakers */}
      <path d="M66 169 C67 164, 80 163, 83 168 L83 173 L66 173 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.6" />
      <path d="M116 168 C119 163, 132 164, 134 169 L134 173 L116 173 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.6" />
      <line x1="67" y1="171" x2="82" y2="171" stroke="#E11D48" strokeWidth="2" />
      <line x1="117" y1="171" x2="133" y2="171" stroke="#E11D48" strokeWidth="2" />

      {/* Right Rear Arm Holding Spool */}
      <path
        d="M118 72 L135 92 L144 104"
        fill="none"
        stroke="#E11D48"
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="146" cy="106" r="5.2" fill="#F1B88E" stroke="#C27D52" strokeWidth="1" />

      {/* Golden-Red Firki Spool */}
      <g transform="translate(130, 92) rotate(14)">
        <line x1="0" y1="16" x2="36" y2="16" stroke="#78350F" strokeWidth="3.2" strokeLinecap="round" />
        <ellipse cx="7" cy="16" rx="2.8" ry="11" fill="#FFFFFF" stroke="#9F1239" strokeWidth="1.2" />
        <rect x="8" y="6" width="20" height="20" rx="2.5" fill="#FACC15" stroke="#FFFFFF" strokeWidth="1.3" />
        <ellipse cx="29" cy="16" rx="2.8" ry="11" fill="#FFFFFF" stroke="#9F1239" strokeWidth="1.2" />
        <line x1="10" y1="11" x2="26" y2="11" stroke="#DC2626" strokeWidth="2" />
        <line x1="10" y1="16" x2="26" y2="16" stroke="#0EA5E9" strokeWidth="1.8" />
        <line x1="10" y1="21" x2="26" y2="21" stroke="#DC2626" strokeWidth="2" />
      </g>

      {/* Flowing Yellow Dupatta Trail */}
      <path
        d="M115 68 Q138 82 132 115 Q128 128 140 138"
        fill="none"
        stroke="#FACC15"
        strokeWidth="6"
        strokeLinecap="round"
        opacity="0.92"
      />

      {/* Sculpted Kurti Body */}
      <path
        d="M81 66 C82 61, 118 61, 119 66 L124 122 C112 127, 88 127, 77 122 Z"
        fill="url(#rightKurtiGrad)"
        stroke="#881337"
        strokeWidth="1.6"
      />
      <path d="M93 64 L100 80 L107 64" fill="none" stroke="#FDE047" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M80 100 Q100 104 121 100" fill="none" stroke="#FDE047" strokeWidth="2.2" />

      {/* Neck */}
      <rect x="95" y="51" width="10" height="14" rx="4" fill="#E8A97E" />

      {/* Head Tilted Upward Left */}
      <g transform="rotate(10 100 42)">
        {/* Hair Ponytail */}
        <path d="M112 38 Q128 45 123 64" fill="none" stroke="#1E293B" strokeWidth="7" strokeLinecap="round" />
        <circle cx="114" cy="39" r="3" fill="#FACC15" />

        <ellipse cx="99" cy="40" rx="12.5" ry="14" fill="#F1B88E" stroke="#C27D52" strokeWidth="1.2" />
        <ellipse cx="111" cy="42" rx="2.8" ry="4.2" fill="#E8A97E" stroke="#C27D52" strokeWidth="1" />
        {/* Hair */}
        <path d="M86 33 C92 22, 112 24, 112 39 C104 31, 93 30, 86 33 Z" fill="#1E293B" />
        {/* Sunglasses */}
        <path d="M86 36 H99 V41 C98 43, 91 44, 86 41 Z" fill="#0F172A" stroke="#FDE047" strokeWidth="0.9" />
        <line x1="99" y1="38" x2="110" y2="38" stroke="#0F172A" strokeWidth="1.5" />
        {/* Nose & Smile */}
        <path d="M87 41 L84 44 L88 45" fill="none" stroke="#B46A42" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M87 48 Q91 51 95 48" fill="none" stroke="#881337" strokeWidth="1.5" strokeLinecap="round" />
      </g>

      {/* Left Active Arm Pulling Manja String */}
      <g className="sankranti-arm-pull-alt">
        <path
          d="M84 70 L64 55 L49 37"
          fill="none"
          stroke="#E11D48"
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M53 41 L46 34" stroke="#F1B88E" strokeWidth="7" strokeLinecap="round" />
        <circle cx="44" cy="32" r="4.8" fill="#F1B88E" stroke="#C27D52" strokeWidth="1" />
        <circle ref={handRef} cx="42" cy="30" r="2.2" fill="#FFFFFF" opacity="0.9" />
      </g>
    </svg>
  );
}

function SankrantiOverlayInner() {
  const leftHandRef = useRef<SVGCircleElement | null>(null);
  const rightHandRef = useRef<SVGCircleElement | null>(null);

  const leftKiteWrapRef = useRef<HTMLDivElement | null>(null);
  const rightKiteWrapRef = useRef<HTMLDivElement | null>(null);
  const leftKiteKnotRef = useRef<SVGCircleElement | null>(null);
  const rightKiteKnotRef = useRef<SVGCircleElement | null>(null);
  const leftLooseThreadRef = useRef<SVGPathElement | null>(null);
  const rightLooseThreadRef = useRef<SVGPathElement | null>(null);

  const leftStringPathRef = useRef<SVGPathElement | null>(null);
  const rightStringPathRef = useRef<SVGPathElement | null>(null);
  const penchSparkRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    const startMs = performance.now();
    const CYCLE_MS = 16000;
    let rafId = 0;

    const animateBattle = (now: number) => {
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 720;
      const totalElapsed = now - startMs;
      const cycleIndex = Math.floor(totalElapsed / CYCLE_MS);
      const p = (totalElapsed % CYCLE_MS) / CYCLE_MS;

      // Alternate which flyer cuts the opponent's kite each round
      const rightGetsCut = cycleIndex % 2 === 0;

      // Compute Left Hero Kite kinematics (x, y, rotDeg, opacity)
      let lx = vw * 0.22;
      let ly = vh * 0.26;
      let lRot = 18;
      let lOpacity = 1;
      let lCut = false;

      // Compute Right Hero Kite kinematics
      let rx = vw * 0.74;
      let ry = vh * 0.28;
      let rRot = -18;
      let rOpacity = 1;
      let rCut = false;

      const windX = Math.sin(totalElapsed * 0.0022) * 14;
      const windY = Math.cos(totalElapsed * 0.0018) * 10;

      if (p < 0.34) {
        // Phase 1: Both kites approach center-sky smoothly
        const t = easeInOut(p / 0.34);
        lx = lerp(vw * 0.2, vw * 0.45, t) + windX * 0.6;
        ly = lerp(vh * 0.28, vh * 0.22, t) + windY * 0.6;
        lRot = lerp(14, 24, t);

        rx = lerp(vw * 0.78, vw * 0.52, t) - windX * 0.6;
        ry = lerp(vh * 0.3, vh * 0.23, t) + windY * 0.6;
        rRot = lerp(-14, -24, t);
      } else if (p < 0.58) {
        // Phase 2: PENCH! Strings cross & duel near center-sky
        const penchT = (p - 0.34) / 0.24;
        const clashShake = Math.sin(penchT * Math.PI * 10) * 14;
        const diveY = Math.cos(penchT * Math.PI * 6) * 11;

        lx = vw * 0.46 + clashShake;
        ly = vh * 0.22 + diveY;
        lRot = 24 + Math.sin(penchT * 18) * 12;

        rx = vw * 0.5 - clashShake * 0.85;
        ry = vh * 0.24 - diveY * 0.85;
        rRot = -24 - Math.sin(penchT * 18) * 12;
      } else if (p < 0.92) {
        // Phase 3: CUT! Winning kite soars high; Cut kite tumbles freely from center to opposite side
        const cutT = (p - 0.58) / 0.34;
        const smoothCut = easeInOut(cutT);

        if (rightGetsCut) {
          rCut = true;
          // Winner (Left) soars back victoriously
          lx = lerp(vw * 0.46, vw * 0.26, smoothCut) + windX * 0.5;
          ly = lerp(vh * 0.22, vh * 0.14, smoothCut) + windY * 0.4;
          lRot = lerp(24, 14, smoothCut);

          // Cut Right Kite drifts freely from center-sky (0.50vw, 0.24vh) -> across to right-lower sky (1.06vw, 0.56vh)
          rx =
            lerp(vw * 0.5, vw * 1.07, cutT) +
            Math.sin(cutT * Math.PI * 3) * 26;
          ry =
            lerp(vh * 0.24, vh * 0.54, cutT) +
            Math.cos(cutT * Math.PI * 4) * 20;
          rRot = -20 + cutT * 420;
          rOpacity = cutT > 0.78 ? lerp(1, 0, (cutT - 0.78) / 0.22) : 1;
        } else {
          lCut = true;
          // Winner (Right) soars victoriously
          rx = lerp(vw * 0.5, vw * 0.72, smoothCut) + windX * 0.5;
          ry = lerp(vh * 0.24, vh * 0.14, smoothCut) + windY * 0.4;
          rRot = lerp(-24, -14, smoothCut);

          // Cut Left Kite drifts freely from center-sky (0.46vw, 0.22vh) -> across to far left (-0.08vw, 0.52vh)
          lx =
            lerp(vw * 0.46, -vw * 0.08, cutT) +
            Math.sin(cutT * Math.PI * 3) * 26;
          ly =
            lerp(vh * 0.22, vh * 0.52, cutT) +
            Math.cos(cutT * Math.PI * 4) * 20;
          lRot = 20 - cutT * 420;
          lOpacity = cutT > 0.78 ? lerp(1, 0, (cutT - 0.78) / 0.22) : 1;
        }
      } else {
        // Phase 4: Relaunch cut kite up from flyer's corner for next Pench round
        const relaunchT = easeInOut((p - 0.92) / 0.08);
        if (rightGetsCut) {
          lx = lerp(vw * 0.26, vw * 0.2, relaunchT) + windX * 0.4;
          ly = lerp(vh * 0.14, vh * 0.28, relaunchT);
          lRot = 15;

          rx = lerp(vw * 0.85, vw * 0.78, relaunchT);
          ry = lerp(vh * 0.62, vh * 0.3, relaunchT);
          rRot = -14;
          rOpacity = relaunchT;
        } else {
          rx = lerp(vw * 0.72, vw * 0.78, relaunchT) + windX * 0.4;
          ry = lerp(vh * 0.14, vh * 0.3, relaunchT);
          rRot = -15;

          lx = lerp(vw * 0.12, vw * 0.2, relaunchT);
          ly = lerp(vh * 0.62, vh * 0.28, relaunchT);
          lRot = 14;
          lOpacity = relaunchT;
        }
      }

      if (leftKiteWrapRef.current) {
        leftKiteWrapRef.current.style.transform = `translate3d(${lx}px, ${ly}px, 0) rotate(${lRot}deg)`;
        leftKiteWrapRef.current.style.opacity = String(lOpacity);
      }
      if (rightKiteWrapRef.current) {
        rightKiteWrapRef.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) rotate(${rRot}deg)`;
        rightKiteWrapRef.current.style.opacity = String(rOpacity);
      }
      if (leftLooseThreadRef.current) {
        leftLooseThreadRef.current.style.opacity = lCut ? "0.9" : "0";
      }
      if (rightLooseThreadRef.current) {
        rightLooseThreadRef.current.style.opacity = rCut ? "0.9" : "0";
      }

      // Draw Manja strings dynamically from flyers' hands to their kites (or falling slack when cut)
      const drawString = (
        handEl: SVGCircleElement | null,
        kiteEl: SVGCircleElement | null,
        pathEl: SVGPathElement | null,
        sagSign: number,
        isCut: boolean,
        cutProgress: number
      ) => {
        if (!handEl || !kiteEl || !pathEl) return;
        const h = handEl.getBoundingClientRect();
        const x1 = h.left + h.width / 2;
        const y1 = h.top + h.height / 2;

        if (isCut) {
          // Broken string coils & drops gently near loser's hand and fades
          const dropY = y1 + 42 * easeInOut(cutProgress);
          const swayX = x1 + sagSign * (24 + Math.sin(cutProgress * 8) * 10);
          pathEl.setAttribute(
            "d",
            `M ${x1} ${y1} Q ${x1 + sagSign * 14} ${y1 + 26} ${swayX} ${dropY}`
          );
          pathEl.style.opacity = String(Math.max(0, 0.8 - cutProgress * 1.4));
          return;
        }

        const k = kiteEl.getBoundingClientRect();
        const x2 = k.left + k.width / 2;
        const y2 = k.top + k.height / 2;
        const mx = (x1 + x2) / 2 + sagSign * 38;
        const my = (y1 + y2) / 2 + 54;
        pathEl.setAttribute("d", `M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`);
        pathEl.style.opacity = p >= 0.92 ? String(easeInOut((p - 0.92) / 0.08)) : "1";
      };

      const cutNorm = p >= 0.58 && p < 0.92 ? (p - 0.58) / 0.34 : 0;
      drawString(
        leftHandRef.current,
        leftKiteKnotRef.current,
        leftStringPathRef.current,
        -1,
        lCut,
        cutNorm
      );
      drawString(
        rightHandRef.current,
        rightKiteKnotRef.current,
        rightStringPathRef.current,
        1,
        rCut,
        cutNorm
      );

      // Pench friction spark & snap burst right at the crossing point!
      if (penchSparkRef.current) {
        const inPench = p >= 0.36 && p <= 0.62;
        if (inPench) {
          const sparkX = (lx + rx) / 2 + 24;
          const sparkY = (ly + ry) / 2 + 34;
          const isCutFlash = p >= 0.56 && p <= 0.62;
          const scale = isCutFlash
            ? 1.55 - ((p - 0.56) / 0.06) * 0.8
            : 0.7 + Math.abs(Math.sin(p * 80)) * 0.55;
          penchSparkRef.current.setAttribute(
            "transform",
            `translate(${sparkX}, ${sparkY}) scale(${scale.toFixed(2)})`
          );
          penchSparkRef.current.style.opacity = isCutFlash
            ? String(1 - (p - 0.56) / 0.06)
            : "0.9";
        } else {
          penchSparkRef.current.style.opacity = "0";
        }
      }

      rafId = window.requestAnimationFrame(animateBattle);
    };

    rafId = window.requestAnimationFrame(animateBattle);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden select-none"
    >
      {/* 1. Radiant Makar Sankranti Golden Sun */}
      <div className="absolute -top-10 right-8 sm:right-20 h-32 w-32 sm:h-44 sm:w-44 rounded-full bg-radial from-[#FDE047]/45 via-[#FB923C]/18 to-transparent blur-md" />

      {/* 2. Dynamic Manja Strings + Pench Crossing Spark */}
      <svg className="absolute inset-0 h-full w-full" aria-hidden="true">
        <path
          ref={leftStringPathRef}
          fill="none"
          stroke="rgba(234, 88, 12, 0.65)"
          strokeWidth="1.6"
          strokeDasharray="3 2"
        />
        <path
          ref={rightStringPathRef}
          fill="none"
          stroke="rgba(2, 132, 199, 0.65)"
          strokeWidth="1.6"
          strokeDasharray="3 2"
        />
        <g ref={penchSparkRef} style={{ opacity: 0 }}>
          <polygon
            points="0,-16 4,-4 16,0 4,4 0,16 -4,4 -16,0 -4,-4"
            fill="#FDE047"
            stroke="#EA580C"
            strokeWidth="1.2"
          />
          <circle cx="0" cy="0" r="4" fill="#FFFFFF" />
        </g>
      </svg>

      {/* 3. Free-Flying Background Patang Kites Crossing Point-to-Point */}
      {FREE_KITES.map((kite) => (
        <div
          key={kite.id}
          className={kite.className}
          style={{
            animationDuration: `${kite.durationSec}s`,
            animationDelay: `${kite.delaySec}s`,
          }}
        >
          <PatangSvg
            bodyColor={kite.bodyColor}
            trimColor={kite.trimColor}
            tailColor={kite.tailColor}
            className={kite.sizeClass}
          />
        </div>
      ))}

      {/* 4. Hero Dueling Kite #1 (Left Flyer's Saffron/Gold Patang) */}
      <div
        ref={leftKiteWrapRef}
        className="fixed left-0 top-0 will-change-transform"
      >
        <PatangSvg
          bodyColor="#F97316"
          trimColor="#FDE047"
          tailColor="#EA580C"
          className="h-14 w-14 sm:h-16 sm:w-16"
          knotRef={leftKiteKnotRef}
          looseThreadRef={leftLooseThreadRef}
        />
      </div>

      {/* 5. Hero Dueling Kite #2 (Right Flyer's Sky-Blue/Gold Patang) */}
      <div
        ref={rightKiteWrapRef}
        className="fixed left-0 top-0 will-change-transform"
      >
        <PatangSvg
          bodyColor="#0284C7"
          trimColor="#FACC15"
          tailColor="#0EA5E9"
          className="h-14 w-14 sm:h-16 sm:w-16"
          knotRef={rightKiteKnotRef}
          looseThreadRef={rightLooseThreadRef}
        />
      </div>

      {/* 6. Two Detailed Human Kite Flyers on Rooftop Corners */}
      <div className="absolute bottom-0 left-1 sm:left-6">
        <KiteFlyerLeftSvg handRef={leftHandRef} />
      </div>
      <div className="absolute bottom-0 right-1 sm:right-6">
        <KiteFlyerRightSvg handRef={rightHandRef} />
      </div>
    </div>
  );
}

export function SankrantiThemeOverlay() {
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

  // Strictly render NOTHING unless Makar Sankranti theme is explicitly active outside auth pages
  if (!mounted || activeTheme !== "sankranti" || isAuthPage) {
    return null;
  }

  return <SankrantiOverlayInner />;
}
