import React from "react";
import { redirect } from "next/navigation";
import { GcPayuCallbackBridge } from "@/components/policy/gc/gc-payu-callback-bridge";

interface PolicyCreateCallbackPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function getFirst(val: string | string[] | undefined): string | undefined {
  return Array.isArray(val) ? val[0] : val;
}

export default async function GeneraliPolicyCreateCallbackPage({
  params,
  searchParams,
}: PolicyCreateCallbackPageProps) {
  const [{ id }, resolvedQuery] = await Promise.all([params, searchParams]);

  const flatQuery: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(resolvedQuery ?? {})) {
    flatQuery[k] = getFirst(v);
  }

  const hasGatewayParams = Boolean(
    flatQuery.Response ||
      flatQuery.response ||
      flatQuery.status ||
      flatQuery.TID ||
      flatQuery.tid ||
      flatQuery.WS_P_ID ||
      flatQuery.PGID ||
      flatQuery.Reason ||
      flatQuery.Error ||
      flatQuery.ErrorMessage
  );

  if (!hasGatewayParams) {
    redirect(`/admin/generali-central-proposal/${encodeURIComponent(id)}`);
  }

  return <GcPayuCallbackBridge policyUuid={id} queryParams={flatQuery} />;
}
