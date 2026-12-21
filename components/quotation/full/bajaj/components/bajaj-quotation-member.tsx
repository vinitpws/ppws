"use client";

import React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { type AppSelectOption } from "@/components/ui/app-select";
import {
  FormFieldError,
  FormSectionCard,
} from "@/components/ui/form-primitives";
import { BajajMemberCard } from "@/components/quotation/full/bajaj/components/bajaj-member-card";
import { BAJAJ_FULL_LIMITS } from "@/components/quotation/full/bajaj/bajaj-full.constants";
import type {
  BajajFullFamilyType,
  BajajFullMemberForm,
  BajajMedicalConditions,
} from "@/types/full-quotation";
import type { BajajRiderOption } from "@/types/quick-quotation";
import { Plus, Users } from "lucide-react";

interface BajajQuotationMemberProps {
  familyType: BajajFullFamilyType;
  isPlanNine?: boolean;
  selfCovered: boolean;
  members: BajajFullMemberForm[];
  sumInsuredOptions: AppSelectOption[];
  occupationOptions: AppSelectOption[];
  loadingSumInsured?: boolean;
  loadingOccupations?: boolean;
  riders: BajajRiderOption[];
  expandedMap: Record<number, boolean>;
  errors: Record<string, string>;
  onToggleSelfCovered: (checked: boolean) => void;
  onAddMember: () => void;
  onRemoveMember: (index: number) => void;
  onToggleExpand: (memberId: number) => void;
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
}

export function BajajQuotationMember({
  familyType,
  isPlanNine = true,
  selfCovered,
  members,
  sumInsuredOptions,
  occupationOptions,
  loadingSumInsured = false,
  loadingOccupations = false,
  riders,
  expandedMap,
  errors,
  onToggleSelfCovered,
  onAddMember,
  onRemoveMember,
  onToggleExpand,
  onMemberChange,
  onMemberRiderToggle,
  onMemberMedicalChange,
  onSetHead,
}: BajajQuotationMemberProps) {
  const minFloaterMembers = selfCovered ? 2 : 3;

  return (
    <FormSectionCard
      title="3. Members Details"
      description="Configure insured member personal details, occupation, income, physical vitals, and riders."
      icon={Users}
      brandTone="blue"
    >
      {/* Bajaj Brand Toolbar Header */}
      <div className="mb-3.5 sm:mb-4 flex flex-nowrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 sm:px-4 py-2.5">
        <label className="inline-flex items-center gap-2 text-[11.5px] sm:text-xs font-semibold text-[var(--text-primary)] cursor-pointer select-none min-w-0">
          <Checkbox
            checked={selfCovered}
            onCheckedChange={(checked) => onToggleSelfCovered(Boolean(checked))}
            className="border-[#205F99]/60 data-[state=checked]:bg-[#205F99] data-[state=checked]:border-[#205F99] shrink-0"
          />
          <span className="truncate">Self Covered</span>
        </label>

        <Button
          type="button"
          variant="blue"
          size="sm"
          disabled={members.length >= BAJAJ_FULL_LIMITS.MAX_MEMBERS}
          onClick={onAddMember}
          className="h-8 px-2.5 sm:px-3 text-[11.5px] sm:text-xs gap-1 sm:gap-1.5 font-semibold shadow-2xs shrink-0 whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5 shrink-0" />
          Add Member ({members.length}/{BAJAJ_FULL_LIMITS.MAX_MEMBERS})
        </Button>
      </div>

      {!errors.members &&
        familyType === "FAMILY" &&
        members.length < minFloaterMembers && (
          <div className="mb-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/30 px-4 py-2.5 text-xs font-medium text-amber-800 dark:text-amber-300">
            {selfCovered
              ? "Family Floater requires at least 2 members. Click Add Member to continue."
              : "Proposer-only Family Floater requires at least 3 members (1 Proposer + 2 insured members)."}
          </div>
        )}

      {/* Member Cards with Smooth Minimize Exit & Layout Repositioning */}
      <div className="relative space-y-4">
        <AnimatePresence mode="popLayout" initial={false}>
          {members
            .map((member, index) => ({ member, index }))
            .reverse()
            .map(({ member, index }) => (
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
                <BajajMemberCard
                  member={member}
                  members={members}
                  index={index}
                  totalMembers={members.length}
                  familyType={familyType}
                  isPlanNine={isPlanNine}
                  selfCovered={selfCovered}
                  sumInsuredOptions={sumInsuredOptions}
                  occupationOptions={occupationOptions}
                  loadingSumInsured={loadingSumInsured}
                  loadingOccupations={loadingOccupations}
                  riders={riders}
                  errors={errors}
                  expanded={expandedMap[member.id] ?? true}
                  onToggleExpand={() => onToggleExpand(member.id)}
                  onMemberChange={onMemberChange}
                  onMemberRiderToggle={onMemberRiderToggle}
                  onMemberMedicalChange={onMemberMedicalChange}
                  onSetHead={onSetHead}
                  onRemoveMember={onRemoveMember}
                />
              </motion.div>
            ))}
        </AnimatePresence>
      </div>

      <div data-error-key="members">
        <FormFieldError message={errors.members} />
      </div>
    </FormSectionCard>
  );
}
