"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { usePathname } from "next/navigation";
import { useQuotationCompaniesQuery } from "@/queries/quotation/quick-quotation.queries";

interface SnowflakeSpec {
  id: number;
  leftPct: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  driftPx: number;
  opacity: number;
  blurPx: number;
}

interface InsurerGiftBrand {
  id: string;
  label: string;
  logoUrl?: string;
  accentBg: string;
}

interface ActiveDroppedGift {
  uid: string;
  xPx: number;
  yPx: number;
  boxColor: string;
  ribbonColor: string;
  accentColor: string;
  swayDeg: number;
  brand: InsurerGiftBrand;
  createdAt: number;
}

const SNOWFLAKES: SnowflakeSpec[] = Array.from({ length: 42 }, (_, i) => {
  const seed = (i * 37 + 13) % 100;
  const sizeBucket = i % 3;
  return {
    id: i,
    leftPct: ((i * 2.41 + (seed % 7)) % 98) + 1,
    sizePx:
      sizeBucket === 0
        ? 4 + (seed % 3)
        : sizeBucket === 1
          ? 8 + (seed % 4)
          : 13 + (seed % 4),
    durationSec: 8 + (i % 7) * 1.45 + (seed % 3) * 0.6,
    delaySec: -((i * 1.37) % 14),
    driftPx: (i % 2 === 0 ? 1 : -1) * (16 + (seed % 28)),
    opacity: sizeBucket === 0 ? 0.55 : sizeBucket === 1 ? 0.72 : 0.88,
    blurPx: sizeBucket === 0 ? 0.4 : 0,
  };
});

const DROP_ZONES_VW = [0.16, 0.38, 0.6, 0.8] as const;

const GIFT_BOX_PALETTES = [
  { boxColor: "#C81E2B", ribbonColor: "#FACC15", accentColor: "#991B1B", swayDeg: 5 },
  { boxColor: "#15803D", ribbonColor: "#FDE047", accentColor: "#14532D", swayDeg: -6 },
  { boxColor: "#B91C1C", ribbonColor: "#FFFFFF", accentColor: "#7F1D1D", swayDeg: 4 },
  { boxColor: "#D97706", ribbonColor: "#DC2626", accentColor: "#92400E", swayDeg: -5 },
];

const FALLBACK_INSURER_BRANDS: InsurerGiftBrand[] = [
  {
    id: "generali-fallback",
    label: "Generali Central",
    logoUrl: "/icons/gc_logo.png",
    accentBg: "#C83E4D",
  },
];

const LIGHT_BULBS = [
  "#EF4444",
  "#FACC15",
  "#22C55E",
  "#38BDF8",
  "#EF4444",
  "#FACC15",
  "#22C55E",
  "#F97316",
  "#EF4444",
  "#FACC15",
  "#22C55E",
  "#38BDF8",
  "#EF4444",
  "#FACC15",
  "#22C55E",
  "#F97316",
  "#EF4444",
  "#FACC15",
  "#22C55E",
  "#38BDF8",
  "#EF4444",
  "#FACC15",
  "#22C55E",
  "#F97316",
];

function formatInsurerShortLabel(name: string, shortName?: string): string {
  const s = (shortName || "").trim();
  if (s && s.length <= 16) return s;
  const cleaned = name
    .replace(/\b(INSURANCE|COMPANY|LIMITED|LTD|GENERAL|LIFE|HEALTH)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned) return cleaned.split(" ").slice(0, 2).join(" ");
  return name.split(" ").slice(0, 2).join(" ") || "Insurer";
}

function SantaSleighSvg({
  cartRef,
}: {
  cartRef: React.RefObject<SVGGElement | null>;
}) {
  return (
    <svg
      viewBox="0 0 340 92"
      className="h-14 w-auto sm:h-16 md:h-20 drop-shadow-[0_6px_14px_rgba(185,28,28,0.35)]"
      aria-hidden="true"
    >
      {/* Golden sparkle trail */}
      <circle cx="14" cy="52" r="2.2" fill="#FDE047" opacity="0.85" />
      <circle cx="28" cy="44" r="1.6" fill="#FEF08A" opacity="0.7" />
      <circle cx="38" cy="56" r="2" fill="#FACC15" opacity="0.75" />
      <circle cx="52" cy="48" r="1.5" fill="#FFFFFF" opacity="0.8" />

      {/* Sleigh runners */}
      <path
        d="M52 72 C64 78, 128 78, 146 66 C152 62, 154 56, 148 54"
        fill="none"
        stroke="#FACC15"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M68 62 L66 72 M118 62 L120 71"
        stroke="#F59E0B"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Sleigh Cart + Toy Sack */}
      <g ref={cartRef}>
        <path
          d="M58 40 C58 58, 72 64, 108 64 L134 64 C144 64, 148 54, 140 48 L128 48 L122 36 L66 36 C60 36, 58 38, 58 40 Z"
          fill="#B91C1C"
          stroke="#FACC15"
          strokeWidth="2.2"
        />

        {/* Toy sack inside sleigh cart */}
        <ellipse
          cx="78"
          cy="36"
          rx="14"
          ry="12"
          fill="#15803D"
          stroke="#FDE047"
          strokeWidth="1.5"
        />
        <rect x="69" y="24" width="12" height="10" rx="2" fill="#FACC15" />
        <path d="M75 24 V34 M69 29 H81" stroke="#B91C1C" strokeWidth="1.6" />
      </g>

      {/* Santa sitting in sleigh */}
      <circle cx="105" cy="36" r="11" fill="#DC2626" />
      <circle cx="108" cy="24" r="6.5" fill="#FDE68A" />
      <path d="M102 25 C102 33, 115 33, 114 25 Z" fill="#FFFFFF" />
      <path d="M101 21 L107 10 L115 21 Z" fill="#DC2626" />
      <rect x="100" y="19.5" width="16" height="3.5" rx="1.75" fill="#FFFFFF" />
      <circle cx="107" cy="10" r="2.4" fill="#FFFFFF" />

      {/* Reins connecting sleigh to reindeer */}
      <path
        d="M138 46 Q180 54 226 42 Q262 36 286 38"
        fill="none"
        stroke="#FDE047"
        strokeWidth="1.5"
        strokeDasharray="3 2"
      />

      {/* Reindeer 2 */}
      <g transform="translate(184, 18)">
        <ellipse cx="26" cy="34" rx="14" ry="8" fill="#92400E" />
        <path d="M36 31 L42 20 L48 22 L43 34 Z" fill="#92400E" />
        <circle cx="48" cy="20" r="5" fill="#B45309" />
        <circle cx="53" cy="20" r="2" fill="#EF4444" />
        <path
          d="M45 15 L42 7 M45 11 L49 8 M47 15 L51 9"
          stroke="#FDE68A"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M16 40 L10 52 M22 41 L20 53 M32 40 L37 52 M36 39 L44 48"
          stroke="#78350F"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </g>

      {/* Reindeer 1 (Rudolph) */}
      <g transform="translate(248, 14)">
        <ellipse cx="26" cy="34" rx="15" ry="8.5" fill="#B45309" />
        <path d="M37 31 L43 19 L49 21 L44 34 Z" fill="#B45309" />
        <circle cx="49" cy="19" r="5.4" fill="#B45309" />
        <circle cx="55" cy="19" r="2.7" fill="#FF2E43" />
        <circle cx="55" cy="19" r="5.2" fill="#FF2E43" opacity="0.28" />
        <path
          d="M46 14 L43 5 M46 9 L50 6 M48 14 L52 7"
          stroke="#FDE047"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M15 40 L8 52 M22 41 L18 54 M33 40 L40 52 M37 39 L47 47"
          stroke="#92400E"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

function ChristmasOverlayInner() {
  const companiesQuery = useQuotationCompaniesQuery();
  const cartRef = useRef<SVGGElement | null>(null);
  const droppedZonesRef = useRef<Set<number>>(new Set());
  const prevCartXRef = useRef<number>(-9999);
  const giftSeqRef = useRef<number>(0);

  const [droppedGifts, setDroppedGifts] = useState<ActiveDroppedGift[]>([]);

  const insurerBrands: InsurerGiftBrand[] = useMemo(() => {
    const companies = companiesQuery.data ?? [];
    const mapped = companies
      .filter((c) => Boolean(c.company_logo || c.isGenerali))
      .map((c): InsurerGiftBrand => ({
        id: c.uuid || c.insurance_company_name,
        label: formatInsurerShortLabel(c.insurance_company_name, c.short_name),
        logoUrl: c.company_logo || "/icons/gc_logo.png",
        accentBg: c.isBajaj ? "#0277BD" : c.isGenerali ? "#C83E4D" : "#15803D",
      }));

    return mapped.length > 0 ? mapped : FALLBACK_INSURER_BRANDS;
  }, [companiesQuery.data]);

  const insurerBrandsRef = useRef<InsurerGiftBrand[]>(insurerBrands);
  insurerBrandsRef.current = insurerBrands;

  useEffect(() => {
    let rafId = 0;

    const tick = () => {
      const cartEl = cartRef.current;
      if (cartEl && typeof window !== "undefined") {
        const rect = cartEl.getBoundingClientRect();
        const cartCenterX = rect.left + rect.width / 2;
        const cartBottomY = Math.max(rect.bottom - 10, 68);
        const vw = window.innerWidth || 1280;

        // Detect new Santa pass looping back to left edge
        if (cartCenterX < prevCartXRef.current - 250 || cartCenterX < -60) {
          droppedZonesRef.current.clear();
        }
        prevCartXRef.current = cartCenterX;

        // Spawn a gift strictly when Santa's sleigh cart arrives at each drop zone
        DROP_ZONES_VW.forEach((zonePct, idx) => {
          const triggerX = vw * zonePct;
          if (
            !droppedZonesRef.current.has(idx) &&
            cartCenterX >= triggerX &&
            cartCenterX <= triggerX + 120
          ) {
            droppedZonesRef.current.add(idx);
            const seq = giftSeqRef.current++;
            const brands = insurerBrandsRef.current;
            const brand = brands[seq % brands.length];
            const palette = GIFT_BOX_PALETTES[seq % GIFT_BOX_PALETTES.length];
            const now = Date.now();

            const nextGift: ActiveDroppedGift = {
              uid: `xmas-gift-${now}-${seq}`,
              xPx: Math.min(Math.max(cartCenterX - 24, 24), vw - 110),
              yPx: cartBottomY,
              boxColor: palette.boxColor,
              ribbonColor: palette.ribbonColor,
              accentColor: palette.accentColor,
              swayDeg: palette.swayDeg,
              brand,
              createdAt: now,
            };

            setDroppedGifts((prev) => [
              ...prev.filter((g) => now - g.createdAt < 8500),
              nextGift,
            ]);
          }
        });
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden select-none"
    >
      {/* 1. Top Festive Twinkling String Lights */}
      <div className="absolute top-14 2xl:top-16 inset-x-0 flex items-start justify-between px-2 sm:px-6 overflow-hidden">
        <div className="relative flex w-full items-start justify-between">
          <div className="absolute top-1 inset-x-0 h-px bg-gradient-to-r from-[#16794B]/40 via-[#C81E2B]/50 to-[#16794B]/40" />
          {LIGHT_BULBS.map((color, idx) => (
            <div
              key={idx}
              className="relative flex flex-col items-center"
              style={{ animationDelay: `${(idx % 5) * 0.45}s` }}
            >
              <span className="h-1.5 w-1 bg-[#14532D] rounded-t-xs" />
              <span
                className="xmas-bulb h-2.5 w-2 rounded-full"
                style={{
                  backgroundColor: color,
                  color,
                  animationDelay: `${(idx % 4) * 0.55}s`,
                }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* 2. Continuous Falling Snowflakes */}
      {SNOWFLAKES.map((flake) => (
        <span
          key={flake.id}
          className="xmas-snowflake"
          style={
            {
              left: `${flake.leftPct}%`,
              width: `${flake.sizePx}px`,
              height: `${flake.sizePx}px`,
              opacity: flake.opacity,
              filter: flake.blurPx ? `blur(${flake.blurPx}px)` : undefined,
              animationDuration: `${flake.durationSec}s`,
              animationDelay: `${flake.delaySec}s`,
              "--xmas-drift": `${flake.driftPx}px`,
            } as React.CSSProperties
          }
        />
      ))}

      {/* 3. Gifts Dropping Directly Out of Santa's Cart Only When He Arrives */}
      {droppedGifts.map((gift) => (
        <div
          key={gift.uid}
          className="xmas-cart-gift-drop"
          style={
            {
              left: `${gift.xPx}px`,
              top: `${gift.yPx}px`,
              "--xmas-sway": `${gift.swayDeg}deg`,
            } as React.CSSProperties
          }
        >
          <div className="flex flex-col items-center">
            {/* Festive Parachute */}
            <div className="relative h-5 w-11 rounded-t-full border border-[#FACC15]/80 bg-gradient-to-b from-[#DC2626] via-[#FFFFFF]/95 to-[#16A34A] shadow-xs" />
            <div className="flex w-9 justify-between px-1">
              <span className="h-3 w-px bg-[#D97706]/75 -rotate-12 origin-top" />
              <span className="h-3 w-px bg-[#D97706]/75 rotate-12 origin-top" />
            </div>

            {/* Wrapped Gift Box */}
            <div
              className="relative flex h-9 w-10 items-center justify-center rounded-md border shadow-md"
              style={{
                backgroundColor: gift.boxColor,
                borderColor: gift.accentColor,
              }}
            >
              <div
                className="absolute -top-1 inset-x-[-2px] h-2 rounded-xs border"
                style={{
                  backgroundColor: gift.boxColor,
                  borderColor: gift.accentColor,
                }}
              />
              <div
                className="absolute inset-y-0 w-1.5"
                style={{ backgroundColor: gift.ribbonColor }}
              />
              <div
                className="absolute inset-x-0 h-1.5"
                style={{ backgroundColor: gift.ribbonColor }}
              />
              <span
                className="absolute -top-2.5 h-2.5 w-3.5 rounded-full border"
                style={{
                  backgroundColor: gift.ribbonColor,
                  borderColor: gift.accentColor,
                }}
              />
            </div>

            {/* Insurance Company Image Logo Tag Only */}
            {gift.brand.logoUrl && (
              <div className="mt-1 flex items-center justify-center rounded-full border border-[#FACC15] bg-white/95 px-2.5 py-1 shadow-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={gift.brand.logoUrl}
                  alt={gift.brand.label}
                  className="h-5 w-auto max-w-[68px] object-contain shrink-0"
                />
              </div>
            )}
          </div>
        </div>
      ))}

      {/* 4. Santa Sleigh Flying Across Upper Sky */}
      <div className="xmas-santa-track">
        <div className="xmas-santa-bob">
          <SantaSleighSvg cartRef={cartRef} />
        </div>
      </div>
    </div>
  );
}

export function ChristmasThemeOverlay() {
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

  if (!mounted || activeTheme !== "christmas" || isAuthPage) {
    return null;
  }

  return <ChristmasOverlayInner />;
}
