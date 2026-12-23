"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DEFAULT_APK_FILENAME,
  downloadApkFile,
  formatBytes,
  getApkDownloadUrl,
  getApkVersion,
} from "@/lib/release/apk-api";
import {
  STATIC_IOS_URL,
  getAppReleaseDetails,
  type AppReleaseDetails,
} from "@/lib/release/release-management";
import { cn } from "@/lib/utils";
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  FileCheck2,
  HelpCircle,
  LogIn,
  QrCode,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Zap,
} from "lucide-react";
import { toast } from "sonner";

type DetectedDevice = "android" | "ios" | "desktop";

const APP_HIGHLIGHTS = [
  {
    icon: Zap,
    title: "Instant Quotations",
    description:
      "Generate Quick & Full Health quotations across Bajaj and Generali Central in seconds.",
  },
  {
    icon: FileCheck2,
    title: "Digital Proposals & KYC",
    description:
      "Complete member disclosures, Aadhaar/PAN uploads, and CKYC verification from your phone.",
  },
  {
    icon: ShieldCheck,
    title: "Live Policies & Renewals",
    description:
      "Track active issuances, download policy PDFs, and manage upcoming renewals on the go.",
  },
] as const;

const INSTALL_STEPS = [
  {
    step: "1",
    title: "Download Binary",
    description: `Tap Download Android APK to save ${DEFAULT_APK_FILENAME} directly to your device.`,
  },
  {
    step: "2",
    title: "Allow Install Permission",
    description:
      "Open the file and tap Settings → Allow from this source if Android prompts once.",
  },
  {
    step: "3",
    title: "Sign In & Go",
    description:
      "Tap Install, launch Prime Wealth Care, and sign in with your portal credentials.",
  },
] as const;

const FAQS = [
  {
    q: "Why does Android ask about installing from Unknown Sources?",
    a: "This APK is distributed directly by Prime Wealth Care for authorized advisors and staff outside Google Play. Enabling 'Allow from this source' once in Android Settings lets you install safely.",
  },
  {
    q: "How do iOS users install the Prime Wealth Care companion app?",
    a: "Tap 'iOS TestFlight' above, install Apple TestFlight from the App Store if prompted, and accept the Prime Wealth Care invitation.",
  },
  {
    q: "My browser renamed the file to .zip instead of .apk — what should I do?",
    a: "Use the Download Android APK button directly on this page, which serves PWS_ADMIN.apk with the official Android package MIME type so Android recognizes it immediately.",
  },
];

export function AppDownloadClient() {
  const heroCtaRef = useRef<HTMLDivElement | null>(null);

  const [release, setRelease] = useState<AppReleaseDetails>(() =>
    getAppReleaseDetails()
  );
  const [liveApkSize, setLiveApkSize] = useState<number>(0);
  const [hasLiveApk, setHasLiveApk] = useState<boolean>(true);
  const [device, setDevice] = useState<DetectedDevice>("desktop");
  const [qrOpen, setQrOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [pageUrl, setPageUrl] = useState("");

  useEffect(() => {
    const details = getAppReleaseDetails();
    setRelease(details);
    setLiveApkSize(details.file_size);

    if (typeof window !== "undefined") {
      setPageUrl(window.location.href);
      const ua = navigator.userAgent || "";
      if (/android/i.test(ua)) setDevice("android");
      else if (/iPhone|iPad|iPod/i.test(ua)) setDevice("ios");
      else setDevice("desktop");
    }

    void getApkVersion().then((meta) => {
      if (meta.file_size > 0) setLiveApkSize(meta.file_size);
      setHasLiveApk(meta.has_apk || Boolean(details.apk_url));
    });
  }, []);

  useEffect(() => {
    const el = heroCtaRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        setShowStickyBar(!entries[0]?.isIntersecting);
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const apkUrl = release.apk_url || getApkDownloadUrl();
  const iosUrl = release.ios_url || STATIC_IOS_URL;

  const handleAndroidDownload = () => {
    downloadApkFile(apkUrl, DEFAULT_APK_FILENAME);
    toast.success(`Downloading ${DEFAULT_APK_FILENAME}...`);
  };

  const handleShareOrCopy = async () => {
    const targetUrl = pageUrl || `${window.location.origin}/app-download`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Prime Wealth Care Mobile App",
          text: "Download the Prime Wealth Care Advisor & Admin App",
          url: targetUrl,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopiedLink(true);
      toast.success("Download page link copied.");
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      toast.error("Failed to copy link.");
    }
  };

  const qrSrc = pageUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(
        pageUrl
      )}`
    : "";

  const deviceLabel =
    device === "android" ? "Android" : device === "ios" ? "iOS" : "Desktop";

  return (
    <div className="min-h-dvh flex flex-col bg-gradient-to-b from-[#E6F4F2] via-[#F7FAFC] to-white dark:from-[#091A18] dark:via-[var(--background)] dark:to-[var(--background)] text-[var(--text-primary)]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-white/90 dark:bg-[var(--surface)]/90 backdrop-blur-md px-3.5 sm:px-6 lg:px-8 py-2.5 sm:py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/Final-logo.svg"
              alt="Prime Wealth Care"
              className="h-8 sm:h-10 w-auto object-contain shrink-0"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleShareOrCopy()}
              className="h-9 px-2.5 sm:px-3 gap-1.5"
            >
              {copiedLink ? (
                <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              ) : (
                <Share2 className="h-3.5 w-3.5 shrink-0" />
              )}
              <span className="text-xs">
                {copiedLink ? "Copied" : "Share"}
              </span>
            </Button>
            <Link href="/login">
              <Button
                type="button"
                variant="teal"
                size="sm"
                className="h-9 px-3 gap-1.5 text-xs font-semibold whitespace-nowrap"
              >
                <LogIn className="h-3.5 w-3.5 shrink-0" />
                <span>Portal Login</span>
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-3.5 sm:px-6 pt-5 pb-10 sm:py-8 lg:py-10 space-y-5 sm:space-y-7">
        {/* Hero Card */}
        <Card className="overflow-hidden rounded-2xl border border-[#99D6CC] dark:border-[var(--teal)]/35 bg-white dark:bg-[var(--surface)] shadow-md">
          <CardContent className="p-4 sm:p-7 lg:p-9 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-7 items-center">
            <div className="lg:col-span-7 space-y-4 sm:space-y-5 min-w-0">
              <div className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-[#99D6CC] dark:border-[var(--teal)]/40 bg-[#E6F4F2] dark:bg-[var(--section-teal)] px-3 py-1 text-[11px] sm:text-xs font-bold text-[#176B64] dark:text-[var(--teal-dark)]">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>
                  Version {release.version_name} (Build {release.version_code})
                  {liveApkSize > 0 ? ` • ${formatBytes(liveApkSize)}` : ""}
                </span>
              </div>

              <div className="space-y-2">
                <h1 className="text-xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-[var(--text-primary)] leading-tight">
                  Prime Wealth Care Mobile App
                </h1>
                <p className="text-xs sm:text-sm lg:text-base text-[var(--text-secondary)] leading-relaxed">
                  {release.release_notes}
                </p>
              </div>

              <div
                ref={heroCtaRef}
                className="flex flex-col sm:flex-row gap-2.5 sm:gap-3"
              >
                {device === "ios" ? (
                  <>
                    <a
                      href={iosUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1"
                    >
                      <Button
                        type="button"
                        variant="teal"
                        className="w-full h-11 sm:h-12 text-xs sm:text-sm font-bold gap-2 rounded-xl shadow-sm"
                      >
                        <ExternalLink className="h-4 w-4 shrink-0" />
                        Install via iOS TestFlight
                      </Button>
                    </a>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleAndroidDownload}
                      disabled={!hasLiveApk}
                      className="w-full sm:w-auto h-11 sm:h-12 text-xs sm:text-sm font-semibold gap-2 rounded-xl"
                    >
                      <Download className="h-4 w-4 shrink-0" />
                      Android APK
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      type="button"
                      variant="teal"
                      onClick={handleAndroidDownload}
                      disabled={!hasLiveApk}
                      className="flex-1 h-11 sm:h-12 text-xs sm:text-sm font-bold gap-2 rounded-xl shadow-sm"
                    >
                      <Download className="h-4 w-4 shrink-0" />
                      Download Android APK
                    </Button>
                    <a
                      href={iosUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full sm:w-auto"
                    >
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full h-11 sm:h-12 text-xs sm:text-sm font-semibold gap-2 rounded-xl"
                      >
                        <ExternalLink className="h-4 w-4 shrink-0" />
                        iOS TestFlight
                      </Button>
                    </a>
                  </>
                )}
              </div>

              <div className="grid grid-cols-2 sm:inline-flex items-center gap-2 pt-0.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setQrOpen(true)}
                  className="h-9 justify-center gap-1.5 text-xs border-[var(--teal)]/30 text-[var(--teal-dark)] hover:bg-[var(--section-teal)] rounded-xl"
                >
                  <QrCode className="h-3.5 w-3.5 shrink-0" />
                  Scan QR Code
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setGuideOpen(true)}
                  className="h-9 justify-center gap-1.5 text-xs border-[var(--teal)]/30 text-[var(--teal-dark)] hover:bg-[var(--section-teal)] rounded-xl"
                >
                  <HelpCircle className="h-3.5 w-3.5 shrink-0" />
                  Install Guide
                </Button>
              </div>
            </div>

            {/* Platform Specs Card */}
            <div className="lg:col-span-5 rounded-2xl border border-[var(--border)] bg-gradient-to-br from-[#F0F9F7] to-white dark:from-[var(--section-teal)] dark:to-[var(--background)] p-4 sm:p-5 text-center space-y-4">
              <div className="flex flex-col items-center space-y-2">
                <div className="flex h-13 w-13 sm:h-14 sm:w-14 items-center justify-center rounded-2xl bg-[var(--teal-dark)] text-white shadow-sm">
                  <Smartphone className="h-6 w-6 sm:h-7 sm:w-7" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                    Detected Platform:{" "}
                    <span className="text-[var(--teal-dark)]">
                      {deviceLabel}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] sm:text-xs text-[var(--text-secondary)]">
                    Direct distribution by Prime Wealth Care Solution IMF Pvt.
                    Ltd.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl border border-[var(--border)] bg-white/80 dark:bg-[var(--surface)] px-2 py-2">
                  <p className="text-[9.5px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Package
                  </p>
                  <p className="mt-0.5 text-[11px] font-mono font-bold text-[var(--text-primary)] truncate">
                    {DEFAULT_APK_FILENAME}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-white/80 dark:bg-[var(--surface)] px-2 py-2">
                  <p className="text-[9.5px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Size
                  </p>
                  <p className="mt-0.5 text-[11px] font-bold text-[var(--text-primary)] tabular-nums truncate">
                    {liveApkSize > 0 ? formatBytes(liveApkSize) : "Ready"}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-white/80 dark:bg-[var(--surface)] px-2 py-2">
                  <p className="text-[9.5px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Version
                  </p>
                  <p className="mt-0.5 text-[11px] font-bold text-[var(--text-primary)] tabular-nums truncate">
                    v{release.version_name}
                  </p>
                </div>
              </div>

              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-full px-3 py-1">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                Verified Internal Release
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Key Highlights Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          {APP_HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.title}
                className="rounded-2xl border border-[var(--border)] bg-white dark:bg-[var(--surface)] shadow-2xs"
              >
                <CardContent className="p-4 sm:p-5 flex sm:flex-col items-start gap-3 sm:gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--section-teal)] text-[var(--teal-dark)]">
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                      {item.title}
                    </h3>
                    <p className="text-[11.5px] sm:text-xs text-[var(--text-secondary)] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Quick 3-Step Installation */}
        <Card className="rounded-2xl border border-[var(--border)] bg-white dark:bg-[var(--surface)] shadow-2xs">
          <CardContent className="p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                Quick 3-Step Android Setup
              </h2>
              <button
                type="button"
                onClick={() => setGuideOpen(true)}
                className="text-xs font-semibold text-[var(--teal-dark)] hover:underline cursor-pointer shrink-0"
              >
                View Full Guide →
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {INSTALL_STEPS.map((s) => (
                <div
                  key={s.step}
                  className="flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--background)]/50 p-3.5"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--teal-dark)] text-xs font-bold text-white">
                    {s.step}
                  </span>
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                      {s.title}
                    </p>
                    <p className="text-[11.5px] text-[var(--text-secondary)] leading-relaxed">
                      {s.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* FAQ Accordion */}
        <Card className="rounded-2xl border border-[var(--border)] bg-white dark:bg-[var(--surface)] shadow-2xs">
          <CardContent className="p-4 sm:p-6 space-y-3">
            <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
              Frequently Asked Questions
            </h2>
            <div className="divide-y divide-[var(--border)]">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={faq.q} className="py-3 first:pt-1 last:pb-1">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-3 text-left text-xs sm:text-sm font-semibold text-[var(--text-primary)] cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 text-[var(--text-secondary)] transition-transform shrink-0",
                          isOpen && "rotate-180"
                        )}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2 text-xs sm:text-[13px] text-[var(--text-secondary)] leading-relaxed">
                        {faq.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </main>

      <footer
        className={cn(
          "border-t border-[var(--border)] bg-white/80 dark:bg-[var(--surface)]/80 px-4 py-4 text-center text-[11px] sm:text-xs text-[var(--text-secondary)]",
          showStickyBar ? "pb-20 sm:pb-4" : "pb-4"
        )}
      >
        &copy; {new Date().getFullYear()} Prime Wealth Care Solution IMF Pvt.
        Ltd. • Official Mobile Distribution
      </footer>

      {/* Sticky Mobile CTA Bar */}
      {showStickyBar && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-white/95 dark:bg-[var(--surface)]/95 backdrop-blur-md p-3 shadow-lg sm:hidden">
          {device === "ios" ? (
            <a
              href={iosUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block"
            >
              <Button
                type="button"
                variant="teal"
                className="w-full h-11 gap-2 rounded-xl font-bold"
              >
                <ExternalLink className="h-4 w-4" />
                Install via iOS TestFlight
              </Button>
            </a>
          ) : (
            <Button
              type="button"
              variant="teal"
              onClick={handleAndroidDownload}
              disabled={!hasLiveApk}
              className="w-full h-11 gap-2 rounded-xl font-bold"
            >
              <Download className="h-4 w-4" />
              Download Android APK
            </Button>
          )}
        </div>
      )}

      {/* QR Code Modal */}
      <Dialog open={qrOpen} onOpenChange={setQrOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <QrCode className="h-4 w-4 text-[var(--teal-dark)]" />
              Scan to Open on Mobile
            </DialogTitle>
            <DialogDescription className="text-xs">
              Scan this QR code with your phone camera to open the download page.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center justify-center py-3 space-y-3">
            {qrSrc && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrSrc}
                alt="App Download QR Code"
                className="h-52 w-52 sm:h-56 sm:w-56 rounded-xl border border-[var(--border)] p-2 bg-white"
              />
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleShareOrCopy()}
              className="w-full gap-1.5"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Page URL
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Installation Guide Modal */}
      <Dialog open={guideOpen} onOpenChange={setGuideOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <HelpCircle className="h-4 w-4 text-[var(--teal-dark)]" />
              Installation Guide
            </DialogTitle>
            <DialogDescription className="text-xs">
              Follow these steps to install the Prime Wealth Care mobile app.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3.5 text-xs sm:text-sm py-2">
            <div className="rounded-xl border border-[var(--border)] p-3.5 sm:p-4 space-y-2">
              <p className="font-bold text-[var(--teal-dark)]">
                Android (.apk) Steps
              </p>
              <ol className="list-decimal pl-4 space-y-1 text-[var(--text-secondary)]">
                <li>
                  Tap &ldquo;Download Android APK&rdquo; to save{" "}
                  {DEFAULT_APK_FILENAME}.
                </li>
                <li>
                  Open the downloaded file from your browser Downloads bar.
                </li>
                <li>
                  If prompted, enable &ldquo;Allow from this source&rdquo; in
                  Settings.
                </li>
                <li>Tap &ldquo;Install&rdquo; and open Prime Wealth Care.</li>
              </ol>
            </div>
            <div className="rounded-xl border border-[var(--border)] p-3.5 sm:p-4 space-y-2">
              <p className="font-bold text-[var(--teal-dark)]">
                iOS (TestFlight) Steps
              </p>
              <ol className="list-decimal pl-4 space-y-1 text-[var(--text-secondary)]">
                <li>Tap &ldquo;iOS TestFlight&rdquo; above.</li>
                <li>
                  Install Apple TestFlight from the App Store if needed.
                </li>
                <li>Accept the invite and tap Install inside TestFlight.</li>
              </ol>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
