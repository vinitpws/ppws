"use client";

import React from "react";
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
    <div className="flex items-start justify-between gap-3 py-1 border-b border-[var(--border-light)] last:border-b-0">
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
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <Card className="border border-[var(--border)] bg-[var(--surface)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
            <User className="h-4.5 w-4.5 text-[var(--teal)]" />
            Prospect Details
          </CardTitle>
          <CardDescription>
            Contact, demographic, and product interest information.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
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

      <Card className="border border-[var(--border)] bg-[var(--surface)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
            <Calendar className="h-4.5 w-4.5 text-[var(--primary)]" />
            Meetings ({prospect.meetings.length})
          </CardTitle>
          <CardDescription>
            Scheduled and completed prospect meetings.
          </CardDescription>
        </CardHeader>
        <CardContent>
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
                    <div>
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

      <Card className="border border-[var(--border)] bg-[var(--surface)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
            <MessageSquare className="h-4.5 w-4.5 text-[var(--teal)]" />
            Approach Logs ({displayedApproaches.length})
          </CardTitle>
          <CardDescription>
            Follow-ups, calls, and stage interaction history.
          </CardDescription>
        </CardHeader>
        <CardContent>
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
                    <div>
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
                      {log.created_by || assignedRmName}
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
  );
}

export function PplDetailSkeleton() {
  return (
    <div className="flex flex-col min-h-full">
      <div className="border-b border-[var(--border)] bg-[var(--surface)] px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="h-9 w-20 rounded-lg" />
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-3 w-32" />
          </div>
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-7 w-20 rounded-full" />
          <Skeleton className="h-7 w-24 rounded-full" />
          <Skeleton className="h-9 w-24 rounded-lg" />
        </div>
      </div>
      <div className="p-6 space-y-6">
        <Skeleton className="h-36 w-full rounded-2xl" />
        <Skeleton className="h-44 w-full rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-72 w-full rounded-xl" />
          <Skeleton className="h-72 w-full rounded-xl" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}
