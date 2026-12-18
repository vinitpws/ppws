"use client";

import React, { useState } from "react";
import { Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface IdCopyBadgeProps {
  id: string;
  className?: string;
  label?: string;
}

export function IdCopyBadge({ id, className, label }: IdCopyBadgeProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!id) return;
    navigator.clipboard.writeText(id);
    setCopied(true);
    toast.success("ID copied to clipboard", {
      description: id,
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const shortId = id ? `${id.slice(0, 8)}...${id.slice(-4)}` : "—";

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`Click to copy ID: ${id}`}
      className={cn(
        "inline-flex items-center gap-1 font-mono text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] px-1.5 py-0.5 rounded transition-colors group cursor-pointer border border-transparent hover:border-[var(--border)]",
        className
      )}
    >
      {label && <span className="text-[9px] uppercase tracking-wider text-[var(--text-muted)]">{label}:</span>}
      <span>{shortId}</span>
      {copied ? (
        <Check className="h-2.5 w-2.5 text-emerald-500" />
      ) : (
        <Copy className="h-2.5 w-2.5 opacity-0 group-hover:opacity-100 transition-opacity" />
      )}
    </button>
  );
}
