"use client";

import React, { useEffect, useState } from "react";
import { useIsPresent } from "motion/react";
import { Input } from "@/components/ui/input";
import { MobileNumberInput } from "@/components/ui/mobile-number-input";
import { DobInput } from "@/components/ui/dob-input";
import { AppSelect, type AppSelectOption } from "@/components/ui/app-select";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import {
  FormFieldError,
  FormFieldLabel,
} from "@/components/ui/form-primitives";
import {
  cmToFeetInches,
  feetInchesToCm,
  getBmiStateForMember,
} from "@/components/quotation/full/bajaj/bajaj-full.bmi";
import {
  BAJAJ_FULL_LIMITS,
  GENDER_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  MEDICAL_CONDITION_ITEMS,
} from "@/components/quotation/full/bajaj/bajaj-full.constants";
import {
  inferBajajFullGender,
  normalizeBajajFullRelation,
} from "@/components/quotation/full/bajaj/bajaj-full.initial";
import {
  getAllowedRelationOptionsForBajajFullMember,
  isBajajChildRelation,
  isLockedDefaultBajajFullRider,
} from "@/components/quotation/full/bajaj/bajaj-full.validation";
import {
  formatExternalMedicalAidDisplay,
  isExternalMedicalAidRider,
  isHiddenBajajUiRider,
} from "@/utils/external-medical-aid";
import {
  ageFromDob,
  ageInDaysFromDob,
  parseStrictDob,
  toNumericValue,
} from "@/helpers/quotation.helper";
import { cn } from "@/lib/utils";
import type {
  BajajFullBmiState,
  BajajFullFamilyType,
  BajajFullGender,
  BajajFullMaritalStatus,
  BajajFullMemberForm,
  BajajMedicalConditions,
} from "@/types/full-quotation";
import type { BajajRiderOption } from "@/types/quick-quotation";
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Crown,
  HeartPulse,
  Ruler,
  ShieldCheck,
  Trash2,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";

interface BajajMemberCardProps {
  member: BajajFullMemberForm;
  members: BajajFullMemberForm[];
  index: number;
  totalMembers: number;
  familyType: BajajFullFamilyType;
  isPlanNine?: boolean;
  selfCovered: boolean;
  sumInsuredOptions: AppSelectOption[];
  occupationOptions: AppSelectOption[];
  loadingSumInsured?: boolean;
  loadingOccupations?: boolean;
  riders: BajajRiderOption[];
  errors: Record<string, string>;
  expanded: boolean;
  onToggleExpand: () => void;
  onMemberChange: (
    index: number,
    patch: Partial<BajajFullMemberForm>
  ) => void;
  onMemberRiderToggle: (index: number, rider: BajajRiderOption) => void;
  onMemberMedicalChange: (
    index: number,
    key: keyof BajajMedicalConditions,
    checked: boolean
  ) => void;
  onSetHead: (index: number) => void;
  onRemoveMember: (index: number) => void;
}

function CardSubHeader({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2 pt-1">
      <span className="h-3.5 w-[3px] rounded-full bg-[#205F99]" />
      <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-[#205F99] dark:text-sky-400">
        {title}
      </h4>
    </div>
  );
}

export function BajajMemberCard({
  member,
  members,
  index,
  totalMembers,
  familyType,
  isPlanNine = true,
  selfCovered,
  sumInsuredOptions,
  occupationOptions,
  loadingSumInsured = false,
  loadingOccupations = false,
  riders,
  errors,
  expanded,
  onToggleExpand,
  onMemberChange,
  onMemberRiderToggle,
  onMemberMedicalChange,
  onSetHead,
  onRemoveMember,
}: BajajMemberCardProps) {
  const isPresent = useIsPresent();
  const [heightUnit, setHeightUnit] = useState<"cm" | "ft">("cm");
  const [feetInput, setFeetInput] = useState("");
  const [inchesInput, setInchesInput] = useState("");
  const [debouncedBmi, setDebouncedBmi] = useState<BajajFullBmiState | null>(
    () => getBmiStateForMember(member)
  );

  // Live debounced BMI computation
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedBmi(
        getBmiStateForMember({
          height: member.height,
          weight: member.weight,
          dob: member.dob,
        })
      );
    }, 180);
    return () => clearTimeout(timer);
  }, [member.height, member.weight, member.dob]);

  const errPrefix = `members.${index}`;
  const normalizedRel = normalizeBajajFullRelation(member.relation);
  const isProposerOnly = normalizedRel === "PROPOSER";
  const relationOptions = getAllowedRelationOptionsForBajajFullMember(
    index,
    members,
    selfCovered
  );

  const fullNameDisplay = [
    member.first_name,
    member.middle_name,
    member.last_name,
  ]
    .map((x) => x.trim())
    .filter(Boolean)
    .join(" ");

  const memberAgeNum = Number(member.age || ageFromDob(member.dob) || 0);
  const isOver55 = memberAgeNum > BAJAJ_FULL_LIMITS.INSTA_SHIELD_MAX_AGE;
  const monthlyNum = toNumericValue(member.monthly_income);
  const visibleMemberRiders = riders.filter((r) => {
    if (isHiddenBajajUiRider(r)) return false;
    return isPlanNine ? true : !isExternalMedicalAidRider(r);
  });
  const memberInstaRider = visibleMemberRiders.find(
    (r) =>
      r.flagKey === "instaShield" ||
      r.name.toLowerCase().includes("insta")
  );
  const isMemberInstaShieldEnabled =
    !isOver55 &&
    (member.rider_flags?.instaShield === "Y" ||
      Boolean(
        memberInstaRider &&
          member.selected_riders.includes(memberInstaRider.uuid)
      ));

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
    const nextBmi = getBmiStateForMember({
      height: computedCm,
      weight: member.weight,
      dob: member.dob,
    });
    onMemberChange(index, {
      height: computedCm,
      bmi: nextBmi?.bmi || "",
    });
  };

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-2xs transition-all",
        member.is_head && "ring-1 ring-[#205F99]/20",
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
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#205F99] text-xs font-bold text-white shadow-2xs">
              {index + 1}
            </span>
            <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
              {fullNameDisplay || `Member #${index + 1}`}
            </span>

            {member.relation && (
              <span className="hidden sm:inline-flex shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#205F99] dark:text-sky-300">
                {member.relation}
              </span>
            )}

            {isProposerOnly && (
              <span className="hidden md:inline-flex shrink-0 items-center rounded-full border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                Proposer Only
              </span>
            )}

            {!isProposerOnly && debouncedBmi && (
              <span
                className={cn(
                  "hidden md:inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold whitespace-nowrap",
                  debouncedBmi.colorClass
                )}
              >
                <Activity className="h-3 w-3 shrink-0" />
                BMI {debouncedBmi.bmi} • {debouncedBmi.category}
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
                  ? "border-[#205F99] bg-[#205F99] text-white shadow-2xs"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[#205F99] hover:text-[#205F99]"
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

        {(member.relation || isProposerOnly || (!isProposerOnly && debouncedBmi)) && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-9 md:hidden">
            {member.relation && (
              <span className="sm:hidden inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#205F99] dark:text-sky-300 whitespace-nowrap">
                {member.relation}
              </span>
            )}
            {isProposerOnly && (
              <span className="inline-flex items-center rounded-full border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 whitespace-nowrap">
                Proposer Only
              </span>
            )}
            {!isProposerOnly && debouncedBmi && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold whitespace-nowrap",
                  debouncedBmi.colorClass
                )}
              >
                <Activity className="h-2.5 w-2.5 shrink-0" />
                BMI {debouncedBmi.bmi} • {debouncedBmi.category}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Card Body */}
      {expanded && (
        <div className="p-3.5 sm:p-4 2xl:p-5 space-y-4 sm:space-y-5">
          {/* 1. PERSONAL & OCCUPATION INFORMATION */}
          <div className="space-y-3">
            <CardSubHeader title="Personal & Occupation Details" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              <div data-error-key={`${errPrefix}.first_name`}>
                <FormFieldLabel required>First Name</FormFieldLabel>
                <Input
                  type="text"
                  value={member.first_name}
                  onChange={(e) =>
                    onMemberChange(index, {
                      first_name: e.target.value
                        .replace(/[^a-zA-Z\s]/g, "")
                        .toUpperCase(),
                    })
                  }
                  placeholder="ENTER FIRST NAME"
                  className={cn(
                    "h-11 rounded-lg border-[var(--input-border)]",
                    errors[`${errPrefix}.first_name`] && "border-[#C83E4D]"
                  )}
                />
                <FormFieldError message={errors[`${errPrefix}.first_name`]} />
              </div>

              <div data-error-key={`${errPrefix}.middle_name`}>
                <FormFieldLabel required={false}>Middle Name</FormFieldLabel>
                <Input
                  type="text"
                  value={member.middle_name}
                  onChange={(e) =>
                    onMemberChange(index, {
                      middle_name: e.target.value
                        .replace(/[^a-zA-Z\s]/g, "")
                        .toUpperCase(),
                    })
                  }
                  placeholder="ENTER MIDDLE NAME"
                  className={cn(
                    "h-11 rounded-lg border-[var(--input-border)]",
                    errors[`${errPrefix}.middle_name`] && "border-[#C83E4D]"
                  )}
                />
                <FormFieldError message={errors[`${errPrefix}.middle_name`]} />
              </div>

              <div data-error-key={`${errPrefix}.last_name`}>
                <FormFieldLabel required>Last Name</FormFieldLabel>
                <Input
                  type="text"
                  value={member.last_name}
                  onChange={(e) =>
                    onMemberChange(index, {
                      last_name: e.target.value
                        .replace(/[^a-zA-Z\s]/g, "")
                        .toUpperCase(),
                    })
                  }
                  placeholder="ENTER LAST NAME"
                  className={cn(
                    "h-11 rounded-lg border-[var(--input-border)]",
                    errors[`${errPrefix}.last_name`] && "border-[#C83E4D]"
                  )}
                />
                <FormFieldError message={errors[`${errPrefix}.last_name`]} />
              </div>

              <div data-error-key={`${errPrefix}.relation`}>
                <FormFieldLabel required>Relation</FormFieldLabel>
                <AppSelect
                  options={relationOptions}
                  value={member.relation}
                  onChange={(val) => {
                    const normRel = normalizeBajajFullRelation(val);
                    if (
                      member.dob.trim().length === 10 &&
                      isBajajChildRelation(normRel)
                    ) {
                      const strict = parseStrictDob(member.dob);
                      const days = ageInDaysFromDob(member.dob);
                      const yrs = Number(ageFromDob(member.dob));
                      if (
                        !strict ||
                        days === null ||
                        days < BAJAJ_FULL_LIMITS.CHILD_MIN_DAYS ||
                        yrs > BAJAJ_FULL_LIMITS.CHILD_MAX_AGE
                      ) {
                        toast.warning(
                          `Child age must be between 91 days and ${BAJAJ_FULL_LIMITS.CHILD_MAX_AGE} years.`
                        );
                      }
                    }
                    onMemberChange(index, {
                      relation: normRel,
                      gender: inferBajajFullGender(normRel),
                      is_proposer: normRel === "PROPOSER",
                    });
                  }}
                  placeholder="Select Relation"
                  searchable={false}
                  error={Boolean(errors[`${errPrefix}.relation`])}
                />
                <FormFieldError message={errors[`${errPrefix}.relation`]} />
              </div>

              <div data-error-key={`${errPrefix}.dob`}>
                <FormFieldLabel required>
                  Date of Birth (DD-MM-YYYY)
                </FormFieldLabel>
                <DobInput
                  value={member.dob}
                  onChange={(nextDob) => {
                    const derivedAge = ageFromDob(nextDob);
                    if (
                      nextDob.trim().length === 10 &&
                      isBajajChildRelation(member.relation)
                    ) {
                      const strict = parseStrictDob(nextDob);
                      const days = ageInDaysFromDob(nextDob);
                      const yrs = Number(derivedAge);
                      if (
                        !strict ||
                        days === null ||
                        days < BAJAJ_FULL_LIMITS.CHILD_MIN_DAYS ||
                        yrs > BAJAJ_FULL_LIMITS.CHILD_MAX_AGE
                      ) {
                        toast.warning(
                          `Child age must be between 91 days and ${BAJAJ_FULL_LIMITS.CHILD_MAX_AGE} years.`
                        );
                      }
                    }
                    onMemberChange(index, {
                      dob: nextDob,
                      age: derivedAge || "",
                    });
                  }}
                  placeholder="DD-MM-YYYY"
                  error={Boolean(errors[`${errPrefix}.dob`])}
                />
                <FormFieldError message={errors[`${errPrefix}.dob`]} />
              </div>

              <div data-error-key={`${errPrefix}.gender`}>
                <FormFieldLabel required>Gender</FormFieldLabel>
                <AppSelect
                  options={GENDER_OPTIONS}
                  value={member.gender}
                  onChange={(val) =>
                    onMemberChange(index, { gender: val as BajajFullGender })
                  }
                  placeholder="Select Gender"
                  searchable={false}
                  error={Boolean(errors[`${errPrefix}.gender`])}
                />
                <FormFieldError message={errors[`${errPrefix}.gender`]} />
              </div>

              <div data-error-key={`${errPrefix}.marital_status`}>
                <FormFieldLabel
                  required={
                    member.is_head ||
                    member.is_proposer ||
                    normalizedRel === "SELF" ||
                    normalizedRel === "SPOUSE"
                  }
                >
                  Marital Status
                </FormFieldLabel>
                <AppSelect
                  options={MARITAL_STATUS_OPTIONS}
                  value={member.marital_status}
                  onChange={(val) =>
                    onMemberChange(index, {
                      marital_status: val as BajajFullMaritalStatus,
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

              <div data-error-key={`${errPrefix}.occupation_code`}>
                <FormFieldLabel required={!isProposerOnly}>
                  Occupation
                </FormFieldLabel>
                <AppSelect
                  options={occupationOptions}
                  value={member.occupation_code}
                  onChange={(val) => {
                    const selectedOpt = occupationOptions.find(
                      (o) => o.value === val
                    );
                    onMemberChange(index, {
                      occupation_code: selectedOpt?.value || val || "",
                      occupation: selectedOpt?.label || "",
                    });
                  }}
                  placeholder="Select Occupation"
                  isLoading={loadingOccupations}
                  error={Boolean(errors[`${errPrefix}.occupation_code`])}
                />
                <FormFieldError
                  message={errors[`${errPrefix}.occupation_code`]}
                />
              </div>

              <div data-error-key={`${errPrefix}.monthly_income`}>
                <FormFieldLabel
                  required={
                    member.is_head ||
                    member.is_proposer ||
                    !isBajajChildRelation(member.relation)
                  }
                >
                  Monthly Income (₹)
                </FormFieldLabel>
                <Input
                  type="text"
                  inputMode="numeric"
                  value={member.monthly_income}
                  onChange={(e) =>
                    onMemberChange(index, {
                      monthly_income: e.target.value.replace(/[^0-9]/g, ""),
                    })
                  }
                  placeholder="e.g. 50000"
                  className={cn(
                    "h-11 rounded-lg border-[var(--input-border)]",
                    errors[`${errPrefix}.monthly_income`] && "border-[#C83E4D]"
                  )}
                />
                {monthlyNum > 0 && (
                  <p className="mt-1 text-[10px] font-medium text-[var(--text-secondary)]">
                    Annual Gross: ₹{(monthlyNum * 12).toLocaleString("en-IN")}
                  </p>
                )}
                <FormFieldError
                  message={errors[`${errPrefix}.monthly_income`]}
                />
              </div>

              {familyType === "INDIVIDUAL" && !isProposerOnly && (
                <div data-error-key={`${errPrefix}.sum_insured`}>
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
                  <FormFieldError
                    message={errors[`${errPrefix}.sum_insured`]}
                  />
                </div>
              )}
            </div>
          </div>

          {/* 2. CONTACT & HEAD DETAILS */}
          <div className="space-y-3">
            <CardSubHeader title="Contact & Head Details" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <div data-error-key={`${errPrefix}.mobile`}>
                <FormFieldLabel required={member.is_head || member.is_proposer}>
                  Mobile Number
                </FormFieldLabel>
                <MobileNumberInput
                  maxLength={10}
                  value={member.mobile}
                  onChange={(e) =>
                    onMemberChange(index, {
                      mobile: e.target.value.replace(/\D/g, "").slice(0, 10),
                    })
                  }
                  placeholder="10-digit mobile"
                  error={errors[`${errPrefix}.mobile`]}
                  className="h-11"
                />
                <FormFieldError message={errors[`${errPrefix}.mobile`]} />
              </div>

              <div data-error-key={`${errPrefix}.alternate_mobile`}>
                <FormFieldLabel required={false}>
                  Alternate Mobile
                </FormFieldLabel>
                <MobileNumberInput
                  maxLength={10}
                  value={member.alternate_mobile}
                  onChange={(e) =>
                    onMemberChange(index, {
                      alternate_mobile: e.target.value
                        .replace(/\D/g, "")
                        .slice(0, 10),
                    })
                  }
                  placeholder="Optional alt. mobile"
                  error={errors[`${errPrefix}.alternate_mobile`]}
                  className="h-11"
                />
                <FormFieldError
                  message={errors[`${errPrefix}.alternate_mobile`]}
                />
              </div>

              <div data-error-key={`${errPrefix}.email`}>
                <FormFieldLabel required={false}>Email Address</FormFieldLabel>
                <Input
                  type="email"
                  value={member.email}
                  onChange={(e) =>
                    onMemberChange(index, { email: e.target.value })
                  }
                  placeholder="Optional email address"
                  className={cn(
                    "h-11 rounded-lg border-[var(--input-border)]",
                    errors[`${errPrefix}.email`] && "border-[#C83E4D]"
                  )}
                />
                <FormFieldError message={errors[`${errPrefix}.email`]} />
              </div>
            </div>
          </div>

          {/* 3. PHYSICAL METRICS & LIVE BMI */}
          {!isProposerOnly && (
            <div className="space-y-3">
              <CardSubHeader title="Physical Metrics & Live BMI" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-start">
                <div data-error-key={`${errPrefix}.height`}>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="text-xs font-semibold text-[var(--text-primary)]">
                      {heightUnit === "cm"
                        ? "Height (cm)"
                        : "Height (Feet & Inches)"}{" "}
                      <span className="text-[var(--error)]">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={toggleHeightUnit}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0b7ac0] dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      <Ruler className="h-3 w-3" />
                      {heightUnit === "cm" ? "Use ft / in" : "Use cm"}
                    </button>
                  </div>

                  {heightUnit === "cm" ? (
                    <Input
                      type="text"
                      inputMode="decimal"
                      value={member.height}
                      onChange={(e) => {
                        const h = e.target.value.replace(/[^0-9.]/g, "");
                        const nextBmi = getBmiStateForMember({
                          height: h,
                          weight: member.weight,
                          dob: member.dob,
                        });
                        onMemberChange(index, {
                          height: h,
                          bmi: nextBmi?.bmi || "",
                        });
                      }}
                      placeholder="HEIGHT IN CM"
                      className={cn(
                        "h-11 rounded-lg border-[var(--input-border)]",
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
                          placeholder="Feet"
                          className={cn(
                            "h-11 rounded-lg border-[var(--input-border)] pr-8",
                            errors[`${errPrefix}.height`] && "border-[#C83E4D]"
                          )}
                        />
                        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-[var(--text-secondary)]">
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
                          placeholder="Inch"
                          className={cn(
                            "h-11 rounded-lg border-[var(--input-border)] pr-8",
                            errors[`${errPrefix}.height`] && "border-[#C83E4D]"
                          )}
                        />
                        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-[var(--text-secondary)]">
                          in
                        </span>
                      </div>
                    </div>
                  )}
                  <FormFieldError message={errors[`${errPrefix}.height`]} />
                </div>

                <div data-error-key={`${errPrefix}.weight`}>
                  <FormFieldLabel required>Weight (kg)</FormFieldLabel>
                  <Input
                    type="text"
                    inputMode="decimal"
                    value={member.weight}
                    onChange={(e) => {
                      const w = e.target.value.replace(/[^0-9.]/g, "");
                      const nextBmi = getBmiStateForMember({
                        height: member.height,
                        weight: w,
                        dob: member.dob,
                      });
                      onMemberChange(index, {
                        weight: w,
                        bmi: nextBmi?.bmi || "",
                      });
                    }}
                    placeholder="WEIGHT IN KG"
                    className={cn(
                      "h-11 rounded-lg border-[var(--input-border)]",
                      errors[`${errPrefix}.weight`] && "border-[#C83E4D]"
                    )}
                  />
                  <FormFieldError message={errors[`${errPrefix}.weight`]} />
                </div>

                <div className="pt-6">
                  {debouncedBmi ? (
                    <div
                      className={cn(
                        "flex h-11 items-center justify-between rounded-lg border px-3.5 text-xs font-bold shadow-2xs",
                        debouncedBmi.colorClass
                      )}
                    >
                      <span>Live BMI: {debouncedBmi.bmi}</span>
                      <span>{debouncedBmi.category}</span>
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

          {/* 4. LIFESTYLE HABITS */}
          {!isProposerOnly && (
            <div className="space-y-3">
              <CardSubHeader title="Lifestyle Habits" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label
                  className={cn(
                    "flex items-center gap-3 rounded-xl border px-4 py-3 cursor-pointer transition-colors",
                    member.is_smoking
                      ? "border-[#0b7ac0] bg-[#0b7ac0]/8 dark:bg-sky-950/40"
                      : "border-[var(--input-border)] bg-[var(--surface)] hover:border-[#0b7ac0]/50"
                  )}
                >
                  <Checkbox
                    checked={member.is_smoking}
                    onCheckedChange={(checked) =>
                      onMemberChange(index, { is_smoking: Boolean(checked) })
                    }
                  />
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Smoking Habit
                  </span>
                </label>

                <label
                  className={cn(
                    "flex items-center gap-3 rounded-xl border px-4 py-3 cursor-pointer transition-colors",
                    member.is_tobacco
                      ? "border-[#0b7ac0] bg-[#0b7ac0]/8 dark:bg-sky-950/40"
                      : "border-[var(--input-border)] bg-[var(--surface)] hover:border-[#0b7ac0]/50"
                  )}
                >
                  <Checkbox
                    checked={member.is_tobacco}
                    onCheckedChange={(checked) =>
                      onMemberChange(index, { is_tobacco: Boolean(checked) })
                    }
                  />
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Tobacco / Gutkha Habit
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* 5. MEMBER-LEVEL RIDERS & MEDICAL CONDITIONS (INDIVIDUAL MODE) */}
          {familyType === "INDIVIDUAL" &&
            !isProposerOnly &&
            visibleMemberRiders.length > 0 && (
              <div className="space-y-3 pt-1 border-t border-[var(--border)]/70">
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#0b7ac0] dark:text-sky-400" />
                    <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-[#0b7ac0] dark:text-sky-400">
                      Member Riders &amp; Add-Ons
                    </h4>
                  </div>
                  {isOver55 && (
                    <span className="rounded-full border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                      Age &gt; 55 yrs: Insta Shield disabled
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {[...visibleMemberRiders]
                    .sort((a, b) => a.name.localeCompare(b.name))
                    .map((rider) => {
                      const locked = isLockedDefaultBajajFullRider(
                        rider,
                        isPlanNine
                      );
                      const isExtMedical = isExternalMedicalAidRider(rider);
                      const isInsta =
                        rider.flagKey === "instaShield" ||
                        rider.name.toLowerCase().includes("insta");
                      const disabledByAge = isInsta && isOver55;
                      const checked =
                        locked ||
                        (!disabledByAge &&
                          member.selected_riders.includes(rider.uuid));

                      return (
                        <div
                          key={rider.uuid}
                          onClick={() => {
                            if (!locked && !disabledByAge) {
                              onMemberRiderToggle(index, rider);
                            }
                          }}
                          className={cn(
                            "flex items-start justify-between gap-2.5 rounded-xl border bg-[var(--surface)] px-3.5 py-3 transition-colors",
                            locked || disabledByAge
                              ? "cursor-default opacity-85"
                              : "cursor-pointer",
                            checked
                              ? "border-[#0284C7] ring-1 ring-[#0284C7]/20"
                              : "border-[var(--border)] hover:border-[#93C5FD]"
                          )}
                        >
                          <div className="flex-1 min-w-0 space-y-1">
                            <span className="block text-xs font-semibold text-[var(--text-primary)] leading-snug break-words">
                              {rider.name}
                            </span>
                            {(locked || isExtMedical) && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                {locked && (
                                  <span className="inline-block rounded bg-[#0284C7] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                                    INCLUDED
                                  </span>
                                )}
                                {isExtMedical && (
                                  <span className="text-[10px] font-semibold text-[#0277BD] dark:text-sky-300">
                                    {formatExternalMedicalAidDisplay(
                                      member.sum_insured
                                    )}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                          <div
                            className="shrink-0 pt-0.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Switch
                              checked={checked}
                              disabled={locked || disabledByAge}
                              onCheckedChange={() => {
                                if (!locked && !disabledByAge) {
                                  onMemberRiderToggle(index, rider);
                                }
                              }}
                              className="data-[state=checked]:bg-[#0284C7] disabled:opacity-100"
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>

                {/* Member Medical Conditions — Shown ONLY when Insta Shield is clicked/enabled */}
                {isMemberInstaShieldEnabled && (
                  <div className="pt-2 space-y-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                      <HeartPulse className="h-3.5 w-3.5 text-[#0277BD]" />
                      <span>Member Medical Conditions (Insta Shield):</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {MEDICAL_CONDITION_ITEMS.map((item) => {
                        const active = member.medical_conditions[item.key];
                        return (
                          <label
                            key={item.key}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer",
                              active
                                ? "border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300"
                                : "border-[var(--input-border)] bg-[var(--surface)] text-[var(--text-body)]"
                            )}
                          >
                            <Checkbox
                              checked={active}
                              onCheckedChange={(val) =>
                                onMemberMedicalChange(
                                  index,
                                  item.key,
                                  Boolean(val)
                                )
                              }
                            />
                            <span>{item.label}</span>
                          </label>
                        );
                      })}
                      <label
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer",
                          member.medical_conditions.noneOfTheAbove
                            ? "border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300"
                            : "border-[var(--input-border)] bg-[var(--surface)] text-[var(--text-body)]"
                        )}
                      >
                        <Checkbox
                          checked={member.medical_conditions.noneOfTheAbove}
                          onCheckedChange={(val) =>
                            onMemberMedicalChange(
                              index,
                              "noneOfTheAbove",
                              Boolean(val)
                            )
                          }
                        />
                        <span>None of the Above</span>
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )}

          {/* 5B. FLOATER MEMBER-WISE INSTA SHIELD & MEDICAL CONDITIONS */}
          {familyType === "FAMILY" &&
            !isProposerOnly &&
            memberInstaRider && (
              <div className="space-y-3 pt-1 border-t border-[var(--border)]/70">
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <div className="flex items-center gap-2">
                    <HeartPulse className="h-4 w-4 text-[#0b7ac0] dark:text-sky-400" />
                    <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-[#0b7ac0] dark:text-sky-400">
                      Member Insta Shield &amp; Medical Declaration
                    </h4>
                  </div>
                  {isOver55 && (
                    <span className="rounded-full border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                      Age &gt; 55 yrs: Insta Shield disabled
                    </span>
                  )}
                </div>

                <div
                  onClick={() => {
                    if (!isOver55) {
                      onMemberRiderToggle(index, memberInstaRider);
                    }
                  }}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-xl border bg-[var(--surface)] px-3.5 py-2.5 transition-colors",
                    isOver55 ? "cursor-not-allowed opacity-75" : "cursor-pointer",
                    isMemberInstaShieldEnabled
                      ? "border-[#0284C7] ring-1 ring-[#0284C7]/20"
                      : "border-[var(--border)] hover:border-[#93C5FD]"
                  )}
                >
                  <div className="min-w-0">
                    <span className="block text-xs font-semibold text-[var(--text-primary)]">
                      {memberInstaRider.name}
                    </span>
                    <span className="block text-[10.5px] text-[var(--text-secondary)]">
                      Toggle per insured member (Age &le; 55 yrs)
                    </span>
                  </div>
                  <div
                    className="shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Switch
                      checked={isMemberInstaShieldEnabled}
                      disabled={isOver55}
                      onCheckedChange={() => {
                        if (!isOver55) {
                          onMemberRiderToggle(index, memberInstaRider);
                        }
                      }}
                      className="data-[state=checked]:bg-[#0284C7]"
                    />
                  </div>
                </div>

                {isMemberInstaShieldEnabled && (
                  <div className="pt-1 space-y-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                      <HeartPulse className="h-3.5 w-3.5 text-[#0277BD]" />
                      <span>Member Medical Conditions (Insta Shield):</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {MEDICAL_CONDITION_ITEMS.map((item) => {
                        const active = member.medical_conditions[item.key];
                        return (
                          <label
                            key={item.key}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer",
                              active
                                ? "border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300"
                                : "border-[var(--input-border)] bg-[var(--surface)] text-[var(--text-body)]"
                            )}
                          >
                            <Checkbox
                              checked={active}
                              onCheckedChange={(val) =>
                                onMemberMedicalChange(
                                  index,
                                  item.key,
                                  Boolean(val)
                                )
                              }
                            />
                            <span>{item.label}</span>
                          </label>
                        );
                      })}
                      <label
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer",
                          member.medical_conditions.noneOfTheAbove
                            ? "border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300"
                            : "border-[var(--input-border)] bg-[var(--surface)] text-[var(--text-body)]"
                        )}
                      >
                        <Checkbox
                          checked={member.medical_conditions.noneOfTheAbove}
                          onCheckedChange={(val) =>
                            onMemberMedicalChange(
                              index,
                              "noneOfTheAbove",
                              Boolean(val)
                            )
                          }
                        />
                        <span>None of the Above</span>
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )}
        </div>
      )}
    </div>
  );
}
