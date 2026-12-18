"use client";

import { useCallback, useEffect, useState } from "react";
import { useAtom } from "jotai";
import { toast } from "sonner";
import {
  pwaBannerDismissedAtom,
  pwaDeferredPromptAtom,
  pwaIsInstalledAtom,
} from "@/stores/pwa-atom";

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useAtom(pwaDeferredPromptAtom);
  const [isInstalled, setIsInstalled] = useAtom(pwaIsInstalledAtom);
  const [isDismissed, setIsDismissed] = useAtom(pwaBannerDismissedAtom);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const ua = window.navigator.userAgent || "";
    const iosDevice =
      /iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream;
    setIsIos(iosDevice);

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true;
    if (standalone) {
      setIsInstalled(true);
    }
  }, [setIsInstalled]);

  const installApp = useCallback(async () => {
    if (isInstalled) {
      toast.info("Prime Wealth Care app is already installed on this device.");
      return false;
    }

    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === "accepted") {
          setDeferredPrompt(null);
          setIsInstalled(true);
          toast.success("Downloading & installing Prime Wealth Care app...");
          return true;
        }
        return false;
      } catch {
        toast.error(
          "Unable to start app installation. Please try from your browser menu."
        );
        return false;
      }
    }

    if (isIos) {
      toast.info(
        "On iPhone/iPad: tap the Share button in Safari, then choose 'Add to Home Screen'.",
        { duration: 6000 }
      );
      return false;
    }

    toast.info(
      "To install on your phone: open your browser menu (⋮) and tap 'Install app' or 'Add to Home screen'.",
      { duration: 6000 }
    );
    return false;
  }, [deferredPrompt, isInstalled, isIos, setDeferredPrompt, setIsInstalled]);

  const dismissBanner = useCallback(() => {
    setIsDismissed(true);
  }, [setIsDismissed]);

  return {
    canPrompt: Boolean(deferredPrompt),
    isInstalled,
    isIos,
    showBanner: Boolean(deferredPrompt) && !isInstalled && !isDismissed,
    installApp,
    dismissBanner,
  };
}
