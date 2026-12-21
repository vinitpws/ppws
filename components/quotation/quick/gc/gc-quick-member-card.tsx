"use client";

import React from "react";
import { useIsPresent } from "motion/react";
import { Input } from "@/components/ui/input";
import { AppSelect, type AppSelectOption } from "@/components/ui/app-select";
import { Button } from "@/components/ui/button";
import { FormFieldError, FormFieldLabel } from "@/components/ui/form-primitives";
import {
  GC_AGE_BAND_OPTIONS,
  GC_RELATION_OPTIONS,
  inferGenderFromRelation,
} from "@/components/quotation/quick/gc/gc-quick-validation";
import { cn } from "@/lib/utils";
import type { GCFamilyType, GCQuickMemberForm } from "@/types/quick-quotation";
import { Trash2, User } from "lucide-react";

interface GCQuickMemberCardProps {
  member: GCQuickMemberForm;
  index: number;
  totalMembers: number;
  familyType: GCFamilyType;
  includeNames: boolean;
  sumInsuredOptions: AppSelectOption[];
  isLoadingSumInsured?: boolean;
  errors: Record<string, string>;
  onChange: (index: number, patch: Partial<GCQuickMemberForm>) => void;
  onRemove: (index: number) => void;
}

export function GCQuickMemberCard({
  member,
  index,
  totalMembers,
  familyType,
  includeNames,
  sumInsuredOptions,
  isLoadingSumInsured = false,
  errors,
  onChange,
  onRemove,
}: GCQuickMemberCardProps) {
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
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#C83E4D] text-xs font-bold text-white">
            <User className="h-3.5 w-3.5" />
          </span>
          <div className="flex items-center flex-wrap gap-1.5 min-w-0">
            <span className="text-xs font-bold uppercase tracking-wide text-[var(--text-primary)] truncate">
              {includeNames && member.name.trim()
                ? member.name
                : `Member #${index + 1}`}
            </span>
            <span className="rounded-full bg-[var(--surface)] border border-[var(--border)] px-2 py-0.5 text-[10px] font-semibold text-[#C83E4D] dark:text-rose-300">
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
              onRemove(index);
            }}
            className="h-7 gap-1 px-2 text-xs text-[#C83E4D] hover:bg-rose-100 dark:hover:bg-rose-950/60 hover:text-[#A32937] shrink-0"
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
                onChange={(e) => onChange(index, { name: e.target.value })}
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
              options={GC_RELATION_OPTIONS}
              value={member.relation}
              onChange={(val) =>
                onChange(index, {
                  relation: val,
                  gender: inferGenderFromRelation(val),
                })
              }
              placeholder="Select relation"
              searchable={false}
              error={Boolean(errors[`${errPrefix}.relation`])}
            />
            <FormFieldError message={errors[`${errPrefix}.relation`]} />
          </div>

          <div>
            <FormFieldLabel required>Age Band</FormFieldLabel>
            <AppSelect
              options={GC_AGE_BAND_OPTIONS}
              value={
                GC_AGE_BAND_OPTIONS.some((o) => o.value === member.age)
                  ? member.age
                  : ""
              }
              onChange={(val) => onChange(index, { age: val })}
              placeholder="Select Age Band"
              searchable={false}
              error={Boolean(errors[`${errPrefix}.age`])}
            />
            <FormFieldError message={errors[`${errPrefix}.age`]} />
          </div>

          {familyType === "INDIVIDUAL" && (
            <div>
              <FormFieldLabel required>Member Sum Insured</FormFieldLabel>
              <AppSelect
                options={sumInsuredOptions}
                value={member.sum_insured}
                onChange={(val) => onChange(index, { sum_insured: val })}
                placeholder="Select cover"
                isLoading={isLoadingSumInsured}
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
