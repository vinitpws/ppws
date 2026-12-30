"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MobileNumberInput } from "@/components/ui/mobile-number-input";
import { Checkbox } from "@/components/ui/checkbox";
import { AppSelect, type AppSelectOption } from "@/components/ui/app-select";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import {
  FormFieldError,
  FormFieldLabel,
} from "@/components/ui/form-primitives";
import { BajajSegmentedDateInput } from "@/components/policy/bajaj/steps/bajaj-segmented-date-input";
import {
  BajajFilePreviewDialog,
  BajajFileUploadField,
} from "@/components/policy/bajaj/steps/bajaj-file-upload-field";
import { BajajStep4MedicalDeclaration } from "@/components/policy/bajaj/steps/bajaj-step4-medical-declaration";
import { BajajStep4NonStpReviewModal } from "@/components/policy/bajaj/steps/bajaj-step4-nonstp-modal";
import {
  BajajStep4PlanNineFeatures,
  BajajStep4PolicyFeatures,
} from "@/components/policy/bajaj/steps/bajaj-step4-plan9-features";
import { BajajStep4RiderSelector } from "@/components/policy/bajaj/steps/bajaj-step4-rider-selector";
import {
  hasAnyNonStpMember,
  isMemberNonStp,
} from "@/components/policy/bajaj/bajaj-ped.utils";
import {
  applyPlan9CompulsoryRidersToFlags,
  applyPlan9CompulsoryRidersToMember,
} from "@/components/policy/bajaj/bajaj-rider.utils";
import {
  autoFillNomineeDetails,
  BAJAJ_GENDER_OPTIONS,
  BAJAJ_MARITAL_STATUS_OPTIONS,
  BAJAJ_MEMBER_RELATION_OPTIONS,
  BAJAJ_NOMINEE_RELATION_OPTIONS,
  computeBajajAge,
  createEmptyBajajMember,
  detectIsBajajPlan9,
  formatBajajDatePartsDmy,
  formatOccupationsOptions,
  getBajajMemberFullName,
  isBajajFloaterPlan,
} from "@/components/policy/bajaj/bajaj-proposal.utils";
import {
  formatPanInput,
  validateAadhaar,
  validateMemberDetails,
  validatePAN,
  type FieldErrors,
} from "@/components/policy/bajaj/bajaj-proposal.validation";
import { calculateExternalMedicalAidAmount } from "@/utils/external-medical-aid";
import {
  useBajajDeleteDocMutation,
  useBajajPolicyDropdownsQuery,
  useBajajUploadMutation,
  type BajajUploadDocType,
} from "@/queries/policy/bajaj-proposal.queries";
import { useBajajOccupations } from "@/queries/quotation/quotation.queries";
import {
  useBajajRiders,
  useQuotationSumInsuredQuery,
} from "@/queries/quotation/quick-quotation.queries";
import {
  createSampleProposalImageFile,
  getBajajStep4MembersAutoFillValues,
  useRegisterAutoFill,
} from "@/helpers/auto-fill.helper";
import type {
  BajajDateParts,
  BajajMemberMedicalConditions,
  BajajPlan9Values,
  BajajStep4MemberValues,
} from "@/types/bajaj-proposal";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cigarette,
  ClipboardCheck,
  FilePlus2,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type NomineeAutoSnapshot = {
  name: string;
  dob: BajajDateParts;
  relation: string;
};

type NomineeManualOverride = {
  name?: boolean;
  dob?: boolean;
  relation?: boolean;
};

function isEmptyDateParts(p?: BajajDateParts): boolean {
  return !p || (!p.day && !p.month && !p.year);
}

function sameDateParts(a?: BajajDateParts, b?: BajajDateParts): boolean {
  return (
    (a?.day || "") === (b?.day || "") &&
    (a?.month || "") === (b?.month || "") &&
    (a?.year || "") === (b?.year || "")
  );
}

function isSpouseRel(rel?: string): boolean {
  const r = String(rel || "").trim().toUpperCase();
  return r === "SPOUSE" || r === "SPOU";
}

interface BajajStep4SummaryProps {
  members: BajajStep4MemberValues[];
  selfCovered: boolean;
  planType: string;
  subProductUuid: string;
  subProductName: string;
  plan9Values: Partial<BajajPlan9Values>;
  policyRiderFlags: Record<string, string>;
  policyMedicalConditions: BajajMemberMedicalConditions;
  onChangeMembers: (next: BajajStep4MemberValues[]) => void;
  onChangeSelfCovered: (next: boolean) => void;
  onChangePlan9: (next: Partial<BajajPlan9Values>) => void;
  onChangePolicyRiders: (next: Record<string, string>) => void;
  onChangePolicyMedicalConditions: (next: BajajMemberMedicalConditions) => void;
  onBack: () => void;
  onProceedStandard: (
    members: BajajStep4MemberValues[],
    occupations?: AppSelectOption[]
  ) => Promise<void>;
  onProceedManual: (
    members: BajajStep4MemberValues[],
    occupations?: AppSelectOption[]
  ) => Promise<void>;
  isSaving: boolean;
}

export function BajajStep4Summary({
  members,
  selfCovered,
  planType,
  subProductUuid,
  subProductName,
  plan9Values,
  policyRiderFlags,
  policyMedicalConditions,
  onChangeMembers,
  onChangeSelfCovered,
  onChangePlan9,
  onChangePolicyRiders,
  onChangePolicyMedicalConditions,
  onBack,
  onProceedStandard,
  onProceedManual,
  isSaving,
}: BajajStep4SummaryProps) {
  const [openIndex, setOpenIndex] = useState<number>(0);
  const [errorsByIndex, setErrorsByIndex] = useState<
    Record<number, FieldErrors>
  >({});
  const [globalError, setGlobalError] = useState<string>("");
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [nonStpReviewOpen, setNonStpReviewOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<{
    url: string;
    title: string;
  } | null>(null);

  const lastAutoNomineeRef = useRef<Record<string, NomineeAutoSnapshot>>({});
  const manualNomineeOverrideRef = useRef<
    Record<string, NomineeManualOverride>
  >({});
  const onChangeMembersRef = useRef(onChangeMembers);
  onChangeMembersRef.current = onChangeMembers;

  const occupationsQuery = useBajajOccupations();
  const sumInsuredQuery = useQuotationSumInsuredQuery(subProductUuid);
  const ridersQuery = useBajajRiders(subProductUuid);
  const policyDropdownsQuery = useBajajPolicyDropdownsQuery();
  const uploadMutation = useBajajUploadMutation();
  const deleteMutation = useBajajDeleteDocMutation();

  const isFloater = isBajajFloaterPlan(planType);
  const isPlan9 = detectIsBajajPlan9(subProductName, subProductUuid);

  const occupationOptions = useMemo(
    () =>
      formatOccupationsOptions(
        policyDropdownsQuery.data,
        occupationsQuery.data
      ),
    [policyDropdownsQuery.data, occupationsQuery.data]
  );

  const sumInsuredOptions = useMemo(
    () =>
      (sumInsuredQuery.data ?? []).map((s) => ({
        label: s.label,
        value: s.value,
      })),
    [sumInsuredQuery.data]
  );

  const ridersList = useMemo(() => ridersQuery.data ?? [], [ridersQuery.data]);

  const headSi = useMemo(
    () => members.find((m) => !m.is_proposer_only)?.sum_insured || "",
    [members]
  );

  useRegisterAutoFill({
    id: "bajaj-policy-step-4",
    label: "Bajaj Step 4 Family Details",
    onFill: async () => {
      const filled = getBajajStep4MembersAutoFillValues({
        members,
        selfCovered,
        isFloater,
        isPlan9,
        plan9Values,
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
              : uploadMutation.mutateAsync({
                  file: createSampleProposalImageFile("sample-aadhaar-front.png"),
                  docType: "aadhaar_front",
                }),
            head.aadhaar_back_uuid
              ? Promise.resolve({
                  uuid: head.aadhaar_back_uuid,
                  url: head.aadhaar_back_url,
                })
              : uploadMutation.mutateAsync({
                  file: createSampleProposalImageFile("sample-aadhaar-back.png"),
                  docType: "aadhaar_back",
                }),
            head.pan_uuid
              ? Promise.resolve({
                  uuid: head.pan_uuid,
                  url: head.pan_url,
                })
              : uploadMutation.mutateAsync({
                  file: createSampleProposalImageFile("sample-pan-card.png"),
                  docType: "pan_image",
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
      setGlobalError("");
      toast.success("Bajaj Step 4 member & KYC details auto-filled.");
    },
  });

  // Auto-apply Plan 9 compulsory riders if not yet initialized
  useEffect(() => {
    if (!isPlan9) return;
    const expectedAid = calculateExternalMedicalAidAmount(headSi);
    const needsPolicyPatch =
      policyRiderFlags.addon35 !== "1000000" ||
      policyRiderFlags.consumablesPlus !== "Y" ||
      policyRiderFlags.healthLimitless !== "Y" ||
      policyRiderFlags.addon24 !== "Y" ||
      policyRiderFlags.costOfPrescribedExternalMedicalAid1 !== "Y" ||
      policyRiderFlags.costOfPrescribedExternalMedicalAid !== expectedAid;

    if (needsPolicyPatch) {
      onChangePolicyRiders(
        applyPlan9CompulsoryRidersToFlags(policyRiderFlags, true, headSi)
      );
    }

    const needsMemberPatch = members.some((m) => {
      if (m.is_proposer_only) return false;
      const mAid = calculateExternalMedicalAidAmount(
        isFloater ? headSi : m.sum_insured
      );
      return (
        m.rider_flags?.addon35 !== "1000000" ||
        m.rider_flags?.consumablesPlus !== "Y" ||
        m.rider_flags?.healthLimitless !== "Y" ||
        m.rider_flags?.addon24 !== "Y" ||
        m.rider_flags?.costOfPrescribedExternalMedicalAid1 !== "Y" ||
        m.rider_flags?.costOfPrescribedExternalMedicalAid !== mAid
      );
    });

    if (needsMemberPatch) {
      onChangeMembersRef.current(
        members.map((m) =>
          applyPlan9CompulsoryRidersToMember(m, true, isFloater ? headSi : undefined)
        )
      );
    }
  }, [isPlan9, isFloater, headSi, policyRiderFlags, members, onChangePolicyRiders]);

  // Live Self <-> Spouse nominee auto-fill & sync (respecting manual overrides)
  useEffect(() => {
    const selfIdx = members.findIndex(
      (m) => m.relation.trim().toUpperCase() === "SELF"
    );
    const spouseIdx = members.findIndex(
      (m, i) => i !== selfIdx && isSpouseRel(m.relation)
    );
    if (selfIdx === -1 || spouseIdx === -1) return;

    const pairs: Array<{
      targetIdx: number;
      source: BajajStep4MemberValues;
    }> = [
      { targetIdx: selfIdx, source: members[spouseIdx] },
      { targetIdx: spouseIdx, source: members[selfIdx] },
    ];

    let changed = false;
    const clearedKeysByIdx: Array<{ mIdx: number; keys: string[] }> = [];
    const nextMembers = [...members];

    for (const { targetIdx, source } of pairs) {
      const target = nextMembers[targetIdx];
      const overrides = manualNomineeOverrideRef.current[target.id] ?? {};
      const lastAuto = lastAutoNomineeRef.current[target.id];

      const sourceName = getBajajMemberFullName(source);
      const sourceDob: BajajDateParts = {
        day: source.dob?.day || "",
        month: source.dob?.month || "",
        year: source.dob?.year || "",
      };
      const targetRelation = "SPOUSE";

      const curName = target.nominee_name.trim().toUpperCase();
      const canSyncName =
        !overrides.name &&
        (curName === "" ||
          (lastAuto !== undefined && curName === lastAuto.name) ||
          (sourceName !== "" && curName === sourceName));

      const canSyncDob =
        !overrides.dob &&
        (isEmptyDateParts(target.nominee_dob) ||
          (lastAuto !== undefined &&
            sameDateParts(target.nominee_dob, lastAuto.dob)) ||
          (!isEmptyDateParts(sourceDob) &&
            sameDateParts(target.nominee_dob, sourceDob)));

      const curRel = target.nominee_relation.trim().toUpperCase();
      const canSyncRel =
        !overrides.relation &&
        (curRel === "" ||
          (lastAuto !== undefined && curRel === lastAuto.relation) ||
          curRel === targetRelation ||
          curRel === "SPOU");

      const nextName = canSyncName ? sourceName : target.nominee_name;
      const nextDob = canSyncDob ? sourceDob : target.nominee_dob;
      const nextRel = canSyncRel ? targetRelation : target.nominee_relation;

      lastAutoNomineeRef.current[target.id] = {
        name: canSyncName ? nextName : lastAuto?.name ?? "",
        dob: canSyncDob ? nextDob : lastAuto?.dob ?? { day: "", month: "", year: "" },
        relation: canSyncRel ? nextRel : lastAuto?.relation ?? "",
      };

      const nameChanged = nextName !== target.nominee_name;
      const dobChanged = !sameDateParts(nextDob, target.nominee_dob);
      const relChanged = nextRel !== target.nominee_relation;

      if (nameChanged || dobChanged || relChanged) {
        changed = true;
        nextMembers[targetIdx] = {
          ...target,
          nominee_name: nextName,
          nominee_dob: nextDob,
          nominee_relation: nextRel,
        };

        const keys: string[] = [];
        if (nameChanged && nextName.trim()) keys.push("nominee_name");
        if (dobChanged && nextDob.day && nextDob.month && nextDob.year) {
          keys.push("nominee_dob");
        }
        if (relChanged && nextRel.trim()) keys.push("nominee_relation");
        if (keys.length > 0) clearedKeysByIdx.push({ mIdx: targetIdx, keys });
      }
    }

    if (changed) {
      onChangeMembersRef.current(nextMembers);
      if (clearedKeysByIdx.length > 0) {
        setErrorsByIndex((prev) => {
          let nextErrs: Record<number, FieldErrors> | null = null;
          for (const { mIdx, keys } of clearedKeysByIdx) {
            const mErrs = (nextErrs ?? prev)[mIdx];
            if (!mErrs) continue;
            let copy: FieldErrors | null = null;
            for (const k of keys) {
              if (mErrs[k]) {
                if (!copy) copy = { ...mErrs };
                delete copy[k];
              }
            }
            if (copy) {
              if (!nextErrs) nextErrs = { ...prev };
              nextErrs[mIdx] = copy;
            }
          }
          return nextErrs ?? prev;
        });
      }
    }
  }, [members]);

  const clearMemberError = (mIdx: number, fieldKey: string) => {
    setErrorsByIndex((prev) => {
      const mErrs = prev[mIdx];
      if (!mErrs || !mErrs[fieldKey]) return prev;
      const nextMemberErrs = { ...mErrs };
      delete nextMemberErrs[fieldKey];
      return { ...prev, [mIdx]: nextMemberErrs };
    });
  };

  const patchMember = (
    mIdx: number,
    patch: Partial<BajajStep4MemberValues>
  ) => {
    onChangeMembers(
      members.map((m, i) => (i === mIdx ? { ...m, ...patch } : m))
    );
    if ("medical_questions" in patch || "has_pre_existing_disease" in patch) {
      clearMemberError(mIdx, "medical_questions");
    }
  };

  const updateMemberField = <K extends keyof BajajStep4MemberValues>(
    mIdx: number,
    field: K,
    rawVal: BajajStep4MemberValues[K]
  ) => {
    const val =
      typeof rawVal === "string" && field !== "email"
        ? (rawVal.toUpperCase() as BajajStep4MemberValues[K])
        : rawVal;

    const target = members[mIdx];
    if (
      target &&
      (field === "nominee_name" ||
        field === "nominee_dob" ||
        field === "nominee_relation")
    ) {
      const key: keyof NomineeManualOverride =
        field === "nominee_name"
          ? "name"
          : field === "nominee_dob"
            ? "dob"
            : "relation";
      manualNomineeOverrideRef.current[target.id] = {
        ...manualNomineeOverrideRef.current[target.id],
        [key]: true,
      };
    }

    let next = members.map((m, i) => (i === mIdx ? { ...m, [field]: val } : m));

    if (field === "sum_insured" && typeof val === "string") {
      const updatedAid = calculateExternalMedicalAidAmount(val);
      if (isFloater) {
        next = next.map((m) => {
          if (m.is_proposer_only) return m;
          return {
            ...m,
            sum_insured: val,
            ...(isPlan9
              ? {
                  rider_flags: {
                    ...m.rider_flags,
                    costOfPrescribedExternalMedicalAid: updatedAid,
                  },
                }
              : {}),
          };
        });
        if (isPlan9) {
          onChangePolicyRiders({
            ...policyRiderFlags,
            costOfPrescribedExternalMedicalAid: updatedAid,
          });
        }
      } else if (isPlan9 && target && !target.is_proposer_only) {
        next[mIdx] = {
          ...next[mIdx],
          rider_flags: {
            ...next[mIdx].rider_flags,
            costOfPrescribedExternalMedicalAid: updatedAid,
          },
        };
      }
    }

    if (field === "relation" || field === "gender") {
      const headGender = next.find((m) => m.is_head)?.gender;
      next = autoFillNomineeDetails(next, headGender);
    }

    onChangeMembers(next);
    clearMemberError(mIdx, field);
    setGlobalError("");
  };

  const handleFloaterPlan9Change = (
    field: keyof BajajPlan9Values,
    val: string
  ) => {
    const nextPlan9 = { ...plan9Values, [field]: val };
    onChangePlan9(nextPlan9);
    onChangeMembers(
      members.map((m) => ({
        ...m,
        plan_9: {
          ...m.plan_9,
          [field]: val,
        },
      }))
    );
  };

  const handleMemberPlan9Change = (
    mIdx: number,
    field: keyof BajajPlan9Values,
    val: string
  ) => {
    if (isFloater) {
      handleFloaterPlan9Change(field, val);
      return;
    }
    const nextMembers = members.map((m, i) =>
      i === mIdx
        ? {
            ...m,
            plan_9: {
              ...m.plan_9,
              [field]: val,
            },
          }
        : m
    );
    onChangeMembers(nextMembers);
    if (mIdx === 0 || members[mIdx]?.is_head || members.length === 1) {
      onChangePlan9({ ...plan9Values, [field]: val });
    }
  };

  const handleFloaterRiderFlagsChange = (nextFlags: Record<string, string>) => {
    const { instaShield: _ignoredInsta, ...policyOnlyFlags } = nextFlags;
    const resolved = applyPlan9CompulsoryRidersToFlags(
      policyOnlyFlags,
      isPlan9,
      headSi
    );
    onChangePolicyRiders(resolved);
    onChangeMembers(
      members.map((m) =>
        m.is_proposer_only
          ? m
          : {
              ...m,
              rider_flags: {
                ...resolved,
                instaShield: m.rider_flags?.instaShield || "N",
              },
            }
      )
    );
  };

  const handleFloaterMedicalConditionsChange = (
    nextCond: BajajMemberMedicalConditions
  ) => {
    onChangePolicyMedicalConditions(nextCond);
    onChangeMembers(
      members.map((m) =>
        m.is_proposer_only ? m : { ...m, medical_conditions: { ...nextCond } }
      )
    );
  };

  const handleToggleSelfCovered = (checked: boolean) => {
    onChangeSelfCovered(checked);
    const updated = members.map((m, i) => {
      if (i !== 0) return m;
      const nextMember: BajajStep4MemberValues = {
        ...m,
        is_head: true,
        is_proposer_only: !checked,
        relation: checked ? "SELF" : m.relation,
      };
      if (!checked) {
        nextMember.has_pre_existing_disease = "N";
        nextMember.pre_existing_disease_details = "";
        nextMember.medical_questions = {};
      }
      return nextMember;
    });
    onChangeMembers(updated);
    setGlobalError("");
  };

  const handleAddMember = () => {
    const nextIdx = members.length;
    let base = createEmptyBajajMember(nextIdx);
    if (isFloater) {
      if (headSi) base.sum_insured = headSi;
      base.rider_flags = { ...policyRiderFlags };
      base.medical_conditions = { ...policyMedicalConditions };
      base.plan_9 = { ...plan9Values };
    }
    base = applyPlan9CompulsoryRidersToMember(base, isPlan9, headSi);
    onChangeMembers([...members, base]);
    setOpenIndex(nextIdx);
  };

  const handleRemoveMember = (idx: number) => {
    if (members.length <= 1 || idx === 0) return;
    const next = members.filter((_, i) => i !== idx);
    onChangeMembers(next);
    setOpenIndex((prev) => (prev >= next.length ? next.length - 1 : prev));
  };

  const handleUploadDoc = async (
    mIdx: number,
    docType: BajajUploadDocType,
    file: File
  ) => {
    const key = `${mIdx}-${docType}`;
    try {
      setUploadingKey(key);
      const uploaded = await uploadMutation.mutateAsync({ file, docType });
      onChangeMembers(
        members.map((m, i) => {
          if (i !== mIdx) return m;
          if (docType === "aadhaar_front") {
            return {
              ...m,
              aadhaar_front_uuid: uploaded.uuid,
              aadhaar_front_url: uploaded.url,
            };
          }
          if (docType === "aadhaar_back") {
            return {
              ...m,
              aadhaar_back_uuid: uploaded.uuid,
              aadhaar_back_url: uploaded.url,
            };
          }
          return {
            ...m,
            pan_uuid: uploaded.uuid,
            pan_url: uploaded.url,
          };
        })
      );
      clearMemberError(
        mIdx,
        docType === "pan_image" ? "pan_uuid" : `${docType}_uuid`
      );
      toast.success("Document uploaded successfully.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to upload document.");
    } finally {
      setUploadingKey(null);
    }
  };

  const handleRemoveDoc = async (
    mIdx: number,
    docType: BajajUploadDocType
  ) => {
    const m = members[mIdx];
    if (!m) return;
    const uuid =
      docType === "aadhaar_front"
        ? m.aadhaar_front_uuid
        : docType === "aadhaar_back"
          ? m.aadhaar_back_uuid
          : m.pan_uuid;
    const key = `${mIdx}-${docType}`;
    try {
      setUploadingKey(key);
      if (uuid) await deleteMutation.mutateAsync(uuid);
      onChangeMembers(
        members.map((mem, i) => {
          if (i !== mIdx) return mem;
          if (docType === "aadhaar_front") {
            return { ...mem, aadhaar_front_uuid: "", aadhaar_front_url: "" };
          }
          if (docType === "aadhaar_back") {
            return { ...mem, aadhaar_back_uuid: "", aadhaar_back_url: "" };
          }
          return { ...mem, pan_uuid: "", pan_url: "" };
        })
      );
      toast.success("Document removed.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to remove document.");
    } finally {
      setUploadingKey(null);
    }
  };

  const nonStpActive = useMemo(
    () => hasAnyNonStpMember(members, selfCovered),
    [members, selfCovered]
  );

  const insuredCount = useMemo(
    () =>
      members.filter((m) => selfCovered || !m.is_proposer_only).length,
    [members, selfCovered]
  );

  const firstInsuredIdx = useMemo(
    () => members.findIndex((m) => !m.is_proposer_only),
    [members]
  );

  const runValidation = (): boolean => {
    const res = validateMemberDetails({
      members,
      selfCovered,
      planType,
    });
    if (res.globalError || res.firstInvalidIndex !== null) {
      setErrorsByIndex(res.errorsByIndex);
      setGlobalError(res.globalError || "");
      if (res.firstInvalidIndex !== null) {
        setOpenIndex(res.firstInvalidIndex);
      }
      toast.error(
        res.globalError ||
          `Please complete all required details for Member ${(res.firstInvalidIndex ?? 0) + 1}.`
      );
      return false;
    }
    setErrorsByIndex({});
    setGlobalError("");
    return true;
  };

  const handleMemberNext = async (idx: number) => {
    const res = validateMemberDetails({
      members,
      selfCovered,
      planType,
    });
    const mErrs = res.errorsByIndex[idx] ?? {};
    if (Object.keys(mErrs).length > 0) {
      setErrorsByIndex((prev) => ({ ...prev, [idx]: mErrs }));
      setOpenIndex(idx);
      toast.error(`Please fix highlighted fields for Member ${idx + 1}.`);
      return;
    }

    setErrorsByIndex((prev) => {
      const copy = { ...prev };
      delete copy[idx];
      return copy;
    });

    if (idx < members.length - 1) {
      setOpenIndex(idx + 1);
      return;
    }
    await handleProceedClick();
  };

  const handleProceedClick = async () => {
    if (!runValidation()) return;
    if (nonStpActive) {
      setNonStpReviewOpen(true);
      return;
    }
    await onProceedStandard(members, occupationOptions);
  };

  const handleManualClick = async () => {
    if (!runValidation()) return;
    await onProceedManual(members, occupationOptions);
  };

  const renderMemberAccordion = (
    member: BajajStep4MemberValues,
    idx: number,
    options: { isProposerCard: boolean; badgeLabel: string }
  ) => {
    const isOpen = openIndex === idx;
    const mErrors = errorsByIndex[idx] ?? {};
    const hasErrors = Object.keys(mErrors).length > 0;
    const fullName =
      getBajajMemberFullName(member) ||
      (options.isProposerCard ? "Proposer / Policyholder" : `Member ${options.badgeLabel}`);
    const age = computeBajajAge(member.dob);
    const dobDisplay = formatBajajDatePartsDmy(member.dob);
    const isHead = idx === 0 || member.is_head;
    const memberNonStp = isMemberNonStp(member);
    const effectiveIsProposerOnly = options.isProposerCard || member.is_proposer_only;
    const showSumInsured =
      !effectiveIsProposerOnly &&
      (!isFloater || idx === firstInsuredIdx || isHead);

    return (
      <div
        key={member.id}
        className={cn(
          "overflow-hidden rounded-xl border transition-colors",
          hasErrors
            ? "border-[var(--error)]"
            : isOpen
              ? options.isProposerCard
                ? "border-amber-500/70 shadow-2xs"
                : "border-[#0277BD]/55 shadow-2xs"
              : "border-[var(--border)]"
        )}
      >
        {/* Accordion Header */}
        <button
          type="button"
          onClick={() => setOpenIndex(isOpen ? -1 : idx)}
          className="flex w-full items-center justify-between gap-2.5 sm:gap-3 bg-[var(--background)] px-3.5 py-3 sm:px-4 sm:py-3.5 text-left transition-colors hover:bg-[var(--surface-secondary)] cursor-pointer"
        >
          <div className="flex items-start gap-2.5 sm:gap-3 min-w-0 flex-1">
            <span
              className={cn(
                "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-2xs",
                options.isProposerCard
                  ? "bg-amber-600"
                  : "bg-gradient-to-br from-[#0277BD] to-[#01579B]"
              )}
            >
              {options.badgeLabel}
            </span>

            <div className="flex flex-col gap-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate max-w-full">
                  {fullName}
                </span>
                {effectiveIsProposerOnly ? (
                  <TagBadge tone="warning">PROPOSER ONLY</TagBadge>
                ) : (
                  member.relation && (
                    <TagBadge tone="blue">{member.relation}</TagBadge>
                  )
                )}
                {isHead && <TagBadge tone="success">Head Member</TagBadge>}
                {memberNonStp && <TagBadge tone="warning">Non-STP</TagBadge>}
                {hasErrors && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--error)]">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Incomplete
                  </span>
                )}
              </div>

              <p className="text-[11px] leading-snug text-[var(--text-secondary)]">
                DOB: {dobDisplay || "—"} {age !== "—" ? `(${age} yrs)` : ""} •{" "}
                Gender: {member.gender || "—"}
                {member.gross_income
                  ? ` • Income: ₹${Number(member.gross_income).toLocaleString("en-IN")}`
                  : ""}
              </p>
            </div>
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
          <div className="p-4 sm:p-6 space-y-5 sm:space-y-6 bg-[var(--surface)] border-t border-[var(--border)]">
            {effectiveIsProposerOnly && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
                <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                <span>
                  Policyholder / Proposer Only: Not covered as an insured life. Aadhaar &amp; PAN verification and Nominee details remain required.
                </span>
              </div>
            )}

            {/* 0. Sum Insured Card */}
            {showSumInsured && (
              <div className="rounded-xl border border-[#BFDBFE] bg-[#EAF3FA]/45 p-3.5 sm:p-4 dark:border-sky-900/60 dark:bg-sky-950/20">
                <div className="max-w-xs">
                  <FormFieldLabel required>
                    {isFloater ? "Floater Sum Insured" : "Member Sum Insured"}
                  </FormFieldLabel>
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
              </div>
            )}

            {/* 1. Demographics (4-column Grid) */}
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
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
                    error={mErrors.middle_name}
                  />
                  <FormFieldError message={mErrors.middle_name} />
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

                <div>
                  <FormFieldLabel required>Relation</FormFieldLabel>
                  <AppSelect
                    options={BAJAJ_MEMBER_RELATION_OPTIONS}
                    value={member.relation}
                    onChange={(val) => updateMemberField(idx, "relation", val)}
                    placeholder="Select Relation"
                    searchable={false}
                    error={Boolean(mErrors.relation)}
                  />
                  <FormFieldError message={mErrors.relation} />
                </div>

                <div>
                  <FormFieldLabel required>Gender</FormFieldLabel>
                  <AppSelect
                    options={BAJAJ_GENDER_OPTIONS}
                    value={member.gender}
                    onChange={(val) => updateMemberField(idx, "gender", val)}
                    placeholder="Select Gender"
                    searchable={false}
                    error={Boolean(mErrors.gender)}
                  />
                  <FormFieldError message={mErrors.gender} />
                </div>

                <div>
                  <FormFieldLabel required={false}>Marital Status</FormFieldLabel>
                  <AppSelect
                    options={BAJAJ_MARITAL_STATUS_OPTIONS}
                    value={member.marital_status}
                    onChange={(val) =>
                      updateMemberField(idx, "marital_status", val)
                    }
                    placeholder="Select Marital Status"
                    searchable={false}
                  />
                </div>

                <div>
                  <FormFieldLabel required>Occupation</FormFieldLabel>
                  <AppSelect
                    options={occupationOptions}
                    value={member.occupation_code}
                    onChange={(val) => {
                      const selectedOpt = occupationOptions.find(
                        (o) => o.value === val
                      );
                      patchMember(idx, {
                        occupation_code: selectedOpt?.value || val || "",
                        occupation: selectedOpt?.label || "",
                      });
                      clearMemberError(idx, "occupation_code");
                      setGlobalError("");
                    }}
                    placeholder="Select Occupation"
                    searchPlaceholder="Search occupation..."
                    isLoading={
                      policyDropdownsQuery.isLoading || occupationsQuery.isLoading
                    }
                    error={Boolean(mErrors.occupation_code)}
                  />
                  <FormFieldError message={mErrors.occupation_code} />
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

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="sm:col-span-2">
                  <FormFieldLabel required>Date of Birth</FormFieldLabel>
                  <BajajSegmentedDateInput
                    idPrefix={`bajaj-m-${idx}-dob`}
                    value={member.dob}
                    onChange={(dob) => updateMemberField(idx, "dob", dob)}
                    error={Boolean(mErrors.dob)}
                  />
                  <FormFieldError message={mErrors.dob} />
                </div>

                <div>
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

                <div>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                <div>
                  <FormFieldLabel required={false}>
                    Monthly Income (Optional)
                  </FormFieldLabel>
                  <Input
                    inputMode="numeric"
                    value={member.monthly_income}
                    onChange={(e) =>
                      updateMemberField(
                        idx,
                        "monthly_income",
                        e.target.value.replace(/\D/g, "")
                      )
                    }
                    placeholder="Monthly income"
                  />
                </div>

                <div>
                  <FormFieldLabel required={false}>
                    Mobile Number (Optional)
                  </FormFieldLabel>
                  <MobileNumberInput
                    maxLength={10}
                    value={member.mobile_number}
                    onChange={(e) =>
                      updateMemberField(
                        idx,
                        "mobile_number",
                        e.target.value.replace(/\D/g, "").slice(0, 10)
                      )
                    }
                    placeholder="10-digit mobile"
                    error={mErrors.mobile_number}
                  />
                  <FormFieldError message={mErrors.mobile_number} />
                </div>

                <div>
                  <FormFieldLabel required={false}>
                    Email Address (Optional)
                  </FormFieldLabel>
                  <Input
                    type="email"
                    value={member.email}
                    onChange={(e) =>
                      updateMemberField(
                        idx,
                        "email",
                        e.target.value.trim()
                      )
                    }
                    placeholder="name@example.com"
                    error={mErrors.email}
                  />
                  <FormFieldError message={mErrors.email} />
                </div>
              </div>
            </div>

            {/* 2. Lifestyle Habits (2-Column Toggle Cards) */}
            <div className="pt-3 border-t border-[var(--border-light)] space-y-2.5">
              <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                <Cigarette className="h-3.5 w-3.5 text-[#0277BD]" />
                Lifestyle Habits
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                {(
                  [
                    {
                      field: "smoking" as const,
                      label: "Smoking Habit",
                      sub: "Does this member smoke cigarettes?",
                    },
                    {
                      field: "tobacco" as const,
                      label: "Tobacco / Chewing Habit",
                      sub: "Does this member consume tobacco?",
                    },
                  ] as const
                ).map((item) => {
                  const isYes = member[item.field] === "Y";
                  return (
                    <div
                      key={item.field}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5"
                    >
                      <div>
                        <p className="text-xs font-bold text-[var(--text-primary)]">
                          {item.label}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          {item.sub}
                        </p>
                      </div>
                      <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5 shrink-0">
                        {(["N", "Y"] as const).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              patchMember(idx, { [item.field]: opt })
                            }
                            className={cn(
                              "rounded-md px-2.5 py-1 text-xs font-bold cursor-pointer transition-colors",
                              (isYes ? "Y" : "N") === opt
                                ? opt === "Y"
                                  ? "bg-amber-600 text-white"
                                  : "bg-[#0277BD] text-white"
                                : "text-[var(--text-secondary)]"
                            )}
                          >
                            {opt === "Y" ? "Yes" : "No"}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 2.1 Plan 9 Features (when Plan 9 & Insured Member) */}
            {isPlan9 && !effectiveIsProposerOnly && (
              <BajajStep4PlanNineFeatures
                values={isFloater ? plan9Values : member.plan_9 ?? plan9Values}
                onChangeField={(field, val) =>
                  handleMemberPlan9Change(idx, field, val)
                }
              />
            )}

            {/* 3. Aadhaar & PAN Details */}
            <div className="space-y-3 pt-3 border-t border-[var(--border-light)]">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Aadhaar &amp; PAN Details{" "}
                <span className="font-normal text-[var(--text-muted)]">
                  {isHead ? "(Required for Head Member)" : "(Optional)"}
                </span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                <div>
                  <FormFieldLabel required={isHead}>
                    Aadhaar Number
                  </FormFieldLabel>
                  <Input
                    inputMode="numeric"
                    maxLength={12}
                    value={member.aadhaar_no}
                    onChange={(e) =>
                      updateMemberField(
                        idx,
                        "aadhaar_no",
                        e.target.value.replace(/\D/g, "").slice(0, 12)
                      )
                    }
                    placeholder="12-digit Aadhaar"
                    error={mErrors.aadhaar_no}
                    rightIcon={
                      !validateAadhaar(member.aadhaar_no) ? (
                        <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
                      ) : null
                    }
                  />
                  <FormFieldError message={mErrors.aadhaar_no} />
                </div>

                <BajajFileUploadField
                  label="Aadhaar Front Upload"
                  required={isHead}
                  placeholder="Choose file..."
                  fileUrl={member.aadhaar_front_url}
                  fileUuid={member.aadhaar_front_uuid}
                  isBusy={uploadingKey === `${idx}-aadhaar_front`}
                  error={mErrors.aadhaar_front_uuid}
                  onSelectFile={(f) =>
                    void handleUploadDoc(idx, "aadhaar_front", f)
                  }
                  onRemoveFile={() =>
                    void handleRemoveDoc(idx, "aadhaar_front")
                  }
                  onPreview={(url, title) => setPreviewDoc({ url, title })}
                />

                <BajajFileUploadField
                  label="Aadhaar Back Upload"
                  required={isHead}
                  placeholder="Choose file..."
                  fileUrl={member.aadhaar_back_url}
                  fileUuid={member.aadhaar_back_uuid}
                  isBusy={uploadingKey === `${idx}-aadhaar_back`}
                  error={mErrors.aadhaar_back_uuid}
                  onSelectFile={(f) =>
                    void handleUploadDoc(idx, "aadhaar_back", f)
                  }
                  onRemoveFile={() =>
                    void handleRemoveDoc(idx, "aadhaar_back")
                  }
                  onPreview={(url, title) => setPreviewDoc({ url, title })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div>
                  <FormFieldLabel required={isHead}>PAN Number</FormFieldLabel>
                  <Input
                    maxLength={10}
                    value={member.pan_no}
                    onChange={(e) =>
                      updateMemberField(
                        idx,
                        "pan_no",
                        formatPanInput(e.target.value)
                      )
                    }
                    placeholder="ADSDF1234Q"
                    error={mErrors.pan_no}
                    rightIcon={
                      !validatePAN(member.pan_no) ? (
                        <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
                      ) : null
                    }
                  />
                  <FormFieldError message={mErrors.pan_no} />
                </div>

                <BajajFileUploadField
                  label="PAN Upload"
                  required={isHead}
                  placeholder="Choose PAN file..."
                  fileUrl={member.pan_url}
                  fileUuid={member.pan_uuid}
                  isBusy={uploadingKey === `${idx}-pan_image`}
                  error={mErrors.pan_uuid}
                  onSelectFile={(f) =>
                    void handleUploadDoc(idx, "pan_image", f)
                  }
                  onRemoveFile={() => void handleRemoveDoc(idx, "pan_image")}
                  onPreview={(url, title) => setPreviewDoc({ url, title })}
                />
              </div>
            </div>

            {/* 4. Nominee Details */}
            <div className="space-y-3 pt-3 border-t border-[var(--border-light)]">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Nominee Details
              </h4>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 sm:p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    Nominee #1
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
                  <div className="sm:col-span-2 lg:col-span-4">
                    <FormFieldLabel required>Nominee Name</FormFieldLabel>
                    <Input
                      value={member.nominee_name}
                      onChange={(e) =>
                        updateMemberField(idx, "nominee_name", e.target.value)
                      }
                      placeholder="NOMINEE FULL NAME"
                      error={mErrors.nominee_name}
                    />
                    <FormFieldError message={mErrors.nominee_name} />
                  </div>

                  <div className="sm:col-span-2 lg:col-span-5">
                    <FormFieldLabel required>
                      Nominee Date of Birth
                    </FormFieldLabel>
                    <BajajSegmentedDateInput
                      idPrefix={`bajaj-m-${idx}-nom-dob`}
                      value={member.nominee_dob}
                      onChange={(dob) =>
                        updateMemberField(idx, "nominee_dob", dob)
                      }
                      error={Boolean(mErrors.nominee_dob)}
                    />
                    <FormFieldError message={mErrors.nominee_dob} />
                  </div>

                  <div className="sm:col-span-2 lg:col-span-3">
                    <FormFieldLabel required>Relation</FormFieldLabel>
                    <AppSelect
                      options={BAJAJ_NOMINEE_RELATION_OPTIONS}
                      value={member.nominee_relation}
                      onChange={(val) =>
                        updateMemberField(idx, "nominee_relation", val)
                      }
                      placeholder="Relation"
                      searchable={false}
                      error={Boolean(mErrors.nominee_relation)}
                    />
                    <FormFieldError message={mErrors.nominee_relation} />
                  </div>
                </div>
              </div>
            </div>

            {/* 5. Individual Rider Selection OR Floater Per-Member Insta Shield */}
            {!effectiveIsProposerOnly && ridersList.length > 0 && (
              <div className="pt-3 border-t border-[var(--border-light)]">
                <BajajStep4RiderSelector
                  ridersList={ridersList}
                  riderFlags={member.rider_flags}
                  medicalConditions={member.medical_conditions}
                  isPlanNine={isPlan9}
                  subProductName={subProductName}
                  sumInsured={member.sum_insured}
                  memberDob={member.dob}
                  onlyInstaShield={isFloater}
                  onChangeFlags={(nextFlags) =>
                    patchMember(idx, { rider_flags: nextFlags })
                  }
                  onChangeMedicalConditions={(nextCond) =>
                    patchMember(idx, { medical_conditions: nextCond })
                  }
                  title={
                    isFloater
                      ? "Member Insta Shield & Medical Conditions"
                      : "Individual Rider Selection"
                  }
                  subtitle={
                    isFloater
                      ? "Select Insta Shield & conditions independently for this member (Age ≤ 55 yrs)"
                      : undefined
                  }
                />
              </div>
            )}

            {/* 6. Medical Declaration (Insured Members Only) */}
            {!effectiveIsProposerOnly && (
              <BajajStep4MedicalDeclaration
                member={member}
                memberIndex={idx}
                planLabel={subProductName}
                error={mErrors.medical_questions}
                onPatchMember={(patch) => patchMember(idx, patch)}
              />
            )}

            {/* Per-Member Next CTA */}
            <div className="flex justify-end pt-3 border-t border-[var(--border-light)]">
              <Button
                type="button"
                disabled={isSaving}
                onClick={() => void handleMemberNext(idx)}
                className={cn(
                  "w-full sm:w-auto gap-1.5 text-white shrink-0",
                  idx === members.length - 1 && nonStpActive
                    ? "bg-amber-600 hover:bg-amber-700"
                    : "bg-gradient-to-r from-[#0277BD] to-[#01579B] hover:from-[#0266A4] hover:to-[#014C86]"
                )}
              >
                {idx < members.length - 1 ? (
                  <>
                    Next: Member {idx + 2}
                    <ArrowRight className="h-4 w-4" />
                  </>
                ) : nonStpActive ? (
                  <>
                    <ClipboardCheck className="h-4 w-4" />
                    REVIEW &amp; PROCESS
                  </>
                ) : (
                  <>
                    Save Members &amp; Calculate Premium
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="animate-fadeIn flex flex-col justify-between min-h-[500px] space-y-4 sm:space-y-6">
      {/* Section A: Header & Summary Pills */}
      <Card className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs">
        <CardHeader className="border-b border-[var(--border)] bg-gradient-to-r from-[#EAF3FA]/70 via-[#EAF3FA]/30 to-transparent px-4 py-4 sm:px-6 sm:py-4.5 flex flex-col xl:flex-row xl:items-center justify-between gap-3.5 dark:from-sky-950/30 dark:via-sky-950/10">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FA] border border-[#BFDBFE] text-[#0277BD] shadow-2xs dark:border-sky-800/60 dark:bg-sky-950/45 dark:text-sky-300">
              <Users className="h-4.5 w-4.5" />
            </span>
            <div className="space-y-0.5 min-w-0">
              <CardTitle className="text-sm sm:text-base font-extrabold tracking-tight text-[#0277BD] dark:text-sky-300">
                4. Member Details &amp; Document Uploads
              </CardTitle>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Review member demographics, upload Aadhaar &amp; PAN documents, and toggle medical riders.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center xl:justify-end gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {!selfCovered && (
                <span className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 text-xs font-bold text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  1 Proposer (Not Insured)
                </span>
              )}
              <span className="inline-flex flex-1 sm:flex-initial h-9 items-center justify-center gap-1.5 rounded-xl border border-[#BFDBFE] bg-[#EAF3FA] px-3 text-xs font-bold text-[#0277BD] whitespace-nowrap dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300">
                {insuredCount} Insured Member(s)
              </span>
              <label className="inline-flex flex-1 sm:flex-initial h-9 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--text-primary)] shadow-2xs transition-colors hover:bg-[var(--surface-secondary)] cursor-pointer select-none whitespace-nowrap">
                <Checkbox
                  checked={selfCovered}
                  onCheckedChange={(c) => handleToggleSelfCovered(Boolean(c))}
                />
                <span>Self Covered</span>
              </label>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddMember}
              className="w-full sm:w-auto h-9 rounded-xl gap-1.5 border-[#0277BD]/30 bg-[var(--surface)] px-3.5 text-xs font-semibold text-[#0277BD] shadow-2xs hover:bg-[#EAF3FA] hover:border-[#0277BD]/55 dark:border-sky-800/60 dark:text-sky-300 dark:hover:bg-sky-950/35"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              Add Member
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-3.5 sm:p-5 space-y-4">
          {globalError && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-[#C83E4D] dark:border-rose-900/50 dark:bg-rose-950/30">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{globalError}</span>
            </div>
          )}

          {/* Section B: Policy-Level Floater Plan 9 Features */}
          {isFloater && isPlan9 && (
            <BajajStep4PolicyFeatures
              values={plan9Values}
              onChangeField={handleFloaterPlan9Change}
            />
          )}

          {/* Section C: Policy-Level Floater Rider Selection */}
          {isFloater && members.length > 0 && ridersList.length > 0 && (
            <div className="rounded-xl border border-[var(--border)] bg-slate-50/90 p-3.5 sm:p-4 space-y-3 sm:space-y-3.5 shadow-2xs mb-4 dark:bg-slate-800/60">
              <BajajStep4RiderSelector
                ridersList={ridersList}
                riderFlags={policyRiderFlags}
                medicalConditions={policyMedicalConditions}
                isPlanNine={isPlan9}
                subProductName={subProductName}
                sumInsured={headSi}
                allMembersForAgeCheck={members}
                onChangeFlags={handleFloaterRiderFlagsChange}
                onChangeMedicalConditions={handleFloaterMedicalConditionsChange}
                title="Policy Rider Selection (Floater)"
                subtitle="Riders selected here apply to all floater members"
                excludeInstaShield={true}
              />
            </div>
          )}

          {/* Section D: Member Cards Layout (Mode 1 vs Mode 2) */}
          {!selfCovered && members[0]?.is_proposer_only ? (
            <div className="space-y-5">
              {/* Part 1: Proposer Card */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-600" />
                    <UserCheck className="h-4 w-4 text-amber-600" />
                    <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                      Policyholder / Proposer Details (Not Insured)
                    </h3>
                  </div>
                  <TagBadge tone="warning">
                    Aadhaar &amp; PAN Documents Required
                  </TagBadge>
                </div>
                {renderMemberAccordion(members[0], 0, {
                  isProposerCard: true,
                  badgeLabel: "P",
                })}
              </div>

              {/* Part 2: Insured Persons */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#0277BD]" />
                    <Users className="h-4 w-4 text-[#0277BD]" />
                    <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                      Insured Persons ({Math.max(0, members.length - 1)} Covered Life/Lives)
                    </h3>
                  </div>
                  <span className="text-[11px] text-[var(--text-secondary)]">
                    Members covered under insurance benefits
                  </span>
                </div>
                <div className="space-y-3.5 sm:space-y-4">
                  {members.slice(1).map((mem, sliceIdx) =>
                    renderMemberAccordion(mem, sliceIdx + 1, {
                      isProposerCard: false,
                      badgeLabel: String(sliceIdx + 1),
                    })
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5 sm:space-y-4">
              {members.map((member, idx) =>
                renderMemberAccordion(member, idx, {
                  isProposerCard: false,
                  badgeLabel: String(idx + 1),
                })
              )}
            </div>
          )}

          {/* Section E: Bottom Action Bar */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 sm:gap-4 pt-6 border-t border-[var(--border)]">
            <Button
              type="button"
              variant="outline"
              onClick={onBack}
              className="w-full sm:w-auto gap-1.5 mr-auto"
            >
              <ArrowLeft className="h-4 w-4" />
              PREVIOUS STEP
            </Button>

            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => void handleManualClick()}
              className="w-full sm:w-auto gap-1.5 border-emerald-300 bg-emerald-50/70 text-[#16845B] hover:bg-emerald-100 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-300"
            >
              <FilePlus2 className="h-4 w-4" />
              CREATE MANUAL POLICY
            </Button>

            <Button
              type="button"
              disabled={isSaving}
              onClick={() => void handleProceedClick()}
              className={cn(
                "w-full sm:w-auto gap-2 text-white shadow-xs",
                nonStpActive
                  ? "bg-amber-600 hover:bg-amber-700"
                  : "bg-gradient-to-r from-[#0277BD] to-[#01579B] hover:from-[#0266A4] hover:to-[#014C86]"
              )}
            >
              {nonStpActive ? (
                <>
                  <ClipboardCheck className="h-4 w-4" />
                  REVIEW &amp; PROCESS
                </>
              ) : (
                <>
                  SAVE &amp; NEXT
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Non-STP Medical Declaration Review Modal */}
      <BajajStep4NonStpReviewModal
        open={nonStpReviewOpen}
        onOpenChange={setNonStpReviewOpen}
        members={members}
        isSelfCovered={selfCovered}
        onConfirm={async () => {
          setNonStpReviewOpen(false);
          await onProceedStandard(members, occupationOptions);
        }}
        isSubmitting={isSaving}
      />

      <BajajFilePreviewDialog
        preview={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
}
