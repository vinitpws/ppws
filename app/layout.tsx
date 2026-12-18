import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/providers/app-providers";
import { APP_ENV } from "@/lib/config/env";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

const SITE_URL = APP_ENV.frontendUrl;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Prime Wealth Care | Insurance & Financial Services Portal",
    template: "%s | Prime Wealth Care",
  },
  description:
    "Prime Wealth Care enterprise insurance and financial services portal for quotations, policy issuance, renewals, claims, premiums, and advisor commissions.",
  keywords: [
    "Prime Wealth Care",
    "Prime Wealth Solutions",
    "Insurance Portal",
    "Policy Management",
    "Quotation Management",
    "Financial Services",
    "Commission Management",
    "Claim Tracking",
  ],
  authors: [{ name: "Prime Wealth Care" }],
  creator: "Prime Wealth Care",
  publisher: "Prime Wealth Solutions Pvt. Ltd.",
  applicationName: "Prime Wealth Care",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "128x128" },
      { url: "/icons/icon-192x192.png", type: "image/png", sizes: "192x192" },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Prime Wealth Care",
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    siteName: "Prime Wealth Care",
    title: "Prime Wealth Care | Insurance & Financial Services Portal",
    description:
      "Insurance and financial services portal for quotations, policies, premiums, claims, and advisor commissions.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Prime Wealth Care Portal",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Prime Wealth Care | Insurance & Financial Services Portal",
    description:
      "Enterprise insurance and financial services management platform.",
    images: ["/opengraph-image"],
  },
};

export const viewport: Viewport = {
  themeColor: "#238F83",
  width: "device-width",
  initialScale: 1,
};

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Prime Wealth Care",
  applicationCategory: "FinanceApplication",
  operatingSystem: "Web",
  url: SITE_URL,
  description:
    "Insurance and financial services management platform for quotations, policies, renewals, claims, premiums, and advisor commissions.",
  publisher: {
    "@type": "Organization",
    name: "Prime Wealth Solutions Pvt. Ltd.",
    url: SITE_URL,
  },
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
        className={`${poppins.className} min-h-screen bg-[var(--background)] text-[var(--text-primary)]`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
        />
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
