import { CLASSES, MATRICES, RACES } from "../data/rules";
import type { ArchetypeId, AttributeKey, CharacterSheet } from "../types/rpg";
import { createNewCharacterSheet, getClassById, syncComputedVitals } from "../utils/calculations";
import { normalizeSearchText } from "./dataService";

export interface ImportedCharacterDraft {
  name: string;
  level: number;
  raceHint?: string | null;
  matrixHint?: string | null;
  classHint?: string | null;
  subclassHint?: string | null;
  attributes: Record<AttributeKey, number>;
  hpCurrent?: number | null;
  hpMax?: number | null;
  mnCurrent?: number | null;
  mnMax?: number | null;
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

  // Web / Site fallback: extract DOCX XML via browser DecompressionStream or PDF text streams
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".docx")) {
    const text = await extractDocxTextInBrowser(bytes);
    return extractDraftFromText(text);
  }
  if (lower.endsWith(".pdf")) {
    const text = extractPdfTextHeuristicInBrowser(bytes);
    if (!text.trim()) {
      throw new Error(
        "Não foi possível extrair texto deste PDF no navegador. Tente usar o aplicativo .exe/.apk (parser Rust nativo) ou enviar em .docx.",
      );
    }
    return extractDraftFromText(text);
  }

  throw new Error("Formato não suportado. Envie um arquivo .pdf ou .docx.");
}

async function extractDocxTextInBrowser(bytes: Uint8Array): Promise<string> {
  // Minimal ZIP local-file-header scanner for word/document.xml using native DecompressionStream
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
        .replace(/<\/w:p>/g, "\n")
        .replace(/<[^>]+>/g, " ")
        .replace(/[ \t]+/g, " ")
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

function extractDraftFromText(text: string): ImportedCharacterDraft {
  const cap = (re: RegExp) => re.exec(text)?.[1]?.trim() || undefined;
  const capInt = (re: RegExp) => {
    const v = cap(re);
    return v ? Number.parseInt(v, 10) : undefined;
  };

  const hpMatch = /\b(?:HP|Vida)\b\s*[:-]?\s*(\d{1,4})\s*\/\s*(\d{1,4})/i.exec(text);
  const mnMatch = /\b(?:MN|Mana)\b\s*[:-]?\s*(\d{1,4})\s*\/\s*(\d{1,4})/i.exec(text);

  return {
    name:
      cap(/^\s*(?:nome(?:\s+do\s+personagem)?|personagem)\s*[:-]\s*([^\r\n]+)/im) ??
      "Personagem Importado",
    level: Math.max(
      1,
      Math.min(100, capInt(/(?:nível|nivel|nv\.?|level)\s*[:-]?\s*(\d{1,3})/i) ?? 1),
    ),
    raceHint: cap(/^\s*ra[cç]a\s*[:-]\s*([^\r\n]+)/im),
    matrixHint: cap(/^\s*matriz\s*[:-]\s*([^\r\n]+)/im),
    classHint: cap(/^\s*classe\s*[:-]\s*([^\r\n]+)/im),
    subclassHint: cap(/^\s*subclasse\s*[:-]\s*([^\r\n]+)/im),
    attributes: {
      FOR: Math.max(0, Math.min(16, capInt(/\b(?:FOR|For[cç]a)\b\s*[:-]?\s*(\d{1,2})/i) ?? 0)),
      DES: Math.max(0, Math.min(16, capInt(/\b(?:DES|Destreza)\b\s*[:-]?\s*(\d{1,2})/i) ?? 0)),
      MAG: Math.max(0, Math.min(16, capInt(/\b(?:MAG|Magia)\b\s*[:-]?\s*(\d{1,2})/i) ?? 0)),
      VIT: Math.max(0, Math.min(16, capInt(/\b(?:VIT|Vitalidade)\b\s*[:-]?\s*(\d{1,2})/i) ?? 0)),
      INT: Math.max(
        0,
        Math.min(16, capInt(/\b(?:INT|Intelig[eê]ncia)\b\s*[:-]?\s*(\d{1,2})/i) ?? 0),
      ),
      CAR: Math.max(0, Math.min(16, capInt(/\b(?:CAR|Carisma)\b\s*[:-]?\s*(\d{1,2})/i) ?? 0)),
    },
    hpCurrent: hpMatch
      ? Number.parseInt(hpMatch[1], 10)
      : capInt(/\b(?:HP|Vida)\b\s*[:-]?\s*(\d{1,4})/i),
    hpMax: hpMatch ? Number.parseInt(hpMatch[2], 10) : undefined,
    mnCurrent: mnMatch
      ? Number.parseInt(mnMatch[1], 10)
      : capInt(/\b(?:MN|Mana)\b\s*[:-]?\s*(\d{1,4})/i),
    mnMax: mnMatch ? Number.parseInt(mnMatch[2], 10) : undefined,
    notes: `Importado de arquivo.\n\n${text.slice(0, 1200)}`,
    rawPreview: text.slice(0, 1200),
  };
}

function matchesHint(catalogName: string, hintNorm: string): boolean {
  if (hintNorm.length < 3) return false;
  const catNorm = normalizeSearchText(catalogName);
  return catNorm.includes(hintNorm) || hintNorm.includes(catNorm);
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
  const base = createNewCharacterSheet({
    id: params.id,
    ownerId: params.ownerId,
    ownerNickname: params.ownerNickname,
    name: params.draft.name,
    raceId: params.raceId,
    matrixId: params.matrixId,
    classId: params.classId,
    subclassId: params.subclassId,
    attributes: params.draft.attributes,
  });

  const withLevel = syncComputedVitals({
    ...base,
    level: params.draft.level,
    hpMaxOverride: params.draft.hpMax ?? null,
    mnMaxOverride: params.draft.mnMax ?? null,
    bio: {
      ...base.bio,
      notes: params.draft.notes,
    },
  });

  return {
    ...withLevel,
    hpCurrent: params.draft.hpCurrent ?? withLevel.hpMax,
    mnCurrent: params.draft.mnCurrent ?? withLevel.mnMax,
  };
}
