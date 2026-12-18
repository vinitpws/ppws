import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/providers/app-providers";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: {
    default: "Prime Wealth Care | Insurance & Financial Services Portal",
    template: "%s | Prime Wealth Care",
  },
  description:
    "Enterprise insurance and financial services platform for quotations, policies, claims, premiums, and advisor commissions.",
  applicationName: "Prime Wealth Care",
  icons: {
    icon: [
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Prime Wealth Care",
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    type: "website",
    siteName: "Prime Wealth Care",
    title: "Prime Wealth Care | Insurance & Wealth Management",
    description:
      "Insurance and financial services portal for quotations, policies, premiums, claims, and commissions.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Prime Wealth Care",
    description:
      "Enterprise insurance and financial services management platform.",
  },
};

export const viewport: Viewport = {
  themeColor: "#238F83",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${poppins.variable} font-sans antialiased`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[var(--background)] text-[var(--text-primary)]"
      >
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
