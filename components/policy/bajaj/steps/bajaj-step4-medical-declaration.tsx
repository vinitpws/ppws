"use client";

import React from "react";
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
import { CheckCircle2, Stethoscope } from "lucide-react";
import { cn } from "@/lib/utils";

interface BajajStep4MedicalDeclarationProps {
  member: BajajStep4MemberValues;
  memberIndex: number;
  planLabel?: string;
  error?: string;
  onPatchMember: (patch: Partial<BajajStep4MemberValues>) => void;
}

export function BajajStep4MedicalDeclaration({
  member,
  memberIndex,
  planLabel,
  error,
  onPatchMember,
}: BajajStep4MedicalDeclarationProps) {
  if (!member || member.is_proposer_only) return null;

  const isMasterYes = member.has_pre_existing_disease === "Y";
  const rawMq = member.medical_questions;
  const mq: BajajMedicalDeclarationState =
    rawMq && typeof rawMq === "object" && !Array.isArray(rawMq) ? rawMq : {};

  const getQuestionEntry = (qId: BajajMedicalQuestionId) => {
    const raw =
      mq[qId] ??
      (qId === "q6_covid_vaccination" ? mq.q6_covid_positive : undefined);
    return raw && typeof raw === "object" && !Array.isArray(raw)
      ? raw
      : undefined;
  };

  const anyQuestionYes = BAJAJ_MEDICAL_DECLARATION_QUESTIONS.some((q) => {
    const entry = getQuestionEntry(q.id);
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
    const prevEntry = getQuestionEntry(qId) ?? {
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

  const headerPillText = planLabel?.trim() || "Non-STP Declaration";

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

          <div
            role="radiogroup"
            aria-label="Pre-existing disease or medical declaration"
            className="flex items-center gap-2 pl-8 sm:pl-0 shrink-0"
          >
            {(
              [
                { label: "No", value: "N" },
                { label: "Yes", value: "Y" },
              ] as const
            ).map((opt) => {
              const selected = (member.has_pre_existing_disease || "N") === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => handleToggleMaster(opt.value)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-bold cursor-pointer transition-colors select-none",
                    selected
                      ? opt.value === "Y"
                        ? "border-amber-600 bg-amber-600 text-white shadow-2xs"
                        : "border-[#0277BD] bg-[#0277BD] text-white shadow-2xs"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:border-[#0277BD]/50"
                  )}
                >
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 7-Question Non-STP Medical Declaration Table UI */}
      {isMasterYes && (
        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
          {/* Top Bar: Blue Plan Pill + Non-STP Badge + Mark All No */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-[#0277BD] px-3.5 py-1 text-xs font-bold text-white shadow-2xs">
                {headerPillText}
              </span>
              {anyQuestionYes && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                  <CheckCircle2 className="h-3 w-3" />
                  Non-STP Declaration Active (Review Required)
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleMarkAllNo}
              className="text-xs font-bold text-[#0277BD] hover:text-[#01579B] hover:underline cursor-pointer dark:text-sky-400"
            >
              Mark All No
            </button>
          </div>

          {error && (
            <div className="border-b border-[var(--border)] bg-rose-50/70 px-4 py-2 dark:bg-rose-950/25">
              <FormFieldError message={error} />
            </div>
          )}

          {/* Table Column Header (Desktop) */}
          <div className="hidden md:grid md:grid-cols-[minmax(0,1.65fr)_140px_minmax(240px,1fr)] items-center border-b border-[var(--border)] bg-[var(--surface-muted)]/60 px-4 py-2.5 text-xs font-bold text-[var(--text-primary)]">
            <div>Questions</div>
            <div className="text-center">Yes / No</div>
            <div className="text-center">Details if Yes</div>
          </div>

          {/* Questions Rows */}
          <div className="divide-y divide-[var(--border)]">
            {BAJAJ_MEDICAL_DECLARATION_QUESTIONS.map((q) => {
              const entry = getQuestionEntry(q.id);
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
                    "grid grid-cols-1 md:grid-cols-[minmax(0,1.65fr)_140px_minmax(240px,1fr)] items-center gap-3 md:gap-4 px-4 py-3.5 transition-colors",
                    isYes && "bg-amber-50/30 dark:bg-amber-950/10"
                  )}
                >
                  {/* Column 1: Question + Conditional Q1 Disease Codes */}
                  <div className="space-y-2.5 min-w-0">
                    <p className="text-xs leading-relaxed text-[var(--text-primary)]">
                      {q.question}
                    </p>

                    {q.id === "q1_ailments" && isYes && (
                      <div className="rounded-lg border border-[#BFDBFE]/80 bg-[#EAF3FA]/45 p-2.5 space-y-2 dark:border-sky-900/50 dark:bg-sky-950/20">
                        <p className="text-[11px] font-bold text-[#0277BD] dark:text-sky-300">
                          Select Applicable Condition(s)
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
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
                                      const cur = normalizeQ1Codes(
                                        prev.selected_codes
                                      );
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
                  </div>

                  {/* Column 2: Yes / No Circular Radio Dots */}
                  <div
                    role="radiogroup"
                    aria-label={q.shortLabel}
                    className="flex items-center md:justify-center gap-4 shrink-0"
                  >
                    {(
                      [
                        { label: "Yes", value: "Y" },
                        { label: "No", value: "N" },
                      ] as const
                    ).map((opt) => {
                      const checked = answer === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="radio"
                          aria-checked={checked}
                          onClick={() => {
                            updateQuestion(q.id, (prev) => ({
                              answer: opt.value,
                              details:
                                opt.value === "N" ? "" : prev.details || "",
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
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)] cursor-pointer select-none"
                        >
                          <span
                            className={cn(
                              "flex h-4 w-4 items-center justify-center rounded-full border transition-colors",
                              checked
                                ? "border-[#0277BD] bg-white dark:bg-slate-900"
                                : "border-[var(--input-border)] bg-[var(--surface)]"
                            )}
                          >
                            {checked && (
                              <span className="h-2 w-2 rounded-full bg-[#0277BD]" />
                            )}
                          </span>
                          <span className={checked ? "font-semibold" : ""}>
                            {opt.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Column 3: Details if Yes Input */}
                  <div>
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
                      placeholder="Enter details (separate remarks with ,)"
                      className={cn(
                        "h-9 text-xs",
                        !isYes &&
                          "bg-[var(--surface-muted)]/80 text-[var(--text-muted)]"
                      )}
                    />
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
