import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center bg-[var(--background)]">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)] mb-6 shadow-xs">
        <Compass className="h-8 w-8 animate-pulse" />
      </div>

      <span className="text-xs font-bold uppercase tracking-widest text-[var(--primary)] mb-2">
        404 Error
      </span>
      <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
        Page Not Found
      </h1>
      <p className="mt-3 max-w-md text-sm text-[var(--text-secondary)]">
        The page or resource you are looking for has been moved, deleted, or does not exist on this portal.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link href="/">
          <Button className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Return to Dashboard
          </Button>
        </Link>
        <Link href="/login">
          <Button variant="outline">Sign In with Another Account</Button>
        </Link>
      </div>
    </div>
  );
}
