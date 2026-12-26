"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import {
  PplDetailInfoGrid,
  PplDetailSkeleton,
  StarRating,
} from "@/components/ppl/ppl-detail-sections";
import { PplPipelineStepper } from "@/components/ppl/ppl-pipeline-stepper";
import { PplPreviewModal } from "@/components/ppl/ppl-preview-modal";
import {
  readPplRouteRmState,
  usePplDetailQuery,
} from "@/queries/ppl/ppl.queries";
import { formatDate } from "@/lib/formatters/date";
import { getInitials } from "@/lib/formatters/string";
import { sanitizeNonUuidText } from "@/lib/regex";
import { PPL_STAGES, type PplStage } from "@/types/ppl";
import {
  ArrowLeft,
  Calendar,
  ClipboardList,
  Eye,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  UserCheck,
} from "lucide-react";

export function PplDetailClient() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const prospectId = typeof params?.id === "string" ? params.id : "";

  const detailQuery = usePplDetailQuery(prospectId);
  const prospect = detailQuery.data;

  const [selectedStage, setSelectedStage] = useState<PplStage>("Suspect");
  const [previewOpen, setPreviewOpen] = useState(false);

  const routeRm = useMemo(
    () => (prospectId ? readPplRouteRmState(prospectId) : null),
    [prospectId]
  );

  useEffect(() => {
    if (prospect?.current_stage) {
      const matched = PPL_STAGES.find(
        (s) => s.toLowerCase() === String(prospect.current_stage).toLowerCase()
      );
      if (matched) setSelectedStage(matched);
    }
  }, [prospect?.current_stage]);

  if (detailQuery.isLoading) {
    return <PplDetailSkeleton />;
  }

  if (detailQuery.isError || !prospect) {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-xs">
          <CardContent className="p-10 text-center space-y-4">
            <ClipboardList className="mx-auto h-10 w-10 text-[var(--text-muted)]" />
            <h1 className="text-xl font-bold text-[var(--text-primary)]">
              Prospect not found
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              {detailQuery.isError
                ? (detailQuery.error as Error)?.message ||
                  "Unable to fetch this prospect record."
                : "The requested prospect record does not exist or may have been removed."}
            </p>
            <Link href="/ppl">
              <Button className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back to PPL Dashboard
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const assignedRmName =
    sanitizeNonUuidText(
      prospect.assigned_rm && prospect.assigned_rm !== "Unassigned"
        ? prospect.assigned_rm
        : routeRm?.assigned_rm
    ) || "Unassigned";

  const locationText =
    [prospect.address, prospect.city, prospect.state, prospect.pincode]
      .filter(Boolean)
      .join(", ") || "Location not specified";

  const progressPercent = Math.min(
    100,
    Math.round((prospect.current_step / Math.max(1, prospect.total_steps)) * 100)
  );

  const completedStagesCount = prospect.stages.filter((s) => s.completed).length;

  const filteredApproaches = prospect.approach_logs.filter(
    (log) =>
      !log.stage ||
      log.stage.toLowerCase() === selectedStage.toLowerCase() ||
      prospect.approach_logs.length <= 5
  );

  const displayedApproaches =
    filteredApproaches.length > 0 ? filteredApproaches : prospect.approach_logs;

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title={prospect.name}
        description={
          locationText !== "Location not specified" ? locationText : undefined
        }
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "PPL", href: "/ppl" },
          { label: prospect.name },
        ]}
        backButton={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => router.push("/ppl")}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
        }
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <TagBadge tone="teal">
              Step {prospect.current_step}/{prospect.total_steps}
            </TagBadge>
            <TagBadge tone="blue">{prospect.prospect_status}</TagBadge>
            <Button
              type="button"
              variant="teal"
              size="sm"
              onClick={() => setPreviewOpen(true)}
              className="gap-1.5 whitespace-nowrap"
            >
              <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>Preview</span>
            </Button>
          </div>
        }
      />

      <div className="p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5">
        {/* Clean Solid Hero Prospect Summary Card */}
        <Card className="overflow-hidden border border-[var(--border)] border-t-4 border-t-[var(--teal)] bg-[var(--surface)] shadow-2xs">
          <CardContent className="p-4 sm:p-5 2xl:p-6">
            <div className="flex flex-col lg:flex-row lg:items-stretch justify-between gap-4 sm:gap-6">
              {/* Left: Identity + Side-by-Side Key-Value Grid */}
              <div className="flex flex-col justify-between gap-4 min-w-0 flex-1">
                <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                  <div className="flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-2xl border border-[var(--teal)]/25 bg-[var(--section-teal)] text-base sm:text-lg font-bold text-[var(--teal-dark)]">
                    {getInitials(prospect.name || "PP")}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[var(--text-primary)] truncate">
                        {prospect.name}
                      </h2>
                      {prospect.rating ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/35 dark:text-amber-300">
                          <StarRating rating={prospect.rating} />
                        </span>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--teal)]" />
                        <span className="truncate">{locationText}</span>
                      </span>
                      {prospect.email && prospect.email !== "—" && (
                        <a
                          href={`mailto:${prospect.email}`}
                          className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)] hover:text-[var(--primary)] hover:underline min-w-0"
                        >
                          <Mail className="h-3.5 w-3.5 shrink-0 text-[var(--primary)]" />
                          <span className="truncate">{prospect.email}</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {/* Structured 2-Col (Mobile) / 4-Col (Desktop) Side-by-Side Info Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3.5 border-t border-[var(--border-light)]">
                  <div className="rounded-xl border border-[var(--border-light)] bg-[var(--background)] px-3 py-2.5 min-w-0">
                    <p className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      <Sparkles className="h-3 w-3 shrink-0 text-[var(--teal)]" />
                      <span className="truncate">Lead Source</span>
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-[var(--text-primary)] capitalize truncate">
                      {prospect.lead_source || "Direct"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[var(--border-light)] bg-[var(--background)] px-3 py-2.5 min-w-0">
                    <p className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      <UserCheck className="h-3 w-3 shrink-0 text-[var(--teal)]" />
                      <span className="truncate">Assigned RM</span>
                    </p>
                    <p
                      title={assignedRmName}
                      className="mt-0.5 text-xs font-bold text-[var(--text-primary)] truncate"
                    >
                      {assignedRmName}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[var(--border-light)] bg-[var(--background)] px-3 py-2.5 min-w-0">
                    <p className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      <Phone className="h-3 w-3 shrink-0 text-[var(--teal)]" />
                      <span className="truncate">Mobile</span>
                    </p>
                    {prospect.mobile && prospect.mobile !== "—" ? (
                      <a
                        href={`tel:${prospect.mobile}`}
                        className="mt-0.5 block font-mono text-xs font-bold text-[var(--teal-dark)] hover:underline truncate tabular-nums"
                      >
                        {prospect.mobile}
                      </a>
                    ) : (
                      <p className="mt-0.5 text-xs font-bold text-[var(--text-muted)]">
                        —
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-[var(--border-light)] bg-[var(--background)] px-3 py-2.5 min-w-0">
                    <p className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      <Calendar className="h-3 w-3 shrink-0 text-[var(--primary)]" />
                      <span className="truncate">Added On</span>
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-[var(--text-primary)] truncate">
                      {prospect.created_at
                        ? formatDate(prospect.created_at, "medium")
                        : "—"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Right: Pipeline Progress KPI Box */}
              <div className="w-full lg:w-76 rounded-xl border border-[var(--border)] bg-[var(--background)] p-3.5 sm:p-4 flex flex-col justify-between gap-3 shrink-0">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs font-bold">
                    <span className="text-[var(--text-primary)]">
                      Pipeline Progress
                    </span>
                    <span className="inline-flex items-center rounded-full border border-[var(--teal)]/25 bg-[var(--section-teal)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--teal-dark)] tabular-nums">
                      {prospect.current_stage} ({progressPercent}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface)] border border-[var(--border-light)]">
                    <div
                      className="h-full rounded-full bg-[var(--teal-dark)] transition-all duration-300"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg border border-[var(--border-light)] bg-[var(--surface)] px-2 py-2">
                    <p className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                      Stages
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-[var(--text-primary)] tabular-nums">
                      {completedStagesCount}/{prospect.stages.length || prospect.total_steps}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[var(--border-light)] bg-[var(--surface)] px-2 py-2">
                    <p className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                      Meetings
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-[var(--primary)] tabular-nums">
                      {prospect.meetings.length}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[var(--border-light)] bg-[var(--surface)] px-2 py-2">
                    <p className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                      Logs
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-[var(--teal-dark)] tabular-nums">
                      {prospect.approach_logs.length}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Connected Pipeline Stepper */}
        <PplPipelineStepper
          prospect={prospect}
          selectedStage={selectedStage}
          onSelectStage={setSelectedStage}
        />

        {/* Prospect Info, Meetings & Approach Logs */}
        <PplDetailInfoGrid
          prospect={prospect}
          assignedRmName={assignedRmName}
          locationText={locationText}
          displayedApproaches={displayedApproaches}
        />
      </div>

      <PplPreviewModal
        prospect={prospect}
        assignedRmOverride={assignedRmName}
        open={previewOpen}
        onOpenChange={setPreviewOpen}
      />
    </div>
  );
}
