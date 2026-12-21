import React from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_KEYS } from "@/lib/auth/cookies";
import { SystemRoleType, ROLE_DEFAULT_ROUTES } from "@/lib/constants/roles";
import { GcPayuCallbackBridge } from "@/components/policy/gc/gc-payu-callback-bridge";

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function getFirstParam(val: string | string[] | undefined): string | undefined {
  return Array.isArray(val) ? val[0] : val;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const resolvedQuery = await searchParams;
  const flatQuery: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(resolvedQuery ?? {})) {
    flatQuery[k] = getFirstParam(v);
  }

  const hasPayuCallbackParams = Boolean(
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

  if (hasPayuCallbackParams) {
    return (
      <GcPayuCallbackBridge
        policyUuid={flatQuery.policy_uuid || flatQuery.proposal_id || flatQuery.id}
        queryParams={flatQuery}
        isRootCallback
      />
    );
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_KEYS.ACCESS_TOKEN)?.value;
  const role = cookieStore.get(COOKIE_KEYS.ROLE)?.value as
    | SystemRoleType
    | undefined;

  if (token && role) {
    const destination = ROLE_DEFAULT_ROUTES[role] || "/dashboard";
    redirect(destination);
  }

  redirect("/login");
}
