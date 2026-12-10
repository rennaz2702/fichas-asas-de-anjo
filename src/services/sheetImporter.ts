import { SPELL_CATALOG, WEAPON_CATALOG } from "../data/catalog";
import { CLASSES, CONDITIONS, MATRICES, RACES } from "../data/rules";
import type { ArchetypeId, AttributeKey, CharacterSheet, ElementId, SkillId } from "../types/rpg";
import { createNewCharacterSheet, getClassById, syncComputedVitals } from "../utils/calculations";
import { makeUuid, normalizeSearchText } from "./dataService";

export interface ImportedWeaponDraft {
  name: string;
  attackTest: string;
  damage: string;
  crit: string;
}

export interface ImportedSpellDraft {
  name: string;
  gd: number;
}

export interface ImportedAbilityDraft {
  name: string;
  description: string;
  costMn: string;
}

export interface ImportedItemDraft {
  name: string;
  description: string;
  slots: number;
}

export interface ImportedCharacterDraft {
  name: string;
  playerName?: string | null;
  level: number;
  age?: string | null;
  height?: string | null;
  raceHint?: string | null;
  matrixHint?: string | null;
  classHint?: string | null;
  subclassHint?: string | null;
  element?: string | null;
  protectionRank?: string | null;
  condition?: string | null;
  attributes: Record<AttributeKey, number>;
  hpCurrent?: number | null;
  hpMax?: number | null;
  mnCurrent?: number | null;
  mnMax?: number | null;
  skills?: Record<string, number>;
  currencies?: { fb: number; tp: number; do: number; lc: number };
  weapons?: ImportedWeaponDraft[];
  spells?: ImportedSpellDraft[];
  abilities?: ImportedAbilityDraft[];
  inventory?: ImportedItemDraft[];
  personality?: string | null;
  appearance?: string | null;
  clan?: string | null;
  guild?: string | null;
  adventurerRank?: string | null;
  birthDate?: string | null;
  backstory?: string | null;
  goal?: string | null;
  fear?: string | null;
  mania?: string | null;
  notes: string;
  detectedFields?: Record<string, string>;
  rawPreview: string;
}

function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

/**
 * Parses a .pdf or .docx character sheet using the native Rust core (`asas-core`)
 * when running in Tauri (.exe / .apk), or an in-browser binary text/DOCX extractor on the Web.
 */
export async function parseCharacterFile(file: File): Promise<ImportedCharacterDraft> {
  const bytes = new Uint8Array(await file.arrayBuffer());

  if (isTauriRuntime()) {
    const { invoke } = await import("@tauri-apps/api/core");
    return invoke<ImportedCharacterDraft>("parse_character_file", {
      fileName: file.name,
      bytes: Array.from(bytes),
    });
  }

  const lower = file.name.toLowerCase();
  if (lower.endsWith(".docx")) {
    const text = await extractDocxTextInBrowser(bytes);
    return extractDraftFromText(text);
  }
  if (lower.endsWith(".pdf")) {
    const text = extractPdfTextHeuristicInBrowser(bytes);
    if (!text.trim()) {
      throw new Error(
        "Não foi possível extrair texto deste PDF no navegador. Use o aplicativo instalado ou envie em .docx.",
      );
    }
    return extractDraftFromText(text);
  }

  throw new Error("Formato não suportado. Envie um arquivo .pdf ou .docx.");
}

async function extractDocxTextInBrowser(bytes: Uint8Array): Promise<string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder("utf-8");
  let offset = 0;

  while (offset + 30 < bytes.length) {
    const sig = view.getUint32(offset, true);
    if (sig !== 0x04034b50) break;

    const method = view.getUint16(offset + 8, true);
    const compSize = view.getUint32(offset + 18, true);
    const nameLen = view.getUint16(offset + 26, true);
    const extraLen = view.getUint16(offset + 28, true);

    const nameBytes = bytes.slice(offset + 30, offset + 30 + nameLen);
    const entryName = decoder.decode(nameBytes);
    const dataStart = offset + 30 + nameLen + extraLen;
    const payload = bytes.slice(dataStart, dataStart + compSize);

    if (entryName === "word/document.xml") {
      let xmlText = "";
      if (method === 0) {
        xmlText = decoder.decode(payload);
      } else if (method === 8 && typeof DecompressionStream !== "undefined") {
        const ds = new DecompressionStream("deflate-raw");
        const writer = ds.writable.getWriter();
        void writer.write(payload);
        void writer.close();
        const buf = await new Response(ds.readable).arrayBuffer();
        xmlText = decoder.decode(buf);
      }
      return xmlText
        .replace(/<\/w:tc>/g, " | ")
        .replace(/<\/w:tr>/g, "\n")
        .replace(/<\/w:p>/g, "\n")
        .replace(/<[^>]+>/g, "")
        .replace(/[ \t]+\n/g, "\n")
        .replace(/[ \t]{2,}/g, " ")
        .trim();
    }

    offset = dataStart + compSize;
  }
  throw new Error("Arquivo DOCX inválido ou corrompido.");
}

function extractPdfTextHeuristicInBrowser(bytes: Uint8Array): string {
  const latin = new TextDecoder("latin1").decode(bytes);
  const chunks: string[] = [];
  const parensRegex = /\(([^()\\]{2,120})\)/g;
  let m: RegExpExecArray | null = parensRegex.exec(latin);
  while (m !== null) {
    const cleaned = m[1].replace(/[^\x20-\x7E\u00C0-\u00FF]/g, " ").trim();
    if (cleaned.length >= 2) chunks.push(cleaned);
    m = parensRegex.exec(latin);
  }
  return chunks.join("\n");
}

function cleanVal(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw
    .trim()
    .replace(/^[_-]+|[_-]+$/g, "")
    .trim();
  if (!cleaned || /^[_ ]+$/.test(cleaned)) return undefined;
  return cleaned;
}

const SKILL_LABEL_MAP: ReadonlyArray<[string, SkillId]> = [
  ["acrobacia", "acrobacia"],
  ["alquimia", "alquimia"],
  ["arcanismo", "arcanismo"],
  ["atletismo", "atletismo"],
  ["coragem", "coragem"],
  ["empatia", "empatia"],
  ["engenharia (acao)", "engenharia_acao"],
  ["engenharia (intencao)", "engenharia_intencao"],
  ["engenharia", "engenharia_acao"],
  ["estrategia", "estrategia"],
  ["exploracao", "exploracao"],
  ["feitico", "feitico"],
  ["fortitude", "fortitude"],
  ["furtividade", "furtividade"],
  ["intimidacao", "intimidacao"],
  ["ladinagem", "ladinagem"],
  ["lideranca", "lideranca"],
  ["mira", "mira"],
  ["percepcao", "percepcao"],
  ["persuasao", "persuasao"],
  ["reflexos", "reflexos"],
  ["sobrevivencia", "sobrevivencia"],
  ["socorro", "socorro"],
  ["trabalho em equipe", "trabalho_em_equipe"],
  ["violencia", "violencia"],
];

function extractPositionalAttributes(text: string): Record<AttributeKey, number> | null {
  const lines = text.split(/\r?\n/);
  const attrs: Record<AttributeKey, number> = { FOR: 0, DES: 0, MAG: 0, VIT: 0, INT: 0, CAR: 0 };
  let found = false;

  for (let i = 0; i < lines.length; i++) {
    const norm = normalizeSearchText(lines[i]);
    const isTop = norm.includes("forca") && norm.includes("destreza") && norm.includes("magia");
    const isBot =
      norm.includes("vitalidade") && norm.includes("inteligencia") && norm.includes("carisma");
    if (!isTop && !isBot) continue;

    for (const offset of [1, -1, 2, -2]) {
      const target = i + offset;
      if (target < 0 || target >= lines.length) continue;
      const nums = lines[target]
        .trim()
        .split(/\s+/)
        .map((w) => Number.parseInt(w.replace(/\D/g, ""), 10))
        .filter((n) => !Number.isNaN(n) && n >= 0 && n <= 16);
      if (nums.length === 3) {
        found = true;
        if (isTop) {
          attrs.FOR = nums[0];
          attrs.DES = nums[1];
          attrs.MAG = nums[2];
        } else {
          attrs.VIT = nums[0];
          attrs.INT = nums[1];
          attrs.CAR = nums[2];
        }
        break;
      }
    }
  }
  return found ? attrs : null;
}

function extractTablesFromText(text: string): {
  weapons: ImportedWeaponDraft[];
  spells: ImportedSpellDraft[];
  abilities: ImportedAbilityDraft[];
  inventory: ImportedItemDraft[];
} {
  const weapons: ImportedWeaponDraft[] = [];
  const spells: ImportedSpellDraft[] = [];
  const abilities: ImportedAbilityDraft[] = [];
  const inventory: ImportedItemDraft[] = [];

  let currentGd: number | null = null;
  let section: "none" | "weapons" | "abilities" | "inventory" = "none";

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const low = normalizeSearchText(line);

    const gdMatch = /^GD\s*(15|20|25|30)\b/i.exec(line);
    if (gdMatch) {
      currentGd = Number.parseInt(gdMatch[1], 10);
      section = "none";
      continue;
    }
    if (low.includes("tabela de armas")) {
      section = "weapons";
      currentGd = null;
      continue;
    }
    if (low.includes("tabela de habilidades")) {
      section = "abilities";
      currentGd = null;
      continue;
    }
    if (low.includes("tabela de inventario")) {
      section = "inventory";
      currentGd = null;
      continue;
    }
    if (low.startsWith("personalidade:") || low.startsWith("asas de anjo")) {
      section = "none";
      currentGd = null;
      continue;
    }

    if (currentGd !== null) {
      const spMatch = /^\d+\.\s*(.+)$/.exec(line);
      if (spMatch) {
        const spName = cleanVal(spMatch[1]);
        if (spName) spells.push({ name: spName, gd: currentGd });
      }
      continue;
    }

    if (section === "none" || low.startsWith("nomes")) continue;
    const cols = line.includes("|")
      ? line
          .split("|")
          .map((s) => s.trim())
          .filter(Boolean)
      : line
          .split(/\s{2,}|\t/)
          .map((s) => s.trim())
          .filter(Boolean);
    const first = cleanVal(cols[0]);
    if (!first) continue;

    if (section === "weapons") {
      weapons.push({
        name: first,
        attackTest: cols[1] || "Violência",
        damage: cols[2] || "1d6",
        crit: cols[3] || "2x",
      });
    } else if (section === "abilities") {
      abilities.push({
        name: first,
        description: cols[1] || "",
        costMn: cols[2] || "",
      });
    } else if (section === "inventory") {
      const parsedSlots = cols[2] ? Number.parseFloat(cols[2].replace(",", ".")) : 1;
      inventory.push({
        name: first,
        description: cols[1] || "",
        slots: Number.isFinite(parsedSlots) ? parsedSlots : 1,
      });
    }
  }

  return { weapons, spells, abilities, inventory };
}

function extractDraftFromText(text: string): ImportedCharacterDraft {
  const stopHeader =
    "Nome Jogador|Ra[cç]a|Idade|Altura|Matriz|Classe|Subclasse|Deslocamento|Ranque de Prote[cç][aã]o|Elemento|N[ií]vel";
  const capInline = (labelRe: string) => {
    const m = new RegExp(`(?:^|\\s)${labelRe}\\s*[:-]\\s*([^\\r\\n]+)`, "im").exec(text);
    if (!m) return undefined;
    const rest = m[1];
    const stopMatch = new RegExp(`\\s+(?:${stopHeader})\\s*[:-]`, "i").exec(rest);
    return cleanVal(stopMatch ? rest.slice(0, stopMatch.index) : rest);
  };
  const cap = (re: RegExp) => cleanVal(re.exec(text)?.[1]);
  const capInt = (re: RegExp) => {
    const v = cap(re);
    return v ? Number.parseInt(v, 10) : undefined;
  };

  const hpMatch = /\b(?:HP|Vida)\b\s*[:-]?\s*(\d{1,4})\s*\/\s*(\d{1,4})/i.exec(text);
  const mnMatch = /\b(?:MN|Mana)\b\s*[:-]?\s*(\d{1,4})\s*\/\s*(\d{1,4})/i.exec(text);

  let attributes: Record<AttributeKey, number> = {
    FOR: Math.max(0, Math.min(16, capInt(/\b(?:FOR|For[cç]a)\b\s*[:-]\s*(\d{1,2})/i) ?? 0)),
    DES: Math.max(0, Math.min(16, capInt(/\b(?:DES|Destreza)\b\s*[:-]\s*(\d{1,2})/i) ?? 0)),
    MAG: Math.max(0, Math.min(16, capInt(/\b(?:MAG|Magia)\b\s*[:-]\s*(\d{1,2})/i) ?? 0)),
    VIT: Math.max(0, Math.min(16, capInt(/\b(?:VIT|Vitalidade)\b\s*[:-]\s*(\d{1,2})/i) ?? 0)),
    INT: Math.max(0, Math.min(16, capInt(/\b(?:INT|Intelig[eê]ncia)\b\s*[:-]\s*(\d{1,2})/i) ?? 0)),
    CAR: Math.max(0, Math.min(16, capInt(/\b(?:CAR|Carisma)\b\s*[:-]\s*(\d{1,2})/i) ?? 0)),
  };
  if (Object.values(attributes).every((v) => v === 0)) {
    const pos = extractPositionalAttributes(text);
    if (pos) attributes = pos;
  }

  const normText = normalizeSearchText(text);
  const skills: Partial<Record<SkillId, number>> = {};
  for (const [label, id] of SKILL_LABEL_MAP) {
    const esc = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const m = new RegExp(
      `\\b${esc}\\b\\s*[:-]?\\s*(?:\\d+d\\d+)?\\s*\\+?\\s*(\\d{1,2})\\b`,
      "i",
    ).exec(normText);
    if (m) {
      const val = Number.parseInt(m[1], 10);
      if (val > 0 && !skills[id]) skills[id] = Math.min(20, val);
    }
  }

  const tables = extractTablesFromText(text);
  const rankMatch = /Grau\s+(D|C|B|A|S|Especial)\s*\(\s*([xX✓✔•1])\s*\)/i.exec(text);

  return {
    name: capInline("(?:nome(?:\\s+do)?\\s+personagem|nome|personagem)") ?? "Personagem Importado",
    playerName: capInline("Nome\\s+(?:do\\s+)?Jogador"),
    level: Math.max(
      1,
      Math.min(100, capInt(/(?:nível|nivel|nv\.?|level)\s*[:-]?\s*(\d{1,3})/i) ?? 1),
    ),
    age: capInline("Idade"),
    height: capInline("Altura"),
    raceHint: capInline("Ra[cç]a"),
    matrixHint: capInline("Matriz"),
    classHint: capInline("Classe"),
    subclassHint: capInline("Subclasse"),
    element: capInline("Elemento"),
    protectionRank: capInline("Ranque\\s+de\\s+Prote[cç][aã]o"),
    condition: cap(/Condi[cç][aã]o(?:\s+do\s+Personagem)?\s*[:-]\s*([^\r\n]+)/im),
    attributes,
    hpCurrent: hpMatch
      ? Number.parseInt(hpMatch[1], 10)
      : capInt(/\b(?:HP|Vida)\b\s*[:-]?\s*(\d{1,4})/i),
    hpMax: hpMatch ? Number.parseInt(hpMatch[2], 10) : undefined,
    mnCurrent: mnMatch
      ? Number.parseInt(mnMatch[1], 10)
      : capInt(/\b(?:MN|Mana)\b\s*[:-]?\s*(\d{1,4})/i),
    mnMax: mnMatch ? Number.parseInt(mnMatch[2], 10) : undefined,
    skills,
    currencies: {
      fb: capInt(/(?:florim de bronze\s*\(fb\)|\(\s*fb\s*\)|\bfb)\s*[:-]?\s*(\d{1,6})/i) ?? 0,
      tp: capInt(/(?:t[áa]lion de prata\s*\(tp\)|\(\s*tp\s*\)|\btp)\s*[:-]?\s*(\d{1,6})/i) ?? 0,
      do: capInt(/(?:dourin de ouro\s*\(do\)|\(\s*do\s*\))\s*[:-]?\s*(\d{1,6})/i) ?? 0,
      lc: capInt(/(?:lustrium de cristal\s*\(lc\)|\(\s*lc\s*\)|\blc)\s*[:-]?\s*(\d{1,6})/i) ?? 0,
    },
    weapons: tables.weapons,
    spells: tables.spells,
    abilities: tables.abilities,
    inventory: tables.inventory,
    personality: cap(/^\s*Personalidade\s*[:-]\s*([^\r\n]+)/im),
    appearance: cap(/^\s*Apar[eê]ncia\s*[:-]\s*([^\r\n]+)/im),
    clan: cap(/^\s*Casa,\s*Cl[aã]\s*ou\s*Fam[ií]lia\s*[:-]\s*([^\r\n]+)/im),
    guild: cap(/^\s*Guilda,\s*Ordem\s*ou\s*Organiza[cç][aã]o\s*[:-]\s*([^\r\n]+)/im),
    adventurerRank: rankMatch ? `Grau ${rankMatch[1]}` : undefined,
    birthDate: cap(/^\s*Data\s+de\s+Nascimento(?:\s*\([^)]+\))?\s*[:-]\s*([^\r\n]+)/im),
    backstory: cap(/^\s*Passado\s+do\s+Personagem\s*[:-]\s*([^\r\n]+)/im),
    goal: cap(/^\s*Objetivo\s+atual\s*[:-]\s*([^\r\n]+)/im),
    fear: cap(/^\s*Maior\s+medo\s*[:-]\s*([^\r\n]+)/im),
    mania: cap(/^\s*Mania\s*[:-]\s*([^\r\n]+)/im),
    notes: `Importado de arquivo.\n\n${text.slice(0, 1200)}`,
    rawPreview: text.slice(0, 1200),
  };
}

function matchesHint(catalogName: string, hintNorm: string): boolean {
  if (hintNorm.length < 3) return false;
  const catNorm = normalizeSearchText(catalogName);
  return catNorm.includes(hintNorm) || hintNorm.includes(catNorm);
}

function resolveElementId(hint?: string | null): ElementId {
  const norm = normalizeSearchText(hint ?? "");
  if (norm.includes("agua") || norm.includes("mar")) return "agua";
  if (norm.includes("fogo") || norm.includes("chama")) return "fogo";
  if (norm.includes("gelo") || norm.includes("glac")) return "gelo";
  if (norm.includes("metal") || norm.includes("aco")) return "metal";
  if (norm.includes("natureza") || norm.includes("flora")) return "natureza";
  if (norm.includes("raio") || norm.includes("trovao")) return "raio";
  if (norm.includes("vento") || norm.includes("ar")) return "vento";
  if (norm.includes("indiz")) return "indizivel";
  if (norm.includes("rupt")) return "ruptura";
  return "fogo";
}

function resolveSkillOverrides(
  rawSkills?: Record<string, number>,
): Partial<Record<SkillId, string>> {
  const out: Partial<Record<SkillId, string>> = {};
  if (!rawSkills) return out;
  for (const [k, val] of Object.entries(rawSkills)) {
    if (!Number.isFinite(val) || val <= 0) continue;
    if (k === "engenharia") {
      out.engenharia_acao = `+${val}`;
    } else {
      out[k as SkillId] = `+${val}`;
    }
  }
  return out;
}

export function matchCatalogIdsFromDraft(draft: ImportedCharacterDraft): {
  raceId: string;
  matrixId: string;
  classId: string;
  subclassId: string;
  archetypeId: ArchetypeId;
} {
  const raceNorm = normalizeSearchText(draft.raceHint ?? "");
  const race = RACES.find((r) => matchesHint(r.name, raceNorm)) ?? RACES[0];

  const matrixNorm = normalizeSearchText(draft.matrixHint ?? "");
  const matrix = MATRICES.find((m) => matchesHint(m.name, matrixNorm)) ?? MATRICES[0];

  const classNorm = normalizeSearchText(draft.classHint ?? "");
  const cls = CLASSES.find((c) => matchesHint(c.name, classNorm)) ?? CLASSES[0];

  const subNorm = normalizeSearchText(draft.subclassHint ?? "");
  const sub = cls.subclasses.find((s) => matchesHint(s.name, subNorm)) ?? cls.subclasses[0];

  return {
    raceId: race.id,
    matrixId: matrix.id,
    classId: cls.id,
    subclassId: sub.id,
    archetypeId: getClassById(cls.id).archetype,
  };
}

export function buildSheetFromImportDraft(params: {
  id: string;
  ownerId: string;
  ownerNickname?: string;
  draft: ImportedCharacterDraft;
  raceId: string;
  matrixId: string;
  classId: string;
  subclassId: string;
}): CharacterSheet {
  const d = params.draft;
  const base = createNewCharacterSheet({
    id: params.id,
    ownerId: params.ownerId,
    ownerNickname: params.ownerNickname,
    name: d.name,
    raceId: params.raceId,
    matrixId: params.matrixId,
    classId: params.classId,
    subclassId: params.subclassId,
    attributes: d.attributes,
  });

  const weapons = (d.weapons ?? []).map((w) => {
    const official = WEAPON_CATALOG.find((ow) => matchesHint(ow.name, normalizeSearchText(w.name)));
    if (official) return { ...official, id: makeUuid() };
    return {
      id: makeUuid(),
      name: w.name,
      category: "Personalizada" as const,
      attackTest: w.attackTest || "Violência",
      damage: w.damage || "1d6",
      crit: w.crit || "2x",
      slots: 1,
      notes: "",
    };
  });

  const spells = (d.spells ?? []).map((s) => {
    const official = SPELL_CATALOG.find((os) => matchesHint(os.name, normalizeSearchText(s.name)));
    if (official) return { ...official, id: makeUuid() };
    const gd = ([15, 20, 25, 30].includes(s.gd) ? s.gd : 15) as 15 | 20 | 25 | 30;
    return {
      id: makeUuid(),
      name: s.name,
      element: resolveElementId(d.element),
      gd,
      costMn: "2 MN",
      description: "Feitiço importado da ficha.",
      custom: true,
    };
  });

  const existingAbilityNames = new Set(base.abilities.map((a) => normalizeSearchText(a.name)));
  const importedAbilities = (d.abilities ?? [])
    .filter((a) => !existingAbilityNames.has(normalizeSearchText(a.name)))
    .map((a) => ({
      id: makeUuid(),
      name: a.name,
      source: "Personalizada" as const,
      description: a.costMn
        ? `${a.description || "Habilidade importada."} (${a.costMn})`
        : a.description || "Habilidade importada.",
    }));

  const inventory = (d.inventory ?? []).map((item) => ({
    id: makeUuid(),
    name: item.name,
    category: "Personalizado" as const,
    quantity: 1,
    slotsEach: Number.isFinite(item.slots) ? Math.max(0, item.slots) : 1,
    notes: item.description || "",
  }));

  const condNorm = normalizeSearchText(d.condition ?? "");
  const matchedConditions = condNorm
    ? CONDITIONS.filter((c) => condNorm.includes(normalizeSearchText(c.name))).map((c) => c.id)
    : [];

  const metaLines: string[] = [];
  if (d.playerName) metaLines.push(`Jogador: ${d.playerName}`);
  if (d.age) metaLines.push(`Idade: ${d.age}`);
  if (d.height) metaLines.push(`Altura: ${d.height}`);
  if (d.element) metaLines.push(`Elemento: ${d.element}`);
  if (d.protectionRank) metaLines.push(`Ranque de Proteção: ${d.protectionRank}`);
  if (d.birthDate) metaLines.push(`Nascimento: ${d.birthDate}`);
  const mergedNotes = [metaLines.join(" • "), d.notes].filter(Boolean).join("\n\n");

  const withLevel = syncComputedVitals({
    ...base,
    level: d.level,
    hpMaxOverride: d.hpMax ?? null,
    mnMaxOverride: d.mnMax ?? null,
    skillOverrides: {
      ...base.skillOverrides,
      ...resolveSkillOverrides(d.skills),
    },
    activeConditions: matchedConditions.length > 0 ? matchedConditions : base.activeConditions,
    currencies: d.currencies ?? base.currencies,
    weapons,
    spells,
    abilities: [...base.abilities, ...importedAbilities],
    inventory,
    bio: {
      ...base.bio,
      houseOrClan: d.clan ?? base.bio.houseOrClan,
      guild: d.guild ?? base.bio.guild,
      adventurerRank: d.adventurerRank ?? base.bio.adventurerRank,
      appearance: d.appearance ?? base.bio.appearance,
      personality: d.personality ?? base.bio.personality,
      past: d.backstory ?? base.bio.past,
      goal: d.goal ?? base.bio.goal,
      fear: d.fear ?? base.bio.fear,
      quirk: d.mania ?? base.bio.quirk,
      notes: mergedNotes,
    },
  });

  return {
    ...withLevel,
    hpCurrent: d.hpCurrent ?? withLevel.hpMax,
    mnCurrent: d.mnCurrent ?? withLevel.mnMax,
  };
}
