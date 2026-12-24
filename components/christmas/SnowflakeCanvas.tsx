"use client";

import React, { useEffect, useRef } from "react";

type DepthLayer = "background" | "middle" | "foreground";
type CrystalVariant = 0 | 1 | 2;

interface SnowflakeParticle {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftAmplitude: number;
  driftFrequency: number;
  driftPhase: number;
  windBias: number;
  rotation: number;
  rotationSpeed: number;
  opacity: number;
  sparklePhase: number;
  sparkleSpeed: number;
  layer: DepthLayer;
  variant: CrystalVariant;
  tint: "white" | "silver" | "ice";
}

export interface SnowflakeCanvasProps {
  /** Optional className for canvas positioning overrides */
  className?: string;
}

const CRYSTAL_COLORS: Record<
  SnowflakeParticle["tint"],
  { core: string; edge: string; glow: string }
> = {
  white: {
    core: "rgba(255, 255, 255, 0.98)",
    edge: "rgba(2, 132, 199, 0.85)",
    glow: "rgba(56, 189, 248, 0.42)",
  },
  silver: {
    core: "rgba(248, 250, 252, 0.98)",
    edge: "rgba(14, 165, 233, 0.82)",
    glow: "rgba(125, 211, 252, 0.45)",
  },
  ice: {
    core: "rgba(255, 255, 255, 1)",
    edge: "rgba(3, 105, 161, 0.78)",
    glow: "rgba(56, 189, 248, 0.38)",
  },
};

function getParticleCountForWidth(width: number): number {
  if (width < 640) return 10; // Mobile: calm sparse snowfall
  if (width < 1024) return 18; // Tablet: balanced gentle snowfall
  return 30; // Desktop: airy unobtrusive snowfall
}

function pickDepthLayer(index: number, total: number): DepthLayer {
  const ratio = index / Math.max(1, total);
  if (ratio < 0.44) return "background";
  if (ratio < 0.8) return "middle";
  return "foreground";
}

function createSnowflakeParticle(
  width: number,
  height: number,
  index: number,
  total: number,
  spawnAtTop = false
): SnowflakeParticle {
  const layer = pickDepthLayer(index, total);
  const tints: SnowflakeParticle["tint"][] = ["white", "silver", "ice"];
  const tint = tints[index % tints.length];
  const variant = (index % 3) as CrystalVariant;

  let radius = 6;
  let speedY = 42;
  let opacity = 0.65;
  let driftAmplitude = 18;

  if (layer === "background") {
    radius = 2.2 + Math.random() * 1.5;
    speedY = 14 + Math.random() * 12;
    opacity = 0.36 + Math.random() * 0.2;
    driftAmplitude = 8 + Math.random() * 10;
  } else if (layer === "middle") {
    radius = 5.2 + Math.random() * 3.0;
    speedY = 26 + Math.random() * 18;
    opacity = 0.52 + Math.random() * 0.22;
    driftAmplitude = 14 + Math.random() * 16;
  } else {
    radius = 8.8 + Math.random() * 4.4;
    speedY = 40 + Math.random() * 22;
    opacity = 0.72 + Math.random() * 0.18;
    driftAmplitude = 20 + Math.random() * 18;
  }

  const rotationDir = Math.random() < 0.5 ? -1 : 1;

  return {
    x: Math.random() * width,
    y: spawnAtTop ? -radius * 2.2 - Math.random() * 40 : Math.random() * height,
    radius,
    speedY,
    driftAmplitude,
    driftFrequency: 0.35 + Math.random() * 0.55,
    driftPhase: Math.random() * Math.PI * 2,
    windBias: (Math.random() - 0.38) * 10,
    rotation: Math.random() * Math.PI * 2,
    rotationSpeed: rotationDir * (0.18 + Math.random() * 0.58),
    opacity,
    sparklePhase: Math.random() * Math.PI * 2,
    sparkleSpeed: 1.4 + Math.random() * 2.0,
    layer,
    variant,
    tint,
  };
}

/**
 * Reusable procedural 6-sided symmetrical crystalline snowflake renderer.
 * Draws hexagonal cores, primary crystal arms, angled dendritic sub-branches,
 * icy-blue soft edge glow, and subtle sparkling highlights.
 */
function drawCrystalSnowflake(
  ctx: CanvasRenderingContext2D,
  flake: SnowflakeParticle,
  elapsedSec: number
): void {
  const { x, y, radius, rotation, opacity, layer, variant, tint } = flake;
  const palette = CRYSTAL_COLORS[tint];
  const sparkle =
    0.85 + 0.15 * Math.sin(elapsedSec * flake.sparkleSpeed + flake.sparklePhase);
  const effectiveAlpha = Math.min(1, opacity * sparkle);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.globalAlpha = effectiveAlpha;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Layer 1 (Background): tiny, soft-edged crystal flecks
  if (layer === "background") {
    ctx.strokeStyle = palette.glow;
    ctx.lineWidth = 1.6;
    for (let arm = 0; arm < 6; arm++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -radius);
      ctx.stroke();
    }

    ctx.strokeStyle = palette.edge;
    ctx.lineWidth = 0.8;
    for (let arm = 0; arm < 6; arm++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -radius);
      ctx.stroke();
    }

    ctx.fillStyle = palette.core;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(0.7, radius * 0.2), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    return;
  }

  // Middle & Foreground: detailed 6-sided symmetrical dendritic ice crystals
  const branchAngle = Math.PI / 3.15; // ~57deg realistic ice crystal angle
  const baseLineWidth =
    layer === "foreground"
      ? Math.max(1.15, radius * 0.088)
      : Math.max(0.85, radius * 0.085);

  const strokeCrystalArm = () => {
    // Primary arm from core to crystal tip
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -radius);
    ctx.stroke();

    // Tier 1 inner crystal sub-branches
    const y1 = -radius * 0.38;
    const len1 = radius * (variant === 1 ? 0.36 : 0.3);
    ctx.beginPath();
    ctx.moveTo(0, y1);
    ctx.lineTo(
      -Math.sin(branchAngle) * len1,
      y1 - Math.cos(branchAngle) * len1
    );
    ctx.moveTo(0, y1);
    ctx.lineTo(
      Math.sin(branchAngle) * len1,
      y1 - Math.cos(branchAngle) * len1
    );
    ctx.stroke();

    // Tier 2 mid-arm crystal sub-branches
    const y2 = -radius * 0.68;
    const len2 = radius * (variant === 2 ? 0.3 : 0.24);
    ctx.beginPath();
    ctx.moveTo(0, y2);
    ctx.lineTo(
      -Math.sin(branchAngle) * len2,
      y2 - Math.cos(branchAngle) * len2
    );
    ctx.moveTo(0, y2);
    ctx.lineTo(
      Math.sin(branchAngle) * len2,
      y2 - Math.cos(branchAngle) * len2
    );
    ctx.stroke();

    // Tier 3 fine tip barbs or crystal diamond facet (foreground / ornate variants)
    if (layer === "foreground" || variant !== 0) {
      const y3 = -radius * 0.86;
      const len3 = radius * 0.14;
      ctx.beginPath();
      ctx.moveTo(0, y3);
      ctx.lineTo(
        -Math.sin(branchAngle) * len3,
        y3 - Math.cos(branchAngle) * len3
      );
      ctx.moveTo(0, y3);
      ctx.lineTo(
        Math.sin(branchAngle) * len3,
        y3 - Math.cos(branchAngle) * len3
      );
      ctx.stroke();
    }

    // Secondary micro-spurs on Tier 1 for larger foreground crystals
    if (layer === "foreground" && variant === 1) {
      const branchTipX = Math.sin(branchAngle) * len1 * 0.55;
      const branchTipY = y1 - Math.cos(branchAngle) * len1 * 0.55;
      const microLen = radius * 0.11;
      ctx.beginPath();
      ctx.moveTo(branchTipX, branchTipY);
      ctx.lineTo(branchTipX, branchTipY - microLen);
      ctx.moveTo(-branchTipX, branchTipY);
      ctx.lineTo(-branchTipX, branchTipY - microLen);
      ctx.stroke();
    }
  };

  // Pass 1: Crisp icy-blue outer frost outline so snowflakes pop on light backgrounds
  ctx.strokeStyle = palette.glow;
  ctx.lineWidth = baseLineWidth * 2.4;
  for (let arm = 0; arm < 6; arm++) {
    ctx.rotate(Math.PI / 3);
    strokeCrystalArm();
  }

  // Pass 2: Defined sky-blue crystalline skeleton
  ctx.strokeStyle = palette.edge;
  ctx.lineWidth = baseLineWidth * 1.15;
  for (let arm = 0; arm < 6; arm++) {
    ctx.rotate(Math.PI / 3);
    strokeCrystalArm();
  }

  // Pass 3: Bright white inner sparkle highlight
  ctx.strokeStyle = palette.core;
  ctx.lineWidth = Math.max(0.55, baseLineWidth * 0.52);
  for (let arm = 0; arm < 6; arm++) {
    ctx.rotate(Math.PI / 3);
    strokeCrystalArm();
  }

  // Inner hexagonal ice plate ring
  const hexRadius = radius * 0.22;
  ctx.strokeStyle = palette.edge;
  ctx.lineWidth = Math.max(0.75, baseLineWidth * 0.72);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const hx = Math.sin(a) * hexRadius;
    const hy = -Math.cos(a) * hexRadius;
    if (i === 0) ctx.moveTo(hx, hy);
    else ctx.lineTo(hx, hy);
  }
  ctx.closePath();
  ctx.stroke();

  // Sparkling crystal center highlight
  ctx.fillStyle = palette.core;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(0.9, radius * 0.095), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function SnowflakeCanvas({ className }: SnowflakeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === "undefined") return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let particles: SnowflakeParticle[] = [];
    let rafId = 0;
    let lastTime = performance.now();
    const startTime = lastTime;

    const syncCanvasDimensions = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = getParticleCountForWidth(width);
      if (particles.length !== targetCount) {
        particles = Array.from({ length: targetCount }, (_, i) =>
          createSnowflakeParticle(width, height, i, targetCount, false)
        );
      }
    };

    const renderStaticFrame = () => {
      ctx.clearRect(0, 0, width, height);
      for (const flake of particles) {
        drawCrystalSnowflake(ctx, flake, 0);
      }
    };

    const animate = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const elapsedSec = (now - startTime) / 1000;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const flake = particles[i];
        const horizontalWind =
          Math.sin(elapsedSec * flake.driftFrequency + flake.driftPhase) *
            flake.driftAmplitude *
            dt +
          flake.windBias * dt;

        flake.y += flake.speedY * dt;
        flake.x += horizontalWind;
        flake.rotation += flake.rotationSpeed * dt;

        // Wrap horizontally & recycle smoothly at top when exiting bottom
        if (flake.x < -flake.radius * 2) {
          flake.x = width + flake.radius * 2;
        } else if (flake.x > width + flake.radius * 2) {
          flake.x = -flake.radius * 2;
        }

        if (flake.y > height + flake.radius * 2.5) {
          particles[i] = createSnowflakeParticle(
            width,
            height,
            i,
            particles.length,
            true
          );
        }

        drawCrystalSnowflake(ctx, particles[i], elapsedSec);
      }

      rafId = window.requestAnimationFrame(animate);
    };

    const startOrStopLoop = () => {
      window.cancelAnimationFrame(rafId);
      if (reducedMotionQuery.matches) {
        renderStaticFrame();
      } else {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(animate);
      }
    };

    const handleResize = () => {
      syncCanvasDimensions();
      if (reducedMotionQuery.matches) {
        renderStaticFrame();
      }
    };

    syncCanvasDimensions();
    startOrStopLoop();

    window.addEventListener("resize", handleResize, { passive: true });
    reducedMotionQuery.addEventListener("change", startOrStopLoop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      reducedMotionQuery.removeEventListener("change", startOrStopLoop);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={
        className ? `christmas-snow-canvas ${className}` : "christmas-snow-canvas"
      }
    />
  );
}
