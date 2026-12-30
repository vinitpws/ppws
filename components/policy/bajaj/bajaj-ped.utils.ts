import type {
  BajajMedicalDeclarationEntry,
  BajajMedicalDeclarationState,
  BajajMedicalQuestionId,
  BajajMemberPedPayload,
  BajajPedKey,
  BajajStep4MemberValues,
} from "@/types/bajaj-proposal";

export const BAJAJ_Q1_DISEASE_CODES: ReadonlyArray<{
  code: string;
  label: string;
}> = [
  { code: "D", label: "Diabetes" },
  { code: "H", label: "Hypertension" },
  { code: "CD", label: "Cholesterol Disorder" },
  { code: "O", label: "Obesity" },
  { code: "C", label: "Cardiovascular diseases" },
  { code: "OTHER", label: "Other diseases" },
] as const;

export const Q1_CODE_LABEL_MAP: Record<string, string> =
  BAJAJ_Q1_DISEASE_CODES.reduce(
    (acc, item) => {
      acc[item.code] = item.label;
      return acc;
    },
    {} as Record<string, string>
  );

const Q1_VALID_CODES = new Set(BAJAJ_Q1_DISEASE_CODES.map((c) => c.code));
const Q1_CODE_ORDER = BAJAJ_Q1_DISEASE_CODES.map((c) => c.code);

export interface BajajMedicalQuestionMeta {
  id: BajajMedicalQuestionId;
  number: number;
  pedKey: BajajPedKey;
  shortLabel: string;
  question: string;
}

export const BAJAJ_MEDICAL_DECLARATION_QUESTIONS: ReadonlyArray<BajajMedicalQuestionMeta> =
  [
    {
      id: "q1_ailments",
      number: 1,
      pedKey: "ped_details",
      shortLabel: "Pre-Existing Diseases / Ailments",
      question:
        "Has any of the persons to be insured suffer from/or investigated for any of the following? Disorder of the heart, or circulatory system, chest pain, high blood pressure, stroke, asthma any respiratory conditions, cancer tumor lump of any kind, diabetes, hepatitis, disorder of urinary tract or kidneys, blood disorder, any mental or psychiatric conditions, any disease of brain or nervous system, fits (epilepsy), slipped disc, backache, any congenital/ birth defects/ urinary diseases, AIDS or positive HIV. If yes, indicate in the table given below. If yes please provide details",
    },
    {
      id: "q2_past_4_years",
      number: 2,
      pedKey: "memasthma",
      shortLabel: "Health Complaints / Surgery / Medication",
      question:
        "Do you or any of the family members to be covered have/had any health complaints/met with any accident in the past 4 years and prior to 4 years and have been taking treatment, regular medication (self/ prescribed) or planned for any treatment / surgery / hospitalization?",
    },
    {
      id: "q3_substance_use",
      number: 3,
      pedKey: "memsmkertbco",
      shortLabel: "Smoking / Tobacco / Alcohol",
      question:
        "Do you smoke cigarettes or consume tobacco (chewing paste) / alcohol, nicotine or marijuana in any form? Please give duration and daily consumption",
    },
    {
      id: "q4_family_history",
      number: 4,
      pedKey: "memcholstrldisordr",
      shortLabel: "Family Medical History",
      question:
        "Have you or any of your immediate family members (father, mother, brother, or sister) have/had cancer, heart attack, or stroke and at what age? Prior to age 60?",
    },
    {
      id: "q5_proposal_declined",
      number: 5,
      pedKey: "memheartdisease",
      shortLabel: "Prior Insurance Declined / Postponed",
      question:
        "Has any proposal for life, critical illness or health related insurance on your life or lives ever been postponed, declined or accepted on special terms? If yes, give details",
    },
    {
      id: "q6_covid_vaccination",
      number: 6,
      pedKey: "memobesity",
      shortLabel: "Covid-19 Vaccination",
      question:
        "Are you vaccinated against Covid 19? (If yes, Give Vaccination Details.)",
    },
    {
      id: "q7_genetic_disease",
      number: 7,
      pedKey: "memberGenetic",
      shortLabel: "Genetic Disease / Disorder",
      question:
        "Have you or your spouse/partner or family member of either family (maternal or paternal) suffered from or are suffering from any genetic disease or have been advised any test to evaluate genetic disorders? Examples - Thalassemia, Down Syndrome, Sickle Cell Anaemia, Cystic Fibrosis, Haemophilia or any other chromosomal abnormality, etc.",
    },
  ] as const;

export function createEmptyPedPayload(): BajajMemberPedPayload {
  return {
    ped_details: "0",
    memsmkertbco: "0",
    memasthma: "0",
    memcholstrldisordr: "0",
    memheartdisease: "0",
    memhypertension: "0",
    memdiabetes: "0",
    memobesity: "0",
    memberGenetic: "0",
  };
}

export function createEmptyMedicalDeclaration(): BajajMedicalDeclarationState {
  return {};
}

export function createAllNoMedicalDeclaration(): BajajMedicalDeclarationState {
  const next: BajajMedicalDeclarationState = {};
  for (const q of BAJAJ_MEDICAL_DECLARATION_QUESTIONS) {
    next[q.id] = {
      answer: "N",
      details: "",
      ...(q.id === "q1_ailments" ? { selected_codes: [] } : {}),
    };
  }
  return next;
}

export function normalizeQ1Codes(codes?: string[]): string[] {
  if (!Array.isArray(codes) || codes.length === 0) return [];
  const seen = new Set<string>();
  for (const raw of codes) {
    const cleaned = String(raw ?? "")
      .replace(/^#+/, "")
      .trim()
      .toUpperCase();
    if (cleaned && Q1_VALID_CODES.has(cleaned)) {
      seen.add(cleaned);
    }
  }
  return Q1_CODE_ORDER.filter((c) => seen.has(c));
}

export function formatCommaRemarks(raw?: string): string {
  const str = String(raw ?? "").trim();
  if (!str) return "";
  return str
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .join(", ");
}

/**
 * Formats Bajaj PED/medical remarks for clean UI display:
 * - Strips raw `1:D,CD,OTHER:` / `1:` prefixes
 * - Cleans leading/trailing `:`, `,`, `;`, whitespace
 * - Normalizes commas and collapses extra whitespace
 * - Adds a space after numbered prefixes like `3.Do` -> `3. Do`
 */
export function formatPedDisplayRemarks(raw?: string | null): string {
  let text = String(raw ?? "").trim();
  if (!text || text === "0" || text === "1") return "";

  const rawPrefixMatch = text.match(
    /^1:(?:#?(?:D|H|CD|O|C|OTHER)(?:\s*,\s*#?(?:D|H|CD|O|C|OTHER))*)(?::|$)/i
  );
  if (rawPrefixMatch) {
    text = text.slice(rawPrefixMatch[0].length);
  } else if (text.startsWith("1:")) {
    text = text.slice(2);
  }

  text = text.replace(/^[:;,\s]+|[:;,\s]+$/g, "");
  if (!text) return "";

  text = text
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");

  text = text.replace(/\s+/g, " ").trim();
  text = text.replace(/(\b\d+\.)(?=[A-Za-z])/g, "$1 ");
  text = text.replace(/^[:;,\s]+|[:;,\s]+$/g, "").trim();

  return text;
}

function parseQ1PedValue(rawVal: unknown): {
  answer: "Y" | "N";
  selected_codes: string[];
  details: string;
} {
  const str = String(rawVal ?? "").trim();
  if (!str || str === "0" || str.toUpperCase() === "N") {
    return { answer: "N", selected_codes: [], details: "" };
  }
  if (str === "1" || str.toUpperCase() === "Y") {
    return { answer: "Y", selected_codes: [], details: "" };
  }

  // Matches "1:D,H:Mild BP" or "1:D,H" or "1:Some remarks"
  if (str.startsWith("1:")) {
    const rest = str.slice(2);
    const colonIdx = rest.indexOf(":");
    if (colonIdx !== -1) {
      const codeSeg = rest.slice(0, colonIdx);
      const remarksSeg = rest.slice(colonIdx + 1).trim();
      const parsedCodes = normalizeQ1Codes(codeSeg.split(","));
      if (parsedCodes.length > 0) {
        return {
          answer: "Y",
          selected_codes: parsedCodes,
          details: remarksSeg,
        };
      }
      return {
        answer: "Y",
        selected_codes: [],
        details: rest.trim(),
      };
    }

    // Single segment after "1:" -> check if it's purely Q1 codes
    const tokens = rest
      .split(",")
      .map((t) => t.replace(/^#+/, "").trim().toUpperCase())
      .filter(Boolean);
    const allTokensAreCodes =
      tokens.length > 0 && tokens.every((t) => Q1_VALID_CODES.has(t));
    if (allTokensAreCodes) {
      return {
        answer: "Y",
        selected_codes: normalizeQ1Codes(tokens),
        details: "",
      };
    }

    // Handle legacy comma-mixed tokens e.g. "D, H, High BP"
    const foundCodes: string[] = [];
    const leftoverRemarks: string[] = [];
    for (const part of rest.split(",")) {
      const t = part.trim();
      const norm = t.replace(/^#+/, "").toUpperCase();
      if (norm && Q1_VALID_CODES.has(norm)) {
        foundCodes.push(norm);
      } else if (t) {
        leftoverRemarks.push(t);
      }
    }
    return {
      answer: "Y",
      selected_codes: normalizeQ1Codes(foundCodes),
      details: leftoverRemarks.join(", "),
    };
  }

  return {
    answer: "Y",
    selected_codes: [],
    details: str,
  };
}

function parseGenericPedValue(rawVal: unknown): {
  answer: "Y" | "N";
  details: string;
} {
  const str = String(rawVal ?? "").trim();
  if (!str || str === "0" || str.toUpperCase() === "N") {
    return { answer: "N", details: "" };
  }
  if (str === "1" || str.toUpperCase() === "Y") {
    return { answer: "Y", details: "" };
  }
  if (str.startsWith("1:")) {
    return { answer: "Y", details: str.slice(2).trim() };
  }
  return { answer: "Y", details: str };
}

/**
 * Serializes a member's 7-question Non-STP medical declaration into the exact 9-key `ped` object.
 */
export function buildMemberPedPayload(
  member: Pick<
    BajajStep4MemberValues,
    "has_pre_existing_disease" | "medical_questions" | "is_proposer_only"
  >
): BajajMemberPedPayload {
  const ped = createEmptyPedPayload();
  if (member.is_proposer_only || member.has_pre_existing_disease !== "Y") {
    return ped;
  }

  const mq = member.medical_questions || {};
  for (const q of BAJAJ_MEDICAL_DECLARATION_QUESTIONS) {
    const rawEntry =
      mq[q.id] ??
      (q.id === "q6_covid_vaccination" ? mq.q6_covid_positive : undefined);
    if (!rawEntry || rawEntry.answer !== "Y") {
      ped[q.pedKey] = "0";
      continue;
    }

    if (q.id === "q1_ailments") {
      const codes = normalizeQ1Codes(rawEntry.selected_codes);
      const remarks = formatCommaRemarks(rawEntry.details);
      if (codes.length > 0 && remarks) {
        ped[q.pedKey] = `1:${codes.join(",")}:${remarks}`;
      } else if (codes.length > 0) {
        ped[q.pedKey] = `1:${codes.join(",")}`;
      } else if (remarks) {
        ped[q.pedKey] = `1:${remarks}`;
      } else {
        ped[q.pedKey] = "1";
      }
    } else {
      const remarks = formatCommaRemarks(rawEntry.details);
      ped[q.pedKey] = remarks ? `1:${remarks}` : "1";
    }
  }

  return ped;
}

function pedObjectFromCandidate(candidate: unknown): Record<string, any> {
  if (!candidate || typeof candidate !== "object") return {};
  if (!Array.isArray(candidate)) {
    return candidate as Record<string, any>;
  }
  const reconstructed: Record<string, any> = {};
  for (const item of candidate) {
    if (!item || typeof item !== "object") continue;
    const pedKey = String((item as any).ped_key || "").trim();
    if (!pedKey) continue;
    const remarks = String((item as any).details || "").trim();
    if (pedKey === "ped_details" && (item as any).disease_name) {
      const reverseMap: Record<string, string> = Object.fromEntries(
        BAJAJ_Q1_DISEASE_CODES.map((c) => [c.label.toUpperCase(), c.code])
      );
      const codes = normalizeQ1Codes(
        String((item as any).disease_name)
          .split(",")
          .map((part) => {
            const upper = part.trim().toUpperCase();
            return reverseMap[upper] || upper;
          })
      );
      if (codes.length > 0 && remarks) {
        reconstructed[pedKey] = `1:${codes.join(",")}:${remarks}`;
        continue;
      }
      if (codes.length > 0) {
        reconstructed[pedKey] = `1:${codes.join(",")}`;
        continue;
      }
    }
    reconstructed[pedKey] = remarks ? `1:${remarks}` : "1";
  }
  return reconstructed;
}

function isTruthyPedValue(val: unknown): boolean {
  const str = String(val ?? "").trim();
  return str === "1" || str.startsWith("1:") || str.toUpperCase() === "Y";
}

function extractPedObjectSource(member: any, fallbackMember?: any): Record<string, any> {
  // Priority order: fallback sources first, primary member sources last so richer values merge cleanly
  const candidates = [
    fallbackMember?.bajaj_json?.ped,
    fallbackMember?.bajaj_json_members?.ped,
    fallbackMember?.ped,
    member?.bajaj_json?.ped,
    member?.bajaj_json_members?.ped,
    member?.ped,
  ];
  const merged: Record<string, any> = {};
  for (const c of candidates) {
    const obj = pedObjectFromCandidate(c);
    for (const [key, val] of Object.entries(obj)) {
      if (val === undefined || val === null) continue;
      const str = String(val).trim();
      if (!str) continue;
      const existing = merged[key];
      if (existing === undefined || existing === null || String(existing).trim() === "") {
        merged[key] = val;
        continue;
      }
      if (isTruthyPedValue(val) && !isTruthyPedValue(existing)) {
        merged[key] = val;
      } else if (isTruthyPedValue(val) && isTruthyPedValue(existing)) {
        // Keep the more descriptive `1:...` payload over bare `1`
        if (str.length >= String(existing).trim().length) {
          merged[key] = val;
        }
      }
    }
  }
  return merged;
}

function extractMedicalQuestionsSource(
  member: any,
  fallbackMember?: any
): Record<string, BajajMedicalDeclarationEntry> {
  const sources = [
    fallbackMember?.bajaj_json?.medical_questions,
    fallbackMember?.bajaj_json_members?.medical_questions,
    fallbackMember?.medical_questions,
    member?.bajaj_json?.medical_questions,
    member?.bajaj_json_members?.medical_questions,
    member?.medical_questions,
  ];
  const merged: Record<string, BajajMedicalDeclarationEntry> = {};

  for (const src of sources) {
    if (!src || typeof src !== "object" || Array.isArray(src)) continue;
    for (const q of BAJAJ_MEDICAL_DECLARATION_QUESTIONS) {
      const rawEntry =
        (src as Record<string, any>)[q.id] ??
        (q.id === "q6_covid_vaccination"
          ? (src as Record<string, any>).q6_covid_positive
          : undefined);
      if (!rawEntry || typeof rawEntry !== "object" || Array.isArray(rawEntry)) {
        continue;
      }
      const prev = merged[q.id];
      const nextAns: "Y" | "N" =
        String(rawEntry.answer ?? "N").toUpperCase() === "Y" ? "Y" : "N";
      const prevAns: "Y" | "N" = prev?.answer === "Y" ? "Y" : "N";
      const finalAns: "Y" | "N" =
        nextAns === "Y" || prevAns === "Y" ? "Y" : "N";

      const nextDetails =
        typeof rawEntry.details === "string" &&
        rawEntry.details !== "0" &&
        rawEntry.details !== "1"
          ? rawEntry.details
          : "";
      const prevDetails = prev?.details || "";
      const finalDetails =
        nextDetails.trim() ? nextDetails : prevDetails;

      const nextCodes = Array.isArray(rawEntry.selected_codes)
        ? normalizeQ1Codes(rawEntry.selected_codes)
        : [];
      const prevCodes = Array.isArray(prev?.selected_codes)
        ? normalizeQ1Codes(prev.selected_codes)
        : [];
      const finalCodes = normalizeQ1Codes([...prevCodes, ...nextCodes]);

      merged[q.id] = {
        answer: finalAns,
        details: finalAns === "Y" ? finalDetails : "",
        ...(q.id === "q1_ailments"
          ? { selected_codes: finalAns === "Y" ? finalCodes : [] }
          : {}),
      };
    }
  }

  return merged;
}

/**
 * Builds a GC-compatible array representation for root `member.ped` so backends
 * enforcing `Array.isArray(member.ped)` accept Step 4 submissions cleanly while
 * the full 9-key Bajaj PED object travels inside `bajaj_json_members.ped`.
 */
export function buildMemberPedArray(
  member: Partial<BajajStep4MemberValues> & { is_proposer?: boolean }
): Array<{
  question_id: BajajMedicalQuestionId;
  ped_key: BajajPedKey;
  disease_name: string;
  details: string;
}> {
  if (member.is_proposer_only || member.is_proposer) return [];
  if (member.has_pre_existing_disease !== "Y") return [];

  const mq = member.medical_questions || {};
  const list: Array<{
    question_id: BajajMedicalQuestionId;
    ped_key: BajajPedKey;
    disease_name: string;
    details: string;
  }> = [];

  for (const q of BAJAJ_MEDICAL_DECLARATION_QUESTIONS) {
    const entry =
      mq[q.id] ??
      (q.id === "q6_covid_vaccination" ? mq.q6_covid_positive : undefined);
    if (entry?.answer !== "Y") continue;
    const codes =
      q.id === "q1_ailments" ? normalizeQ1Codes(entry.selected_codes) : [];
    const diseaseLabel =
      codes.length > 0
        ? codes.map((c) => Q1_CODE_LABEL_MAP[c] || c).join(", ")
        : q.shortLabel;
    list.push({
      question_id: q.id,
      ped_key: q.pedKey,
      disease_name: diseaseLabel,
      details: formatCommaRemarks(entry.details),
    });
  }
  return list;
}

/**
 * Hydrates `has_pre_existing_disease` and `medical_questions` from saved `medical_questions` and/or `ped`.
 * Keeps Q1 disease codes out of `details` and preserves live-typing trailing spaces/commas when `entry.details` is already defined.
 */
export function hydrateMemberMedicalDeclaration(
  member: any,
  fallbackMember?: any
): {
  has_pre_existing_disease: "Y" | "N";
  medical_questions: BajajMedicalDeclarationState;
  ped: BajajMemberPedPayload;
} {
  const isProp = Boolean(
    member?.is_proposer_only ||
      member?.is_proposer ||
      String(member?.isselfcover ?? "Y").toUpperCase() === "N"
  );
  if (isProp) {
    return {
      has_pre_existing_disease: "N",
      medical_questions: {},
      ped: createEmptyPedPayload(),
    };
  }

  const savedMq = extractMedicalQuestionsSource(member, fallbackMember);
  const savedPed = extractPedObjectSource(member, fallbackMember);

  const hydratedMq: BajajMedicalDeclarationState = {};
  let anyQuestionYes = false;

  for (const q of BAJAJ_MEDICAL_DECLARATION_QUESTIONS) {
    const rawEntry = savedMq[q.id];
    const rawPedVal = savedPed[q.pedKey];

    if (rawEntry && typeof rawEntry === "object") {
      const pedParsed =
        q.id === "q1_ailments"
          ? parseQ1PedValue(rawPedVal)
          : parseGenericPedValue(rawPedVal);
      const ans: "Y" | "N" =
        String(rawEntry.answer ?? "N").toUpperCase() === "Y" ||
        pedParsed.answer === "Y"
          ? "Y"
          : "N";
      if (ans === "Y") anyQuestionYes = true;

      if (q.id === "q1_ailments") {
        const rawLiveDetails =
          typeof rawEntry.details === "string"
            ? rawEntry.details === "0" || rawEntry.details === "1"
              ? ""
              : rawEntry.details
            : "";
        const parsedFromDetails = rawLiveDetails.startsWith("1:")
          ? parseQ1PedValue(rawLiveDetails)
          : null;
        const parsedFromPed = pedParsed as {
          answer: "Y" | "N";
          selected_codes: string[];
          details: string;
        };
        const liveDetails = parsedFromDetails
          ? parsedFromDetails.details
          : rawLiveDetails || parsedFromPed.details;
        const selectedCodes = normalizeQ1Codes([
          ...(Array.isArray(rawEntry.selected_codes)
            ? rawEntry.selected_codes
            : []),
          ...(parsedFromDetails?.selected_codes ?? []),
          ...parsedFromPed.selected_codes,
        ]);

        hydratedMq[q.id] = {
          answer: ans,
          details: ans === "Y" ? liveDetails : "",
          selected_codes: ans === "Y" ? selectedCodes : [],
        };
      } else {
        const rawLiveDetails =
          typeof rawEntry.details === "string"
            ? rawEntry.details === "0" || rawEntry.details === "1"
              ? ""
              : rawEntry.details
            : "";
        const liveDetails = rawLiveDetails || pedParsed.details;

        hydratedMq[q.id] = {
          answer: ans,
          details: ans === "Y" ? liveDetails : "",
        };
      }
      continue;
    }

    if (rawPedVal !== undefined && rawPedVal !== null) {
      if (q.id === "q1_ailments") {
        const parsed = parseQ1PedValue(rawPedVal);
        if (parsed.answer === "Y") anyQuestionYes = true;
        hydratedMq[q.id] = {
          answer: parsed.answer,
          details: parsed.details,
          selected_codes: parsed.selected_codes,
        };
      } else {
        const parsed = parseGenericPedValue(rawPedVal);
        if (parsed.answer === "Y") anyQuestionYes = true;
        hydratedMq[q.id] = {
          answer: parsed.answer,
          details: parsed.details,
        };
      }
    }
  }

  const rawMaster = String(
    member?.has_pre_existing_disease ??
      fallbackMember?.has_pre_existing_disease ??
      ""
  )
    .trim()
    .toUpperCase();

  const pedHasYes = Object.values(savedPed).some((v) =>
    String(v ?? "")
      .trim()
      .startsWith("1")
  );
  const masterHasYes: "Y" | "N" =
    rawMaster === "Y" || anyQuestionYes || pedHasYes ? "Y" : "N";

  const finalMq = masterHasYes === "Y" ? hydratedMq : {};
  const finalPed = buildMemberPedPayload({
    is_proposer_only: false,
    has_pre_existing_disease: masterHasYes,
    medical_questions: finalMq,
  });

  return {
    has_pre_existing_disease: masterHasYes,
    medical_questions: finalMq,
    ped: finalPed,
  };
}

export function isMemberNonStp(
  member: Partial<BajajStep4MemberValues> & { is_proposer?: boolean }
): boolean {
  if (member.is_proposer_only || member.is_proposer) return false;
  const mq = member.medical_questions || {};
  if (member.has_pre_existing_disease === "Y") {
    const anyQYes = BAJAJ_MEDICAL_DECLARATION_QUESTIONS.some((q) => {
      const entry: BajajMedicalDeclarationEntry | undefined =
        mq[q.id] ??
        (q.id === "q6_covid_vaccination" ? mq.q6_covid_positive : undefined);
      return entry?.answer === "Y";
    });
    if (anyQYes) return true;
  }
  if (member.ped && typeof member.ped === "object") {
    return Object.values(member.ped).some((v) =>
      String(v ?? "")
        .trim()
        .startsWith("1")
    );
  }
  return false;
}

export function hasAnyNonStpMember(
  members: BajajStep4MemberValues[],
  isSelfCovered: boolean
): boolean {
  return members.some((m) => {
    if (!isSelfCovered && m.is_proposer_only) return false;
    return isMemberNonStp(m);
  });
}

export interface BajajPedConditionItem {
  code: string;
  label: string;
}

export interface BajajNonStpDeclarationItem {
  id: BajajMedicalQuestionId;
  number: number;
  shortLabel: string;
  pedKey: BajajPedKey;
  conditions: BajajPedConditionItem[];
  conditionLabels: string[];
  remarks: string;
}

export function getMemberNonStpSummary(
  member: Partial<BajajStep4MemberValues> & { is_proposer?: boolean },
  fallbackMember?: Record<string, any> | null
): {
  isNonStp: boolean;
  declaredCount: number;
  items: BajajNonStpDeclarationItem[];
  ped: BajajMemberPedPayload;
} {
  if (
    member.is_proposer_only ||
    member.is_proposer ||
    String(fallbackMember?.isselfcover ?? "").toUpperCase() === "N"
  ) {
    return {
      isNonStp: false,
      declaredCount: 0,
      items: [],
      ped: createEmptyPedPayload(),
    };
  }

  const hydrated = hydrateMemberMedicalDeclaration(member, fallbackMember);
  const mq = hydrated.medical_questions;
  const items: BajajNonStpDeclarationItem[] = [];

  for (const q of BAJAJ_MEDICAL_DECLARATION_QUESTIONS) {
    const entry = mq[q.id];
    if (entry?.answer !== "Y") continue;

    const codes =
      q.id === "q1_ailments" ? normalizeQ1Codes(entry.selected_codes) : [];
    const conditions = codes.map((c) => ({
      code: c,
      label: Q1_CODE_LABEL_MAP[c] || c,
    }));
    const conditionLabels = conditions.map((c) => c.label);

    items.push({
      id: q.id,
      number: q.number,
      shortLabel: q.shortLabel,
      pedKey: q.pedKey,
      conditions,
      conditionLabels,
      remarks: formatPedDisplayRemarks(entry.details),
    });
  }

  const rawMergedPed = extractPedObjectSource(member, fallbackMember);
  const hasExtraPedFlag =
    isTruthyPedValue(rawMergedPed.memdiabetes) ||
    isTruthyPedValue(rawMergedPed.memhypertension);

  const isNonStp =
    items.length > 0 ||
    hasExtraPedFlag ||
    Object.values(hydrated.ped).some((v) => String(v ?? "").startsWith("1"));

  return {
    isNonStp,
    declaredCount: items.length,
    items,
    ped: hydrated.ped,
  };
}
