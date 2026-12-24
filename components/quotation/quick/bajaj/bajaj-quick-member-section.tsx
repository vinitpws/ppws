"use client";

import React, { useState } from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { AppSelect, type AppSelectOption } from "@/components/ui/app-select";
import {
  FormFieldError,
  FormFieldLabel,
  FormSectionCard,
} from "@/components/ui/form-primitives";
import { FieldInfoTooltip } from "@/components/ui/field-info-tooltip";
import {
  ageFromDob,
  BAJAJ_CHILD_MAX_AGE,
  BAJAJ_MAX_MEMBERS,
  getAllowedRelationOptionsForMember,
  inferBajajGender,
  isChildRelation,
} from "@/components/quotation/quick/bajaj/bajaj-quick-validation";
import { cn } from "@/lib/utils";
import type {
  BajajFamilyType,
  BajajQuickMemberForm,
} from "@/types/quick-quotation";
import { AlertCircle, Plus, Trash2, User, Users } from "lucide-react";
import { toast } from "sonner";

interface BajajQuickMemberSectionProps {
  familyType: BajajFamilyType;
  selfCovered?: boolean;
  onToggleSelfCovered?: (checked: boolean) => void;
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

/**
 * Resolves a member field error across dot (`members.0.dob`), bracket (`members[0].dob`),
 * and id-keyed (`members.<id>.dob`) error formats.
 */
function getMemberFieldError(
  errors: Record<string, string>,
  index: number,
  field: string,
  memberId?: string
): string | undefined {
  return (
    errors[`members.${index}.${field}`] ||
    errors[`members[${index}].${field}`] ||
    (memberId ? errors[`members.${memberId}.${field}`] : undefined)
  );
}

function warnIfInvalidChildAge(relation: string, ageVal: string) {
  const trimmed = ageVal.trim();
  if (!trimmed || !isChildRelation(relation)) {
    return;
  }
  const yrs = Number(trimmed);
  if (!Number.isFinite(yrs) || yrs < 0 || yrs > BAJAJ_CHILD_MAX_AGE) {
    toast.warning(
      `Son/Daughter age must be between 0 and ${BAJAJ_CHILD_MAX_AGE} years.`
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
  const nameErr =
    getMemberFieldError(errors, index, "name", member.id) ||
    getMemberFieldError(errors, index, "member_name", member.id);
  const relationErr = getMemberFieldError(errors, index, "relation", member.id);
  const dobErr =
    getMemberFieldError(errors, index, "age", member.id) ||
    getMemberFieldError(errors, index, "dob", member.id) ||
    getMemberFieldError(errors, index, "dob_day", member.id);
  const displayAge =
    String(member.age ?? "").trim() !== ""
      ? String(member.age)
      : member.dob
        ? ageFromDob(member.dob)
        : "";
  const siErr = getMemberFieldError(errors, index, "sum_insured", member.id);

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

      {/* Member Fields */}
      <div className="p-3.5 sm:p-4 2xl:p-5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
          {includeNames && (
            <div>
              <FormFieldLabel
                required
                tooltip="Required when Include Member Names is enabled. Minimum 3 characters; letters and spaces only."
                brandTone="blue"
              >
                Member Name
              </FormFieldLabel>
              <Input
                type="text"
                value={member.name}
                placeholder={`Enter member ${index + 1} name`}
                onChange={(e) =>
                  onMemberChange(index, {
                    name: e.target.value,
                    member_name: e.target.value,
                  })
                }
                className={cn(
                  "h-11 w-full rounded-lg border-[#CBD5E1] uppercase",
                  nameErr && "border-[#C83E4D]"
                )}
              />
              <FormFieldError message={nameErr} />
            </div>
          )}

          <div>
            <FormFieldLabel
              required
              tooltip="Only Son, Daughter, Brother, Sister, Grandson, and Granddaughter can be added multiple times. All other relations allow only 1 member."
              brandTone="blue"
            >
              Relation
            </FormFieldLabel>
            <AppSelect
              options={getAllowedRelationOptionsForMember(index, members)}
              value={member.relation}
              onChange={(val) => {
                warnIfInvalidChildAge(val, displayAge);
                onMemberChange(index, {
                  relation: val,
                  gender: inferBajajGender(val),
                });
              }}
              placeholder="Select relation"
              searchable={false}
              error={Boolean(relationErr)}
            />
            <FormFieldError message={relationErr} />
          </div>

          <div>
            <FormFieldLabel
              required
              tooltip="Enter member age in years (0–120). Adults must be 18+ years; Son/Daughter must be 30 or younger. A valid Date of Birth is automatically generated for the quotation payload."
              brandTone="blue"
            >
              Age (Years)
            </FormFieldLabel>
            <Input
              type="text"
              inputMode="numeric"
              maxLength={3}
              value={displayAge}
              placeholder="Enter age (e.g. 28)"
              onChange={(e) => {
                const nextAge = e.target.value.replace(/\D/g, "").slice(0, 3);
                warnIfInvalidChildAge(member.relation, nextAge);
                onMemberChange(index, { age: nextAge });
              }}
              className={cn(
                "h-11 w-full rounded-lg border-[#CBD5E1] tabular-nums",
                dobErr && "border-[#C83E4D]"
              )}
            />
            <FormFieldError message={dobErr} />
          </div>

          {familyType === "INDIVIDUAL" && (
            <div>
              <FormFieldLabel
                required
                tooltip="Required for Individual coverage. Dependent Sum Insured cannot exceed Self Sum Insured."
                brandTone="blue"
              >
                Member Sum Insured
              </FormFieldLabel>
              <AppSelect
                options={sumInsuredOptions}
                value={member.sum_insured}
                onChange={(val) =>
                  onMemberChange(index, { sum_insured: val })
                }
                placeholder="Select cover"
                isLoading={loadingSumInsured}
                error={Boolean(siErr)}
              />
              <FormFieldError message={siErr} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export { BajajMemberCardItem as BajajQuickMemberCard };

export function BajajQuickMemberSection({
  familyType,
  selfCovered = true,
  onToggleSelfCovered,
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
      description="Configure insured member relations, Self Covered option, and member ages."
      icon={Users}
      brandTone="blue"
    >
      {/* Bajaj Brand Toolbar Header */}
      <div className="mb-3.5 sm:mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 sm:px-4 py-2.5">
        <div className="flex items-center justify-between sm:justify-start gap-3 sm:gap-4 min-w-0">
          {onToggleSelfCovered && (
            <div className="inline-flex items-center gap-2 shrink-0 whitespace-nowrap">
              <Switch
                id="bajaj-self-covered-toggle"
                checked={selfCovered}
                onCheckedChange={(checked) =>
                  onToggleSelfCovered(Boolean(checked))
                }
                className="data-[state=checked]:bg-[#205F99]"
              />
              <label
                htmlFor="bajaj-self-covered-toggle"
                className="text-[11.5px] sm:text-xs font-semibold text-[var(--text-primary)] cursor-pointer select-none"
              >
                Self Covered
              </label>
              <FieldInfoTooltip
                title="Self Covered (Proposer Insured)"
                content="When enabled, Floater requires at least 2 members (including Self). When disabled (Proposer Only), Floater requires at least 3 non-Self family members."
                brandTone="blue"
              />
            </div>
          )}

          {onToggleSelfCovered && (
            <span
              aria-hidden="true"
              className="hidden sm:block h-4 w-px bg-[var(--border)] shrink-0"
            />
          )}

          <label className="inline-flex items-center gap-2 text-[11.5px] sm:text-xs font-semibold text-[var(--text-primary)] cursor-pointer select-none shrink-0 whitespace-nowrap">
            <Checkbox
              checked={includeNames}
              onCheckedChange={(checked) => setIncludeNames(Boolean(checked))}
              className="border-[#205F99]/60 data-[state=checked]:bg-[#205F99] data-[state=checked]:border-[#205F99] shrink-0"
            />
            <span>Include Member Names</span>
          </label>
        </div>

        <Button
          type="button"
          variant="blue"
          size="sm"
          disabled={members.length >= BAJAJ_MAX_MEMBERS}
          onClick={onAddMember}
          className="w-full sm:w-auto h-8 px-3 text-[11.5px] sm:text-xs gap-1.5 font-semibold shadow-2xs shrink-0 whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5 shrink-0" />
          Add Member ({members.length}/{BAJAJ_MAX_MEMBERS})
        </Button>
      </div>

      {/* Member Count / Self Covered Error Banner */}
      {errors.members && (
        <div
          role="alert"
          className="mb-3.5 flex items-center gap-2 rounded-xl border border-red-500 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errors.members}</span>
        </div>
      )}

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
