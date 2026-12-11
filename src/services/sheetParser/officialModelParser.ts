import { SPELL_CATALOG } from "../../data/catalog";
import {
  CLASSES,
  CONDITIONS,
  ELEMENT_INFO,
  EVERMERE_MONTHS,
  MATRICES,
  RACES,
  SKILLS,
} from "../../data/rules";
import type {
  AbilityEntry,
  AttributeKey,
  ElementId,
  InventoryItem,
  SkillId,
  WeaponEntry,
} from "../../types/rpg";
import { computeMovement, getDefaultCritThreshold } from "../../utils/calculations";
import { makeUuid } from "../dataService";
import { cleanCellOrValue, cleanLines, normalizeLookup } from "./textCleaner";
import type {
  ExtractedDocument,
  FieldConfidence,
  ImportedCharacterPreview,
  ParsedAbilityItem,
  ParsedConflict,
  ParsedField,
  ParsedSpellItem,
  ParsedTable,
  ParsedVitalPair,
  ParsedWeaponItem,
  UnmappedSnippet,
} from "./types";

function field<T>(value: T, status?: FieldConfidence, note?: string): ParsedField<T> {
  const inferred: FieldConfidence =
    status ??
    (typeof value === "string"
      ? value.trim()
        ? "recognized"
        : "empty"
      : Array.isArray(value)
        ? value.length > 0
          ? "recognized"
          : "empty"
        : value !== null && value !== undefined
          ? "recognized"
          : "empty");
  return { value, status: inferred, note };
}

function emptyField<T>(value: T): ParsedField<T> {
  return { value, status: "empty" };
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
    }
  }
  return dp[n];
}

function findOfficialSpellMatch(rawName: string) {
  const target = normalizeLookup(rawName);
  if (!target) return null;

  const exact = SPELL_CATALOG.find((s) => normalizeLookup(s.name) === target);
  if (exact) return exact;

  let best: (typeof SPELL_CATALOG)[number] | null = null;
  let bestScore = Number.POSITIVE_INFINITY;
  for (const spell of SPELL_CATALOG) {
    const candidate = normalizeLookup(spell.name);
    if (candidate.includes(target) || target.includes(candidate)) {
      const diff = Math.abs(candidate.length - target.length);
      if (diff < bestScore) {
        bestScore = diff;
        best = spell;
      }
      continue;
    }
    const dist = levenshtein(target, candidate);
    const maxAllowed = Math.max(2, Math.floor(candidate.length * 0.28));
    if (dist <= maxAllowed && dist < bestScore) {
      bestScore = dist;
      best = spell;
    }
  }
  return best;
}

const KNOWN_HEADER_LABELS = [
  "Nome",
  "Jogador",
  "Raça",
  "Raca",
  "Matriz",
  "Idade",
  "Altura",
  "Origem",
  "Deslocamento",
  "Desloc",
  "RP",
  "Nível",
  "Nivel",
  "Classe",
  "Subclasse",
  "Elemento",
  "Condição Atual",
  "Condicao Atual",
  "HP",
  "MN",
  "FOR",
  "MAG",
  "INT",
  "DES",
  "VIT",
  "CAR",
];

function extractLookaheadPairs(line: string): Map<string, string> {
  const result = new Map<string, string>();
  const escaped = KNOWN_HEADER_LABELS.map((l) => l.replace(/\s+/g, "\\s+")).join("|");
  const labelRegex = new RegExp(`(?:^|\\s)(${escaped})\\s*:`, "gi");

  const matches: Array<{ label: string; start: number; valStart: number }> = [];
  for (const match of line.matchAll(labelRegex)) {
    const fullStart = match.index ?? 0;
    const label = match[1];
    const valStart = fullStart + match[0].length;
    matches.push({ label, start: fullStart, valStart });
  }

  for (let i = 0; i < matches.length; i++) {
    const cur = matches[i];
    const end = i + 1 < matches.length ? matches[i + 1].start : line.length;
    const rawVal = line.slice(cur.valStart, end);
    const cleaned = cleanCellOrValue(rawVal);
    const key = normalizeLookup(cur.label);
    if (cleaned && !result.has(key)) {
      result.set(key, cleaned);
    }
  }
  return result;
}

function parseVitalToken(raw: string): {
  current: number | null;
  max: number | null;
  altMax: number | null;
} {
  const match = raw.match(/(\d+)\s*\/\s*(\d+)(?:\s*\(\s*ou\s*(\d+)\s*\))?/i);
  if (match) {
    return {
      current: Number(match[1]),
      max: Number(match[2]),
      altMax: match[3] ? Number(match[3]) : null,
    };
  }
  const single = raw.match(/(\d+)/);
  if (single) {
    const val = Number(single[1]);
    return { current: val, max: val, altMax: null };
  }
  return { current: null, max: null, altMax: null };
}

const SKILL_ALIASES: Record<string, SkillId> = {
  violencia: "violencia",
  acrobacia: "acrobacia",
  "engenharia acao": "engenharia_acao",
  "engenharia de acao": "engenharia_acao",
  furtividade: "furtividade",
  ladinagem: "ladinagem",
  mira: "mira",
  reflexos: "reflexos",
  arcanismo: "arcanismo",
  feitico: "feitico",
  atletismo: "atletismo",
  fortitude: "fortitude",
  sobrevivencia: "sobrevivencia",
  alquimia: "alquimia",
  "engenharia intencao": "engenharia_intencao",
  "engenharia de intencao": "engenharia_intencao",
  estrategia: "estrategia",
  exploracao: "exploracao",
  percepcao: "percepcao",
  socorro: "socorro",
  "trabalho equipe": "trabalho_em_equipe",
  "trabalho em equipe": "trabalho_em_equipe",
  coragem: "coragem",
  empatia: "empatia",
  intimidacao: "intimidacao",
  lideranca: "lideranca",
  persuasao: "persuasao",
};

function buildSkillLabelLookup(): Array<{ norm: string; id: SkillId }> {
  const entries: Array<{ norm: string; id: SkillId }> = [];
  for (const [alias, id] of Object.entries(SKILL_ALIASES)) {
    entries.push({ norm: alias, id });
  }
  for (const s of SKILLS) {
    const norm = normalizeLookup(s.name);
    if (!entries.some((e) => e.norm === norm)) {
      entries.push({ norm, id: s.id });
    }
  }
  // Longest first to avoid partial prefix matches
  return entries.sort((a, b) => b.norm.length - a.norm.length);
}

const SKILL_LOOKUP = buildSkillLabelLookup();

function extractSkillsFromLine(line: string): Partial<Record<SkillId, string>> {
  const found: Partial<Record<SkillId, string>> = {};
  // Match `<Label>: <dice expression>` stopping before next `<Label>:` or end of line
  const matches = Array.from(line.matchAll(/([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s()]{2,32}?)\s*:\s*/g));
  if (matches.length === 0) return found;

  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const labelNorm = normalizeLookup(m[1]);
    const matchedSkill = SKILL_LOOKUP.find(
      (s) => labelNorm === s.norm || labelNorm.endsWith(` ${s.norm}`),
    );
    if (!matchedSkill) continue;

    const start = (m.index ?? 0) + m[0].length;
    const end = i + 1 < matches.length ? (matches[i + 1].index ?? line.length) : line.length;
    const rawVal = cleanCellOrValue(line.slice(start, end));
    if (!rawVal) continue;

    // Normalize dice sums like `1d12 + 1d10` or `1d8+1d10` or `+2`
    const diceMatch = rawVal.match(
      /^((?:[+-]?\s*\d+d\d+(?:\s*[+-]\s*(?:\d+d\d+|\d+))*)|(?:[+-]?\d+))/i,
    );
    if (diceMatch) {
      found[matchedSkill.id] = diceMatch[1].replace(/\s*\+\s*/g, " + ").trim();
    }
  }
  return found;
}

function matchRaceId(hint: string): string {
  const norm = normalizeLookup(hint);
  if (!norm) return RACES[0].id;
  return (
    RACES.find((r) => {
      const rn = normalizeLookup(r.name);
      return norm === rn || norm.includes(rn) || rn.includes(norm);
    })?.id ?? RACES[0].id
  );
}

function matchMatrixId(hint: string): string {
  const norm = normalizeLookup(hint);
  if (!norm) return MATRICES[0].id;
  return (
    MATRICES.find((m) => {
      const mn = normalizeLookup(m.name);
      return norm === mn || norm.includes(mn) || mn.includes(norm);
    })?.id ?? MATRICES[0].id
  );
}

function matchClassAndSubclass(
  classHint: string,
  subclassHint: string,
): { classId: string; subclassId: string } {
  const cNorm = normalizeLookup(classHint);
  const sNorm = normalizeLookup(subclassHint);

  let cls = CLASSES.find((c) => {
    const cn = normalizeLookup(c.name);
    return cNorm && (cNorm === cn || cNorm.includes(cn) || cn.includes(cNorm));
  });

  if (!cls && sNorm) {
    cls = CLASSES.find((c) =>
      c.subclasses.some((sub) => {
        const sn = normalizeLookup(sub.name);
        return sNorm === sn || sNorm.includes(sn) || sn.includes(sNorm);
      }),
    );
  }

  const resolvedClass = cls ?? CLASSES[0];
  const resolvedSub =
    resolvedClass.subclasses.find((sub) => {
      const sn = normalizeLookup(sub.name);
      return sNorm && (sNorm === sn || sNorm.includes(sn) || sn.includes(sNorm));
    }) ?? resolvedClass.subclasses[0];

  return { classId: resolvedClass.id, subclassId: resolvedSub.id };
}

function matchElementId(hint: string): ElementId | null {
  const norm = normalizeLookup(hint);
  if (!norm) return null;
  if (norm.includes("eco inerte") || norm.includes("ruptura")) return "ruptura";
  for (const [id, info] of Object.entries(ELEMENT_INFO)) {
    const ln = normalizeLookup(info.name);
    if (norm === id || norm.includes(ln)) {
      return id as ElementId;
    }
  }
  return null;
}

function parseAbilityRow(cells: string[]): ParsedAbilityItem | null {
  const rawName = cleanCellOrValue(cells[0] ?? "");
  const desc = cleanCellOrValue(cells[1] ?? "");
  const cost = cleanCellOrValue(cells[2] ?? "");
  if (!rawName && !desc) return null;

  let cleanName = rawName;
  let sourceTag = "";
  const parenMatch = rawName.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  if (parenMatch) {
    cleanName = parenMatch[1].trim();
    sourceTag = parenMatch[2].trim();
  }

  const tagNorm = normalizeLookup(sourceTag);
  let source: AbilityEntry["source"] = "Personalizada";
  if (tagNorm.includes("rac")) source = "Raça";
  else if (tagNorm.includes("sub") || tagNorm.includes("cruzado") || tagNorm.includes("luminar")) {
    source = "Subclasse";
  } else if (tagNorm.includes("paladino") || tagNorm.includes("classe")) {
    source = "Classe";
  } else if (tagNorm.includes("arquetipo")) {
    source = "Arquétipo";
  }

  const isPassive =
    normalizeLookup(cost).includes("passiva") ||
    normalizeLookup(rawName).includes("passiva") ||
    !cost;

  return {
    id: makeUuid(),
    name: cleanName || rawName,
    sourceTag,
    source,
    kind: isPassive ? "Passiva" : "Ativa",
    costMn: cost || (isPassive ? "Passiva" : ""),
    description: desc,
  };
}

function parseWeaponRow(cells: string[], level: number): ParsedWeaponItem | null {
  const rawName = cleanCellOrValue(cells[0] ?? "");
  const test = cleanCellOrValue(cells[1] ?? "");
  const damage = cleanCellOrValue(cells[2] ?? "");
  const mult = cleanCellOrValue(cells[3] ?? "");
  const marginRaw = cleanCellOrValue(cells[4] ?? "");
  if (!rawName) return null;

  let cleanName = rawName;
  let category: WeaponEntry["category"] = "Média";
  const parenMatch = rawName.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  if (parenMatch) {
    cleanName = parenMatch[1].trim();
    const porteNorm = normalizeLookup(parenMatch[2]);
    if (porteNorm.includes("leve")) category = "Leve";
    else if (porteNorm.includes("pesada")) category = "Pesada";
    else if (porteNorm.includes("media")) category = "Média";
    else category = "Personalizada";
  }

  const combinedNorm = normalizeLookup(`${rawName} ${test} ${damage}`);
  const isDefensiveCandidate =
    combinedNorm.includes("escudo") ||
    combinedNorm.includes("defesa") ||
    /\+\s*\d+\s*rp\b/i.test(`${test} ${damage}`);

  const critNumMatch = marginRaw.match(/\d+/);
  const critThreshold = critNumMatch
    ? Math.max(15, Math.min(20, Number(critNumMatch[0])))
    : getDefaultCritThreshold(level);

  return {
    id: makeUuid(),
    name: cleanName,
    category,
    attackTest: test || "1d20 + FOR",
    damage: damage || "1d6",
    crit: mult || "2x",
    critThreshold,
    slots: category === "Pesada" ? 2 : 1,
    isDefensiveCandidate,
    destination: isDefensiveCandidate ? "shield" : "weapon",
  };
}

function parseSpellRow(cells: string[], fallbackElement: ElementId): ParsedSpellItem | null {
  const rawName = cleanCellOrValue(cells[0] ?? "");
  if (!rawName) return null;

  const gdRaw = cleanCellOrValue(cells[1] ?? "");
  const test = cleanCellOrValue(cells[2] ?? "");
  const effect = cleanCellOrValue(cells[3] ?? "");
  const cost = cleanCellOrValue(cells[4] ?? "");

  const matched = findOfficialSpellMatch(rawName);
  const gdNum = Number(gdRaw.match(/\d+/)?.[0] ?? matched?.gd ?? 15);
  const validGd: 15 | 20 | 25 | 30 = gdNum >= 30 ? 30 : gdNum >= 25 ? 25 : gdNum >= 20 ? 20 : 15;

  return {
    id: makeUuid(),
    name: matched?.name ?? rawName,
    matchedCatalogId: matched ? matched.name : null,
    element: matched?.element ?? fallbackElement,
    gd: matched?.gd ?? validGd,
    attackOrTest: test,
    effectOrDamage: effect,
    costMn: cost || matched?.costMn || "",
    description:
      matched?.description ??
      [test ? `Teste: ${test}` : "", effect ? `Efeito: ${effect}` : ""].filter(Boolean).join(" • "),
    custom: !matched,
  };
}

function classifyTable(table: ParsedTable): "abilities" | "weapons" | "spells" | "unknown" {
  const headerNorm = normalizeLookup(table.headers.join(" "));
  if (
    headerNorm.includes("habilidade") ||
    (headerNorm.includes("descricao") && headerNorm.includes("mana"))
  ) {
    return "abilities";
  }
  if (
    headerNorm.includes("arma") ||
    headerNorm.includes("multiplica") ||
    headerNorm.includes("margem")
  ) {
    return "weapons";
  }
  if (headerNorm.includes("feitico") || headerNorm.includes("gd")) {
    return "spells";
  }
  return "unknown";
}

function parseBirthDate(raw: string): { month: string; day: number | "" } {
  const dayMatch = raw.match(/\b(\d{1,2})\b/);
  const day = dayMatch ? Math.max(1, Math.min(25, Number(dayMatch[1]))) : "";
  const norm = normalizeLookup(raw);
  const matchedMonth = EVERMERE_MONTHS.find((m) => {
    const shortName = normalizeLookup(m.split("(")[0]);
    return norm.includes(shortName);
  });
  return {
    month: matchedMonth ?? EVERMERE_MONTHS[0],
    day,
  };
}

/**
 * Calibrated parser for the official "Asas de Anjo – Ficha de Jogo" model
 * (supports .docx XML tables, .pdf positional lines, and pasted text).
 */
export function parseOfficialSheetDocument(doc: ExtractedDocument): ImportedCharacterPreview {
  const lines = doc.lines.length > 0 ? doc.lines : cleanLines(doc.rawText);
  const consumedIndices = new Set<number>();

  let name = "";
  let level = 1;
  let hasLevel = false;
  let raceHint = "";
  let matrixHint = "";
  let classHint = "";
  let subclassHint = "";
  let elementHint = "";
  let age = "";
  let height = "";
  let origin = "";
  let movementImported = "";
  let rp = "";

  const attributes: Record<AttributeKey, number> = {
    FOR: 0,
    DES: 0,
    MAG: 0,
    VIT: 0,
    INT: 0,
    CAR: 0,
  };
  const recognizedAttrs = new Set<AttributeKey>();

  let hpPair: ParsedVitalPair = {
    current: null,
    max: null,
    altMax: null,
    useAltMax: false,
    status: "empty",
  };
  let mnPair: ParsedVitalPair = {
    current: null,
    max: null,
    altMax: null,
    useAltMax: false,
    status: "empty",
  };
  let conditionRaw = "";
  const activeConditions: string[] = [];

  const skillBonuses: Partial<Record<SkillId, ParsedField<string>>> = {};
  const currencies = { fb: 0, tp: 0, do: 0, lc: 0 };
  const recognizedCurrencies = new Set<"fb" | "tp" | "do" | "lc">();

  const inventoryItems: InventoryItem[] = [];
  let invLimitCurrent: number | null = null;
  let invLimitMax: number | null = null;

  let personality = "";
  let appearance = "";
  let houseOrClan = "";
  let guild = "";
  let adventurerRank = "";
  let birthMonth = "";
  let birthDay: number | "" = "";
  let past = "";
  let goal = "";
  let fear = "";
  let quirk = "";

  const abilities: ParsedAbilityItem[] = [];
  const weapons: ParsedWeaponItem[] = [];
  const spells: ParsedSpellItem[] = [];

  let activeTableSection: "abilities" | "weapons" | "spells" | null = null;
  let capturingPast = false;

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    const norm = normalizeLookup(line);

    // Ignore document title banner
    if (
      norm === "asas de anjo ficha de jogo" ||
      norm === "ficha de jogo" ||
      norm === "historia e caracteristicas" ||
      norm === "pericias"
    ) {
      consumedIndices.add(idx);
      capturingPast = false;
      continue;
    }

    // Check History & Characteristics fields first
    if (/^personalidade\s*:/i.test(line)) {
      personality = cleanCellOrValue(line.replace(/^personalidade\s*:/i, ""));
      consumedIndices.add(idx);
      capturingPast = false;
      continue;
    }
    if (/^apar[eê]ncia\s*:/i.test(line)) {
      appearance = cleanCellOrValue(line.replace(/^apar[eê]ncia\s*:/i, ""));
      consumedIndices.add(idx);
      capturingPast = false;
      continue;
    }
    if (/^casa,?\s*cl[aã]\s*ou\s*fam[ií]lia\s*nobre\s*:/i.test(line)) {
      houseOrClan = cleanCellOrValue(
        line.replace(/^casa,?\s*cl[aã]\s*ou\s*fam[ií]lia\s*nobre\s*:/i, ""),
      );
      consumedIndices.add(idx);
      capturingPast = false;
      continue;
    }
    if (/^guilda,?\s*ordem\s*ou\s*organiza[cç][aã]o\s*:/i.test(line)) {
      guild = cleanCellOrValue(line.replace(/^guilda,?\s*ordem\s*ou\s*organiza[cç][aã]o\s*:/i, ""));
      consumedIndices.add(idx);
      capturingPast = false;
      continue;
    }
    if (/^data\s*de\s*nascimento(?:\s*\([^)]*\))?\s*:/i.test(line)) {
      const rawDate = cleanCellOrValue(
        line.replace(/^data\s*de\s*nascimento(?:\s*\([^)]*\))?\s*:/i, ""),
      );
      if (rawDate) {
        const parsed = parseBirthDate(rawDate);
        birthMonth = parsed.month;
        birthDay = parsed.day;
      }
      consumedIndices.add(idx);
      capturingPast = false;
      continue;
    }
    if (/^grau\s*de\s*aventureiro\s*:/i.test(line)) {
      adventurerRank = cleanCellOrValue(line.replace(/^grau\s*de\s*aventureiro\s*:/i, ""));
      consumedIndices.add(idx);
      capturingPast = false;
      continue;
    }
    if (/^objetivo\s*:/i.test(line)) {
      goal = cleanCellOrValue(line.replace(/^objetivo\s*:/i, ""));
      consumedIndices.add(idx);
      capturingPast = false;
      continue;
    }
    if (/^medo\s*:/i.test(line)) {
      fear = cleanCellOrValue(line.replace(/^medo\s*:/i, ""));
      consumedIndices.add(idx);
      capturingPast = false;
      continue;
    }
    if (/^(?:mania|peculiaridade)\s*:/i.test(line)) {
      quirk = cleanCellOrValue(line.replace(/^(?:mania|peculiaridade)\s*:/i, ""));
      consumedIndices.add(idx);
      capturingPast = false;
      continue;
    }
    if (/^hist[oó]ria\s*:/i.test(line)) {
      past = cleanCellOrValue(line.replace(/^hist[oó]ria\s*:/i, ""));
      consumedIndices.add(idx);
      capturingPast = true;
      continue;
    }

    // Lookahead multi-field extraction on the same line
    const pairs = extractLookaheadPairs(line);
    if (pairs.size > 0) {
      capturingPast = false;
      consumedIndices.add(idx);

      if (pairs.has("nome") && !name) name = pairs.get("nome") ?? "";
      if (pairs.has("raca") && !raceHint) raceHint = pairs.get("raca") ?? "";
      if (pairs.has("matriz") && !matrixHint) matrixHint = pairs.get("matriz") ?? "";
      if (pairs.has("idade") && !age) age = pairs.get("idade") ?? "";
      if (pairs.has("altura") && !height) height = pairs.get("altura") ?? "";
      if (pairs.has("origem") && !origin) origin = pairs.get("origem") ?? "";
      if ((pairs.has("desloc") || pairs.has("deslocamento")) && !movementImported) {
        movementImported = pairs.get("desloc") ?? pairs.get("deslocamento") ?? "";
      }
      if (pairs.has("rp") && !rp) rp = pairs.get("rp") ?? "";
      if (pairs.has("nivel")) {
        const lvlMatch = (pairs.get("nivel") ?? "").match(/\d+/);
        if (lvlMatch) {
          level = Math.max(1, Math.min(100, Number(lvlMatch[0])));
          hasLevel = true;
        }
      }
      if (pairs.has("classe") && !classHint) classHint = pairs.get("classe") ?? "";
      if (pairs.has("subclasse") && !subclassHint) subclassHint = pairs.get("subclasse") ?? "";
      if (pairs.has("elemento") && !elementHint) elementHint = pairs.get("elemento") ?? "";

      if (pairs.has("hp")) {
        const parsedHp = parseVitalToken(pairs.get("hp") ?? "");
        if (parsedHp.max !== null) {
          hpPair = {
            current: parsedHp.current,
            max: parsedHp.max,
            altMax: parsedHp.altMax,
            useAltMax: false,
            status: parsedHp.altMax ? "conflict" : "recognized",
          };
        }
      }
      if (pairs.has("mn")) {
        const parsedMn = parseVitalToken(pairs.get("mn") ?? "");
        if (parsedMn.max !== null) {
          mnPair = {
            current: parsedMn.current,
            max: parsedMn.max,
            altMax: parsedMn.altMax,
            useAltMax: false,
            status: parsedMn.altMax ? "conflict" : "recognized",
          };
        }
      }
      if (pairs.has("condicao atual")) {
        conditionRaw = pairs.get("condicao atual") ?? "";
        const condNorm = normalizeLookup(conditionRaw);
        if (condNorm && condNorm !== "normal") {
          for (const cond of CONDITIONS) {
            if (condNorm.includes(normalizeLookup(cond.name))) {
              if (!activeConditions.includes(cond.id)) activeConditions.push(cond.id);
            }
          }
        }
      }

      for (const attr of ["FOR", "MAG", "INT", "DES", "VIT", "CAR"] as AttributeKey[]) {
        const key = attr.toLowerCase();
        if (pairs.has(key)) {
          const numMatch = (pairs.get(key) ?? "").match(/-?\d+/);
          if (numMatch) {
            attributes[attr] = Math.max(0, Math.min(20, Number(numMatch[0])));
            recognizedAttrs.add(attr);
          }
        }
      }
    }

    // Coins on same line (tolerates missing space after `:`, e.g. `Lustrium:0`)
    if (/(?:florim|t[aá]lion|dourin|lustrium)\s*:/i.test(line)) {
      consumedIndices.add(idx);
      capturingPast = false;
      const coinMatches = [
        { key: "fb" as const, re: /florim(?:\s+de\s+bronze)?\s*:\s*(\d+)/i },
        { key: "tp" as const, re: /t[aá]lion(?:\s+de\s+prata)?\s*:\s*(\d+)/i },
        { key: "do" as const, re: /dourin(?:\s+de\s+ouro)?\s*:\s*(\d+)/i },
        { key: "lc" as const, re: /lustrium(?:\s+de\s+cristal)?\s*:\s*(\d+)/i },
      ];
      for (const cm of coinMatches) {
        const m = line.match(cm.re);
        if (m) {
          currencies[cm.key] = Number(m[1]);
          recognizedCurrencies.add(cm.key);
        }
      }
    }

    // Inventory + Limite on same line
    if (/invent[aá]rio\s*:/i.test(line) || /limite\s*:\s*\d+\s*\/\s*\d+/i.test(line)) {
      consumedIndices.add(idx);
      capturingPast = false;
      const limitMatch = line.match(/limite\s*:\s*(\d+)\s*\/\s*(\d+)/i);
      if (limitMatch) {
        invLimitCurrent = Number(limitMatch[1]);
        invLimitMax = Number(limitMatch[2]);
      }
      const invPart = line
        .replace(/limite\s*:\s*\d+\s*\/\s*\d+/gi, "")
        .replace(/^.*invent[aá]rio\s*:/i, "")
        .trim();
      const cleanedInv = cleanCellOrValue(invPart);
      if (cleanedInv) {
        const items = cleanedInv
          .split(",")
          .map((s) => cleanCellOrValue(s))
          .filter(Boolean);
        for (const itemName of items) {
          if (
            !inventoryItems.some(
              (existing) => normalizeLookup(existing.name) === normalizeLookup(itemName),
            )
          ) {
            inventoryItems.push({
              id: makeUuid(),
              name: itemName,
              category: normalizeLookup(itemName).includes("escudo") ? "Escudo" : "Item",
              quantity: 1,
              slotsEach: 1,
            });
          }
        }
      }
    }

    // Multi-column skills
    const lineSkills = extractSkillsFromLine(line);
    if (Object.keys(lineSkills).length > 0) {
      consumedIndices.add(idx);
      capturingPast = false;
      for (const [sid, val] of Object.entries(lineSkills)) {
        if (val) {
          skillBonuses[sid as SkillId] = field(val, "recognized");
        }
      }
      continue;
    }

    // Pipe-delimited table fallback when pasted as text or extracted from PDF
    if (doc.tables.length === 0) {
      if (norm.includes("nome da habilidade") && norm.includes("mana")) {
        activeTableSection = "abilities";
        consumedIndices.add(idx);
        continue;
      }
      if (norm.includes("nome arma") || (norm.includes("arma") && norm.includes("margem"))) {
        activeTableSection = "weapons";
        consumedIndices.add(idx);
        continue;
      }
      if (norm.includes("nome feitico") || (norm.includes("feitico") && norm.includes("gd"))) {
        activeTableSection = "spells";
        consumedIndices.add(idx);
        continue;
      }
      if (activeTableSection && line.includes("|")) {
        const cells = line.split("|").map((c) => c.trim());
        consumedIndices.add(idx);
        if (activeTableSection === "abilities") {
          const ab = parseAbilityRow(cells);
          if (ab) abilities.push(ab);
        } else if (activeTableSection === "weapons") {
          const wp = parseWeaponRow(cells, level);
          if (wp) weapons.push(wp);
        } else if (activeTableSection === "spells") {
          const sp = parseSpellRow(cells, matchElementId(elementHint) ?? "agua");
          if (sp) spells.push(sp);
        }
        continue;
      }
    }

    // Multi-line continuation of `História:`
    if (capturingPast && !consumedIndices.has(idx)) {
      past = past ? `${past}\n${line}` : line;
      consumedIndices.add(idx);
    }
  }

  // Structured Word tables (`<w:tbl>`)
  const resolvedElementId = matchElementId(elementHint);
  for (const table of doc.tables) {
    const kind = classifyTable(table);
    for (const row of table.rows) {
      if (kind === "abilities") {
        const ab = parseAbilityRow(row);
        if (ab) abilities.push(ab);
      } else if (kind === "weapons") {
        const wp = parseWeaponRow(row, level);
        if (wp) weapons.push(wp);
      } else if (kind === "spells") {
        const sp = parseSpellRow(row, resolvedElementId ?? "agua");
        if (sp) spells.push(sp);
      }
    }
  }

  // Match Race, Matrix, Class, Subclass
  const raceId = matchRaceId(raceHint);
  const matrixId = matchMatrixId(matrixHint);
  const { classId, subclassId } = matchClassAndSubclass(classHint, subclassHint);

  // Conflict detection (Movement & Alt HP/MN)
  const conflicts: ParsedConflict[] = [];
  const autoMove = computeMovement(attributes, raceId, false);
  const autoMoveStr = `${autoMove.effective}m`;
  let movementStatus: FieldConfidence = movementImported ? "recognized" : "empty";

  if (movementImported) {
    const importedNum = Number(movementImported.match(/\d+/)?.[0] ?? NaN);
    if (!Number.isNaN(importedNum) && importedNum !== autoMove.effective) {
      movementStatus = "conflict";
      conflicts.push({
        id: "conflict-movement",
        field: "movement",
        label: "Deslocamento",
        importedValue: movementImported,
        autoValue: autoMoveStr,
        resolution: "auto",
      });
    }
  }

  if (hpPair.altMax) {
    conflicts.push({
      id: "conflict-hp",
      field: "hp",
      label: "HP Máximo (valor alternativo entre parênteses)",
      importedValue: `${hpPair.altMax}`,
      autoValue: `${hpPair.max ?? 0}`,
      resolution: "auto",
    });
  }
  if (mnPair.altMax) {
    conflicts.push({
      id: "conflict-mn",
      field: "mn",
      label: "MN Máxima (valor alternativo entre parênteses)",
      importedValue: `${mnPair.altMax}`,
      autoValue: `${mnPair.max ?? 0}`,
      resolution: "auto",
    });
  }

  // Clean leftover rule: only genuinely unmapped lines become revisable snippets
  const unmappedSnippets: UnmappedSnippet[] = [];
  for (let idx = 0; idx < lines.length; idx++) {
    if (consumedIndices.has(idx)) continue;
    const text = lines[idx];
    if (text.length < 3) continue;
    unmappedSnippets.push({
      id: makeUuid(),
      text,
      action: "discard",
    });
  }

  const attrFields = {} as Record<AttributeKey, ParsedField<number>>;
  for (const attr of ["FOR", "DES", "MAG", "VIT", "INT", "CAR"] as AttributeKey[]) {
    attrFields[attr] = recognizedAttrs.has(attr)
      ? field(attributes[attr], "recognized")
      : emptyField(0);
  }

  const suggestExpanded = invLimitMax !== null && invLimitMax >= 20;

  return {
    sourceFormat: doc.sourceFormat,
    name: name ? field(name) : emptyField(""),
    level: hasLevel ? field(level) : emptyField(1),
    raceHint: raceHint ? field(raceHint) : emptyField(""),
    matrixHint: matrixHint ? field(matrixHint) : emptyField(""),
    classHint: classHint ? field(classHint) : emptyField(""),
    subclassHint: subclassHint ? field(subclassHint) : emptyField(""),
    elementHint: elementHint ? field(elementHint) : emptyField(""),
    age: age ? field(age) : emptyField(""),
    height: height ? field(height) : emptyField(""),
    origin: origin ? field(origin) : emptyField(""),
    movement: movementImported ? field(movementImported, movementStatus) : emptyField(autoMoveStr),
    rp: rp ? field(rp) : emptyField(""),
    raceId,
    matrixId,
    classId,
    subclassId,
    elementId: resolvedElementId,
    attributes: attrFields,
    hp: hpPair,
    mn: mnPair,
    activeConditions: conditionRaw
      ? field(activeConditions, "recognized", conditionRaw)
      : emptyField([]),
    conditionRawText: conditionRaw,
    skillBonuses,
    currencies: {
      fb: recognizedCurrencies.has("fb") ? field(currencies.fb) : emptyField(0),
      tp: recognizedCurrencies.has("tp") ? field(currencies.tp) : emptyField(0),
      do: recognizedCurrencies.has("do") ? field(currencies.do) : emptyField(0),
      lc: recognizedCurrencies.has("lc") ? field(currencies.lc) : emptyField(0),
    },
    inventoryItems,
    inventoryLimit: {
      current: invLimitCurrent,
      max: invLimitMax,
      suggestExpanded,
      useExpanded: suggestExpanded,
    },
    abilities,
    weapons,
    spells,
    bio: {
      personality: personality ? field(personality) : emptyField(""),
      appearance: appearance ? field(appearance) : emptyField(""),
      houseOrClan: houseOrClan ? field(houseOrClan) : emptyField(""),
      guild: guild ? field(guild) : emptyField(""),
      adventurerRank: adventurerRank ? field(adventurerRank) : emptyField(""),
      birthMonth: birthMonth ? field(birthMonth) : emptyField(""),
      birthDay: birthDay !== "" ? field(birthDay) : emptyField(""),
      past: past ? field(past) : emptyField(""),
      goal: goal ? field(goal) : emptyField(""),
      fear: fear ? field(fear) : emptyField(""),
      quirk: quirk ? field(quirk) : emptyField(""),
      notes: emptyField(""),
    },
    conflicts,
    unmappedSnippets,
    rawText: doc.rawText,
  };
}
