"use client";

import React from "react";
import { Provider as JotaiRootProvider } from "jotai";

export function JotaiProvider({ children }: { children: React.ReactNode }) {
  return <JotaiRootProvider>{children}</JotaiRootProvider>;
}
