"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import {
  PplDetailInfoGrid,
  PplDetailSkeleton,
  StarRating,
} from "@/components/ppl/ppl-detail-sections";
import { PplPreviewModal } from "@/components/ppl/ppl-preview-modal";
import {
  readPplRouteRmState,
  usePplDetailQuery,
} from "@/queries/ppl/ppl.queries";
import { PPL_STAGES, type PplStage } from "@/types/ppl";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Eye,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import { cn } from "@/lib/utils";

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
    prospect.assigned_rm && prospect.assigned_rm !== "Unassigned"
      ? prospect.assigned_rm
      : routeRm?.assigned_rm || "Unassigned";

  const locationText =
    [prospect.address, prospect.city, prospect.state, prospect.pincode]
      .filter(Boolean)
      .join(", ") || "Location not specified";

  const progressPercent = Math.min(
    100,
    Math.round((prospect.current_step / Math.max(1, prospect.total_steps)) * 100)
  );

  const selectedStageDetail =
    prospect.stages.find((s) => s.stage === selectedStage) ||
    prospect.stages[0];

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
      <div className="sticky top-0 z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-6 py-4 shadow-2xs">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => router.push("/ppl")}
            className="gap-1.5 shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[var(--text-primary)] truncate">
              {prospect.name}
            </h1>
            <p className="text-xs text-[var(--text-secondary)] truncate">
              Prospect ID: {prospect.id}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <TagBadge tone="teal">
            Step {prospect.current_step}/{prospect.total_steps}
          </TagBadge>
          <TagBadge tone="blue">{prospect.prospect_status}</TagBadge>
          <Button
            type="button"
            variant="teal"
            size="sm"
            onClick={() => setPreviewOpen(true)}
            className="gap-1.5"
          >
            <Eye className="h-4 w-4" />
            Preview
          </Button>
        </div>
      </div>

      <div className="p-6 space-y-6">
        <section className="rounded-2xl bg-[var(--teal)] p-6 text-white shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-[var(--teal-dark)] px-2.5 py-1 text-xs font-semibold">
                  Lead Source: {prospect.lead_source}
                </span>
                <span className="rounded-md bg-white/15 px-2.5 py-1 text-xs font-semibold">
                  Assigned RM: {assignedRmName}
                </span>
                {prospect.rating ? (
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1 text-xs font-semibold">
                    <span>Rating:</span>
                    <StarRating rating={prospect.rating} />
                  </span>
                ) : null}
              </div>

              <h2 className="text-2xl font-bold tracking-tight">
                {prospect.name}
              </h2>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-white/90">
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" />
                  {prospect.mobile}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" />
                  {prospect.email}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" />
                  {locationText}
                </span>
              </div>
            </div>

            <div className="w-full lg:w-80 rounded-xl bg-[var(--teal-dark)] p-4 space-y-2.5 shrink-0">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Pipeline Progress</span>
                <span>
                  {prospect.current_stage} ({progressPercent}%)
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-white transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <p className="text-[11px] text-white/80">
                Step {prospect.current_step} of {prospect.total_steps} stages
                completed/active
              </p>
            </div>
          </div>
        </section>

        <Card className="border border-[var(--border)] bg-[var(--surface)]">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold text-[var(--text-primary)]">
              Pipeline Stages (Suspect → Sell)
            </CardTitle>
            <CardDescription>
              Select a stage below to inspect stage status, rating, and approach
              notes.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {prospect.stages.map((stageItem, idx) => {
                const isSelected = selectedStage === stageItem.stage;
                return (
                  <button
                    key={stageItem.stage}
                    type="button"
                    onClick={() => setSelectedStage(stageItem.stage)}
                    className={cn(
                      "flex flex-col items-start justify-between rounded-xl border p-3.5 text-left transition-all cursor-pointer",
                      isSelected
                        ? "border-[var(--teal)] bg-[var(--teal)] text-white shadow-xs"
                        : stageItem.isCurrent
                          ? "border-[var(--teal)] bg-[var(--teal-light)] text-[var(--teal-dark)]"
                          : stageItem.completed
                            ? "border-[var(--border)] bg-[var(--section-teal)] text-[var(--text-primary)]"
                            : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)]"
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">
                        Step {idx + 1}
                      </span>
                      {(stageItem.completed || stageItem.isCurrent) && (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      )}
                    </div>
                    <span className="mt-1.5 text-sm font-bold">
                      {stageItem.stage}
                    </span>
                    <div className="mt-2 min-h-[16px]">
                      {stageItem.rating ? (
                        <StarRating rating={stageItem.rating} />
                      ) : (
                        <span className="text-[11px] opacity-75">
                          {stageItem.isCurrent
                            ? "Current Stage"
                            : stageItem.completed
                              ? "Completed"
                              : "Pending"}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedStageDetail && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--section-blue)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[var(--text-primary)]">
                    Selected Stage: {selectedStageDetail.stage}
                  </p>
                  <p className="text-xs text-[var(--text-body)] mt-0.5">
                    {selectedStageDetail.remarks ||
                      (selectedStageDetail.isCurrent
                        ? "Prospect is currently active in this stage."
                        : selectedStageDetail.completed
                          ? "Stage completed in pipeline."
                          : "Prospect has not reached this stage yet.")}
                  </p>
                </div>
                {selectedStageDetail.rating && (
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      Stage Rating:
                    </span>
                    <StarRating rating={selectedStageDetail.rating} />
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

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
