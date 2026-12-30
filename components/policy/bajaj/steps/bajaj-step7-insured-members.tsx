"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import { ActiveRiderBadgesRow } from "@/components/policy/bajaj/steps/bajaj-active-rider-badges";
import { BajajMemberNonStpSummaryBox } from "@/components/policy/bajaj/steps/bajaj-nonstp-summary-box";
import { extractActiveRiders } from "@/components/policy/bajaj/bajaj-rider.utils";
import {
  checkIsSelfCovered,
  computeBajajAge,
  findRawBajajMember,
  formatBajajDatePartsDmy,
  getBajajMemberFullName,
  isProposerMember,
} from "@/components/policy/bajaj/bajaj-proposal.utils";
import type {
  BajajProposalRecord,
  BajajStep4MemberValues,
} from "@/types/bajaj-proposal";
import {
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  ShieldOff,
  UserCheck,
  Users,
  UserX,
} from "lucide-react";

interface BajajStep7InsuredMembersProps {
  proposal: BajajProposalRecord;
  isOpen: boolean;
  onToggle: () => void;
}

export function BajajStep7InsuredMembers({
  proposal,
  isOpen,
  onToggle,
}: BajajStep7InsuredMembersProps) {
  const raw = proposal.raw || {};
  const isSelfCovered = checkIsSelfCovered(raw, proposal);

  const memberEntries = proposal.members.map((m, idx) => {
    const rawMember = findRawBajajMember(
      proposal.raw?.members ?? raw.members,
      m,
      idx
    );
    const mergedCheck = { ...rawMember, ...m };
    const proposerOnly = isProposerMember(mergedCheck, idx, isSelfCovered);
    return { member: m, rawMember, idx, isProposerOnly: proposerOnly };
  });

  const proposerEntry = !isSelfCovered
    ? memberEntries.find((entry) => entry.isProposerOnly) || null
    : null;

  const insuredEntries = isSelfCovered
    ? memberEntries
    : memberEntries.filter((entry) => !entry.isProposerOnly);

  const renderMemberRow = (
    m: BajajStep4MemberValues,
    rawMember: Record<string, any>,
    options: { proposerOnly: boolean; insuredNumber?: number }
  ) => {
    const { proposerOnly, insuredNumber } = options;
    const riderBadges = proposerOnly
      ? []
      : extractActiveRiders(
          m,
          rawMember,
          [],
          proposal.step3.sub_product_name
        );

    return (
      <div
        key={m.id}
        className={
          proposerOnly
            ? "rounded-xl border-2 border-dashed border-amber-300/90 bg-amber-50/40 p-3.5 space-y-2.5 dark:border-amber-700/70 dark:bg-amber-950/15"
            : "rounded-xl border border-blue-200/90 bg-[var(--surface)] p-3.5 space-y-2.5 dark:border-blue-800/70"
        }
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0">
            {/* Avatar + Corner Status Badge */}
            <div className="relative shrink-0">
              {proposerOnly ? (
                <>
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-300/80 bg-amber-100 text-xs font-extrabold text-amber-800 dark:border-amber-700/70 dark:bg-amber-950/50 dark:text-amber-300">
                    P
                  </span>
                  <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full border border-white bg-amber-600 text-white shadow-2xs dark:border-slate-900">
                    <UserX className="h-2.5 w-2.5" />
                  </span>
                </>
              ) : (
                <>
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#0277BD]/25 bg-[#EAF3FA] text-xs font-extrabold text-[#0277BD] dark:bg-sky-950/40 dark:text-sky-300">
                    {insuredNumber}
                  </span>
                  <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full border border-white bg-emerald-600 text-white shadow-2xs dark:border-slate-900">
                    <ShieldCheck className="h-2.5 w-2.5" />
                  </span>
                </>
              )}
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-bold text-[var(--text-primary)] uppercase">
                  {getBajajMemberFullName(m) || "—"}
                </span>

                {proposerOnly ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/80 bg-amber-100/90 px-2 py-0.5 text-[10.5px] font-bold text-amber-800 dark:border-amber-700/70 dark:bg-amber-950/50 dark:text-amber-300">
                    <UserX className="h-3 w-3 shrink-0" />
                    Proposer not included in insured person
                  </span>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10.5px] font-bold text-[#16845B] dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-emerald-300">
                      <ShieldCheck className="h-3 w-3 shrink-0" />
                      Insured Person {insuredNumber}
                    </span>
                    {m.is_head && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#0277BD]/25 bg-[#EAF3FA] px-2 py-0.5 text-[10.5px] font-bold text-[#01579B] dark:border-sky-800/60 dark:bg-sky-950/35 dark:text-sky-300">
                        <UserCheck className="h-3 w-3 shrink-0" />
                        Primary Insured
                      </span>
                    )}
                    {!m.is_head && m.relation && (
                      <TagBadge tone="neutral">{m.relation}</TagBadge>
                    )}
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                <span>
                  DOB: {formatBajajDatePartsDmy(m.dob)} ({computeBajajAge(m.dob)}y)
                </span>
                {!proposerOnly && (
                  <span>
                    • Nominee: {m.nominee_name || "—"} (
                    {m.nominee_relation || "—"})
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {proposerOnly ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/80 bg-amber-100/80 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:border-amber-700/70 dark:bg-amber-950/50 dark:text-amber-300">
                <ShieldOff className="h-3 w-3 shrink-0" />
                Coverage: None (Proposer Only)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0277BD]/25 bg-[#EAF3FA] px-2.5 py-0.5 text-[11px] font-bold text-[#01579B] dark:border-sky-800/60 dark:bg-sky-950/35 dark:text-sky-300 tabular-nums">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                Sum Insured: ₹
                {Number(m.sum_insured || 0).toLocaleString("en-IN")}
              </span>
            )}
          </div>
        </div>

        {!proposerOnly && (
          <>
            <ActiveRiderBadgesRow
              badges={riderBadges}
              title="Riders & Covers:"
              compact
            />
            <BajajMemberNonStpSummaryBox member={m} rawMember={rawMember} />
          </>
        )}
      </div>
    );
  };

  return (
    <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
      <CardHeader
        onClick={onToggle}
        className="border-b border-[var(--border)] px-4 py-3 flex flex-row items-center justify-between gap-2 cursor-pointer"
      >
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle className="flex items-center gap-2 text-sm font-bold">
            <Users className="h-4 w-4 text-[#0277BD]" />
            Insured Members ({insuredEntries.length || (isSelfCovered ? 1 : 0)})
          </CardTitle>
          {!isSelfCovered && (
            <TagBadge tone="warning">
              Proposer not included in insured coverage
            </TagBadge>
          )}
        </div>
        {isOpen ? (
          <ChevronUp className="h-4 w-4 shrink-0" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0" />
        )}
      </CardHeader>
      {isOpen && (
        <CardContent className="p-4 space-y-3 text-xs">
          {!isSelfCovered &&
            proposerEntry &&
            renderMemberRow(proposerEntry.member, proposerEntry.rawMember, {
              proposerOnly: true,
            })}
          {insuredEntries.map((entry, i) =>
            renderMemberRow(entry.member, entry.rawMember, {
              proposerOnly: false,
              insuredNumber: i + 1,
            })
          )}
        </CardContent>
      )}
    </Card>
  );
}
