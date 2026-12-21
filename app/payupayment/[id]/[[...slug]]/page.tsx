import React from "react";
import { GcPublicPayuPaymentClient } from "@/components/policy/gc/payu-public-payment-client";

interface PayuPaymentPageProps {
  params: Promise<{
    id: string;
    slug?: string[];
  }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function getFirstParam(val: string | string[] | undefined): string | undefined {
  if (Array.isArray(val)) return val[0];
  return val;
}

export default async function PublicPayuPaymentPage({
  params,
  searchParams,
}: PayuPaymentPageProps) {
  const { id, slug } = await params;
  const resolvedSearchParams = await searchParams;

  const flatQuery: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(resolvedSearchParams ?? {})) {
    flatQuery[key] = getFirstParam(value);
  }

  const routeToken = slug?.[0] || flatQuery.token || flatQuery.t;
  const responseParam =
    flatQuery.Response || flatQuery.response || flatQuery.status;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-[#FDF2F4]/50 to-slate-100 flex flex-col">
      {/* Public Checkout Brand Header */}
      <header className="w-full border-b border-rose-100 bg-white/90 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/Final-logo.svg"
              alt="Prime Wealthcare"
              className="h-8 w-auto object-contain"
            />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-[#FDF2F4] px-3 py-1 text-xs font-semibold text-[#C83E4D]">
            Generali Central • Secure PayU Link
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <GcPublicPayuPaymentClient
          routeId={id}
          routeToken={routeToken}
          responseParam={responseParam}
          queryParams={flatQuery}
        />
      </main>
    </div>
  );
}
