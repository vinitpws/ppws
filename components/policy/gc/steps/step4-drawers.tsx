"use client";

import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerField,
  DrawerFooter,
  DrawerHeader,
  DrawerLabel,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppSelect } from "@/components/ui/app-select";
import { DatePicker } from "@/components/ui/date-picker";
import {
  FormFieldError,
  FormFieldLabel,
} from "@/components/ui/form-primitives";
import {
  createEmptyMedicalQuestionnaire,
} from "@/components/policy/gc/gc-proposal.utils";
import {
  validateExistingPolicyForm,
  type FieldErrors,
} from "@/components/policy/gc/gc-proposal.validation";
import type {
  GcExistingPolicyValues,
  GcMedicalQuestionnaire,
  GcQuestionKey,
  GcQuestionnaireAnswers,
} from "@/types/gc-proposal";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  ShieldAlert,
  XCircle,
} from "lucide-react";

interface HealthQuestionDef {
  key: GcQuestionKey;
  number: number;
  getText: (productName: string) => string;
  defaultAnswer: boolean;
  blocksOn: boolean;
}

const HEALTH_QUESTIONS: ReadonlyArray<HealthQuestionDef> = [
  {
    key: "Q1",
    number: 1,
    getText: () => "Are you an Indian resident?",
    defaultAnswer: true,
    blocksOn: false,
  },
  {
    key: "Q2",
    number: 2,
    getText: () =>
      "Are you in good health and free from physical or mental diseases, infirmities, or any medical complaints?",
    defaultAnswer: true,
    blocksOn: false,
  },
  {
    key: "Q3",
    number: 3,
    getText: () =>
      "Have you ever been hospitalized or undergone any ongoing treatment?",
    defaultAnswer: false,
    blocksOn: true,
  },
  {
    key: "Q4",
    number: 4,
    getText: () =>
      "Have you undergone any surgery in the past, or do you have any planned surgery?",
    defaultAnswer: false,
    blocksOn: true,
  },
  {
    key: "Q5",
    number: 5,
    getText: () =>
      "Have you ever suffered an accident or injury that required hospitalization or treatment?",
    defaultAnswer: false,
    blocksOn: true,
  },
  {
    key: "Q6",
    number: 6,
    getText: () =>
      "Has any health insurance policy been declined for you in the past?",
    defaultAnswer: false,
    blocksOn: true,
  },
  {
    key: "Q7",
    number: 7,
    getText: (productName) =>
      `Do you already have a ${productName || "FG HEALTH ABSOLUTE"} policy with Generali Central?`,
    defaultAnswer: false,
    blocksOn: true,
  },
];

const PAYMENT_MODE_OPTIONS = [
  { label: "PAYU", value: "PAYU" },
  { label: "ONLINE / NEFT", value: "ONLINE" },
  { label: "CHEQUE", value: "CHEQUE" },
  { label: "CASH", value: "CASH" },
];

/* -------------------------------------------------------------------------- */
/* Medical Questionnaire Centered Dialog (7 Questions)                         */
/* -------------------------------------------------------------------------- */

function getDefaultAnswers(): Record<GcQuestionKey, boolean> {
  return {
    Q1: true,
    Q2: true,
    Q3: false,
    Q4: false,
    Q5: false,
    Q6: false,
    Q7: false,
  };
}

export function GcMedicalQuestionnaireDialog({
  open,
  onOpenChange,
  memberIndex,
  memberName,
  productName = "FG HEALTH ABSOLUTE",
  initialValue,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  memberIndex: number;
  memberName: string;
  productName?: string;
  initialValue: GcMedicalQuestionnaire | null;
  onSubmit: (mq: GcMedicalQuestionnaire) => void;
}) {
  const [answers, setAnswers] = useState<GcQuestionnaireAnswers>(
    () => ({ ...getDefaultAnswers(), ...(initialValue?.answers ?? {}) })
  );
  const [blockAlertQuestion, setBlockAlertQuestion] =
    useState<HealthQuestionDef | null>(null);

  useEffect(() => {
    if (open) {
      setAnswers({
        ...getDefaultAnswers(),
        ...(initialValue?.answers ?? {}),
      });
      setBlockAlertQuestion(null);
    }
  }, [open, initialValue]);

  const answeredCount = HEALTH_QUESTIONS.filter(
    (q) => typeof answers[q.key] === "boolean"
  ).length;
  const progressPercent = Math.round(
    (answeredCount / HEALTH_QUESTIONS.length) * 100
  );

  const isQuestionBlocked = (q: HealthQuestionDef): boolean =>
    answers[q.key] === q.blocksOn;

  const isBlocked = HEALTH_QUESTIONS.some(isQuestionBlocked);

  const handleSelectAnswer = (q: HealthQuestionDef, val: boolean) => {
    setAnswers((prev) => ({ ...prev, [q.key]: val }));
    if (val === q.blocksOn) {
      setBlockAlertQuestion(q);
    }
  };

  const handleSubmit = () => {
    if (answeredCount < HEALTH_QUESTIONS.length) return;
    onSubmit({
      answers: { ...answers },
      questionnaire_done: true,
      blocked: isBlocked,
    });
    onOpenChange(false);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-[calc(100vw-1rem)] sm:w-full max-w-2xl max-h-[90dvh] flex flex-col gap-0 p-0 overflow-hidden rounded-2xl [&>button:last-child]:top-3.5 [&>button:last-child]:right-3.5 [&>button:last-child]:rounded-lg [&>button:last-child]:p-1.5 [&>button:last-child]:text-white/90 [&>button:last-child]:hover:bg-white/15 [&>button:last-child]:hover:text-white">
          {/* Generali Central Crimson Header Banner */}
          <DialogHeader className="shrink-0 bg-gradient-to-r from-[#A32937] via-[#B83241] to-[#C83E4D] px-4 py-3.5 sm:px-6 sm:py-4 pr-12 sm:pr-14 text-white">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20 text-white backdrop-blur-xs">
                <ClipboardList className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
              </span>
              <div className="min-w-0 text-left space-y-0.5">
                <DialogTitle className="text-[15px] sm:text-base font-bold text-white leading-tight">
                  Health Questionnaire
                </DialogTitle>
                <DialogDescription className="text-[11.5px] sm:text-xs text-white/90 truncate mt-0">
                  Member {memberIndex + 1} •{" "}
                  <span className="font-semibold text-white uppercase">
                    {memberName}
                  </span>
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* Progress Strip */}
          <div className="shrink-0 border-b border-[var(--border-light)] bg-[var(--surface)] px-4 py-2.5 sm:px-6 sm:py-3 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[var(--text-secondary)] tabular-nums">
                {answeredCount} of {HEALTH_QUESTIONS.length} answered
              </span>
              {isBlocked ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF2F4] px-2.5 py-0.5 text-[11px] font-bold text-[#9F2432] border border-[#C83E4D]/40 dark:bg-rose-950/40 dark:border-rose-800/60 dark:text-rose-300">
                  <ShieldAlert className="h-3 w-3" />
                  Policy Blocked
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF2F4] px-2.5 py-0.5 text-[11px] font-bold text-[#C83E4D] border border-[#C83E4D]/20 dark:bg-rose-950/40 dark:border-rose-800/50 dark:text-rose-300 tabular-nums">
                  {progressPercent}% Complete
                </span>
              )}
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#FDF2F4] dark:bg-rose-950/40">
              <motion.div
                initial={false}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className={cn(
                  "h-full rounded-full",
                  isBlocked
                    ? "bg-[#9F2432]"
                    : "bg-gradient-to-r from-[#A32937] to-[#C83E4D]"
                )}
              />
            </div>
          </div>

          {/* Questions List */}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain bg-[var(--background)]/40 px-3 py-3 sm:px-6 sm:py-4 space-y-2.5 sm:space-y-3">
            {HEALTH_QUESTIONS.map((q) => {
              const current = answers[q.key];
              const rowBlocked = isQuestionBlocked(q);

              return (
                <div
                  key={q.key}
                  className={cn(
                    "flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-3.5 sm:px-4 sm:py-3.5 transition-all shadow-2xs",
                    rowBlocked
                      ? "border-[#C83E4D] bg-[#FDF2F4] dark:border-rose-700 dark:bg-rose-950/40"
                      : "border-[var(--border)] bg-[var(--surface)] hover:border-[#C83E4D]/45"
                  )}
                >
                  <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
                    <span
                      className={cn(
                        "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums",
                        rowBlocked
                          ? "bg-[#9F2432] text-white"
                          : "bg-[#FDF2F4] text-[#C83E4D] border border-[#C83E4D]/25 dark:bg-rose-950/50 dark:text-rose-300"
                      )}
                    >
                      {q.number}
                    </span>
                    <div className="min-w-0 space-y-1.5 sm:space-y-1">
                      <p className="text-[12.5px] sm:text-[13px] font-medium leading-relaxed text-[var(--text-primary)]">
                        {q.getText(productName)}
                      </p>
                      <div className="flex items-center gap-1.5">
                        {rowBlocked ? (
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#C83E4D]/50 bg-[#FDF2F4] px-2 py-0.5 text-[10px] font-bold text-[#9F2432] dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                            <ShieldAlert className="h-2.5 w-2.5" />
                            Policy Blocked
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300">
                            Critical
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Yes / No Segmented Pills */}
                  <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center pt-1 sm:pt-0 border-t sm:border-t-0 border-[var(--border-light)]">
                    <button
                      type="button"
                      onClick={() => handleSelectAnswer(q, true)}
                      className={cn(
                        "inline-flex h-9 sm:h-8 sm:min-w-[76px] items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-all cursor-pointer active:scale-[0.98]",
                        current === true
                          ? q.blocksOn === true
                            ? "border-[#9F2432] bg-[#9F2432] text-white shadow-xs"
                            : "border-[#C83E4D] bg-[#C83E4D] text-white shadow-xs"
                          : "border-[var(--border)] bg-[var(--background)] sm:bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[#C83E4D]/50"
                      )}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      Yes
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectAnswer(q, false)}
                      className={cn(
                        "inline-flex h-9 sm:h-8 sm:min-w-[76px] items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-all cursor-pointer active:scale-[0.98]",
                        current === false
                          ? q.blocksOn === false
                            ? "border-[#9F2432] bg-[#9F2432] text-white shadow-xs"
                            : "border-slate-800 bg-slate-800 text-white shadow-xs dark:border-slate-200 dark:bg-slate-200 dark:text-slate-900"
                          : "border-[var(--border)] bg-[var(--background)] sm:bg-[var(--surface)] text-[var(--text-secondary)] hover:border-slate-400"
                      )}
                    >
                      <XCircle className="h-3.5 w-3.5 shrink-0" />
                      No
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <DialogFooter className="shrink-0 border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-3.5 grid grid-cols-2 gap-2.5 sm:flex sm:flex-row sm:justify-end sm:space-x-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="h-10 sm:h-9 w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={answeredCount < HEALTH_QUESTIONS.length}
              onClick={handleSubmit}
              className="h-10 sm:h-9 w-full sm:w-auto bg-[#C83E4D] text-white hover:bg-[#A32937]"
            >
              Submit Answers
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Immediate Blocking Alert Modal */}
      <Dialog
        open={Boolean(blockAlertQuestion)}
        onOpenChange={(next) => !next && setBlockAlertQuestion(null)}
      >
        <DialogContent className="w-[calc(100vw-1.5rem)] sm:w-full max-w-md p-5 sm:p-6">
          <DialogHeader>
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-[#C83E4D] dark:bg-rose-950/50 dark:text-rose-300">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <DialogTitle className="text-center text-base font-bold text-[#C83E4D] dark:text-rose-300">
              Policy Cannot Be Issued
            </DialogTitle>
            <DialogDescription className="text-center text-xs leading-relaxed">
              This member is ineligible for coverage under current Generali
              Central plan terms due to the response on{" "}
              <strong className="text-[var(--text-primary)]">
                Question {blockAlertQuestion?.number}
              </strong>
              . Please review or update the answer before proceeding.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="sm:justify-center pt-2">
            <Button
              type="button"
              onClick={() => setBlockAlertQuestion(null)}
              className="w-full sm:w-auto sm:min-w-[140px] bg-[#C83E4D] text-white hover:bg-[#A32937]"
            >
              Understood
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Existing Policy & Payment Drawer (Direct -> Step 9)                         */
/* -------------------------------------------------------------------------- */

export function GcExistingPolicyDrawer({
  open,
  onOpenChange,
  isSaving,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isSaving: boolean;
  onSubmit: (values: GcExistingPolicyValues) => Promise<void>;
}) {
  const [draft, setDraft] = useState<GcExistingPolicyValues>({
    policy_number: "",
    policy_start_date: "",
    policy_end_date: "",
    payment_mode: "ONLINE",
    transaction_id: "",
    paid_amount: "",
    payment_date: "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});

  const update = (field: keyof GcExistingPolicyValues, val: string) => {
    setDraft((p) => ({ ...p, [field]: val }));
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  const handleSave = async () => {
    const errs = validateExistingPolicyForm(draft);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    await onSubmit(draft);
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent side="right" size="lg">
        <DrawerHeader>
          <DrawerTitle>Existing Policy &amp; Payment Details</DrawerTitle>
          <DrawerDescription>
            Record existing policy details to finalize and move directly to Step 9.
          </DrawerDescription>
        </DrawerHeader>

        <DrawerBody>
          <DrawerField>
            <FormFieldLabel required>Existing Policy Number</FormFieldLabel>
            <Input
              value={draft.policy_number}
              onChange={(e) =>
                update("policy_number", e.target.value.toUpperCase())
              }
              placeholder="POLICY NUMBER"
              error={errors.policy_number}
            />
            <FormFieldError message={errors.policy_number} />
          </DrawerField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DrawerField>
              <FormFieldLabel required>Policy Start Date</FormFieldLabel>
              <DatePicker
                value={draft.policy_start_date}
                onChange={(iso) => update("policy_start_date", iso)}
                error={Boolean(errors.policy_start_date)}
              />
              <FormFieldError message={errors.policy_start_date} />
            </DrawerField>

            <DrawerField>
              <FormFieldLabel required>Policy End Date</FormFieldLabel>
              <DatePicker
                value={draft.policy_end_date}
                minDate={draft.policy_start_date || undefined}
                onChange={(iso) => update("policy_end_date", iso)}
                error={Boolean(errors.policy_end_date)}
              />
              <FormFieldError message={errors.policy_end_date} />
            </DrawerField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DrawerField>
              <FormFieldLabel required={false}>Payment Mode</FormFieldLabel>
              <AppSelect
                options={PAYMENT_MODE_OPTIONS}
                value={draft.payment_mode}
                onChange={(val) => update("payment_mode", val)}
                searchable={false}
              />
            </DrawerField>

            <DrawerField>
              <FormFieldLabel required>Paid Amount (₹)</FormFieldLabel>
              <Input
                inputMode="decimal"
                value={draft.paid_amount}
                onChange={(e) =>
                  update("paid_amount", e.target.value.replace(/[^\d.]/g, ""))
                }
                placeholder="0.00"
                error={errors.paid_amount}
              />
              <FormFieldError message={errors.paid_amount} />
            </DrawerField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DrawerField>
              <FormFieldLabel required={false}>Transaction ID</FormFieldLabel>
              <Input
                value={draft.transaction_id}
                onChange={(e) => update("transaction_id", e.target.value)}
                placeholder="Transaction reference"
              />
            </DrawerField>

            <DrawerField>
              <FormFieldLabel required={false}>Payment Date</FormFieldLabel>
              <DatePicker
                value={draft.payment_date}
                onChange={(iso) => update("payment_date", iso)}
              />
            </DrawerField>
          </div>
        </DrawerBody>

        <DrawerFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isSaving}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={isSaving}
            onClick={() => void handleSave()}
            className="bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]"
          >
            Save &amp; Go to Policy (Step 9)
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
