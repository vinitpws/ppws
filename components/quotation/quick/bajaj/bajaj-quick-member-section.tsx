"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { AppSelect, type AppSelectOption } from "@/components/ui/app-select";
import {
  FormFieldError,
  FormFieldLabel,
  FormSectionCard,
} from "@/components/ui/form-primitives";
import {
  BAJAJ_RELATION_OPTIONS,
  dobFromAge,
} from "@/components/quotation/quick/bajaj/bajaj-quick-validation";
import { cn } from "@/lib/utils";
import type {
  BajajFamilyType,
  BajajQuickMemberForm,
  BajajRiderOption,
} from "@/types/quick-quotation";
import { Plus, ShieldCheck, Trash2, User, Users } from "lucide-react";

interface BajajQuickMemberSectionProps {
  familyType: BajajFamilyType;
  members: BajajQuickMemberForm[];
  sumInsuredOptions: AppSelectOption[];
  loadingSumInsured?: boolean;
  riders: BajajRiderOption[];
  loadingRiders?: boolean;
  selectedRiders: string[];
  errors: Record<string, string>;
  onAddMember: () => void;
  onRemoveMember: (index: number) => void;
  onMemberChange: (index: number, patch: Partial<BajajQuickMemberForm>) => void;
  onToggleRider: (rider: BajajRiderOption) => void;
}

export function BajajQuickMemberSection({
  familyType,
  members,
  sumInsuredOptions,
  loadingSumInsured = false,
  riders,
  loadingRiders = false,
  selectedRiders,
  errors,
  onAddMember,
  onRemoveMember,
  onMemberChange,
  onToggleRider,
}: BajajQuickMemberSectionProps) {
  return (
    <div className="space-y-6">
      {/* Members Card */}
      <FormSectionCard
        title="3. Insured Members Details"
        description="Configure member age/DOB, gender, and relation."
        icon={Users}
      >
        <div className="mb-4 flex justify-end">
          <Button
            type="button"
            size="sm"
            onClick={onAddMember}
            className="gap-1.5 bg-[#205F99] hover:bg-[#174875] text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Member
          </Button>
        </div>
        <div className="space-y-4">
          {members
            .map((member, idx) => ({ member, idx }))
            .reverse()
            .map(({ member, idx }) => {
              const errPrefix = `members.${idx}`;
            return (
              <div
                key={member.id}
                className="overflow-hidden rounded-xl border border-[#E2E8F0] border-l-4 border-l-[#205F99] bg-white shadow-2xs"
              >
                <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] bg-[#EAF3FA]/80 px-4 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#205F99] text-white">
                      <User className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-xs font-bold uppercase tracking-wide text-[#173F5F]">
                      Member #{idx + 1}
                    </span>
                    <span className="rounded-full border border-[#BFDBFE] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#205F99]">
                      {member.relation || "SELF"}
                    </span>
                  </div>

                  {members.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => onRemoveMember(idx)}
                      className="h-7 gap-1 px-2 text-xs text-[#C83E4D] hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </Button>
                  )}
                </div>

                <div className="p-4 sm:p-5 space-y-3">


                  <div className="flex flex-wrap items-start gap-4">
                    <div className="w-full sm:w-[270px]">
                      <FormFieldLabel required>Relation</FormFieldLabel>
                      <AppSelect
                        options={BAJAJ_RELATION_OPTIONS}
                        value={member.relation}
                        onChange={(val) =>
                          onMemberChange(idx, {
                            relation: val,
                            gender:
                              val === "SPOU" || val === "DAUG" || val === "MOTH"
                                ? "F"
                                : "M",
                          })
                        }
                        placeholder="Relation"
                        searchable={false}
                        error={Boolean(errors[`${errPrefix}.relation`])}
                      />
                      <FormFieldError message={errors[`${errPrefix}.relation`]} />
                    </div>

                    <div className="w-full sm:w-[270px]">
                      <FormFieldLabel required>Age (Years)</FormFieldLabel>
                      <Input
                        type="text"
                        inputMode="numeric"
                        maxLength={3}
                        value={member.age}
                        onChange={(e) => {
                          const ageVal = e.target.value.replace(/\D/g, "").slice(0, 3);
                          onMemberChange(idx, {
                            age: ageVal,
                            dob: dobFromAge(ageVal),
                          });
                        }}
                        placeholder="Enter age"
                        className="h-11 rounded-lg border-[#CBD5E1]"
                      />
                      <FormFieldError message={errors[`${errPrefix}.age`]} />
                    </div>

                    <div className="w-full sm:w-[270px]">
                      <FormFieldLabel>Date of Birth (DD/MM/YYYY)</FormFieldLabel>
                      <Input
                        type="text"
                        value={member.dob}
                        onChange={(e) =>
                          onMemberChange(idx, { dob: e.target.value })
                        }
                        placeholder="DD/MM/YYYY"
                        className="h-11 rounded-lg border-[#CBD5E1]"
                      />
                    </div>

                    {familyType === "INDIVIDUAL" && (
                      <div className="w-full sm:w-[270px]">
                        <FormFieldLabel required>Member Sum Insured</FormFieldLabel>
                        <AppSelect
                          options={sumInsuredOptions}
                          value={member.sum_insured}
                          onChange={(val) =>
                            onMemberChange(idx, { sum_insured: val })
                          }
                          placeholder="Select cover"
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
              </div>
            );
          })}
        </div>
        <FormFieldError message={errors.members} />
      </FormSectionCard>

      {/* Riders / Add-Ons Card */}
      <FormSectionCard
        title="4. Bajaj Riders & Optional Add-Ons"
        description="Optional riders fetched dynamically for the chosen Bajaj sub-product."
        icon={ShieldCheck}
      >
        {loadingRiders ? (
          <p className="text-xs text-[#64748B]">Loading available riders...</p>
        ) : riders.length === 0 ? (
          <p className="text-xs text-[#64748B]">
            Select a Sub Product above to view available riders and add-ons.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {riders.map((rider) => {
              const checked = selectedRiders.includes(rider.uuid);
              return (
                <label
                  key={rider.uuid}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors",
                    checked
                      ? "border-[#205F99] bg-[#EAF3FA]"
                      : "border-[#E2E8F0] bg-white hover:border-[#CBD5E1]"
                  )}
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={() => onToggleRider(rider)}
                    className="mt-0.5"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#205F99]" />
                      <span className="text-xs font-bold text-[#173F5F]">
                        {rider.name}
                      </span>
                    </div>
                    {rider.description && (
                      <p className="mt-0.5 text-[11px] text-[#64748B] line-clamp-2">
                        {rider.description}
                      </p>
                    )}
                  </div>
                </label>
              );
            })}
          </div>
        )}
      </FormSectionCard>
    </div>
  );
}
