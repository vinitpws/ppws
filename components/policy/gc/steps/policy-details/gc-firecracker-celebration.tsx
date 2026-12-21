"use client";

import React, { useEffect, useRef } from "react";

interface CrackerRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  kind: "chrysanthemum" | "willow" | "ring";
  trail: Array<{ x: number; y: number }>;
}

interface CrackerSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  drag: number;
  gravity: number;
  color: string;
  size: number;
  twinkle: boolean;
  prevX: number;
  prevY: number;
}

const CRACKER_PALETTES = [
  ["#C83E4D", "#FB7185", "#FBBF24", "#FFFFFF"], // GC Crimson + Gold
  ["#F59E0B", "#FBBF24", "#FEF08A", "#FFFFFF"], // Golden Willow
  ["#10B981", "#34D399", "#FBBF24", "#FFFFFF"], // Emerald + Gold
  ["#38BDF8", "#818CF8", "#F472B6", "#FFFFFF"], // Festive Sky
  ["#C83E4D", "#F43F5E", "#38BDF8", "#FDE047"], // Multicolor Bouquet
];

/**
 * High-DPI HTML5 Canvas firecracker celebration with launched sky rockets,
 * glowing tails, chrysanthemum / double-ring / golden-willow bursts, and twinkling sparks.
 */
export function GcFirecrackerCelebration({
  triggerKey,
}: {
  triggerKey: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!triggerKey) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      if (!canvas) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const rockets: CrackerRocket[] = [];
    const sparks: CrackerSpark[] = [];

    const spawnBurst = (
      cx: number,
      cy: number,
      kind: CrackerRocket["kind"]
    ) => {
      const palette =
        CRACKER_PALETTES[Math.floor(Math.random() * CRACKER_PALETTES.length)];
      const count = kind === "willow" ? 64 : kind === "ring" ? 54 : 72;

      for (let i = 0; i < count; i++) {
        const angle =
          kind === "ring"
            ? (Math.PI * 2 * i) / count
            : (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed =
          kind === "ring"
            ? 4.6 + (i % 2 === 0 ? 1.4 : -0.6)
            : kind === "willow"
              ? 1.8 + Math.random() * 4.8
              : 2.0 + Math.random() * 6.0;

        sparks.push({
          x: cx,
          y: cy,
          prevX: cx,
          prevY: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay:
            kind === "willow"
              ? 0.0085 + Math.random() * 0.007
              : 0.012 + Math.random() * 0.012,
          drag: kind === "willow" ? 0.962 : 0.972,
          gravity: kind === "willow" ? 0.11 : 0.08,
          color: palette[Math.floor(Math.random() * palette.length)],
          size: kind === "willow" ? 1.6 + Math.random() * 1.4 : 1.8 + Math.random() * 2.1,
          twinkle: Math.random() > 0.35,
        });
      }

      // Inner bright core flash sparks
      for (let j = 0; j < 18; j++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.8 + Math.random() * 2.4;
        sparks.push({
          x: cx,
          y: cy,
          prevX: cx,
          prevY: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.025 + Math.random() * 0.015,
          drag: 0.95,
          gravity: 0.05,
          color: "#FFFFFF",
          size: 1.5,
          twinkle: true,
        });
      }
    };

    const launchRocket = (
      xRatio: number,
      kind: CrackerRocket["kind"] = "chrysanthemum"
    ) => {
      const palette =
        CRACKER_PALETTES[Math.floor(Math.random() * CRACKER_PALETTES.length)];
      rockets.push({
        x: width * xRatio,
        y: height + 12,
        vx: (Math.random() - 0.5) * 2.4,
        vy: -(10.2 + Math.random() * 4.2),
        targetY: height * (0.14 + Math.random() * 0.28),
        color: palette[0],
        kind,
        trail: [],
      });
    };

    // Choreographed multi-wave firecracker finale
    const timeouts: number[] = [
      window.setTimeout(() => {
        launchRocket(0.18, "chrysanthemum");
        launchRocket(0.5, "ring");
        launchRocket(0.82, "chrysanthemum");
      }, 40),
      window.setTimeout(() => {
        launchRocket(0.32, "willow");
        launchRocket(0.68, "willow");
      }, 480),
      window.setTimeout(() => {
        launchRocket(0.22, "ring");
        launchRocket(0.5, "chrysanthemum");
        launchRocket(0.78, "ring");
      }, 1020),
      window.setTimeout(() => {
        launchRocket(0.38, "willow");
        launchRocket(0.62, "chrysanthemum");
      }, 1650),
      window.setTimeout(() => {
        launchRocket(0.25, "chrysanthemum");
        launchRocket(0.75, "willow");
      }, 2250),
    ];

    const startTime = performance.now();
    const maxDurationMs = 5400;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, width, height);

      // Update & draw rising rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 9) r.trail.shift();

        r.x += r.vx;
        r.y += r.vy;
        r.vy += 0.14;

        for (let t = 0; t < r.trail.length; t++) {
          const pt = r.trail[t];
          const ratio = (t + 1) / r.trail.length;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 1.5 + ratio * 1.4, 0, Math.PI * 2);
          ctx.fillStyle = r.color;
          ctx.globalAlpha = ratio * 0.9;
          ctx.fill();
        }

        // Rocket head glow
        ctx.beginPath();
        ctx.arc(r.x, r.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = "#FFFFFF";
        ctx.globalAlpha = 1;
        ctx.fill();

        if (r.y <= r.targetY || r.vy >= -0.7) {
          spawnBurst(r.x, r.y, r.kind);
          rockets.splice(i, 1);
        }
      }

      // Update & draw burst sparks with streak tails
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.prevX = p.x;
        p.prevY = p.y;
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          sparks.splice(i, 1);
          continue;
        }

        const flicker = p.twinkle ? 0.55 + Math.random() * 0.45 : 1;
        const opacity = Math.max(0, p.alpha * flicker);

        ctx.beginPath();
        ctx.moveTo(p.prevX, p.prevY);
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.lineCap = "round";
        ctx.globalAlpha = opacity;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.7, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = opacity;
        ctx.fill();
      }

      ctx.globalAlpha = 1;

      if (elapsed < maxDurationMs || rockets.length > 0 || sparks.length > 0) {
        animId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    animId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animId);
      timeouts.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("resize", resize);
    };
  }, [triggerKey]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
    />
  );
}
