import { Metadata } from "next";
import { AppDownloadClient } from "@/components/release/app-download-client";

export const metadata: Metadata = {
  title: "Download Prime Wealth Care App",
  description:
    "Download the official Prime Wealth Care Android APK or install via iOS TestFlight.",
};

export default function PublicAppDownloadPage() {
  return <AppDownloadClient />;
}
