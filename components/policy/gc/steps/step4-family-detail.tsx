"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { AppSelect } from "@/components/ui/app-select";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import {
  FormFieldError,
  FormFieldLabel,
} from "@/components/ui/form-primitives";
import { GcDatePartsInput } from "@/components/policy/gc/steps/gc-date-parts-input";
import {
  GcFilePreviewDialog,
  GcFileUploadField,
} from "@/components/policy/gc/steps/gc-file-upload-field";
import {
  GcExistingPolicyDrawer,
  GcMedicalQuestionnaireDialog,
} from "@/components/policy/gc/steps/step4-drawers";
import { GcPedModal } from "@/components/policy/gc/steps/step4-ped-modal";
import {
  computeAgeFromDateParts,
  createEmptyMember,
  createEmptyNominee,
  GENDER_OPTIONS,
  MEMBER_RELATION_OPTIONS,
  NOMINEE_RELATION_OPTIONS,
  normalizeProposalInput,
} from "@/components/policy/gc/gc-proposal.utils";
import {
  isValidAadhaar,
  isValidPan,
  sanitizeAadhaar,
  sanitizePan,
  validatePanField,
} from "@/lib/regex";
import {
  validateAllGcMembers,
  validateGcMember,
  type FieldErrors,
} from "@/components/policy/gc/gc-proposal.validation";
import { useBajajOccupations } from "@/queries/quotation/quotation.queries";
import { useQuotationSumInsuredQuery } from "@/queries/quotation/quick-quotation.queries";
import {
  type GcKycDocType,
  useGcDeleteKycMutation,
  useGcUploadKycMutation,
} from "@/queries/policy/gc-proposal.queries";
import {
  createSampleProposalImageFile,
  getGcStep4MembersAutoFillValues,
  useRegisterAutoFill,
} from "@/helpers/auto-fill.helper";
import type {
  GcDateParts,
  GcExistingPolicyValues,
  GcMedicalQuestionnaire,
  GcPedDetails,
  GcStep4MemberValues,
} from "@/types/gc-proposal";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Mail,
  Plus,
  Stethoscope,
  Trash2,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const YES_NO_OPTIONS = [
  { label: "NO", value: "NO" },
  { label: "YES", value: "YES" },
];

type NomineeAutoFillSnapshot = {
  name: string;
  dob: GcDateParts;
  relation: string;
};

type NomineeManualOverride = {
  name?: boolean;
  dob?: boolean;
  relation?: boolean;
};

function normalizeMemberRelation(relation?: string): string {
  return String(relation || "").trim().toUpperCase();
}

function isSelfMemberRelation(relation?: string): boolean {
  return normalizeMemberRelation(relation) === "SELF";
}

function isSpouseMemberRelation(relation?: string): boolean {
  const rel = normalizeMemberRelation(relation);
  return rel === "SPOU" || rel === "SPOUSE";
}

function getMemberFullNameUpper(member: GcStep4MemberValues): string {
  return [member.first_name, member.middle_name, member.last_name]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" ")
    .toUpperCase();
}

function isEmptyDateParts(parts?: GcDateParts): boolean {
  return !parts || (!parts.day && !parts.month && !parts.year);
}

function areDatePartsEqual(a?: GcDateParts, b?: GcDateParts): boolean {
  return (
    (a?.day || "") === (b?.day || "") &&
    (a?.month || "") === (b?.month || "") &&
    (a?.year || "") === (b?.year || "")
  );
}

interface Step4FamilyDetailProps {
  members: GcStep4MemberValues[];
  subProductUuid: string;
  productName?: string;
  isExistingPolicy: boolean;
  onChangeMembers: (next: GcStep4MemberValues[]) => void;
  onToggleExistingPolicy: (next: boolean) => void;
  onBack: () => void;
  onSaveAndNext: (members: GcStep4MemberValues[]) => Promise<void>;
  onSendUnderwriterEmail: (members: GcStep4MemberValues[]) => Promise<void>;
  onSaveExistingPolicy: (
    members: GcStep4MemberValues[],
    existing: GcExistingPolicyValues
  ) => Promise<void>;
  isSaving: boolean;
}

export function Step4FamilyDetail({
  members,
  subProductUuid,
  productName = "FG HEALTH ABSOLUTE",
  isExistingPolicy,
  onChangeMembers,
  onToggleExistingPolicy,
  onBack,
  onSaveAndNext,
  onSendUnderwriterEmail,
  onSaveExistingPolicy,
  isSaving,
}: Step4FamilyDetailProps) {
  const [openIndex, setOpenIndex] = useState<number>(0);
  const [errorsByIndex, setErrorsByIndex] = useState<
    Record<number, FieldErrors>
  >({});
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  const [pedDrawerIndex, setPedDrawerIndex] = useState<number | null>(null);
  const [mqDrawerIndex, setMqDrawerIndex] = useState<number | null>(null);
  const [existingDrawerOpen, setExistingDrawerOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<{
    url: string;
    title: string;
  } | null>(null);

  const lastAutoNomineeRef = useRef<Record<string, NomineeAutoFillSnapshot>>({});
  const manualNomineeOverrideRef = useRef<Record<string, NomineeManualOverride>>({});
  const onChangeMembersRef = useRef(onChangeMembers);
  onChangeMembersRef.current = onChangeMembers;

  const occupationsQuery = useBajajOccupations();
  const sumInsuredQuery = useQuotationSumInsuredQuery(subProductUuid);
  const uploadKycMutation = useGcUploadKycMutation();
  const deleteKycMutation = useGcDeleteKycMutation();

  const occupationOptions = useMemo(
    () =>
      (occupationsQuery.data ?? []).map((o) => ({
        label: o.label,
        value: o.value,
      })),
    [occupationsQuery.data]
  );

  const sumInsuredOptions = useMemo(
    () =>
      (sumInsuredQuery.data ?? []).map((s) => ({
        label: s.label,
        value: s.value,
      })),
    [sumInsuredQuery.data]
  );

  useRegisterAutoFill({
    id: "gc-policy-step-4",
    label: "GC Step 4 Family Details",
    onFill: async () => {
      const filled = getGcStep4MembersAutoFillValues({
        members,
        occupationOptions,
        sumInsuredOptions,
      });

      const head = filled[0];
      if (
        head &&
        (!head.aadhaar_front_uuid || !head.aadhaar_back_uuid || !head.pan_uuid)
      ) {
        try {
          setUploadingKey("autofill-docs");
          const [frontRes, backRes, panRes] = await Promise.all([
            head.aadhaar_front_uuid
              ? Promise.resolve({
                  uuid: head.aadhaar_front_uuid,
                  url: head.aadhaar_front_url,
                })
              : uploadKycMutation.mutateAsync({
                  file: createSampleProposalImageFile("sample-aadhaar-front.png"),
                  docType: "adhar_front",
                }),
            head.aadhaar_back_uuid
              ? Promise.resolve({
                  uuid: head.aadhaar_back_uuid,
                  url: head.aadhaar_back_url,
                })
              : uploadKycMutation.mutateAsync({
                  file: createSampleProposalImageFile("sample-aadhaar-back.png"),
                  docType: "adhar_back",
                }),
            head.pan_uuid
              ? Promise.resolve({
                  uuid: head.pan_uuid,
                  url: head.pan_url,
                })
              : uploadKycMutation.mutateAsync({
                  file: createSampleProposalImageFile("sample-pan-card.png"),
                  docType: "pan_file",
                }),
          ]);
          filled[0] = {
            ...head,
            aadhaar_front_uuid: frontRes.uuid,
            aadhaar_front_url: frontRes.url,
            aadhaar_back_uuid: backRes.uuid,
            aadhaar_back_url: backRes.url,
            pan_uuid: panRes.uuid,
            pan_url: panRes.url,
          };
        } catch {
          // Keep filled text/select fields even if sample upload fails
        } finally {
          setUploadingKey(null);
        }
      }

      onChangeMembers(filled);
      setErrorsByIndex({});
      toast.success("GC Step 4 member & KYC details auto-filled.");
    },
  });

  const clearMemberError = (mIdx: number, fieldKey: string) => {
    setErrorsByIndex((prev) => {
      const mErrs = prev[mIdx];
      if (!mErrs || !mErrs[fieldKey]) return prev;
      const nextMemberErrs = { ...mErrs };
      delete nextMemberErrs[fieldKey];
      return { ...prev, [mIdx]: nextMemberErrs };
    });
  };

  const updateMemberField = <K extends keyof GcStep4MemberValues>(
    mIdx: number,
    field: K,
    rawVal: GcStep4MemberValues[K]
  ) => {
    const val =
      typeof rawVal === "string"
        ? (normalizeProposalInput(field, rawVal) as GcStep4MemberValues[K])
        : rawVal;

    const nextMembers = members.map((m, i) =>
      i === mIdx
        ? {
            ...m,
            [field]: val,
            ...(field === "relation" && val === "PROPOSER"
              ? { is_proposer_only: true }
              : field === "relation"
                ? { is_proposer_only: false }
                : {}),
          }
        : m
    );
    onChangeMembers(nextMembers);
    clearMemberError(mIdx, field);
  };

  const updateNomineeField = (
    mIdx: number,
    nIdx: number,
    field: "nominee_name" | "nominee_dob" | "nominee_relation",
    rawVal: any
  ) => {
    const val =
      typeof rawVal === "string" ? rawVal.toUpperCase() : rawVal;

    const targetMember = members[mIdx];
    if (nIdx === 0 && targetMember) {
      const overrideKey: keyof NomineeManualOverride =
        field === "nominee_name"
          ? "name"
          : field === "nominee_dob"
            ? "dob"
            : "relation";
      manualNomineeOverrideRef.current[targetMember.id] = {
        ...manualNomineeOverrideRef.current[targetMember.id],
        [overrideKey]: true,
      };
    }

    onChangeMembers(
      members.map((m, i) =>
        i === mIdx
          ? {
              ...m,
              nominees: m.nominees.map((nom, ni) =>
                ni === nIdx ? { ...nom, [field]: val } : nom
              ),
            }
          : m
      )
    );
    clearMemberError(mIdx, `nominees.${nIdx}.${field}`);
  };

  // Auto-fill primary nominee between SELF and SPOUSE members (and vice versa)
  useEffect(() => {
    const selfIdx = members.findIndex((m) => isSelfMemberRelation(m.relation));
    const spouseIdx = members.findIndex(
      (m, i) => i !== selfIdx && isSpouseMemberRelation(m.relation)
    );
    if (selfIdx === -1 || spouseIdx === -1) return;

    const pairs: Array<{ targetIdx: number; source: GcStep4MemberValues }> = [
      { targetIdx: selfIdx, source: members[spouseIdx] },
      { targetIdx: spouseIdx, source: members[selfIdx] },
    ];

    let changed = false;
    const clearedErrors: Array<{ mIdx: number; keys: string[] }> = [];
    const nextMembers = [...members];

    for (const { targetIdx, source } of pairs) {
      const target = nextMembers[targetIdx];
      const existingNom = target.nominees[0] ?? createEmptyNominee(0);
      const hadNoNominees = target.nominees.length === 0;
      const overrides = manualNomineeOverrideRef.current[target.id] ?? {};
      const lastAuto = lastAutoNomineeRef.current[target.id];

      const sourceName = getMemberFullNameUpper(source);
      const sourceDob: GcDateParts = {
        day: source.dob?.day || "",
        month: source.dob?.month || "",
        year: source.dob?.year || "",
      };
      const targetRelation = "SPOU";

      const currentName = existingNom.nominee_name.trim().toUpperCase();
      const canSyncName =
        !overrides.name &&
        (currentName === "" ||
          (lastAuto !== undefined && currentName === lastAuto.name) ||
          (sourceName !== "" && currentName === sourceName));

      const canSyncDob =
        !overrides.dob &&
        (isEmptyDateParts(existingNom.nominee_dob) ||
          (lastAuto !== undefined &&
            areDatePartsEqual(existingNom.nominee_dob, lastAuto.dob)) ||
          (!isEmptyDateParts(sourceDob) &&
            areDatePartsEqual(existingNom.nominee_dob, sourceDob)));

      const currentRel = existingNom.nominee_relation.trim().toUpperCase();
      const canSyncRel =
        !overrides.relation &&
        (currentRel === "" ||
          (lastAuto !== undefined && currentRel === lastAuto.relation) ||
          currentRel === targetRelation);

      const nextName = canSyncName ? sourceName : existingNom.nominee_name;
      const nextDob = canSyncDob ? sourceDob : existingNom.nominee_dob;
      const nextRel = canSyncRel ? targetRelation : existingNom.nominee_relation;

      lastAutoNomineeRef.current[target.id] = {
        name: canSyncName ? nextName : lastAuto?.name ?? "",
        dob: canSyncDob ? nextDob : lastAuto?.dob ?? { day: "", month: "", year: "" },
        relation: canSyncRel ? nextRel : lastAuto?.relation ?? "",
      };

      const nameChanged = nextName !== existingNom.nominee_name;
      const dobChanged = !areDatePartsEqual(nextDob, existingNom.nominee_dob);
      const relChanged = nextRel !== existingNom.nominee_relation;

      if (hadNoNominees || nameChanged || dobChanged || relChanged) {
        changed = true;
        const updatedNom = {
          ...existingNom,
          nominee_name: nextName,
          nominee_dob: nextDob,
          nominee_relation: nextRel,
        };
        nextMembers[targetIdx] = {
          ...target,
          nominees: hadNoNominees
            ? [updatedNom]
            : [updatedNom, ...target.nominees.slice(1)],
        };

        const keysToClear: string[] = [];
        if (nameChanged && nextName.trim()) keysToClear.push("nominees.0.nominee_name");
        if (dobChanged && nextDob.day && nextDob.month && nextDob.year) {
          keysToClear.push("nominees.0.nominee_dob");
        }
        if (relChanged && nextRel.trim()) {
          keysToClear.push("nominees.0.nominee_relation");
        }
        if (keysToClear.length > 0) {
          clearedErrors.push({ mIdx: targetIdx, keys: keysToClear });
        }
      }
    }

    if (changed) {
      onChangeMembersRef.current(nextMembers);
      if (clearedErrors.length > 0) {
        setErrorsByIndex((prev) => {
          let nextErrs: Record<number, FieldErrors> | null = null;
          for (const { mIdx, keys } of clearedErrors) {
            const mErrs = (nextErrs ?? prev)[mIdx];
            if (!mErrs) continue;
            let updatedMemberErrs: FieldErrors | null = null;
            for (const k of keys) {
              if (mErrs[k]) {
                if (!updatedMemberErrs) updatedMemberErrs = { ...mErrs };
                delete updatedMemberErrs[k];
              }
            }
            if (updatedMemberErrs) {
              if (!nextErrs) nextErrs = { ...prev };
              nextErrs[mIdx] = updatedMemberErrs;
            }
          }
          return nextErrs ?? prev;
        });
      }
    }
  }, [members]);

  const handleAddMember = () => {
    const nextIdx = members.length;
    onChangeMembers([...members, createEmptyMember(nextIdx)]);
    setOpenIndex(nextIdx);
  };

  const handleRemoveMember = (idx: number) => {
    if (members.length <= 1) return;
    const next = members.filter((_, i) => i !== idx);
    onChangeMembers(next);
    setOpenIndex((prev) => (prev >= next.length ? next.length - 1 : prev));
  };

  const handleAddNominee = (mIdx: number) => {
    onChangeMembers(
      members.map((m, i) =>
        i === mIdx
          ? { ...m, nominees: [...m.nominees, createEmptyNominee(m.nominees.length)] }
          : m
      )
    );
  };

  const handleRemoveNominee = (mIdx: number, nIdx: number) => {
    onChangeMembers(
      members.map((m, i) =>
        i === mIdx && m.nominees.length > 1
          ? { ...m, nominees: m.nominees.filter((_, ni) => ni !== nIdx) }
          : m
      )
    );
  };

  const updateMemberDocFields = (
    mIdx: number,
    docType: GcKycDocType,
    url: string,
    uuid?: string
  ) => {
    onChangeMembers(
      members.map((m, i) => {
        if (i !== mIdx) return m;
        if (docType === "adhar_front") {
          return {
            ...m,
            aadhaar_front_url: url,
            aadhaar_front_uuid: uuid,
          };
        }
        if (docType === "adhar_back") {
          return {
            ...m,
            aadhaar_back_url: url,
            aadhaar_back_uuid: uuid,
          };
        }
        return { ...m, pan_url: url, pan_uuid: uuid };
      })
    );
  };

  const errorFieldForDocType = (docType: GcKycDocType): string =>
    docType === "adhar_front"
      ? "aadhaar_front_url"
      : docType === "adhar_back"
        ? "aadhaar_back_url"
        : "pan_url";

  const handleFileUpload = async (
    mIdx: number,
    docType: GcKycDocType,
    file: File | undefined
  ) => {
    if (!file) return;
    const key = `${mIdx}-${docType}`;
    try {
      setUploadingKey(key);
      const uploaded = await uploadKycMutation.mutateAsync({ file, docType });
      updateMemberDocFields(mIdx, docType, uploaded.url, uploaded.uuid);
      clearMemberError(mIdx, errorFieldForDocType(docType));
      toast.success("Document uploaded successfully.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to upload document.");
    } finally {
      setUploadingKey(null);
    }
  };

  const handleFileRemove = async (mIdx: number, docType: GcKycDocType) => {
    const member = members[mIdx];
    if (!member) return;
    const uuid =
      docType === "adhar_front"
        ? member.aadhaar_front_uuid
        : docType === "adhar_back"
          ? member.aadhaar_back_uuid
          : member.pan_uuid;
    const key = `${mIdx}-${docType}`;

    try {
      setUploadingKey(key);
      if (uuid) {
        await deleteKycMutation.mutateAsync(uuid);
      }
      updateMemberDocFields(mIdx, docType, "", undefined);
      toast.success("Document removed.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to remove document.");
    } finally {
      setUploadingKey(null);
    }
  };

  const hasMemberLoading = useMemo(
    () => members.some((m) => m.medical_loading_enabled),
    [members]
  );

  const anyUnderwriterEmail = useMemo(
    () =>
      members.some(
        (m) =>
          m.medical_loading_enabled &&
          m.ped_details?.ratingSheetOption === "none"
      ),
    [members]
  );

  const handleToggleNonStp = (idx: number, checked: boolean) => {
    if (checked) {
      const updated = members.map((m, i) =>
        i === idx ? { ...m, medical_loading_enabled: true } : m
      );
      onChangeMembers(updated);
      if (!members[idx]?.ped_details) {
        setPedDrawerIndex(idx);
      }
      return;
    }

    onChangeMembers(
      members.map((m, i) =>
        i === idx
          ? {
              ...m,
              medical_loading_enabled: false,
              ped_details: null,
              disease_name: "",
            }
          : m
      )
    );
  };

  const finalizeAllMembersAndAdvance = async (
    latestMembers: GcStep4MemberValues[]
  ) => {
    const { errorsByIndex: allErrs, firstInvalidIndex } =
      validateAllGcMembers(latestMembers);

    if (firstInvalidIndex !== null) {
      setErrorsByIndex(allErrs);
      setOpenIndex(firstInvalidIndex);
      toast.error(
        `Please complete all required details for Member ${firstInvalidIndex + 1}.`
      );
      return;
    }

    // Ensure every Non-STP member has PED details saved
    const missingPedIndex = latestMembers.findIndex(
      (m) => m.medical_loading_enabled && !m.ped_details
    );
    if (missingPedIndex !== -1) {
      setOpenIndex(missingPedIndex);
      setPedDrawerIndex(missingPedIndex);
      toast.error(
        `Please complete PED details for Member ${missingPedIndex + 1}.`
      );
      return;
    }

    const blockedIndex = latestMembers.findIndex(
      (m) =>
        !m.medical_loading_enabled &&
        !m.is_proposer_only &&
        m.relation !== "PROPOSER" &&
        m.medical_questionnaire?.blocked
    );
    if (blockedIndex !== -1) {
      setOpenIndex(blockedIndex);
      toast.error(
        `Member ${blockedIndex + 1} has a blocking health questionnaire response. Policy cannot be issued.`
      );
      return;
    }

    const pendingMqIndex = latestMembers.findIndex(
      (m) =>
        !m.medical_loading_enabled &&
        !m.is_proposer_only &&
        m.relation !== "PROPOSER" &&
        !m.medical_questionnaire?.questionnaire_done
    );
    if (pendingMqIndex !== -1) {
      setOpenIndex(pendingMqIndex);
      setMqDrawerIndex(pendingMqIndex);
      return;
    }

    if (isExistingPolicy) {
      setExistingDrawerOpen(true);
      return;
    }

    const needsUnderwriter = latestMembers.some(
      (m) =>
        m.medical_loading_enabled &&
        m.ped_details?.ratingSheetOption === "none"
    );
    if (needsUnderwriter) {
      await onSendUnderwriterEmail(latestMembers);
      return;
    }

    await onSaveAndNext(latestMembers);
  };

  const advanceAfterMemberChecks = async (
    idx: number,
    latestMembers: GcStep4MemberValues[]
  ) => {
    if (idx < latestMembers.length - 1) {
      setOpenIndex(idx + 1);
      return;
    }
    await finalizeAllMembersAndAdvance(latestMembers);
  };

  const handleMemberNext = async (idx: number) => {
    const member = members[idx];
    const errs = validateGcMember(member, idx);

    if (Object.keys(errs).length > 0) {
      setErrorsByIndex((prev) => ({ ...prev, [idx]: errs }));
      setOpenIndex(idx);
      toast.error(`Please fix highlighted fields for Member ${idx + 1}.`);
      return;
    }

    // Clear errors for this member
    setErrorsByIndex((prev) => {
      const copy = { ...prev };
      delete copy[idx];
      return copy;
    });

    // Non-STP members require PED details and skip the 7-question Health Questionnaire
    if (member.medical_loading_enabled) {
      if (!member.ped_details) {
        setPedDrawerIndex(idx);
        return;
      }
      await advanceAfterMemberChecks(idx, members);
      return;
    }

    // Proposer-only skips questionnaire and marks complete with blocked = false
    if (member.is_proposer_only || member.relation === "PROPOSER") {
      const skippedMq: GcMedicalQuestionnaire = {
        answers: {},
        questionnaire_done: true,
        blocked: false,
      };
      const updated = members.map((m, i) =>
        i === idx ? { ...m, medical_questionnaire: skippedMq } : m
      );
      onChangeMembers(updated);
      await advanceAfterMemberChecks(idx, updated);
      return;
    }

    // Open the 7-Question Health Questionnaire modal for insured member
    setMqDrawerIndex(idx);
  };

  const handleSavePed = (ped: GcPedDetails) => {
    if (pedDrawerIndex === null) return;
    const idx = pedDrawerIndex;
    const diseaseNames = ped.diseases
      .map((d) => d.disease_name.trim())
      .filter(Boolean)
      .join(", ");

    const updated = members.map((m, i) =>
      i === idx
        ? {
            ...m,
            medical_loading_enabled: true,
            ped_details: ped,
            disease_name: diseaseNames,
          }
        : m
    );
    onChangeMembers(updated);
    toast.success("PED details saved.");

    if (idx < updated.length - 1) {
      setOpenIndex(idx + 1);
    }
  };

  const handleSaveMedicalQuestionnaire = (mq: GcMedicalQuestionnaire) => {
    if (mqDrawerIndex === null) return;
    const idx = mqDrawerIndex;
    const updated = members.map((m, i) =>
      i === idx ? { ...m, medical_questionnaire: mq } : m
    );
    onChangeMembers(updated);

    if (mq.blocked) {
      setOpenIndex(idx);
      toast.error(
        "Policy Cannot Be Issued: member health declaration blocks progression."
      );
      return;
    }

    void advanceAfterMemberChecks(idx, updated);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
        <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
              <Users className="h-4 w-4" />
            </span>
            Step 4 — Family Detail, KYC &amp; Nominees ({members.length})
          </CardTitle>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 sm:gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] cursor-pointer select-none">
              <Checkbox
                checked={isExistingPolicy}
                onCheckedChange={(c) => onToggleExistingPolicy(Boolean(c))}
              />
              <span>Existing Policy Entry</span>
            </label>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddMember}
              className="gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Member
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-3 sm:p-4 lg:p-5 2xl:p-6 space-y-3.5 sm:space-y-4">
          {members.map((member, idx) => {
            const isOpen = openIndex === idx;
            const mErrors = errorsByIndex[idx] ?? {};
            const panInlineError =
              mErrors.pan_number ||
              (member.pan_number.trim().length > 0 &&
              !isValidPan(member.pan_number) &&
              member.pan_number.trim().length === 10
                ? validatePanField(member.pan_number, {
                    required: idx === 0,
                    label: "PAN Number",
                  })
                : undefined);
            const hasErrors = Object.keys(mErrors).length > 0 || Boolean(panInlineError);
            const fullName =
              [member.first_name, member.middle_name, member.last_name]
                .filter(Boolean)
                .join(" ") || `Member ${idx + 1}`;
            const age = computeAgeFromDateParts(member.dob);

            return (
              <div
                key={member.id}
                className={cn(
                  "overflow-hidden rounded-xl border transition-colors",
                  hasErrors
                    ? "border-[var(--error)]"
                    : isOpen
                      ? "border-[#C83E4D]/50"
                      : "border-[var(--border)]"
                )}
              >
                {/* Accordion Header */}
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between gap-2.5 sm:gap-3 bg-[var(--background)] px-3 py-2.5 sm:px-4 sm:py-3 text-left transition-colors hover:bg-[var(--surface-secondary)] cursor-pointer"
                >
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                    <span className="flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-full bg-[#C83E4D] text-[11px] sm:text-xs font-bold text-white">
                      {idx + 1}
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                      {fullName}
                    </span>
                    {member.relation && (
                      <TagBadge tone="teal">{member.relation}</TagBadge>
                    )}
                    {age !== "—" && (
                      <TagBadge tone="neutral">{age} Yrs</TagBadge>
                    )}
                    {member.medical_loading_enabled ? (
                      <TagBadge tone="warning">
                        Non-STP{member.ped_details ? " • PED Saved" : ""}
                      </TagBadge>
                    ) : member.medical_questionnaire?.blocked ? (
                      <TagBadge tone="error">Policy Blocked</TagBadge>
                    ) : (
                      member.medical_questionnaire?.questionnaire_done && (
                        <TagBadge tone="success">Health OK</TagBadge>
                      )
                    )}
                    {hasErrors && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--error)]">
                        <AlertCircle className="h-3.5 w-3.5" />
                        Incomplete
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {members.length > 1 && idx > 0 && (
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveMember(idx);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.stopPropagation();
                            handleRemoveMember(idx);
                          }
                        }}
                        className="rounded-md p-1 text-[var(--error)] hover:bg-[var(--error)]/10"
                        title="Remove member"
                      >
                        <Trash2 className="h-4 w-4" />
                      </span>
                    )}
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 text-[var(--text-secondary)]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-[var(--text-secondary)]" />
                    )}
                  </div>
                </button>

                {/* Accordion Body */}
                {isOpen && (
                  <div className="p-3 sm:p-4 lg:p-5 space-y-4 sm:space-y-5 bg-[var(--surface)] border-t border-[var(--border)]">
                    {/* Personal Info */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                      <div>
                        <FormFieldLabel required>First Name</FormFieldLabel>
                        <Input
                          value={member.first_name}
                          onChange={(e) =>
                            updateMemberField(idx, "first_name", e.target.value)
                          }
                          placeholder="FIRST NAME"
                          error={mErrors.first_name}
                        />
                        <FormFieldError message={mErrors.first_name} />
                      </div>

                      <div>
                        <FormFieldLabel required={false}>Middle Name</FormFieldLabel>
                        <Input
                          value={member.middle_name}
                          onChange={(e) =>
                            updateMemberField(idx, "middle_name", e.target.value)
                          }
                          placeholder="MIDDLE NAME"
                        />
                      </div>

                      <div>
                        <FormFieldLabel required>Last Name</FormFieldLabel>
                        <Input
                          value={member.last_name}
                          onChange={(e) =>
                            updateMemberField(idx, "last_name", e.target.value)
                          }
                          placeholder="LAST NAME"
                          error={mErrors.last_name}
                        />
                        <FormFieldError message={mErrors.last_name} />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                      <div>
                        <FormFieldLabel required>Relation</FormFieldLabel>
                        <AppSelect
                          options={MEMBER_RELATION_OPTIONS}
                          value={member.relation}
                          onChange={(val) =>
                            updateMemberField(idx, "relation", val)
                          }
                          placeholder="Select Relation"
                          searchable={false}
                          error={Boolean(mErrors.relation)}
                        />
                        <FormFieldError message={mErrors.relation} />
                      </div>

                      <div>
                        <FormFieldLabel required>Gender</FormFieldLabel>
                        <AppSelect
                          options={GENDER_OPTIONS}
                          value={member.gender}
                          onChange={(val) =>
                            updateMemberField(idx, "gender", val)
                          }
                          placeholder="Select Gender"
                          searchable={false}
                          error={Boolean(mErrors.gender)}
                        />
                        <FormFieldError message={mErrors.gender} />
                      </div>

                      <div>
                        <FormFieldLabel required>Occupation</FormFieldLabel>
                        <AppSelect
                          options={occupationOptions}
                          value={member.occupation}
                          onChange={(val) =>
                            updateMemberField(idx, "occupation", val)
                          }
                          placeholder="Select Occupation"
                          searchPlaceholder="Search occupation..."
                          isLoading={occupationsQuery.isLoading}
                          error={Boolean(mErrors.occupation)}
                        />
                        <FormFieldError message={mErrors.occupation} />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 sm:gap-4">
                      <div className="sm:col-span-2 lg:col-span-6">
                        <FormFieldLabel required>Date of Birth</FormFieldLabel>
                        <GcDatePartsInput
                          idPrefix={`member-${idx}-dob`}
                          value={member.dob}
                          onChange={(dob) => updateMemberField(idx, "dob", dob)}
                          error={Boolean(mErrors.dob)}
                        />
                        <FormFieldError message={mErrors.dob} />
                      </div>

                      <div className="lg:col-span-3">
                        <FormFieldLabel required>Height (cm)</FormFieldLabel>
                        <Input
                          inputMode="decimal"
                          value={member.height}
                          onChange={(e) =>
                            updateMemberField(
                              idx,
                              "height",
                              e.target.value.replace(/[^\d.]/g, "")
                            )
                          }
                          placeholder="e.g. 170"
                          error={mErrors.height}
                        />
                        <FormFieldError message={mErrors.height} />
                      </div>

                      <div className="lg:col-span-3">
                        <FormFieldLabel required>Weight (kg)</FormFieldLabel>
                        <Input
                          inputMode="decimal"
                          value={member.weight}
                          onChange={(e) =>
                            updateMemberField(
                              idx,
                              "weight",
                              e.target.value.replace(/[^\d.]/g, "")
                            )
                          }
                          placeholder="e.g. 68"
                          error={mErrors.weight}
                        />
                        <FormFieldError message={mErrors.weight} />
                      </div>
                    </div>

                    {/* Lifestyle & Cover */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-4">
                      <div>
                        <FormFieldLabel required>Smoking</FormFieldLabel>
                        <AppSelect
                          options={YES_NO_OPTIONS}
                          value={member.is_smoking}
                          onChange={(val) =>
                            updateMemberField(
                              idx,
                              "is_smoking",
                              val === "YES" ? "YES" : "NO"
                            )
                          }
                          searchable={false}
                          error={Boolean(mErrors.is_smoking)}
                        />
                        <FormFieldError message={mErrors.is_smoking} />
                      </div>

                      <div>
                        <FormFieldLabel required>Tobacco</FormFieldLabel>
                        <AppSelect
                          options={YES_NO_OPTIONS}
                          value={member.is_tobacco}
                          onChange={(val) =>
                            updateMemberField(
                              idx,
                              "is_tobacco",
                              val === "YES" ? "YES" : "NO"
                            )
                          }
                          searchable={false}
                          error={Boolean(mErrors.is_tobacco)}
                        />
                        <FormFieldError message={mErrors.is_tobacco} />
                      </div>

                      <div>
                        <FormFieldLabel required>Sum Insured</FormFieldLabel>
                        {sumInsuredOptions.length > 0 ? (
                          <AppSelect
                            options={sumInsuredOptions}
                            value={member.sum_insured}
                            onChange={(val) =>
                              updateMemberField(idx, "sum_insured", val)
                            }
                            placeholder="Select Sum Insured"
                            searchable={false}
                            error={Boolean(mErrors.sum_insured)}
                          />
                        ) : (
                          <Input
                            inputMode="numeric"
                            value={member.sum_insured}
                            onChange={(e) =>
                              updateMemberField(
                                idx,
                                "sum_insured",
                                e.target.value.replace(/\D/g, "")
                              )
                            }
                            placeholder="e.g. 500000"
                            error={mErrors.sum_insured}
                          />
                        )}
                        <FormFieldError message={mErrors.sum_insured} />
                      </div>

                      <div>
                        <FormFieldLabel required={false}>
                          Gross Income (Optional)
                        </FormFieldLabel>
                        <Input
                          inputMode="numeric"
                          value={member.gross_income}
                          onChange={(e) =>
                            updateMemberField(
                              idx,
                              "gross_income",
                              e.target.value.replace(/\D/g, "")
                            )
                          }
                          placeholder="Annual income"
                        />
                      </div>
                    </div>

                    {/* KYC Documents */}
                    <div className="space-y-3 pt-3 border-t border-[var(--border-light)]">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        KYC Documents{" "}
                        {idx === 0 ? "(Required for Primary Member)" : "(Optional)"}
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                        <div>
                          <FormFieldLabel required={idx === 0}>
                            Aadhaar Number
                          </FormFieldLabel>
                          <Input
                            inputMode="numeric"
                            maxLength={12}
                            value={member.aadhaar_number}
                            onChange={(e) =>
                              updateMemberField(
                                idx,
                                "aadhaar_number",
                                sanitizeAadhaar(e.target.value)
                              )
                            }
                            placeholder="12-digit Aadhaar (e.g. 234567890123)"
                            error={mErrors.aadhaar_number}
                            rightIcon={
                              isValidAadhaar(member.aadhaar_number) ? (
                                <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
                              ) : null
                            }
                          />
                          <FormFieldError message={mErrors.aadhaar_number} />
                        </div>

                        <GcFileUploadField
                          label="Aadhaar Front Upload"
                          required={idx === 0}
                          placeholder="Choose file..."
                          fileUrl={member.aadhaar_front_url}
                          fileUuid={member.aadhaar_front_uuid}
                          isBusy={uploadingKey === `${idx}-adhar_front`}
                          error={mErrors.aadhaar_front_url}
                          onSelectFile={(file) =>
                            void handleFileUpload(idx, "adhar_front", file)
                          }
                          onRemoveFile={() =>
                            void handleFileRemove(idx, "adhar_front")
                          }
                          onPreview={(url, title) =>
                            setPreviewDoc({ url, title })
                          }
                        />

                        <GcFileUploadField
                          label="Aadhaar Back Upload"
                          required={idx === 0}
                          placeholder="Choose file..."
                          fileUrl={member.aadhaar_back_url}
                          fileUuid={member.aadhaar_back_uuid}
                          isBusy={uploadingKey === `${idx}-adhar_back`}
                          error={mErrors.aadhaar_back_url}
                          onSelectFile={(file) =>
                            void handleFileUpload(idx, "adhar_back", file)
                          }
                          onRemoveFile={() =>
                            void handleFileRemove(idx, "adhar_back")
                          }
                          onPreview={(url, title) =>
                            setPreviewDoc({ url, title })
                          }
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                        <div>
                          <FormFieldLabel required={idx === 0}>
                            PAN Number
                          </FormFieldLabel>
                          <Input
                            maxLength={10}
                            value={member.pan_number}
                            onChange={(e) => {
                              const nextPan = sanitizePan(e.target.value);
                              updateMemberField(idx, "pan_number", nextPan);
                              if (nextPan.length === 10 && !isValidPan(nextPan)) {
                                setErrorsByIndex((prev) => ({
                                  ...prev,
                                  [idx]: {
                                    ...(prev[idx] ?? {}),
                                    pan_number:
                                      validatePanField(nextPan, {
                                        required: idx === 0,
                                        label: "PAN Number",
                                      }) || "",
                                  },
                                }));
                              }
                            }}
                            onBlur={() => {
                              const panErr = validatePanField(
                                member.pan_number,
                                {
                                  required: idx === 0,
                                  label: "PAN Number",
                                }
                              );
                              if (panErr) {
                                setErrorsByIndex((prev) => ({
                                  ...prev,
                                  [idx]: {
                                    ...(prev[idx] ?? {}),
                                    pan_number: panErr,
                                  },
                                }));
                              } else {
                                clearMemberError(idx, "pan_number");
                              }
                            }}
                            placeholder="ADSDF1234Q"
                            error={panInlineError}
                            rightIcon={
                              isValidPan(member.pan_number) ? (
                                <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
                              ) : null
                            }
                          />
                          <FormFieldError message={panInlineError} />
                        </div>

                        <GcFileUploadField
                          label="PAN Upload (Optional)"
                          required={false}
                          placeholder="Choose PAN file..."
                          fileUrl={member.pan_url}
                          fileUuid={member.pan_uuid}
                          isBusy={uploadingKey === `${idx}-pan_file`}
                          onSelectFile={(file) =>
                            void handleFileUpload(idx, "pan_file", file)
                          }
                          onRemoveFile={() =>
                            void handleFileRemove(idx, "pan_file")
                          }
                          onPreview={(url, title) =>
                            setPreviewDoc({ url, title })
                          }
                        />
                      </div>
                    </div>

                    {/* Nominees Section */}
                    <div className="space-y-3 pt-3 border-t border-[var(--border-light)]">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                          Nominee Details
                        </h4>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleAddNominee(idx)}
                          className="h-8 gap-1 text-xs"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add Nominee
                        </Button>
                      </div>

                      {member.nominees.map((nom, nIdx) => (
                        <div
                          key={nom.id}
                          className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 sm:p-3.5 space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[var(--text-primary)]">
                              Nominee #{nIdx + 1}
                            </span>
                            {member.nominees.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveNominee(idx, nIdx)}
                                className="text-xs font-semibold text-[var(--error)] hover:underline cursor-pointer"
                              >
                                Remove
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
                            <div className="sm:col-span-2 lg:col-span-4">
                              <FormFieldLabel required>Nominee Name</FormFieldLabel>
                              <Input
                                value={nom.nominee_name}
                                onChange={(e) =>
                                  updateNomineeField(
                                    idx,
                                    nIdx,
                                    "nominee_name",
                                    e.target.value
                                  )
                                }
                                placeholder="NOMINEE FULL NAME"
                                error={mErrors[`nominees.${nIdx}.nominee_name`]}
                              />
                              <FormFieldError
                                message={mErrors[`nominees.${nIdx}.nominee_name`]}
                              />
                            </div>

                            <div className="sm:col-span-2 lg:col-span-5">
                              <FormFieldLabel required>
                                Nominee Date of Birth
                              </FormFieldLabel>
                              <GcDatePartsInput
                                idPrefix={`m-${idx}-n-${nIdx}-dob`}
                                value={nom.nominee_dob}
                                onChange={(dob) =>
                                  updateNomineeField(
                                    idx,
                                    nIdx,
                                    "nominee_dob",
                                    dob
                                  )
                                }
                                error={Boolean(
                                  mErrors[`nominees.${nIdx}.nominee_dob`]
                                )}
                              />
                              <FormFieldError
                                message={mErrors[`nominees.${nIdx}.nominee_dob`]}
                              />
                            </div>

                            <div className="sm:col-span-2 lg:col-span-3">
                              <FormFieldLabel required>Relation</FormFieldLabel>
                              <AppSelect
                                options={NOMINEE_RELATION_OPTIONS}
                                value={nom.nominee_relation}
                                onChange={(val) =>
                                  updateNomineeField(
                                    idx,
                                    nIdx,
                                    "nominee_relation",
                                    val
                                  )
                                }
                                placeholder="Relation"
                                searchable={false}
                                error={Boolean(
                                  mErrors[`nominees.${nIdx}.nominee_relation`]
                                )}
                              />
                              <FormFieldError
                                message={
                                  mErrors[`nominees.${nIdx}.nominee_relation`]
                                }
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Non-STP Checkbox & Per-Member Action Footer */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[var(--border-light)]">
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] cursor-pointer select-none hover:border-[#C83E4D]/50">
                          <Checkbox
                            checked={member.medical_loading_enabled}
                            onCheckedChange={(checked) =>
                              handleToggleNonStp(idx, Boolean(checked))
                            }
                          />
                          <span>NON STP POLICY ?</span>
                        </label>

                        {member.medical_loading_enabled && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setPedDrawerIndex(idx)}
                            className="h-8 gap-1.5 text-xs border-[#C83E4D]/40 text-[#C83E4D] hover:bg-[#FDF2F4]"
                          >
                            <Stethoscope className="h-3.5 w-3.5" />
                            {member.ped_details
                              ? "Edit PED Details"
                              : "+ Add PED Details"}
                          </Button>
                        )}

                        {member.medical_loading_enabled &&
                          member.ped_details?.diseases.map((dis) =>
                            dis.disease_name ? (
                              <TagBadge key={dis.id} tone="warning">
                                {dis.disease_name}
                                {dis.ped_tenure
                                  ? ` (${dis.ped_tenure} yrs)`
                                  : ""}
                              </TagBadge>
                            ) : null
                          )}

                        {member.medical_loading_enabled &&
                          member.ped_details?.ratingSheetOption === "none" && (
                            <TagBadge tone="error">Underwriter Email</TagBadge>
                          )}
                      </div>

                      <Button
                        type="button"
                        disabled={isSaving}
                        onClick={() => void handleMemberNext(idx)}
                        className="w-full sm:w-auto gap-1.5 bg-[#C83E4D] text-white hover:bg-[#A32937] shrink-0"
                      >
                        {idx < members.length - 1 ? (
                          `Next: Member ${idx + 2}`
                        ) : isExistingPolicy ? (
                          "Enter Existing Policy Details"
                        ) : anyUnderwriterEmail ? (
                          <>
                            <Mail className="h-4 w-4" />
                            Send Email to Underwriter
                          </>
                        ) : hasMemberLoading ? (
                          "Save & Proceed to Next Step"
                        ) : (
                          "Save Members & Calculate Premium"
                        )}
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-3 border-t border-[var(--border)]">
            <Button
              type="button"
              variant="outline"
              onClick={onBack}
              className="w-full sm:w-auto gap-1.5"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>

            <Button
              type="button"
              disabled={isSaving}
              onClick={() => void finalizeAllMembersAndAdvance(members)}
              className="w-full sm:w-auto gap-2 bg-[#C83E4D] text-white hover:bg-[#A32937]"
            >
              {isExistingPolicy ? (
                "Enter Existing Policy Details"
              ) : anyUnderwriterEmail ? (
                <>
                  <Mail className="h-4 w-4" />
                  Send Email to Underwriter
                </>
              ) : hasMemberLoading ? (
                "Save & Proceed to Next Step"
              ) : (
                "Save & Continue to Premium"
              )}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* PED Details Modal */}
      <GcPedModal
        open={pedDrawerIndex !== null}
        onOpenChange={(open) => !open && setPedDrawerIndex(null)}
        memberName={
          pedDrawerIndex !== null
            ? `${members[pedDrawerIndex]?.first_name || ""} ${members[pedDrawerIndex]?.last_name || ""}`.trim() ||
              `Member ${pedDrawerIndex + 1}`
            : ""
        }
        initialValue={
          pedDrawerIndex !== null ? members[pedDrawerIndex]?.ped_details : null
        }
        onSave={handleSavePed}
      />

      {/* Medical Questionnaire Dialog */}
      <GcMedicalQuestionnaireDialog
        open={mqDrawerIndex !== null}
        onOpenChange={(open) => !open && setMqDrawerIndex(null)}
        memberIndex={mqDrawerIndex ?? 0}
        memberName={
          mqDrawerIndex !== null
            ? `${members[mqDrawerIndex]?.first_name || ""} ${members[mqDrawerIndex]?.last_name || ""}`.trim() ||
              `Member ${mqDrawerIndex + 1}`
            : ""
        }
        productName={productName}
        initialValue={
          mqDrawerIndex !== null
            ? members[mqDrawerIndex]?.medical_questionnaire
            : null
        }
        onSubmit={handleSaveMedicalQuestionnaire}
      />

      {/* Existing Policy Drawer */}
      <GcExistingPolicyDrawer
        open={existingDrawerOpen}
        onOpenChange={setExistingDrawerOpen}
        isSaving={isSaving}
        onSubmit={async (existingVals) => {
          setExistingDrawerOpen(false);
          await onSaveExistingPolicy(members, existingVals);
        }}
      />

      {/* Document Image Preview Modal */}
      <GcFilePreviewDialog
        preview={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
}
