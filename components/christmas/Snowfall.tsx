"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { usePathname } from "next/navigation";
import { SnowflakeCanvas } from "@/components/christmas/SnowflakeCanvas";
import { useQuotationCompaniesQuery } from "@/queries/quotation/quick-quotation.queries";

interface InsurerGiftBrand {
  id: string;
  label: string;
  logoUrl: string;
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
  },
];

function ChristmasSantaAndGifts() {
  const companiesQuery = useQuotationCompaniesQuery();
  const santaImgRef = useRef<HTMLImageElement | null>(null);
  const giftSeqRef = useRef<number>(0);

  const [droppedGifts, setDroppedGifts] = useState<ActiveDroppedGift[]>([]);

  const insurerBrands: InsurerGiftBrand[] = useMemo(() => {
    const companies = companiesQuery.data ?? [];
    const mapped = companies
      .filter((c) => Boolean(c.company_logo || c.isGenerali))
      .map((c): InsurerGiftBrand => ({
        id: c.uuid || c.insurance_company_name,
        label: c.short_name || c.insurance_company_name,
        logoUrl: c.company_logo || "/icons/gc_logo.png",
      }));

    return mapped.length > 0 ? mapped : FALLBACK_INSURER_BRANDS;
  }, [companiesQuery.data]);

  const insurerBrandsRef = useRef<InsurerGiftBrand[]>(insurerBrands);
  insurerBrandsRef.current = insurerBrands;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );
    if (reducedMotionQuery.matches) return;

    const FLIGHT_DURATION_MS = 18000;
    const DROP_FRACTIONS = [0.22, 0.42, 0.62, 0.8];
    const timeouts: number[] = [];

    const spawnGiftForZone = (fraction: number) => {
      const vw = window.innerWidth || 1280;
      const imgWidth = santaImgRef.current?.offsetWidth || 168;
      const totalTravelPx = vw + 400; // -340px -> vw + 60px
      const trackX = -340 + totalTravelPx * fraction;
      const sackX = trackX + imgWidth * 0.15;
      const sackY = vw < 640 ? 102 : 114;

      const seq = giftSeqRef.current++;
      const brands = insurerBrandsRef.current;
      const brand = brands[seq % brands.length];
      const palette = GIFT_BOX_PALETTES[seq % GIFT_BOX_PALETTES.length];
      const now = Date.now();

      const nextGift: ActiveDroppedGift = {
        uid: `xmas-gift-${now}-${seq}`,
        xPx: Math.min(Math.max(sackX - 24, 24), vw - 110),
        yPx: sackY,
        boxColor: palette.boxColor,
        ribbonColor: palette.ribbonColor,
        accentColor: palette.accentColor,
        swayDeg: palette.swayDeg,
        brand,
        createdAt: now,
      };

      setDroppedGifts((prev) => [
        ...prev.filter((g) => now - g.createdAt < 8200),
        nextGift,
      ]);
    };

    const scheduleFlightDrops = () => {
      for (const fraction of DROP_FRACTIONS) {
        const delayMs = Math.round(FLIGHT_DURATION_MS * fraction);
        const tid = window.setTimeout(() => spawnGiftForZone(fraction), delayMs);
        timeouts.push(tid);
      }
    };

    scheduleFlightDrops();
    const cycleInterval = window.setInterval(scheduleFlightDrops, FLIGHT_DURATION_MS);

    return () => {
      window.clearInterval(cycleInterval);
      timeouts.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  return (
    <>
      {/* Gifts Dropped Directly from Santa's Cart Only on Arrival */}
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
            {/* Parachute canopy */}
            <div className="relative h-5 w-11 rounded-t-full border border-[#FACC15]/80 bg-gradient-to-b from-[#DC2626] via-[#FFFFFF]/95 to-[#16A34A] shadow-xs" />
            <div className="flex w-9 justify-between px-1">
              <span className="h-3 w-px bg-[#FDE047]/80 -rotate-12 origin-top" />
              <span className="h-3 w-px bg-[#FDE047]/80 rotate-12 origin-top" />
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
            <div className="mt-1 flex items-center justify-center rounded-full border border-[#FACC15] bg-white/95 px-2.5 py-1 shadow-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={gift.brand.logoUrl}
                alt={gift.brand.label}
                className="h-5 w-auto max-w-[68px] object-contain shrink-0"
              />
            </div>
          </div>
        </div>
      ))}

      {/* Flying Santa Sleigh Image Along Upper Sky */}
      <div className="xmas-santa-track" aria-hidden="true">
        <div className="xmas-santa-bob">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={santaImgRef}
            src="/images/christmas-santa-sleigh.png"
            alt=""
            decoding="async"
            className="h-20 w-auto sm:h-24 md:h-28 object-contain select-none"
          />
        </div>
      </div>
    </>
  );
}

/**
 * Integrates the Christmas theme background video, realistic crystalline
 * HTML5 Canvas snowfall, and upper-sky Santa gift drops strictly when the
 * "christmas" theme is active outside authentication routes.
 */
export function Snowfall() {
  const { theme, resolvedTheme } = useTheme();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDashboardPage =
    pathname === "/dashboard" || Boolean(pathname?.startsWith("/dashboard/"));

  const activeTheme = mounted ? theme || resolvedTheme || "light" : "light";

  // Strictly render only on Dashboard when "christmas" theme is active
  if (!mounted || activeTheme !== "christmas" || !isDashboardPage) {
    return null;
  }

  return (
    <>
      {/* Ambient Winter Cabin & Glowing Christmas Tree Video Backdrop */}
      <div className="christmas-video-backdrop" aria-hidden="true">
        <video
          src="/videos/christmas-bg.mp4"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          className="christmas-video-element"
        />
        <div className="christmas-video-scrim" />
      </div>

      {/* Multi-Depth Crystalline Snowfall Canvas */}
      <SnowflakeCanvas />

      {/* Flying Santa Sleigh PNG + Branded Falling Gifts */}
      <ChristmasSantaAndGifts />
    </>
  );
}
