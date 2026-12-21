"use client";

import React, { useState } from "react";
import { useIsPresent } from "motion/react";
import { Input } from "@/components/ui/input";
import { DobInput } from "@/components/ui/dob-input";
import { AppSelect, type AppSelectOption } from "@/components/ui/app-select";
import { Checkbox } from "@/components/ui/checkbox";
import { FormFieldError, FormFieldLabel } from "@/components/ui/form-primitives";
import {
  cmToFeetInches,
  feetInchesToCm,
} from "@/components/quotation/full/gc/gc-full-bmi";
import {
  GC_FULL_CHILD_MAX_AGE,
  GC_FULL_GENDER_OPTIONS,
  GC_MARITAL_STATUS_OPTIONS,
  GC_RELATION_OPTIONS,
  GC_VARISHTHA_RELATION_OPTIONS,
  isGcChildRelation,
} from "@/components/quotation/full/gc/gc-full-validation";
import { ageFromDob, parseStrictDob } from "@/helpers/quotation.helper";
import { cn } from "@/lib/utils";
import type {
  GcBmiState,
  GcFullFamilyType,
  GcFullMemberForm,
  GcMaritalStatus,
  GcRelationCode,
} from "@/types/full-quotation";
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Crown,
  Ruler,
  Trash2,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";

interface FullQuotationMemberCardProps {
  member: GcFullMemberForm;
  index: number;
  totalMembers: number;
  familyType: GcFullFamilyType;
  isSelfCovered: boolean;
  showCopay: boolean;
  sumInsuredOptions: AppSelectOption[];
  loadingSumInsured: boolean;
  bmiInfo?: GcBmiState;
  errors: Record<string, string>;
  expanded: boolean;
  onToggleExpand: () => void;
  onMemberChange: (
    index: number,
    patch: Partial<GcFullMemberForm>
  ) => void;
  onSetHead: (index: number) => void;
  onRemoveMember: (index: number) => void;
}

function CardSubHeader({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2 pt-1">
      <span className="h-3.5 w-[3px] rounded-full bg-[#C83E4D]" />
      <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-[#C83E4D]">
        {title}
      </h4>
    </div>
  );
}

export function FullQuotationMemberCard({
  member,
  index,
  totalMembers,
  familyType,
  isSelfCovered,
  showCopay,
  sumInsuredOptions,
  loadingSumInsured,
  bmiInfo,
  errors,
  expanded,
  onToggleExpand,
  onMemberChange,
  onSetHead,
  onRemoveMember,
}: FullQuotationMemberCardProps) {
  const isPresent = useIsPresent();
  const [heightUnit, setHeightUnit] = useState<"cm" | "ft">("cm");
  const [feetInput, setFeetInput] = useState("");
  const [inchesInput, setInchesInput] = useState("");

  const errPrefix = `members.${index}`;
  const isProposerOnly = member.relation === "PROPOSER";

  const relationOptions: AppSelectOption[] = (
    showCopay ? GC_VARISHTHA_RELATION_OPTIONS : GC_RELATION_OPTIONS
  )
    .filter((opt) => (isSelfCovered ? opt.value !== "PROPOSER" : true))
    .map((opt) => ({
      label: opt.label,
      value: opt.value,
    }));

  const fullNameDisplay = [
    member.first_name,
    member.middle_name,
    member.last_name,
  ]
    .filter((x) => x.trim())
    .join(" ");

  const toggleHeightUnit = () => {
    if (heightUnit === "cm") {
      const converted = cmToFeetInches(member.height);
      setFeetInput(converted.feet);
      setInchesInput(converted.inches);
      setHeightUnit("ft");
      return;
    }
    setHeightUnit("cm");
  };

  const handleFeetOrInchesChange = (nextFeet: string, nextInches: string) => {
    setFeetInput(nextFeet);
    setInchesInput(nextInches);
    const computedCm = feetInchesToCm(nextFeet, nextInches);
    onMemberChange(index, { height: computedCm });
  };

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-2xs transition-colors",
        member.is_head && "ring-1 ring-[#C83E4D]/15",
        !isPresent && "pointer-events-none select-none"
      )}
    >
      {/* Card Header */}
      <div
        onClick={onToggleExpand}
        className="border-b border-[var(--border-light)] bg-[var(--surface)] px-3 sm:px-4 py-2.5 cursor-pointer select-none"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#C83E4D] text-xs font-bold text-white">
              {index + 1}
            </span>
            <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
              {fullNameDisplay || `Member #${index + 1}`}
            </span>

            {member.relation && (
              <span className="hidden sm:inline-flex shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#C83E4D] dark:text-rose-400">
                {member.relation === "SPOU"
                  ? "SPOUSE"
                  : member.relation === "DAUG"
                    ? "DAUGHTER"
                    : member.relation === "FATH"
                      ? "FATHER"
                      : member.relation === "MOTH"
                        ? "MOTHER"
                        : member.relation}
              </span>
            )}

            {member.is_proposer && !member.is_head && (
              <span className="hidden md:inline-flex shrink-0 items-center rounded-full border border-[#FECDD3] dark:border-rose-900/50 bg-[var(--surface)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#9F1239] dark:text-rose-300">
                PROPOSER
              </span>
            )}

            {bmiInfo && (
              <span
                className={cn(
                  "hidden md:inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold whitespace-nowrap",
                  bmiInfo.colorClass
                )}
              >
                <Activity className="h-3 w-3 shrink-0" />
                BMI {bmiInfo.bmi} • {bmiInfo.category}
              </span>
            )}
          </div>

          <div
            className="flex items-center gap-1.5 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => onSetHead(index)}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg border px-2 sm:px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap",
                member.is_head
                  ? "border-[#C83E4D] bg-[#C83E4D] text-white shadow-2xs"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[#C83E4D] hover:text-[#C83E4D]"
              )}
            >
              {member.is_head ? (
                <Crown className="h-3 w-3 shrink-0" />
              ) : (
                <UserCheck className="h-3 w-3 shrink-0" />
              )}
              <span>{member.is_head ? "Head" : "Set Head"}</span>
            </button>

            {totalMembers > 1 && (
              <button
                type="button"
                onClick={() => onRemoveMember(index)}
                aria-label={`Remove Member ${index + 1}`}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-rose-200 dark:border-rose-900/50 bg-[var(--surface)] text-[#C83E4D] hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={onToggleExpand}
              aria-label={expanded ? "Collapse member card" : "Expand member card"}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] cursor-pointer"
            >
              {expanded ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {(member.relation || (member.is_proposer && !member.is_head) || bmiInfo) && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-9 md:hidden">
            {member.relation && (
              <span className="sm:hidden inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#C83E4D] dark:text-rose-400 whitespace-nowrap">
                {member.relation === "SPOU"
                  ? "SPOUSE"
                  : member.relation === "DAUG"
                    ? "DAUGHTER"
                    : member.relation === "FATH"
                      ? "FATHER"
                      : member.relation === "MOTH"
                        ? "MOTHER"
                        : member.relation}
              </span>
            )}
            {member.is_proposer && !member.is_head && (
              <span className="inline-flex items-center rounded-full border border-[#FECDD3] dark:border-rose-900/50 bg-[var(--surface)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#9F1239] dark:text-rose-300 whitespace-nowrap">
                PROPOSER
              </span>
            )}
            {bmiInfo && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold whitespace-nowrap",
                  bmiInfo.colorClass
                )}
              >
                <Activity className="h-2.5 w-2.5 shrink-0" />
                BMI {bmiInfo.bmi} • {bmiInfo.category}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Expandable Card Body */}
      {expanded && (
        <div className="p-3.5 sm:p-4 2xl:p-5 space-y-4 sm:space-y-5">
          {/* 1. PERSONAL INFORMATION */}
          <div className="space-y-3">
            <CardSubHeader title="Personal Information" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
              <div>
                <FormFieldLabel required>First Name</FormFieldLabel>
                <Input
                  type="text"
                  value={member.first_name}
                  onChange={(e) =>
                    onMemberChange(index, {
                      first_name: e.target.value.replace(/[^a-zA-Z\s]/g, "").toUpperCase(),
                    })
                  }
                  placeholder="ENTER FIRST NAME"
                  className={cn(
                    "h-11 rounded-lg border-[#CBD5E1]",
                    errors[`${errPrefix}.first_name`] && "border-[#C83E4D]"
                  )}
                />
                <FormFieldError message={errors[`${errPrefix}.first_name`]} />
              </div>

              <div>
                <FormFieldLabel>Middle Name</FormFieldLabel>
                <Input
                  type="text"
                  value={member.middle_name}
                  onChange={(e) =>
                    onMemberChange(index, {
                      middle_name: e.target.value.replace(/[^a-zA-Z\s]/g, "").toUpperCase(),
                    })
                  }
                  placeholder="ENTER MIDDLE NAME"
                  className="h-11 rounded-lg border-[#CBD5E1]"
                />
              </div>

              <div>
                <FormFieldLabel required>Last Name</FormFieldLabel>
                <Input
                  type="text"
                  value={member.last_name}
                  onChange={(e) =>
                    onMemberChange(index, {
                      last_name: e.target.value.replace(/[^a-zA-Z\s]/g, "").toUpperCase(),
                    })
                  }
                  placeholder="ENTER LAST NAME"
                  className={cn(
                    "h-11 rounded-lg border-[#CBD5E1]",
                    errors[`${errPrefix}.last_name`] && "border-[#C83E4D]"
                  )}
                />
                <FormFieldError message={errors[`${errPrefix}.last_name`]} />
              </div>

              <div>
                <FormFieldLabel required>Gender</FormFieldLabel>
                <AppSelect
                  options={GC_FULL_GENDER_OPTIONS}
                  value={member.gender}
                  onChange={(val) =>
                    onMemberChange(index, { gender: val as "M" | "F" })
                  }
                  placeholder="Select Gender"
                  searchable={false}
                  error={Boolean(errors[`${errPrefix}.gender`])}
                />
                <FormFieldError message={errors[`${errPrefix}.gender`]} />
              </div>

              <div>
                <FormFieldLabel required>Birth Date</FormFieldLabel>
                <DobInput
                  value={member.birth_date}
                  onChange={(nextDob) => {
                    if (
                      nextDob.trim().length === 10 &&
                      isGcChildRelation(member.relation)
                    ) {
                      const strict = parseStrictDob(nextDob);
                      const yrs = Number(ageFromDob(nextDob));
                      if (!strict || yrs > GC_FULL_CHILD_MAX_AGE) {
                        toast.warning("Child age must be 30 years or less.");
                      }
                    }
                    onMemberChange(index, { birth_date: nextDob });
                  }}
                  placeholder="DD-MM-YYYY"
                  error={Boolean(errors[`${errPrefix}.birth_date`])}
                />
                <FormFieldError message={errors[`${errPrefix}.birth_date`]} />
              </div>

              <div>
                <FormFieldLabel required>Relation</FormFieldLabel>
                <AppSelect
                  options={relationOptions}
                  value={member.relation}
                  onChange={(val) =>
                    onMemberChange(index, {
                      relation: val as GcRelationCode,
                    })
                  }
                  placeholder="Select Relation"
                  searchable={false}
                  error={Boolean(errors[`${errPrefix}.relation`])}
                />
                <FormFieldError message={errors[`${errPrefix}.relation`]} />
              </div>
            </div>

            {familyType === "Individual" && !isProposerOnly && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
                <div>
                  <FormFieldLabel required>Member Sum Insured</FormFieldLabel>
                  <AppSelect
                    options={sumInsuredOptions}
                    value={member.sum_insured}
                    onChange={(val) =>
                      onMemberChange(index, { sum_insured: val })
                    }
                    placeholder="Select Member Sum Insured"
                    isLoading={loadingSumInsured}
                    error={Boolean(errors[`${errPrefix}.sum_insured`])}
                  />
                  <FormFieldError message={errors[`${errPrefix}.sum_insured`]} />
                </div>
              </div>
            )}
          </div>

          {/* 2. CONTACT & FAMILY HEAD DETAILS */}
          <div className="space-y-3">
            <CardSubHeader title="Contact & Family Head Details" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <div>
                <FormFieldLabel required={member.is_head || member.is_proposer}>
                  Marital Status
                </FormFieldLabel>
                <AppSelect
                  options={GC_MARITAL_STATUS_OPTIONS}
                  value={member.marital_status}
                  onChange={(val) =>
                    onMemberChange(index, {
                      marital_status: val as GcMaritalStatus,
                    })
                  }
                  placeholder="Select Marital Status"
                  searchable={false}
                  error={Boolean(errors[`${errPrefix}.marital_status`])}
                />
                <FormFieldError
                  message={errors[`${errPrefix}.marital_status`]}
                />
              </div>

              <div>
                <FormFieldLabel required={member.is_head || member.is_proposer || index === 0}>
                  Mobile No.
                </FormFieldLabel>
                <div className="flex">
                  <span className="inline-flex h-11 items-center rounded-l-lg border border-r-0 border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#64748B]">
                    +91
                  </span>
                  <Input
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    value={member.mobile}
                    onChange={(e) =>
                      onMemberChange(index, {
                        mobile: e.target.value.replace(/\D/g, "").slice(0, 10),
                      })
                    }
                    placeholder="Enter mobile no"
                    className={cn(
                      "h-11 rounded-l-none rounded-r-lg border-[#CBD5E1]",
                      errors[`${errPrefix}.mobile`] && "border-[#C83E4D]"
                    )}
                  />
                </div>
                <FormFieldError message={errors[`${errPrefix}.mobile`]} />
              </div>

              <div>
                <FormFieldLabel>Alt. Mobile No.</FormFieldLabel>
                <div className="flex">
                  <span className="inline-flex h-11 items-center rounded-l-lg border border-r-0 border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#64748B]">
                    +91
                  </span>
                  <Input
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    value={member.alternate_mobile}
                    onChange={(e) =>
                      onMemberChange(index, {
                        alternate_mobile: e.target.value
                          .replace(/\D/g, "")
                          .slice(0, 10),
                      })
                    }
                    placeholder="Enter alt mobile no"
                    className={cn(
                      "h-11 rounded-l-none rounded-r-lg border-[#CBD5E1]",
                      errors[`${errPrefix}.alternate_mobile`] &&
                      "border-[#C83E4D]"
                    )}
                  />
                </div>
                <FormFieldError
                  message={errors[`${errPrefix}.alternate_mobile`]}
                />
              </div>
            </div>
          </div>

          {/* 3. PHYSICAL & HEALTH METRICS */}
          {!isProposerOnly && (
            <div className="space-y-3">
              <CardSubHeader title="Physical & Health Metrics" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-start">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="text-xs font-semibold text-[#173F5F]">
                      {heightUnit === "cm"
                        ? "Height (cm)"
                        : "Height (Feet & Inches)"}{" "}
                      <span className="text-[#C83E4D]">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={toggleHeightUnit}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C83E4D] hover:underline cursor-pointer"
                    >
                      <Ruler className="h-3 w-3" />
                      {heightUnit === "cm" ? "In Feet-Inches?" : "In cm?"}
                    </button>
                  </div>

                  {heightUnit === "cm" ? (
                    <Input
                      type="text"
                      inputMode="decimal"
                      value={member.height}
                      onChange={(e) =>
                        onMemberChange(index, {
                          height: e.target.value.replace(/[^0-9.]/g, ""),
                        })
                      }
                      placeholder="HEIGHT IN CM"
                      className={cn(
                        "h-11 rounded-lg border-[#CBD5E1]",
                        errors[`${errPrefix}.height`] && "border-[#C83E4D]"
                      )}
                    />
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="relative">
                        <Input
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          value={feetInput}
                          onChange={(e) => {
                            const ft = e.target.value
                              .replace(/[^1-8]/g, "")
                              .slice(0, 1);
                            handleFeetOrInchesChange(ft, inchesInput);
                          }}
                          placeholder="Feet (1-8)"
                          className={cn(
                            "h-11 rounded-lg border-[#CBD5E1] pr-8",
                            errors[`${errPrefix}.height`] && "border-[#C83E4D]"
                          )}
                        />
                        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-[#64748B]">
                          ft
                        </span>
                      </div>

                      <div className="relative">
                        <Input
                          type="text"
                          inputMode="numeric"
                          maxLength={2}
                          value={inchesInput}
                          onChange={(e) => {
                            const raw = e.target.value
                              .replace(/\D/g, "")
                              .slice(0, 2);
                            const clamped =
                              raw === ""
                                ? ""
                                : String(Math.min(11, Number(raw)));
                            handleFeetOrInchesChange(feetInput, clamped);
                          }}
                          placeholder="Inch (0-11)"
                          className={cn(
                            "h-11 rounded-lg border-[#CBD5E1] pr-8",
                            errors[`${errPrefix}.height`] && "border-[#C83E4D]"
                          )}
                        />
                        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-[#64748B]">
                          in
                        </span>
                      </div>
                    </div>
                  )}
                  <FormFieldError message={errors[`${errPrefix}.height`]} />
                </div>

                <div>
                  <FormFieldLabel required>Weight (kg)</FormFieldLabel>
                  <Input
                    type="text"
                    inputMode="decimal"
                    value={member.weight}
                    onChange={(e) =>
                      onMemberChange(index, {
                        weight: e.target.value.replace(/[^0-9.]/g, ""),
                      })
                    }
                    placeholder="WEIGHT IN KG"
                    className={cn(
                      "h-11 rounded-lg border-[#CBD5E1]",
                      errors[`${errPrefix}.weight`] && "border-[#C83E4D]"
                    )}
                  />
                  <FormFieldError message={errors[`${errPrefix}.weight`]} />
                </div>

                <div className="pt-6">
                  {bmiInfo ? (
                    <div
                      className={cn(
                        "flex h-11 items-center justify-between rounded-lg border px-3.5 text-xs font-bold shadow-2xs",
                        bmiInfo.colorClass
                      )}
                    >
                      <span>Live BMI: {bmiInfo.bmi}</span>
                      <span>{bmiInfo.category}</span>
                    </div>
                  ) : (
                    <div className="flex h-11 items-center rounded-lg border border-dashed border-[var(--input-border)] bg-[var(--surface-secondary)] px-3.5 text-xs text-[var(--text-secondary)]">
                      Enter height &amp; weight to calculate BMI
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 4. COVERAGE & LIFESTYLE HABITS */}
          {!isProposerOnly && (
            <div className="space-y-3">
              <CardSubHeader title="Coverage & Lifestyle Habits" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <label
                  className={cn(
                    "flex items-center gap-3 rounded-xl border px-4 py-3 cursor-pointer transition-colors",
                    member.is_smoke
                      ? "border-[#C83E4D] bg-[#FDF2F4]/70 dark:bg-rose-950/30"
                      : "border-[var(--input-border)] bg-[var(--surface)] hover:border-[#C83E4D]"
                  )}
                >
                  <Checkbox
                    checked={member.is_smoke}
                    onCheckedChange={(checked) =>
                      onMemberChange(index, { is_smoke: Boolean(checked) })
                    }
                    className="data-[state=checked]:border-[#C83E4D] data-[state=checked]:bg-[#C83E4D]"
                  />
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Smoke Habit
                  </span>
                </label>

                <label
                  className={cn(
                    "flex items-center gap-3 rounded-xl border px-4 py-3 cursor-pointer transition-colors",
                    member.is_tobacco
                      ? "border-[#C83E4D] bg-[#FDF2F4]/70 dark:bg-rose-950/30"
                      : "border-[var(--input-border)] bg-[var(--surface)] hover:border-[#C83E4D]"
                  )}
                >
                  <Checkbox
                    checked={member.is_tobacco}
                    onCheckedChange={(checked) =>
                      onMemberChange(index, { is_tobacco: Boolean(checked) })
                    }
                    className="data-[state=checked]:border-[#C83E4D] data-[state=checked]:bg-[#C83E4D]"
                  />
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Tobacco Habit
                  </span>
                </label>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
