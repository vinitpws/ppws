import React from "react";

interface AuthPageShellProps {
  children: React.ReactNode;
}

/**
 * Shared viewport-locked full-bleed video background layout for auth pages.
 */
export function AuthPageShell({ children }: AuthPageShellProps) {
  return (
    <main className="relative flex min-h-dvh w-full items-center justify-center lg:justify-end px-4 py-6 sm:px-8 md:px-12 lg:px-14 xl:px-20 text-[var(--text-primary)] [color-scheme:light] antialiased selection:bg-[var(--teal-light)] selection:text-[var(--teal-dark)] overflow-x-hidden bg-[#173F5F]">
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 h-dvh w-screen overflow-hidden pointer-events-none"
      >
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          className="h-full w-full object-cover object-center"
        >
          <source src="/videos/login-bg.mp4?v=3" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-r from-[#173F5F]/15 via-transparent to-[#173F5F]/35" />
      </div>

      <div className="relative z-10 flex w-full justify-center lg:justify-end">
        {children}
      </div>
    </main>
  );
}
