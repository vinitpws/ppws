"use client";

import React, { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import {
  isAutoFillEnabled,
  useActiveAutoFill,
} from "@/helpers/auto-fill.helper";

/**
 * Header Auto Fill action button.
 * Only renders when `NEXT_PUBLIC_ENVIRONMENT=local` AND the active page
 * has registered an Auto Fill handler.
 */
export function AutoFillHeaderButton() {
  const activeAutoFill = useActiveAutoFill();
  const [isFilling, setIsFilling] = useState(false);

  if (!isAutoFillEnabled() || !activeAutoFill) {
    return null;
  }

  const handleClick = async () => {
    if (isFilling) return;
    try {
      setIsFilling(true);
      await activeAutoFill.onFill();
    } finally {
      setIsFilling(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      disabled={isFilling}
      title={`Auto Fill ${activeAutoFill.label}`}
      aria-label={`Auto Fill ${activeAutoFill.label}`}
      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--teal)]/45 bg-[var(--section-teal)] px-3 text-xs font-semibold text-[var(--teal-dark)] shadow-2xs transition-colors hover:bg-[var(--teal)] hover:text-white disabled:opacity-60 cursor-pointer shrink-0"
    >
      {isFilling ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Sparkles className="h-3.5 w-3.5" />
      )}
      <span className="hidden sm:inline">Auto Fill</span>
    </button>
  );
}
