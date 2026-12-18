"use client";

import React, { useState } from "react";
import { MapPin, ExternalLink, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface CoordinatesBadgeProps {
  latitude?: string | number | null;
  longitude?: string | number | null;
  className?: string;
}

export function CoordinatesBadge({
  latitude,
  longitude,
  className,
}: CoordinatesBadgeProps) {
  const [copied, setCopied] = useState(false);

  if (!latitude || !longitude) {
    return <span className="text-xs text-[var(--text-muted)] italic">Not set</span>;
  }

  const latNum = Number(latitude);
  const lngNum = Number(longitude);
  const latStr = isNaN(latNum) ? String(latitude) : latNum.toFixed(4);
  const lngStr = isNaN(lngNum) ? String(longitude) : lngNum.toFixed(4);
  const coordsText = `${latitude},${longitude}`;

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(coordsText);
    setCopied(true);
    toast.success("Coordinates copied", {
      description: `${latStr}, ${lngStr}`,
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const mapsUrl = `https://www.google.com/maps?q=${latitude},${longitude}`;

  return (
    <div className={cn("inline-flex items-center gap-1.5", className)}>
      <button
        type="button"
        onClick={handleCopy}
        title={`Click to copy: ${coordsText}`}
        className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--surface-secondary)]/60 hover:bg-[var(--surface-secondary)] px-2 py-0.5 rounded-md border border-[var(--border)] transition-colors cursor-pointer group"
      >
        <MapPin className="h-3 w-3 text-violet-500 shrink-0" />
        <span>
          {latStr}, {lngStr}
        </span>
        {copied ? (
          <Check className="h-3 w-3 text-emerald-500 ml-0.5" />
        ) : (
          <Copy className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity ml-0.5 text-[var(--text-muted)]" />
        )}
      </button>
      <a
        href={mapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        title="Open in Google Maps"
        onClick={(e) => e.stopPropagation()}
        className="p-1 rounded text-[var(--text-muted)] hover:text-violet-600 hover:bg-violet-500/10 transition-colors"
      >
        <ExternalLink className="h-3 w-3" />
      </a>
    </div>
  );
}
