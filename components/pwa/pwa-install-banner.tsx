"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Download,
  X,
  Share,
  MoreVertical,
  Monitor,
  Smartphone,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

export type DevicePlatform = "ios" | "android" | "desktop";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

const DISMISS_STORAGE_KEY = "pwc_pwa_banner_dismissed_at";
const INSTALLED_STORAGE_KEY = "pwc_pwa_installed";
const OPEN_INSTALL_EVENT = "pwc:open-pwa-install";
const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

let globalDeferredPrompt: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<
  (prompt: BeforeInstallPromptEvent | null) => void
>();

function notifyPromptListeners() {
  promptListeners.forEach((listener) => listener(globalDeferredPrompt));
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e: Event) => {
    e.preventDefault();
    globalDeferredPrompt = e as BeforeInstallPromptEvent;
    notifyPromptListeners();
  });

  window.addEventListener("appinstalled", () => {
    globalDeferredPrompt = null;
    try {
      localStorage.setItem(INSTALLED_STORAGE_KEY, "true");
    } catch {
      // Ignore storage failures
    }
    notifyPromptListeners();
  });
}

/**
 * Returns true when the app is running inside an installed standalone PWA window.
 */
export function isPwaStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const displayStandalone = window.matchMedia?.(
    "(display-mode: standalone)"
  ).matches;
  const iosStandalone = Boolean((window.navigator as any).standalone);
  const androidTwa = document.referrer?.includes("android-app://");
  return Boolean(displayStandalone || iosStandalone || androidTwa);
}

/**
 * Detects user platform for tailored manual PWA installation steps.
 */
export function getDevicePlatform(): DevicePlatform {
  if (typeof window === "undefined") return "desktop";
  const ua = window.navigator.userAgent.toLowerCase();
  const isIosDevice =
    /iphone|ipad|ipod/.test(ua) ||
    (window.navigator.platform === "MacIntel" &&
      window.navigator.maxTouchPoints > 1);
  if (isIosDevice) return "ios";
  if (/android/.test(ua)) return "android";
  return "desktop";
}

/**
 * Dispatches a global event so any UI control (such as the profile menu)
 * can trigger the native PWA install prompt or manual install guide modal.
 */
export function openPwaInstallPrompt(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(OPEN_INSTALL_EVENT));
}

function isBannerDismissedThisWeek(): boolean {
  if (typeof window === "undefined") return true;
  try {
    if (localStorage.getItem(INSTALLED_STORAGE_KEY) === "true") {
      return true;
    }
    const raw = localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const dismissedAt = Number(raw);
    if (!Number.isFinite(dismissedAt)) return false;
    return Date.now() - dismissedAt < ONE_WEEK_MS;
  } catch {
    return false;
  }
}

export function PwaInstallBanner() {
  const [standalone, setStandalone] = useState(true);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showBanner, setShowBanner] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [platform, setPlatform] = useState<DevicePlatform>("desktop");

  const triggerInstall = useCallback(
    async (promptToUse: BeforeInstallPromptEvent | null) => {
      if (isPwaStandalone()) return;

      if (promptToUse) {
        try {
          await promptToUse.prompt();
          const { outcome } = await promptToUse.userChoice;
          globalDeferredPrompt = null;
          setDeferredPrompt(null);

          if (outcome === "accepted") {
            try {
              localStorage.setItem(INSTALLED_STORAGE_KEY, "true");
            } catch {
              // Ignore storage failures
            }
            setShowBanner(false);
            setShowGuideModal(false);
          }
          return;
        } catch {
          // Fall through to manual guide if prompt call fails
        }
      }

      setPlatform(getDevicePlatform());
      setShowGuideModal(true);
    },
    []
  );

  useEffect(() => {
    const runningStandalone = isPwaStandalone();
    setStandalone(runningStandalone);
    setPlatform(getDevicePlatform());

    if (runningStandalone) return;

    setDeferredPrompt(globalDeferredPrompt);
    const dismissed = isBannerDismissedThisWeek();
    if (!dismissed && globalDeferredPrompt) {
      setShowBanner(true);
    }

    const handlePromptUpdate = (nextPrompt: BeforeInstallPromptEvent | null) => {
      setDeferredPrompt(nextPrompt);
      if (nextPrompt && !isBannerDismissedThisWeek() && !isPwaStandalone()) {
        setShowBanner(true);
      } else if (!nextPrompt && isPwaStandalone()) {
        setShowBanner(false);
        setShowGuideModal(false);
      }
    };

    promptListeners.add(handlePromptUpdate);

    const handleOpenRequest = () => {
      triggerInstall(globalDeferredPrompt);
    };

    const handleAppInstalled = () => {
      setStandalone(true);
      setShowBanner(false);
      setShowGuideModal(false);
      setDeferredPrompt(null);
    };

    window.addEventListener(OPEN_INSTALL_EVENT, handleOpenRequest);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      promptListeners.delete(handlePromptUpdate);
      window.removeEventListener(OPEN_INSTALL_EVENT, handleOpenRequest);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, [triggerInstall]);

  const handleDismissForWeek = () => {
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // Ignore storage failures
    }
    setShowBanner(false);
  };

  if (standalone) return null;

  return (
    <>
      {showBanner && (
        <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:w-[400px] z-50 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xl flex items-center justify-between gap-3 animate-in slide-in-from-bottom-5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--teal-light)] text-[var(--teal-dark)]">
              <Download className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h4 className="text-sm font-bold text-[var(--text-primary)] truncate">
                Install Prime Wealth Care
              </h4>
              <p className="text-xs text-[var(--text-secondary)] truncate">
                Quick desktop &amp; mobile app access
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              size="sm"
              onClick={() => triggerInstall(deferredPrompt)}
              className="text-xs font-semibold"
            >
              Install
            </Button>
            <button
              type="button"
              onClick={handleDismissForWeek}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              aria-label="Dismiss install banner for 7 days"
              title="Remind me next week"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <Dialog open={showGuideModal} onOpenChange={setShowGuideModal}>
        <DialogContent className="max-w-md p-6">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-1">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--teal-light)] text-[var(--teal-dark)]">
                {platform === "desktop" ? (
                  <Monitor className="h-5 w-5" />
                ) : (
                  <Smartphone className="h-5 w-5" />
                )}
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-[var(--text-primary)]">
                  Install Prime Wealth Care App
                </DialogTitle>
                <DialogDescription className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Follow these steps to add the app to your device.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4 text-xs text-[var(--text-body)]">
            {platform === "ios" && (
              <ol className="space-y-2.5 list-decimal list-inside">
                <li>
                  Tap the{" "}
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)]">
                    Share <Share className="h-3.5 w-3.5 text-[var(--primary)]" />
                  </span>{" "}
                  button in Safari&apos;s toolbar.
                </li>
                <li>
                  Scroll down and tap{" "}
                  <span className="font-semibold text-[var(--text-primary)]">
                    Add to Home Screen
                  </span>
                  .
                </li>
                <li>
                  Tap{" "}
                  <span className="font-semibold text-[var(--text-primary)]">
                    Add
                  </span>{" "}
                  in the upper-right corner to install.
                </li>
              </ol>
            )}

            {platform === "android" && (
              <ol className="space-y-2.5 list-decimal list-inside">
                <li>
                  Tap the browser{" "}
                  <span className="inline-flex items-center gap-0.5 font-semibold text-[var(--text-primary)]">
                    Menu <MoreVertical className="h-3.5 w-3.5 text-[var(--primary)]" />
                  </span>{" "}
                  button in the top-right corner.
                </li>
                <li>
                  Select{" "}
                  <span className="font-semibold text-[var(--text-primary)]">
                    Install app
                  </span>{" "}
                  or{" "}
                  <span className="font-semibold text-[var(--text-primary)]">
                    Add to Home screen
                  </span>
                  .
                </li>
                <li>
                  Confirm by tapping{" "}
                  <span className="font-semibold text-[var(--text-primary)]">
                    Install
                  </span>
                  .
                </li>
              </ol>
            )}

            {platform === "desktop" && (
              <ol className="space-y-2.5 list-decimal list-inside">
                <li>
                  Look for the{" "}
                  <span className="font-semibold text-[var(--text-primary)]">
                    Install
                  </span>{" "}
                  icon on the right side of your browser address bar (Chrome /
                  Edge / Brave).
                </li>
                <li>
                  Or open the browser menu and select{" "}
                  <span className="font-semibold text-[var(--text-primary)]">
                    Save and share → Install Prime Wealth Care
                  </span>
                  .
                </li>
                <li className="flex items-start gap-1.5 list-none pt-1 text-[var(--teal-dark)] font-medium">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    Once installed, it launches in its own dedicated window.
                  </span>
                </li>
              </ol>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full sm:w-auto"
            >
              Got it
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
