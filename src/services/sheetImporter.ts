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
 * when running in Tauri (.exe / .apk), or an in-browser FlateDecode/DOCX extractor on the Web.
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
    const text = await extractPdfTextInBrowser(bytes);
    if (!text.trim()) {
      throw new Error(
        "Não foi possível extrair texto deste PDF no navegador. Use o aplicativo instalado ou envie em .docx.",
      );
    }
    return extractDraftFromText(text);
  }

  throw new Error("Formato não suportado. Envie um arquivo .pdf ou .docx.");
}

async function decompressBytes(
  payload: Uint8Array,
  format: "deflate" | "deflate-raw",
): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === "undefined") return null;
  try {
    const ds = new DecompressionStream(format);
    const writer = ds.writable.getWriter();
    const writePromise = writer.write(new Uint8Array(payload)).then(() => writer.close());
    const [buf] = await Promise.all([new Response(ds.readable).arrayBuffer(), writePromise]);
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

function findDocxEntryInCentralDirectory(
  bytes: Uint8Array,
  view: DataView,
  decoder: TextDecoder,
): { method: number; compSize: number; localHeaderOffset: number } | null {
  const minOffset = Math.max(0, bytes.length - 65557);
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) return null;

  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const totalEntries = view.getUint16(eocdOffset + 10, true);
  let pos = cdOffset;

  for (let idx = 0; idx < totalEntries && pos + 46 <= bytes.length; idx++) {
    if (view.getUint32(pos, true) !== 0x02014b50) break;
    const method = view.getUint16(pos + 10, true);
    const compSize = view.getUint32(pos + 20, true);
    const nameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const localHeaderOffset = view.getUint32(pos + 42, true);
    const entryName = decoder.decode(bytes.slice(pos + 46, pos + 46 + nameLen));

    if (entryName === "word/document.xml") {
      return { method, compSize, localHeaderOffset };
    }
    pos += 46 + nameLen + extraLen + commentLen;
  }
  return null;
}

async function extractDocxTextInBrowser(bytes: Uint8Array): Promise<string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder("utf-8");

  let targetPayload: Uint8Array | null = null;
  let targetMethod = 0;

  const cdEntry = findDocxEntryInCentralDirectory(bytes, view, decoder);
  if (cdEntry && cdEntry.localHeaderOffset + 30 <= bytes.length) {
    const lh = cdEntry.localHeaderOffset;
    if (view.getUint32(lh, true) === 0x04034b50) {
      const nameLen = view.getUint16(lh + 26, true);
      const extraLen = view.getUint16(lh + 28, true);
      const dataStart = lh + 30 + nameLen + extraLen;
      targetPayload = bytes.slice(dataStart, dataStart + cdEntry.compSize);
      targetMethod = cdEntry.method;
    }
  }

  if (!targetPayload) {
    let offset = 0;
    while (offset + 30 < bytes.length) {
      if (view.getUint32(offset, true) !== 0x04034b50) break;
      const method = view.getUint16(offset + 8, true);
      const compSize = view.getUint32(offset + 18, true);
      const nameLen = view.getUint16(offset + 26, true);
      const extraLen = view.getUint16(offset + 28, true);
      const entryName = decoder.decode(bytes.slice(offset + 30, offset + 30 + nameLen));
      const dataStart = offset + 30 + nameLen + extraLen;
      if (entryName === "word/document.xml" && compSize > 0) {
        targetPayload = bytes.slice(dataStart, dataStart + compSize);
        targetMethod = method;
        break;
      }
      if (compSize === 0) break;
      offset = dataStart + compSize;
    }
  }

  if (!targetPayload) {
    throw new Error("Arquivo DOCX inválido ou sem word/document.xml.");
  }

  let xmlText = "";
  if (targetMethod === 0) {
    xmlText = decoder.decode(targetPayload);
  } else if (targetMethod === 8) {
    const out = await decompressBytes(targetPayload, "deflate-raw");
    if (!out) {
      throw new Error("Navegador sem suporte para descompressão DOCX.");
    }
    xmlText = decoder.decode(out);
  } else {
    throw new Error("Método de compressão DOCX não suportado.");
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

function decodePdfLiteralString(raw: string): string {
  return raw
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "")
    .replace(/\\t/g, " ")
    .replace(/\\\(/g, "(")
    .replace(/\\\)/g, ")")
    .replace(/\\\\/g, "\\")
    .replace(/[^\x20-\x7E\u00C0-\u00FF]/g, " ");
}

function parsePdfContentStreamText(streamText: string): string {
  const lines: string[] = [];
  let currentLine = "";

  const pushLine = () => {
    const clean = currentLine.replace(/[ \t]{2,}/g, " ").trim();
    if (clean) lines.push(clean);
    currentLine = "";
  };

  // Scan BT ... ET text operators (Td, TD, Tm, T*, Tj, TJ)
  const tokenRe =
    /(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(?:Td|TD)\b|(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+Tm\b|\bT\*|\((?:\\.|[^()\\])*\)\s*Tj|\[(?:[^[\]]|\((?:\\.|[^()\\])*\))*\]\s*TJ/g;

  let m: RegExpExecArray | null = tokenRe.exec(streamText);
  while (m !== null) {
    const tok = m[0];
    if (tok.endsWith("Td") || tok.endsWith("TD")) {
      const dx = Number.parseFloat(m[1] ?? "0");
      const dy = Number.parseFloat(m[2] ?? "0");
      if (Math.abs(dy) > 2) {
        pushLine();
      } else if (dx > 25 && currentLine.trim()) {
        currentLine += "  ";
      }
    } else if (tok.endsWith("Tm")) {
      pushLine();
    } else if (tok === "T*") {
      pushLine();
    } else if (tok.endsWith("Tj")) {
      const inner = tok.slice(1, tok.lastIndexOf(")"));
      currentLine += decodePdfLiteralString(inner);
    } else if (tok.endsWith("TJ")) {
      const innerRe = /\((?:\\.|[^()\\])*\)/g;
      let im: RegExpExecArray | null = innerRe.exec(tok);
      while (im !== null) {
        currentLine += decodePdfLiteralString(im[0].slice(1, -1));
        im = innerRe.exec(tok);
      }
    }
    m = tokenRe.exec(streamText);
  }
  pushLine();
  return lines.join("\n");
}

function findByteSequence(haystack: Uint8Array, needle: Uint8Array, start = 0): number {
  outer: for (let i = start; i <= haystack.length - needle.length; i++) {
    for (let j = 0; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) continue outer;
    }
    return i;
  }
  return -1;
}

async function extractPdfTextInBrowser(bytes: Uint8Array): Promise<string> {
  const enc = new TextEncoder();
  const streamTok = enc.encode("stream");
  const endStreamTok = enc.encode("endstream");
  const latinDecoder = new TextDecoder("latin1");

  const extractedSections: string[] = [];
  let pos = 0;

  while (pos < bytes.length) {
    const sIdx = findByteSequence(bytes, streamTok, pos);
    if (sIdx < 0) break;

    let dataStart = sIdx + streamTok.length;
    if (bytes[dataStart] === 0x0d && bytes[dataStart + 1] === 0x0a) dataStart += 2;
    else if (bytes[dataStart] === 0x0a || bytes[dataStart] === 0x0d) dataStart += 1;

    const eIdx = findByteSequence(bytes, endStreamTok, dataStart);
    if (eIdx < 0) break;

    let dataEnd = eIdx;
    while (dataEnd > dataStart && (bytes[dataEnd - 1] === 0x0a || bytes[dataEnd - 1] === 0x0d)) {
      dataEnd--;
    }

    const rawSlice = bytes.slice(dataStart, dataEnd);
    let streamBytes: Uint8Array | null = null;
    if (rawSlice.length >= 2 && rawSlice[0] === 0x78) {
      streamBytes =
        (await decompressBytes(rawSlice, "deflate")) ??
        (await decompressBytes(rawSlice.slice(2), "deflate-raw"));
    }
    const decodedText = latinDecoder.decode(streamBytes ?? rawSlice);
    if (decodedText.includes("BT") && (decodedText.includes("Tj") || decodedText.includes("TJ"))) {
      const parsed = parsePdfContentStreamText(decodedText);
      if (parsed) extractedSections.push(parsed);
    }

    pos = eIdx + endStreamTok.length;
  }

  if (extractedSections.length > 0) {
    return extractedSections.join("\n");
  }

  // Fallback for uncompressed literal strings
  const latin = latinDecoder.decode(bytes);
  const chunks: string[] = [];
  const parensRegex = /\(([^()\\]{2,120})\)/g;
  let m: RegExpExecArray | null = parensRegex.exec(latin);
  while (m !== null) {
    const cleaned = decodePdfLiteralString(m[1]).trim();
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

function parseSingleSpaceWeapon(line: string): ImportedWeaponDraft | null {
  const m =
    /^(.+?)\s+(Viol[eê]ncia|Mira|Arcanismo|Feiti[cç]o|Acrobacia|Ladinagem)?\s*(\d+d\d+(?:\s*[+-]\s*\d+)?(?:\s+[a-zçãõéê]+)?)\s+(\d+x|\d+\/\d+x)?\s*$/i.exec(
      line,
    );
  if (!m) return null;
  const name = cleanVal(m[1]);
  if (!name) return null;
  return {
    name,
    attackTest: cleanVal(m[2]) ?? "Violência",
    damage: cleanVal(m[3]) ?? "1d6",
    crit: cleanVal(m[4]) ?? "2x",
  };
}

function parseSingleSpaceInventory(line: string): ImportedItemDraft {
  const m = /^(.+?)\s+(\d+(?:[.,]\d+)?)\s*(?:slots?)?\s*$/i.exec(line);
  if (m) {
    const slots = Number.parseFloat(m[2].replace(",", "."));
    const name = cleanVal(m[1]) ?? line;
    return {
      name,
      description: "",
      slots: Number.isFinite(slots) ? slots : 1,
    };
  }
  return { name: line, description: "", slots: 1 };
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

    if (
      section === "none" ||
      low.startsWith("nomes") ||
      low.startsWith("limite:") ||
      low === "limite" ||
      low === "1" ||
      low === "2" ||
      low === "3"
    ) {
      continue;
    }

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
      if (cols.length === 1) {
        weapons.push(
          parseSingleSpaceWeapon(first) ?? {
            name: first,
            attackTest: "Violência",
            damage: "1d6",
            crit: "2x",
          },
        );
      } else {
        weapons.push({
          name: first,
          attackTest: cols[1] || "Violência",
          damage: cols[2] || "1d6",
          crit: cols[3] || "2x",
        });
      }
    } else if (section === "abilities") {
      abilities.push({
        name: first,
        description: cols[1] || "",
        costMn: cols[2] || "",
      });
    } else if (section === "inventory") {
      if (cols.length === 1) {
        inventory.push(parseSingleSpaceInventory(first));
      } else {
        const slotsIdx = cols.length >= 3 ? 2 : 1;
        const parsedSlots = cols[slotsIdx]
          ? Number.parseFloat(cols[slotsIdx].replace(",", "."))
          : Number.NaN;
        const hasValidSlots = Number.isFinite(parsedSlots);
        inventory.push({
          name: first,
          description: cols.length >= 3 || !hasValidSlots ? cols[1] || "" : "",
          slots: hasValidSlots ? parsedSlots : 1,
        });
      }
    }
  }

  return { weapons, spells, abilities, inventory };
}

export function extractDraftFromText(text: string): ImportedCharacterDraft {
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
    FOR: Math.max(0, Math.min(16, capInt(/\b(?:FOR|For[cç]a)\b\s*[:-]?\s*(\d{1,2})\b/i) ?? 0)),
    DES: Math.max(0, Math.min(16, capInt(/\b(?:DES|Destreza)\b\s*[:-]?\s*(\d{1,2})\b/i) ?? 0)),
    MAG: Math.max(0, Math.min(16, capInt(/\b(?:MAG|Magia)\b\s*[:-]?\s*(\d{1,2})\b/i) ?? 0)),
    VIT: Math.max(0, Math.min(16, capInt(/\b(?:VIT|Vitalidade)\b\s*[:-]?\s*(\d{1,2})\b/i) ?? 0)),
    INT: Math.max(
      0,
      Math.min(16, capInt(/\b(?:INT|Intelig[eê]ncia)\b\s*[:-]?\s*(\d{1,2})\b/i) ?? 0),
    ),
    CAR: Math.max(0, Math.min(16, capInt(/\b(?:CAR|Carisma)\b\s*[:-]?\s*(\d{1,2})\b/i) ?? 0)),
  };
  if (Object.values(attributes).every((v) => v === 0)) {
    const pos = extractPositionalAttributes(text);
    if (pos) attributes = pos;
  }

  const normText = normalizeSearchText(text);
  const skills: Partial<Record<SkillId, number>> = {};
  for (const [label, id] of SKILL_LABEL_MAP) {
    const esc = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const mPlus = new RegExp(
      `\\b${esc}\\b\\s*[:-]?\\s*(?:\\d+d\\d+)?\\s*\\+\\s*(\\d{1,2})\\b`,
      "i",
    ).exec(normText);
    const mPlain = new RegExp(`\\b${esc}\\b\\s*[:-]?\\s*(\\d{1,2})(?:\\s|$)`, "i").exec(normText);
    const matched = mPlus?.[1] ?? mPlain?.[1];
    if (matched) {
      const val = Number.parseInt(matched, 10);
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
