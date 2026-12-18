import React from "react";

interface AuthPageShellProps {
  children: React.ReactNode;
}

/**
 * Shared responsive split layout showcasing the full 16:9 brand video
 * without cropping or overlapping the authentication card.
 */
export function AuthPageShell({ children }: AuthPageShellProps) {
  return (
    <main className="relative flex min-h-dvh w-full flex-col lg:flex-row items-center justify-center gap-6 lg:gap-10 px-4 py-6 sm:px-8 lg:px-12 xl:px-16 text-[var(--text-primary)] [color-scheme:light] antialiased selection:bg-[var(--teal-light)] selection:text-[var(--teal-dark)] overflow-x-hidden bg-[#173F5F]">
      {/* Full 16:9 Video Showcase (uncropped, exact aspect ratio) */}
      <section
        aria-label="Prime Wealth Care Showcase"
        className="w-full max-w-[720px] lg:max-w-none lg:flex-1 flex flex-col items-center justify-center"
      >
        <div className="w-full max-w-[860px] aspect-video overflow-hidden rounded-2xl border border-white/20 bg-[#0F2C44] shadow-2xl shadow-black/35">
          <video
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            className="h-full w-full object-contain"
          >
            <source src="/videos/login-bg.mp4" type="video/mp4" />
          </video>
        </div>
        <p className="mt-3 hidden sm:block text-center text-xs font-medium tracking-wide text-[#DCECF8]/85">
          Prime Wealth Care • Insurance &amp; Financial Services Portal
        </p>
      </section>

      {/* Right Authentication Card */}
      <section className="w-full max-w-[440px] lg:w-[440px] xl:w-[460px] shrink-0 flex items-center justify-center">
        {children}
      </section>
    </main>
  );
}
