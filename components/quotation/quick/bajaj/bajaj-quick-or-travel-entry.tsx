"use client";

import React from "react";
import { useSearchParams } from "next/navigation";
import { BajajQuickQuotationFormClient } from "@/components/quotation/quick/bajaj/bajaj-quick-form-client";
import { BajajTravelQuotation } from "@/components/quotation/travel/bajaj/BajajTravelQuotation";

/**
 * Switches between Bajaj Health Quick Quotation and Bajaj Travel Quotation
 * when accessed via `?category=TRAVEL`.
 */
export function BajajQuickOrTravelEntry({
  isPublicMode = false,
}: {
  isPublicMode?: boolean;
}) {
  const searchParams = useSearchParams();
  const category = (searchParams.get("category") || "").trim().toUpperCase();

  if (category === "TRAVEL") {
    return <BajajTravelQuotation isPublicMode={isPublicMode} />;
  }

  return <BajajQuickQuotationFormClient isPublicMode={isPublicMode} />;
}
