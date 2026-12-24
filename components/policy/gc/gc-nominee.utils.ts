import type {
  GcDateParts,
  GcNomineeValues,
  GcStep1ProposerValues,
  GcStep4MemberValues,
} from "@/types/gc-proposal";

export interface GcNomineeTarget {
  targetMember?: GcStep4MemberValues;
  name: string;
  dob: GcDateParts;
  relation: string;
}

export interface GcNomineeManualOverride {
  name?: boolean;
  dob?: boolean;
  relation?: boolean;
}

export interface GcNomineeSnapshot {
  name: string;
  dob: GcDateParts;
  relation: string;
}

export interface AutoFillGcNomineesOptions {
  step1?: GcStep1ProposerValues;
  previousFamilyNames?: Set<string>;
  lastAutoByMemberId?: Record<string, GcNomineeSnapshot>;
  manualOverrideByMemberId?: Record<string, GcNomineeManualOverride>;
}

export interface AutoFillGcNomineesResult {
  members: GcStep4MemberValues[];
  changed: boolean;
  nextLastAutoByMemberId: Record<string, GcNomineeSnapshot>;
  clearedErrorKeysByIndex: Record<number, string[]>;
}

export function normalizeGcRelationCode(relation?: string): string {
  const raw = String(relation || "").trim().toUpperCase();
  if (raw === "SPOUSE") return "SPOU";
  if (raw === "DAUGHTER") return "DAUG";
  if (raw === "FATHER") return "FATH";
  if (raw === "MOTHER") return "MOTH";
  if (raw === "BROTHER") return "BROT";
  if (raw === "SISTER") return "SIST";
  return raw;
}

export function normalizeGcNomineeRelationCode(relation?: string): string {
  const norm = normalizeGcRelationCode(relation);
  // Ensure "SELF" is never set as nominee_relation
  return norm === "SELF" ? "" : norm;
}

export function getGcMemberFullNameUpper(
  member?: Partial<GcStep4MemberValues> | Partial<GcStep1ProposerValues>
): string {
  if (!member) return "";
  return [member.first_name, member.middle_name, member.last_name]
    .map((part) => String(part || "").trim())
    .filter(Boolean)
    .join(" ")
    .toUpperCase();
}

export function isGcEmptyDateParts(parts?: GcDateParts): boolean {
  return !parts || (!parts.day && !parts.month && !parts.year);
}

export function areGcDatePartsEqual(
  a?: GcDateParts,
  b?: GcDateParts
): boolean {
  return (
    (a?.day || "") === (b?.day || "") &&
    (a?.month || "") === (b?.month || "") &&
    (a?.year || "") === (b?.year || "")
  );
}

/**
 * Returns default gender ("M" / "F") inferred from member relation.
 */
export function getDefaultGenderForGcRelation(
  relation: string,
  headGender?: string
): string {
  const rel = normalizeGcRelationCode(relation);
  if (rel === "SON" || rel === "FATH" || rel === "BROT") return "M";
  if (rel === "DAUG" || rel === "MOTH" || rel === "SIST") return "F";
  if (rel === "SPOU") {
    const g = String(headGender || "").trim().toUpperCase();
    if (g === "M") return "F";
    if (g === "F") return "M";
  }
  return "";
}

function resolveRelationOfTargetToMember(
  target: GcStep4MemberValues,
  selfGender?: string
): string {
  const targetRel = normalizeGcRelationCode(target.relation);
  if (targetRel === "SPOU") return "SPOU";
  if (targetRel === "SON") return "SON";
  if (targetRel === "DAUG") return "DAUG";
  if (targetRel === "FATH") return "FATH";
  if (targetRel === "MOTH") return "MOTH";
  if (targetRel === "BROT") return "BROT";
  if (targetRel === "SIST") return "SIST";
  if (targetRel === "SELF") {
    const g = String(selfGender || target.gender || "").trim().toUpperCase();
    if (g === "M") return "MOTH"; // fallback handled specifically per caller
    return "";
  }
  return "";
}

function cloneDob(dob?: GcDateParts): GcDateParts {
  return {
    day: dob?.day || "",
    month: dob?.month || "",
    year: dob?.year || "",
  };
}

function resolveMemberIdentity(
  member: GcStep4MemberValues | undefined,
  step1?: GcStep1ProposerValues
): { name: string; dob: GcDateParts; gender: string } {
  const nameFromMember = getGcMemberFullNameUpper(member);
  const nameFromStep1 = getGcMemberFullNameUpper(step1);
  const dob = !isGcEmptyDateParts(member?.dob)
    ? cloneDob(member?.dob)
    : cloneDob(step1?.dob);
  const gender = String(member?.gender || step1?.gender || "")
    .trim()
    .toUpperCase();
  return {
    name: nameFromMember || nameFromStep1,
    dob,
    gender,
  };
}

/**
 * Determines the ideal family nominee target (name, DOB, nominee_relation)
 * for a given member according to GC pairing rules.
 */
export function findGcNomineeTarget(
  member: GcStep4MemberValues,
  allMembers: GcStep4MemberValues[],
  memberIndex: number,
  step1?: GcStep1ProposerValues
): GcNomineeTarget | null {
  if (!Array.isArray(allMembers) || allMembers.length < 2) {
    return null;
  }

  const rel = normalizeGcRelationCode(member.relation);
  const otherMembers = allMembers.filter((_, idx) => idx !== memberIndex);
  const selfIdx = allMembers.findIndex(
    (m) => normalizeGcRelationCode(m.relation) === "SELF"
  );
  const selfMember = selfIdx !== -1 ? allMembers[selfIdx] : undefined;
  const headMember = selfMember || allMembers[0];

  const spouseMember = allMembers.find(
    (m, idx) =>
      idx !== memberIndex && normalizeGcRelationCode(m.relation) === "SPOU"
  );
  const sonMember = allMembers.find(
    (m, idx) =>
      idx !== memberIndex && normalizeGcRelationCode(m.relation) === "SON"
  );
  const daugMember = allMembers.find(
    (m, idx) =>
      idx !== memberIndex && normalizeGcRelationCode(m.relation) === "DAUG"
  );
  const fathMember = allMembers.find(
    (m, idx) =>
      idx !== memberIndex && normalizeGcRelationCode(m.relation) === "FATH"
  );
  const mothMember = allMembers.find(
    (m, idx) =>
      idx !== memberIndex && normalizeGcRelationCode(m.relation) === "MOTH"
  );

  // 1. SELF <-> SPOU
  if (rel === "SELF") {
    if (spouseMember) {
      return {
        targetMember: spouseMember,
        name: getGcMemberFullNameUpper(spouseMember),
        dob: cloneDob(spouseMember.dob),
        relation: "SPOU",
      };
    }
    // Head fallback without SPOU -> members[1]
    const fallback = otherMembers[0] || allMembers[1];
    if (fallback) {
      return {
        targetMember: fallback,
        name: getGcMemberFullNameUpper(fallback),
        dob: cloneDob(fallback.dob),
        relation: resolveRelationOfTargetToMember(fallback),
      };
    }
    return null;
  }

  if (rel === "SPOU") {
    if (selfMember && selfIdx !== memberIndex) {
      const id = resolveMemberIdentity(selfMember, step1);
      return {
        targetMember: selfMember,
        name: id.name,
        dob: id.dob,
        relation: "SPOU",
      };
    }
    const firstNonSelf = allMembers[0];
    if (firstNonSelf && allMembers.indexOf(firstNonSelf) !== memberIndex) {
      return {
        targetMember: firstNonSelf,
        name: getGcMemberFullNameUpper(firstNonSelf),
        dob: cloneDob(firstNonSelf.dob),
        relation: resolveRelationOfTargetToMember(firstNonSelf),
      };
    }
    return null;
  }

  // 2. SON <-> DAUG (sibling pairing when both exist, else SELF/head with MOTH/FATH)
  if (rel === "SON") {
    if (daugMember) {
      return {
        targetMember: daugMember,
        name: getGcMemberFullNameUpper(daugMember),
        dob: cloneDob(daugMember.dob),
        relation: "SIST",
      };
    }
    if (headMember && headMember !== member) {
      const headId = resolveMemberIdentity(headMember, step1);
      const nomRel =
        headId.gender === "F" ? "MOTH" : headId.gender === "M" ? "FATH" : "";
      return {
        targetMember: headMember,
        name: headId.name,
        dob: headId.dob,
        relation: nomRel,
      };
    }
  }

  if (rel === "DAUG") {
    if (sonMember) {
      return {
        targetMember: sonMember,
        name: getGcMemberFullNameUpper(sonMember),
        dob: cloneDob(sonMember.dob),
        relation: "BROT",
      };
    }
    if (headMember && headMember !== member) {
      const headId = resolveMemberIdentity(headMember, step1);
      const nomRel =
        headId.gender === "F" ? "MOTH" : headId.gender === "M" ? "FATH" : "";
      return {
        targetMember: headMember,
        name: headId.name,
        dob: headId.dob,
        relation: nomRel,
      };
    }
  }

  // 3. FATH <-> MOTH
  if (rel === "FATH" || rel === "MOTH") {
    if (!selfMember) {
      const otherParent = rel === "FATH" ? mothMember : fathMember;
      if (otherParent) {
        return {
          targetMember: otherParent,
          name: getGcMemberFullNameUpper(otherParent),
          dob: cloneDob(otherParent.dob),
          relation: "SPOU",
        };
      }
    } else if (selfMember !== member) {
      const selfId = resolveMemberIdentity(selfMember, step1);
      const selfNomRel =
        selfId.gender === "M" ? "SON" : selfId.gender === "F" ? "DAUG" : "";
      return {
        targetMember: selfMember,
        name: selfId.name,
        dob: selfId.dob,
        relation: selfNomRel,
      };
    }
  }

  // 4. Head fallback (memberIndex === 0 without SPOU) -> members[1]
  if (memberIndex === 0) {
    const second = allMembers[1];
    if (second) {
      return {
        targetMember: second,
        name: getGcMemberFullNameUpper(second),
        dob: cloneDob(second.dob),
        relation: resolveRelationOfTargetToMember(second),
      };
    }
    return null;
  }

  // 5. Non-head fallback -> SELF / members[0]
  if (headMember && headMember !== member) {
    const headId =
      normalizeGcRelationCode(headMember.relation) === "SELF"
        ? resolveMemberIdentity(headMember, step1)
        : {
            name: getGcMemberFullNameUpper(headMember),
            dob: cloneDob(headMember.dob),
            gender: String(headMember.gender || "").trim().toUpperCase(),
          };
    const headRel = normalizeGcRelationCode(headMember.relation);
    const inferredRel =
      headRel === "BROT" || headRel === "SIST" || headRel === "SON" || headRel === "DAUG"
        ? headRel
        : rel === "BROT" || rel === "SIST"
          ? headId.gender === "F"
            ? "SIST"
            : headId.gender === "M"
              ? "BROT"
              : ""
          : "";
    return {
      targetMember: headMember,
      name: headId.name,
      dob: headId.dob,
      relation: normalizeGcNomineeRelationCode(inferredRel),
    };
  }

  return null;
}

/**
 * Automatically fills/syncs each member's primary nominee from paired family members
 * while preserving manually entered external nominee details.
 */
export function autoFillGcNominees(
  members: GcStep4MemberValues[],
  options: AutoFillGcNomineesOptions = {}
): AutoFillGcNomineesResult {
  const {
    step1,
    previousFamilyNames = new Set<string>(),
    lastAutoByMemberId = {},
    manualOverrideByMemberId = {},
  } = options;

  const currentFamilyNames = new Set<string>();
  for (const m of members) {
    const fullName = getGcMemberFullNameUpper(m);
    if (fullName) currentFamilyNames.add(fullName);
  }
  const s1Name = getGcMemberFullNameUpper(step1);
  if (s1Name) currentFamilyNames.add(s1Name);

  const isKnownFamilyName = (val: string) => {
    const upper = val.trim().toUpperCase();
    if (!upper) return false;
    return currentFamilyNames.has(upper) || previousFamilyNames.has(upper);
  };

  let changed = false;
  const nextLastAutoByMemberId: Record<string, GcNomineeSnapshot> = {};
  const clearedErrorKeysByIndex: Record<number, string[]> = {};

  const nextMembers = members.map((member, mIdx) => {
    const existingNom: GcNomineeValues = member.nominees?.[0] ?? {
      id: `nom-${member.id}-0`,
      nominee_name: "",
      nominee_dob: { day: "", month: "", year: "" },
      nominee_relation: "",
    };
    const hadNoNominees = !member.nominees || member.nominees.length === 0;
    const overrides = manualOverrideByMemberId[member.id] ?? {};
    const lastAuto = lastAutoByMemberId[member.id];

    const target = findGcNomineeTarget(member, members, mIdx, step1);
    if (!target) {
      if (lastAuto) {
        nextLastAutoByMemberId[member.id] = lastAuto;
      }
      return member;
    }

    const currentNameUpper = existingNom.nominee_name.trim().toUpperCase();
    const currentRelUpper = normalizeGcNomineeRelationCode(
      existingNom.nominee_relation
    );

    const nameIsAutoEligible =
      !overrides.name &&
      (currentNameUpper === "" ||
        (lastAuto !== undefined && currentNameUpper === lastAuto.name) ||
        isKnownFamilyName(currentNameUpper));

    // When name is manually overridden to an external person, keep DOB & relation untouched
    const isExternalManualNominee =
      overrides.name &&
      currentNameUpper !== "" &&
      !isKnownFamilyName(currentNameUpper);

    const dobIsAutoEligible =
      !overrides.dob &&
      !isExternalManualNominee &&
      (isGcEmptyDateParts(existingNom.nominee_dob) ||
        (lastAuto !== undefined &&
          areGcDatePartsEqual(existingNom.nominee_dob, lastAuto.dob)) ||
        (!isGcEmptyDateParts(target.dob) &&
          areGcDatePartsEqual(existingNom.nominee_dob, target.dob)) ||
        nameIsAutoEligible);

    const relIsAutoEligible =
      !overrides.relation &&
      !isExternalManualNominee &&
      (currentRelUpper === "" ||
        normalizeGcRelationCode(existingNom.nominee_relation) === "SELF" ||
        (lastAuto !== undefined && currentRelUpper === lastAuto.relation) ||
        (target.relation !== "" && currentRelUpper === target.relation) ||
        nameIsAutoEligible);

    const nextName = nameIsAutoEligible
      ? target.name
      : existingNom.nominee_name;
    const nextDob = dobIsAutoEligible
      ? target.dob
      : cloneDob(existingNom.nominee_dob);
    const nextRel = relIsAutoEligible
      ? normalizeGcNomineeRelationCode(target.relation)
      : normalizeGcNomineeRelationCode(existingNom.nominee_relation);

    nextLastAutoByMemberId[member.id] = {
      name: nameIsAutoEligible ? nextName : lastAuto?.name ?? "",
      dob: dobIsAutoEligible ? nextDob : lastAuto?.dob ?? { day: "", month: "", year: "" },
      relation: relIsAutoEligible ? nextRel : lastAuto?.relation ?? "",
    };

    const nameChanged = nextName !== existingNom.nominee_name;
    const dobChanged = !areGcDatePartsEqual(nextDob, existingNom.nominee_dob);
    const relChanged = nextRel !== existingNom.nominee_relation;

    if (!hadNoNominees && !nameChanged && !dobChanged && !relChanged) {
      return member;
    }

    changed = true;
    const updatedNominee: GcNomineeValues = {
      ...existingNom,
      nominee_name: nextName,
      nominee_dob: nextDob,
      nominee_relation: nextRel,
    };

    const keysToClear: string[] = [];
    if (nameChanged && nextName.trim()) {
      keysToClear.push("nominees.0.nominee_name");
    }
    if (dobChanged && nextDob.day && nextDob.month && nextDob.year) {
      keysToClear.push("nominees.0.nominee_dob");
    }
    if (relChanged && nextRel.trim()) {
      keysToClear.push("nominees.0.nominee_relation");
    }
    if (keysToClear.length > 0) {
      clearedErrorKeysByIndex[mIdx] = keysToClear;
    }

    return {
      ...member,
      nominees: hadNoNominees
        ? [updatedNominee]
        : [updatedNominee, ...member.nominees.slice(1)],
    };
  });

  return {
    members: nextMembers,
    changed,
    nextLastAutoByMemberId,
    clearedErrorKeysByIndex,
  };
}
