"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { FormFieldError } from "@/components/ui/form-primitives";
import {
  BAJAJ_MEDICAL_DECLARATION_QUESTIONS,
  BAJAJ_Q1_DISEASE_CODES,
  buildMemberPedPayload,
  createAllNoMedicalDeclaration,
  createEmptyPedPayload,
  normalizeQ1Codes,
} from "@/components/policy/bajaj/bajaj-ped.utils";
import type {
  BajajMedicalDeclarationState,
  BajajMedicalQuestionId,
  BajajStep4MemberValues,
} from "@/types/bajaj-proposal";
import { AlertCircle, CheckCircle2, Stethoscope } from "lucide-react";
import { cn } from "@/lib/utils";

interface BajajStep4MedicalDeclarationProps {
  member: BajajStep4MemberValues;
  memberIndex: number;
  error?: string;
  onPatchMember: (patch: Partial<BajajStep4MemberValues>) => void;
}

export function BajajStep4MedicalDeclaration({
  member,
  memberIndex,
  error,
  onPatchMember,
}: BajajStep4MedicalDeclarationProps) {
  if (member.is_proposer_only) return null;

  const isMasterYes = member.has_pre_existing_disease === "Y";
  const mq = member.medical_questions || {};

  const anyQuestionYes = BAJAJ_MEDICAL_DECLARATION_QUESTIONS.some((q) => {
    const entry =
      mq[q.id] ??
      (q.id === "q6_covid_vaccination" ? mq.q6_covid_positive : undefined);
    return entry?.answer === "Y";
  });

  const handleToggleMaster = (val: "Y" | "N") => {
    if (val === "N") {
      onPatchMember({
        has_pre_existing_disease: "N",
        pre_existing_disease_details: "",
        medical_questions: {},
        ped: createEmptyPedPayload(),
      });
      return;
    }

    const nextPed = buildMemberPedPayload({
      is_proposer_only: false,
      has_pre_existing_disease: "Y",
      medical_questions: mq,
    });
    onPatchMember({
      has_pre_existing_disease: "Y",
      medical_questions: mq,
      ped: nextPed,
    });
  };

  const updateQuestion = (
    qId: BajajMedicalQuestionId,
    updater: (prev: {
      answer: "Y" | "N";
      details: string;
      selected_codes?: string[];
    }) => {
      answer: "Y" | "N";
      details: string;
      selected_codes?: string[];
    }
  ) => {
    const prevEntry =
      mq[qId] ??
      (qId === "q6_covid_vaccination" ? mq.q6_covid_positive : undefined) ?? {
        answer: "N",
        details: "",
        ...(qId === "q1_ailments" ? { selected_codes: [] } : {}),
      };

    const nextEntry = updater(prevEntry);
    const nextMq: BajajMedicalDeclarationState = {
      ...mq,
      [qId]: nextEntry,
    };
    const nextPed = buildMemberPedPayload({
      is_proposer_only: false,
      has_pre_existing_disease: "Y",
      medical_questions: nextMq,
    });
    onPatchMember({
      has_pre_existing_disease: "Y",
      medical_questions: nextMq,
      ped: nextPed,
    });
  };

  const handleMarkAllNo = () => {
    const allNo = createAllNoMedicalDeclaration();
    onPatchMember({
      has_pre_existing_disease: "Y",
      medical_questions: allNo,
      ped: createEmptyPedPayload(),
    });
  };

  return (
    <div className="space-y-3.5 pt-3 border-t border-[var(--border-light)]">
      {/* Master PED Yes/No Card */}
      <div className="rounded-xl border border-[#BFDBFE] bg-gradient-to-r from-[#EAF3FA]/60 to-white p-3.5 sm:p-4 dark:border-sky-900/60 dark:from-sky-950/25 dark:to-[var(--surface)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#0277BD] text-white">
                <Stethoscope className="h-3.5 w-3.5" />
              </span>
              <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                Do you have any pre-existing disease or medical declaration?
              </h4>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] pl-8">
              Select Yes to open the 7-question Non-STP medical declaration questionnaire.
            </p>
          </div>

          <div className="flex items-center gap-2 pl-8 sm:pl-0 shrink-0">
            {(
              [
                { label: "No", value: "N" },
                { label: "Yes", value: "Y" },
              ] as const
            ).map((opt) => {
              const selected = (member.has_pre_existing_disease || "N") === opt.value;
              return (
                <label
                  key={opt.value}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-bold cursor-pointer transition-colors select-none",
                    selected
                      ? opt.value === "Y"
                        ? "border-amber-600 bg-amber-600 text-white shadow-2xs"
                        : "border-[#0277BD] bg-[#0277BD] text-white shadow-2xs"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:border-[#0277BD]/50"
                  )}
                >
                  <input
                    type="radio"
                    name={`bajaj-ped-master-${memberIndex}`}
                    value={opt.value}
                    checked={selected}
                    onChange={() => handleToggleMaster(opt.value)}
                    className="sr-only"
                  />
                  <span>{opt.label}</span>
                </label>
              );
            })}
          </div>
        </div>
      </div>

      {/* 7-Question Non-STP Medical Declaration Table */}
      {isMasterYes && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/35 p-3.5 sm:p-4 space-y-3.5 dark:border-amber-900/50 dark:bg-amber-950/15">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                <AlertCircle className="h-4 w-4" />
                7-Question Non-STP Medical Declaration
              </span>
              {anyQuestionYes && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[10.5px] font-bold text-amber-900 dark:border-amber-700 dark:bg-amber-900/50 dark:text-amber-200">
                  <CheckCircle2 className="h-3 w-3" />
                  Non-STP Declaration Active (Review Required)
                </span>
              )}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleMarkAllNo}
              className="h-7 text-[11px] font-semibold border-[var(--border)] bg-[var(--surface)]"
            >
              Mark All No
            </Button>
          </div>

          <FormFieldError message={error} />

          <div className="space-y-3">
            {BAJAJ_MEDICAL_DECLARATION_QUESTIONS.map((q) => {
              const entry =
                mq[q.id] ??
                (q.id === "q6_covid_vaccination"
                  ? mq.q6_covid_positive
                  : undefined);
              const answer: "Y" | "N" = entry?.answer === "Y" ? "Y" : "N";
              const isYes = answer === "Y";
              const detailsVal =
                typeof entry?.details === "string"
                  ? entry.details === "0" || entry.details === "1"
                    ? ""
                    : entry.details
                  : "";
              const selectedCodes =
                q.id === "q1_ailments"
                  ? normalizeQ1Codes(entry?.selected_codes)
                  : [];

              return (
                <div
                  key={q.id}
                  className={cn(
                    "rounded-xl border p-3.5 space-y-3 transition-colors",
                    isYes
                      ? "border-amber-300 bg-[var(--surface)] shadow-2xs dark:border-amber-800/70"
                      : "border-[var(--border)] bg-[var(--surface)]"
                  )}
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-5 min-w-[24px] items-center justify-center rounded-md bg-[#EAF3FA] px-1.5 text-[11px] font-extrabold text-[#0277BD] dark:bg-sky-950/50 dark:text-sky-300">
                          Q{q.number}
                        </span>
                        <span className="text-[11px] font-bold uppercase tracking-wide text-[#0277BD] dark:text-sky-300">
                          {q.shortLabel}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-[var(--text-primary)]">
                        {q.question}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {(
                        [
                          { label: "Yes", value: "Y" },
                          { label: "No", value: "N" },
                        ] as const
                      ).map((opt) => {
                        const checked = answer === opt.value;
                        return (
                          <label
                            key={opt.value}
                            className={cn(
                              "inline-flex h-8 items-center justify-center rounded-lg border px-3 text-xs font-bold cursor-pointer transition-colors select-none",
                              checked
                                ? opt.value === "Y"
                                  ? "border-amber-600 bg-amber-600 text-white"
                                  : "border-[#0277BD] bg-[#0277BD] text-white"
                                : "border-[var(--border)] bg-[var(--background)] text-[var(--text-secondary)] hover:border-[#0277BD]/50"
                            )}
                          >
                            <input
                              type="radio"
                              name={`bajaj-med-${memberIndex}-${q.id}`}
                              value={opt.value}
                              checked={checked}
                              onChange={() => {
                                updateQuestion(q.id, (prev) => ({
                                  answer: opt.value,
                                  details: opt.value === "N" ? "" : prev.details || "",
                                  ...(q.id === "q1_ailments"
                                    ? {
                                        selected_codes:
                                          opt.value === "N"
                                            ? []
                                            : prev.selected_codes || [],
                                      }
                                    : {}),
                                }));
                              }}
                              className="sr-only"
                            />
                            <span>{opt.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Special Q1 Disease Code Checkboxes */}
                  {q.id === "q1_ailments" && isYes && (
                    <div className="rounded-lg border border-[#BFDBFE]/80 bg-[#EAF3FA]/45 p-2.5 space-y-2 dark:border-sky-900/50 dark:bg-sky-950/20">
                      <p className="text-[11px] font-bold text-[#0277BD] dark:text-sky-300">
                        Select Applicable Condition(s)
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                        {BAJAJ_Q1_DISEASE_CODES.map((item) => {
                          const isChecked = selectedCodes.includes(item.code);
                          return (
                            <label
                              key={item.code}
                              className={cn(
                                "flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer transition-colors",
                                isChecked
                                  ? "border-[#0277BD] bg-[#EAF3FA] text-[#0277BD] dark:border-sky-700 dark:bg-sky-950/50 dark:text-sky-200"
                                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)]"
                              )}
                            >
                              <Checkbox
                                checked={isChecked}
                                onCheckedChange={(c) => {
                                  updateQuestion("q1_ailments", (prev) => {
                                    const cur = normalizeQ1Codes(prev.selected_codes);
                                    const nextCodes = c
                                      ? normalizeQ1Codes([...cur, item.code])
                                      : cur.filter((x) => x !== item.code);
                                    return {
                                      answer: "Y",
                                      details: prev.details || "",
                                      selected_codes: nextCodes,
                                    };
                                  });
                                }}
                              />
                              <span className="truncate">{item.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Remarks Input */}
                  <div className="space-y-1">
                    <label
                      htmlFor={`bajaj-med-remarks-${memberIndex}-${q.id}`}
                      className="block text-[11px] font-semibold text-[var(--text-secondary)]"
                    >
                      Enter the details here.
                    </label>
                    <Input
                      id={`bajaj-med-remarks-${memberIndex}-${q.id}`}
                      disabled={!isYes}
                      value={isYes ? detailsVal : ""}
                      onChange={(e) => {
                        const rawText = e.target.value;
                        updateQuestion(q.id, (prev) => ({
                          ...prev,
                          answer: "Y",
                          details: rawText,
                        }));
                      }}
                      placeholder='Enter remarks (separate multiple with ,)'
                      className="h-9 text-xs"
                    />
                    <p className="text-[10px] text-[var(--text-muted)]">
                      Separate multiple remarks with comma (&ldquo;,&rdquo;).
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
