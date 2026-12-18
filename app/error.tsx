"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import Link from "next/link";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Optionally log error to monitoring service
    console.error("Application runtime error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center bg-[var(--background)]">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--error)]/10 text-[var(--error)] mb-6">
        <AlertTriangle className="h-8 w-8" />
      </div>

      <span className="text-xs font-bold uppercase tracking-widest text-[var(--error)] mb-2">
        System Alert
      </span>
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
        Something went wrong
      </h1>
      <p className="mt-3 max-w-md text-sm text-[var(--text-secondary)]">
        An unexpected error occurred while processing this view. You can try reloading or return home.
      </p>

      {error.digest && (
        <code className="mt-4 rounded-md bg-[var(--surface-secondary)] px-3 py-1 text-xs font-mono text-[var(--text-muted)] border border-[var(--border)]">
          Digest: {error.digest}
        </code>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button onClick={() => reset()} className="gap-2">
          <RefreshCw className="h-4 w-4" />
          Try Again
        </Button>
        <Link href="/">
          <Button variant="outline" className="gap-2">
            <Home className="h-4 w-4" />
            Home
          </Button>
        </Link>
      </div>
    </div>
  );
}
