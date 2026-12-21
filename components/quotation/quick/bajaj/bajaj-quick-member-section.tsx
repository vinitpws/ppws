"use client";

import React, { useState } from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { Input } from "@/components/ui/input";
import { DobInput } from "@/components/ui/dob-input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { AppSelect, type AppSelectOption } from "@/components/ui/app-select";
import {
  FormFieldError,
  FormFieldLabel,
  FormSectionCard,
} from "@/components/ui/form-primitives";
import {
  ageFromDob,
  ageInDaysFromDob,
  BAJAJ_CHILD_MAX_AGE,
  BAJAJ_CHILD_MIN_DAYS,
  BAJAJ_MAX_MEMBERS,
  getAllowedRelationOptionsForMember,
  inferBajajGender,
  isBajajChildRelation,
  parseStrictDob,
} from "@/components/quotation/quick/bajaj/bajaj-quick-validation";
import { cn } from "@/lib/utils";
import type {
  BajajFamilyType,
  BajajQuickMemberForm,
} from "@/types/quick-quotation";
import { Plus, Trash2, User, Users } from "lucide-react";
import { toast } from "sonner";

interface BajajQuickMemberSectionProps {
  familyType: BajajFamilyType;
  includeNames?: boolean;
  onToggleIncludeNames?: (checked: boolean) => void;
  members: BajajQuickMemberForm[];
  sumInsuredOptions: AppSelectOption[];
  loadingSumInsured?: boolean;
  errors: Record<string, string>;
  onAddMember: () => void;
  onRemoveMember: (index: number) => void;
  onMemberChange: (index: number, patch: Partial<BajajQuickMemberForm>) => void;
}

function warnIfInvalidChildDob(relation: string, dob: string) {
  if (dob.trim().length !== 10 || !isBajajChildRelation(relation)) {
    return;
  }
  const strictDate = parseStrictDob(dob);
  const days = ageInDaysFromDob(dob);
  const yrs = Number(ageFromDob(dob));
  if (
    !strictDate ||
    days === null ||
    days < BAJAJ_CHILD_MIN_DAYS ||
    yrs > BAJAJ_CHILD_MAX_AGE
  ) {
    toast.warning(
      `Son/Daughter age must be between 3 months (91 days) and ${BAJAJ_CHILD_MAX_AGE} years.`
    );
  }
}

interface BajajMemberCardItemProps {
  member: BajajQuickMemberForm;
  members: BajajQuickMemberForm[];
  index: number;
  totalMembers: number;
  familyType: BajajFamilyType;
  includeNames: boolean;
  sumInsuredOptions: AppSelectOption[];
  loadingSumInsured: boolean;
  errors: Record<string, string>;
  onMemberChange: (index: number, patch: Partial<BajajQuickMemberForm>) => void;
  onRemoveMember: (index: number) => void;
}

function BajajMemberCardItem({
  member,
  members,
  index,
  totalMembers,
  familyType,
  includeNames,
  sumInsuredOptions,
  loadingSumInsured,
  errors,
  onMemberChange,
  onRemoveMember,
}: BajajMemberCardItemProps) {
  const isPresent = useIsPresent();
  const errPrefix = `members.${index}`;

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-2xs",
        !isPresent && "pointer-events-none select-none"
      )}
    >
      {/* Card Header */}
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border-light)] bg-[var(--surface)] px-3.5 sm:px-4 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#205F99] text-xs font-bold text-white">
            <User className="h-3.5 w-3.5" />
          </span>
          <div className="flex items-center flex-wrap gap-1.5 min-w-0">
            <span className="text-xs font-bold uppercase tracking-wide text-[var(--text-primary)] truncate">
              {includeNames && member.name.trim()
                ? member.name
                : `Member #${index + 1}`}
            </span>
            <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-semibold text-[#205F99] dark:text-sky-300">
              {member.relation || "SELF"}
            </span>
          </div>
        </div>

        {totalMembers > 1 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={!isPresent}
            onClick={() => {
              if (!isPresent) return;
              onRemoveMember(index);
            }}
            className="h-7 gap-1 px-2 text-xs text-[#C83E4D] hover:bg-rose-100 hover:text-[#A32937]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove
          </Button>
        )}
      </div>

      {/* Member Fields (Responsive Grid for Mobile & 13" MacBook) */}
      <div className="p-3.5 sm:p-4 2xl:p-5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
          {includeNames && (
            <div>
              <FormFieldLabel required>Member Name</FormFieldLabel>
              <Input
                type="text"
                value={member.name}
                placeholder={`Enter member ${index + 1} name`}
                onChange={(e) =>
                  onMemberChange(index, { name: e.target.value })
                }
                className={cn(
                  "h-11 w-full rounded-lg border-[#CBD5E1] uppercase",
                  errors[`${errPrefix}.name`] && "border-[#C83E4D]"
                )}
              />
              <FormFieldError message={errors[`${errPrefix}.name`]} />
            </div>
          )}

          <div>
            <FormFieldLabel required>Relation</FormFieldLabel>
            <AppSelect
              options={getAllowedRelationOptionsForMember(index, members)}
              value={member.relation}
              onChange={(val) => {
                warnIfInvalidChildDob(val, member.dob);
                onMemberChange(index, {
                  relation: val,
                  gender: inferBajajGender(val),
                });
              }}
              placeholder="Select relation"
              searchable={false}
              error={Boolean(errors[`${errPrefix}.relation`])}
            />
            <FormFieldError message={errors[`${errPrefix}.relation`]} />
          </div>

          <div>
            <FormFieldLabel required>Date of Birth (DD-MM-YYYY)</FormFieldLabel>
            <DobInput
              value={member.dob}
              onChange={(nextDob) => {
                const derivedAge = ageFromDob(nextDob);
                warnIfInvalidChildDob(member.relation, nextDob);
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

          {familyType === "INDIVIDUAL" && (
            <div>
              <FormFieldLabel required>Member Sum Insured</FormFieldLabel>
              <AppSelect
                options={sumInsuredOptions}
                value={member.sum_insured}
                onChange={(val) =>
                  onMemberChange(index, { sum_insured: val })
                }
                placeholder="Select cover"
                isLoading={loadingSumInsured}
                error={Boolean(errors[`${errPrefix}.sum_insured`])}
              />
              <FormFieldError message={errors[`${errPrefix}.sum_insured`]} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function BajajQuickMemberSection({
  familyType,
  includeNames: controlledIncludeNames,
  onToggleIncludeNames,
  members,
  sumInsuredOptions,
  loadingSumInsured = false,
  errors,
  onAddMember,
  onRemoveMember,
  onMemberChange,
}: BajajQuickMemberSectionProps) {
  const [localIncludeNames, setLocalIncludeNames] = useState(false);
  const includeNames = controlledIncludeNames ?? localIncludeNames;
  const setIncludeNames = (checked: boolean) => {
    setLocalIncludeNames(checked);
    onToggleIncludeNames?.(checked);
  };

  return (
    <FormSectionCard
      title="3. Members Details"
      description="Configure insured member relations, ages, and dates of birth."
      icon={Users}
      brandTone="blue"
    >
      {/* Bajaj Brand Toolbar Header */}
      <div className="mb-3.5 sm:mb-4 flex flex-nowrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 sm:px-4 py-2.5">
        <label className="inline-flex items-center gap-2 text-[11.5px] sm:text-xs font-semibold text-[var(--text-primary)] cursor-pointer select-none min-w-0 truncate">
          <Checkbox
            checked={includeNames}
            onCheckedChange={(checked) => setIncludeNames(Boolean(checked))}
            className="border-[#205F99]/60 data-[state=checked]:bg-[#205F99] data-[state=checked]:border-[#205F99] shrink-0"
          />
          <span className="truncate">Include Member Names</span>
        </label>
        <Button
          type="button"
          variant="blue"
          size="sm"
          disabled={members.length >= BAJAJ_MAX_MEMBERS}
          onClick={onAddMember}
          className="h-8 px-2.5 sm:px-3 text-[11.5px] sm:text-xs gap-1 sm:gap-1.5 font-semibold shadow-2xs shrink-0 whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5 shrink-0" />
          Add Member ({members.length}/{BAJAJ_MAX_MEMBERS})
        </Button>
      </div>

      {/* Member Cards with Smooth Minimize Exit & Layout Repositioning */}
      <div className="relative space-y-4">
        <AnimatePresence mode="popLayout" initial={false}>
          {members
            .map((member, idx) => ({ member, idx }))
            .reverse()
            .map(({ member, idx }) => (
              <motion.div
                key={member.id}
                layout
                initial={{ opacity: 0, y: -12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{
                  opacity: 0,
                  scale: 0.9,
                  y: 18,
                  transition: {
                    duration: 0.36,
                    ease: [0.4, 0, 0.2, 1],
                  },
                }}
                transition={{
                  duration: 0.32,
                  ease: [0.22, 1, 0.36, 1],
                  layout: {
                    duration: 0.36,
                    ease: [0.22, 1, 0.36, 1],
                  },
                }}
                style={{ transformOrigin: "center top" }}
              >
                <BajajMemberCardItem
                  member={member}
                  members={members}
                  index={idx}
                  totalMembers={members.length}
                  familyType={familyType}
                  includeNames={includeNames}
                  sumInsuredOptions={sumInsuredOptions}
                  loadingSumInsured={loadingSumInsured}
                  errors={errors}
                  onMemberChange={onMemberChange}
                  onRemoveMember={onRemoveMember}
                />
              </motion.div>
            ))}
        </AnimatePresence>
      </div>
      <FormFieldError message={errors.members} />
    </FormSectionCard>
  );
}
