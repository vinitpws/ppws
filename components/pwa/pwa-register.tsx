"use client";

import { useEffect } from "react";
import { useSetAtom } from "jotai";
import {
  BeforeInstallPromptEvent,
  pwaDeferredPromptAtom,
  pwaIsInstalledAtom,
} from "@/stores/pwa-atom";

export function PwaRegister() {
  const setDeferredPrompt = useSetAtom(pwaDeferredPromptAtom);
  const setIsInstalled = useSetAtom(pwaIsInstalledAtom);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const registerServiceWorker = () => {
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.register("/sw.js").catch(() => {
          // Ignore service worker registration errors in unsupported environments
        });
      }
    };

    if (document.readyState === "complete") {
      registerServiceWorker();
    } else {
      window.addEventListener("load", registerServiceWorker);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsInstalled(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("load", registerServiceWorker);
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, [setDeferredPrompt, setIsInstalled]);

  return null;
}
