"use client";

import React, { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import { formatDate } from "@/lib/formatters/date";
import { sanitizeNonUuidText } from "@/lib/regex";
import type { PplApproachLogItem, PplProspect } from "@/types/ppl";
import {
  Briefcase,
  Calendar,
  MessageSquare,
  Star,
  User,
  UserCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

type MobileDetailTab = "all" | "details" | "meetings" | "approaches";

export function StarRating({ rating }: { rating?: number }) {
  if (!rating || rating <= 0) return null;
  const clamped = Math.min(5, Math.max(0, Math.round(rating)));
  return (
    <div
      className="inline-flex items-center gap-0.5"
      aria-label={`Rating ${clamped} out of 5`}
    >
      {Array.from({ length: 5 }).map((_, idx) => (
        <Star
          key={idx}
          className={cn(
            "h-3.5 w-3.5",
            idx < clamped
              ? "fill-amber-400 text-amber-400"
              : "text-[var(--border)]"
          )}
        />
      ))}
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5 border-b border-[var(--border-light)] last:border-b-0">
      <span className="text-[var(--text-secondary)] font-medium shrink-0">
        {label}
      </span>
      <span className="text-[var(--text-primary)] font-semibold text-right break-words">
        {value}
      </span>
    </div>
  );
}

export function PplDetailInfoGrid({
  prospect,
  assignedRmName,
  locationText,
  displayedApproaches,
}: {
  prospect: PplProspect;
  assignedRmName: string;
  locationText: string;
  displayedApproaches: PplApproachLogItem[];
}) {
  const [mobileTab, setMobileTab] = useState<MobileDetailTab>("all");

  const tabs: { key: MobileDetailTab; label: string }[] = [
    { key: "all", label: "All" },
    { key: "details", label: "Details" },
    { key: "meetings", label: `Meetings (${prospect.meetings.length})` },
    { key: "approaches", label: `Logs (${displayedApproaches.length})` },
  ];

  const showDetails = mobileTab === "all" || mobileTab === "details";
  const showMeetings = mobileTab === "all" || mobileTab === "meetings";
  const showApproaches = mobileTab === "all" || mobileTab === "approaches";

  return (
    <div className="space-y-3.5 lg:space-y-0">
      {/* Single-Row Mobile Section Switcher */}
      <div className="grid grid-cols-4 sm:inline-flex w-full sm:w-auto lg:hidden items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 shadow-2xs">
        {tabs.map((tab) => {
          const active = mobileTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setMobileTab(tab.key)}
              className={cn(
                "flex items-center justify-center whitespace-nowrap min-h-[34px] rounded-lg px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer",
                active
                  ? "bg-[var(--teal-dark)] text-white shadow-2xs"
                  : "text-[var(--text-secondary)] hover:bg-[var(--section-teal)] hover:text-[var(--teal-dark)]"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 2xl:gap-6">
        <Card
          className={cn(
            "border border-[var(--border)] bg-[var(--surface)] shadow-2xs",
            !showDetails && "hidden lg:flex lg:flex-col"
          )}
        >
          <CardHeader className="border-b border-[var(--border-light)] px-4 py-3 sm:px-5 sm:py-3.5">
            <CardTitle className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--section-teal)] text-[var(--teal-dark)]">
                <User className="h-4 w-4" />
              </span>
              Prospect Details
            </CardTitle>
            <CardDescription className="text-[11px]">
              Contact, demographic, and product interest information.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 sm:p-5 space-y-2 text-xs">
            <DetailRow label="Full Name" value={prospect.name} />
            <DetailRow label="Mobile" value={prospect.mobile} />
            <DetailRow label="Email" value={prospect.email} />
            <DetailRow label="Lead Source" value={prospect.lead_source} />
            <DetailRow label="Assigned RM" value={assignedRmName} />
            <DetailRow
              label="Product Interest"
              value={prospect.product_interest || "—"}
            />
            <DetailRow label="Occupation" value={prospect.occupation || "—"} />
            <DetailRow
              label="Gender / Age"
              value={
                [prospect.gender, prospect.age ? `${prospect.age} yrs` : ""]
                  .filter(Boolean)
                  .join(" • ") || "—"
              }
            />
            <DetailRow label="Location" value={locationText} />
            <DetailRow
              label="Created Date"
              value={formatDate(prospect.created_at, "medium")}
            />
            {prospect.remarks && (
              <div className="pt-2 border-t border-[var(--border-light)]">
                <p className="font-semibold text-[var(--text-secondary)] uppercase text-[10px] tracking-wider">
                  Remarks
                </p>
                <p className="mt-1 text-xs text-[var(--text-primary)] leading-relaxed">
                  {prospect.remarks}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card
          className={cn(
            "border border-[var(--border)] bg-[var(--surface)] shadow-2xs",
            !showMeetings && "hidden lg:flex lg:flex-col"
          )}
        >
          <CardHeader className="border-b border-[var(--border-light)] px-4 py-3 sm:px-5 sm:py-3.5">
            <CardTitle className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--section-blue)] text-[var(--primary)]">
                <Calendar className="h-4 w-4" />
              </span>
              Meetings ({prospect.meetings.length})
            </CardTitle>
            <CardDescription className="text-[11px]">
              Scheduled and completed prospect meetings.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 sm:p-5">
            {prospect.meetings.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--background)] p-6 text-center text-xs text-[var(--text-secondary)]">
                No meetings recorded for this prospect yet.
              </div>
            ) : (
              <div className="space-y-3">
                {prospect.meetings.map((meeting) => (
                  <div
                    key={meeting.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--text-primary)]">
                          {meeting.title}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                          {formatDate(meeting.meeting_date, "short")}
                          {meeting.meeting_time
                            ? ` • ${meeting.meeting_time}`
                            : ""}
                        </p>
                      </div>
                      <TagBadge tone="teal">{meeting.status}</TagBadge>
                    </div>
                    {(meeting.meeting_type || meeting.location) && (
                      <p className="text-[11px] text-[var(--text-secondary)] flex items-center gap-1.5">
                        <Briefcase className="h-3 w-3 shrink-0" />
                        {[meeting.meeting_type, meeting.location]
                          .filter(Boolean)
                          .join(" • ")}
                      </p>
                    )}
                    {meeting.notes && (
                      <p className="text-xs text-[var(--text-body)] leading-relaxed">
                        {meeting.notes}
                      </p>
                    )}
                    {meeting.rating ? (
                      <StarRating rating={meeting.rating} />
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card
          className={cn(
            "border border-[var(--border)] bg-[var(--surface)] shadow-2xs",
            !showApproaches && "hidden lg:flex lg:flex-col"
          )}
        >
          <CardHeader className="border-b border-[var(--border-light)] px-4 py-3 sm:px-5 sm:py-3.5">
            <CardTitle className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--section-teal)] text-[var(--teal-dark)]">
                <MessageSquare className="h-4 w-4" />
              </span>
              Approach Logs ({displayedApproaches.length})
            </CardTitle>
            <CardDescription className="text-[11px]">
              Follow-ups, calls, and stage interaction history.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 sm:p-5">
            {displayedApproaches.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--background)] p-6 text-center text-xs text-[var(--text-secondary)]">
                No approach logs recorded yet.
              </div>
            ) : (
              <div className="space-y-3">
                {displayedApproaches.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--text-primary)]">
                          {log.channel || "Follow-up"}{" "}
                          {log.stage ? `(${log.stage})` : ""}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                          {formatDate(log.date, "medium")}
                        </p>
                      </div>
                      {log.outcome && (
                        <TagBadge tone="blue">{log.outcome}</TagBadge>
                      )}
                    </div>
                    {log.remarks && (
                      <p className="text-xs text-[var(--text-body)] leading-relaxed">
                        {log.remarks}
                      </p>
                    )}
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-[var(--text-secondary)] inline-flex items-center gap-1">
                        <UserCheck className="h-3 w-3" />
                        {sanitizeNonUuidText(log.created_by, assignedRmName)}
                      </span>
                      <StarRating rating={log.rating} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function PplDetailSkeleton() {
  return (
    <div className="flex flex-col min-h-full">
      <div className="border-b border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 sm:px-6 sm:py-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <Skeleton className="h-8 w-16 sm:h-9 sm:w-20 rounded-lg shrink-0" />
          <div className="space-y-1.5 min-w-0">
            <Skeleton className="h-5 w-36 sm:w-48" />
            <Skeleton className="h-3 w-24 sm:w-32" />
          </div>
        </div>
        <div className="flex gap-1.5 sm:gap-2 shrink-0">
          <Skeleton className="h-7 w-16 sm:w-20 rounded-full" />
          <Skeleton className="h-8 w-20 sm:w-24 rounded-lg" />
        </div>
      </div>
      <div className="p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-6">
        <Skeleton className="h-36 w-full rounded-2xl" />
        <Skeleton className="h-44 w-full rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          <Skeleton className="h-64 sm:h-72 w-full rounded-xl" />
          <Skeleton className="h-64 sm:h-72 w-full rounded-xl" />
          <Skeleton className="h-64 sm:h-72 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}
