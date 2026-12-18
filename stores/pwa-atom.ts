import { atom } from "jotai";

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export const pwaDeferredPromptAtom = atom<BeforeInstallPromptEvent | null>(null);
export const pwaIsInstalledAtom = atom<boolean>(false);
export const pwaBannerDismissedAtom = atom<boolean>(false);

