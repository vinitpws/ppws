"use client";

import React, { useState } from "react";
import Image, { ImageProps } from "next/image";
import { cn } from "@/lib/utils";
import { ImageOff } from "lucide-react";

interface OptimizedImageProps extends Omit<ImageProps, "onError"> {
  fallbackText?: string;
}

export function OptimizedImage({
  src,
  alt,
  className,
  fallbackText,
  ...props
}: OptimizedImageProps) {
  const [error, setError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  if (error || !src) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center rounded-lg bg-[var(--surface-secondary)] border border-[var(--border)] text-[var(--text-muted)] p-4 text-xs text-center",
          className
        )}
      >
        <ImageOff className="h-6 w-6 mb-1 opacity-60" />
        <span>{fallbackText || alt || "Image unavailable"}</span>
      </div>
    );
  }

  return (
    <div className={cn("relative overflow-hidden", className)}>
      <Image
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={() => setIsLoading(false)}
        onError={() => setError(true)}
        className={cn(
          "transition-opacity duration-300",
          isLoading ? "opacity-0" : "opacity-100",
          className
        )}
        {...props}
      />
    </div>
  );
}
