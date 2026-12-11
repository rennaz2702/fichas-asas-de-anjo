import type {
  AbilityEntry,
  AttributeKey,
  CharacterSheet,
  InventoryItem,
  SkillId,
  SpellEntry,
  WeaponEntry,
} from "../../types/rpg";
import {
  applyEcoInerteMana,
  buildCoreAbilities,
  computeAutoMaxHpMn,
  createNewCharacterSheet,
  getClassById,
  syncComputedVitals,
} from "../../utils/calculations";
import { makeUuid } from "../dataService";
import { defaultAiFallbackAdapter } from "./aiFallback";
import { extractDocxDocument } from "./docxExtractor";
import { parseJsonSheet } from "./jsonSerializer";
import { parseOfficialSheetDocument } from "./officialModelParser";
import { extractPdfDocument } from "./pdfExtractor";
import { cleanLines } from "./textCleaner";
import type {
  AiFallbackAdapter,
  AiFallbackConfig,
  ExtractedDocument,
  ImportedCharacterPreview,
} from "./types";

export { serializeSheetToJson } from "./jsonSerializer";
export type * from "./types";

export async function parseSheetFile(
  file: File,
  aiConfig?: AiFallbackConfig,
  aiAdapter: AiFallbackAdapter = defaultAiFallbackAdapter,
): Promise<ImportedCharacterPreview> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".json")) {
    const text = await file.text();
    return parseJsonSheet(text);
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  let doc: ExtractedDocument;

  if (lower.endsWith(".docx")) {
    doc = await extractDocxDocument(bytes);
  } else if (lower.endsWith(".pdf")) {
    doc = await extractPdfDocument(bytes);
  } else {
    throw new Error("Formato não suportado. Envie um arquivo .pdf, .docx ou .json.");
  }

  const preview = parseOfficialSheetDocument(doc);
  if (aiConfig?.enabled) {
    const patch = await aiAdapter.enrichPreview(preview.rawText, preview, aiConfig);
    return { ...preview, ...patch };
  }
  return preview;
}

export async function parseSheetText(
  rawText: string,
  aiConfig?: AiFallbackConfig,
  aiAdapter: AiFallbackAdapter = defaultAiFallbackAdapter,
): Promise<ImportedCharacterPreview> {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error("Cole o texto da ficha ou envie um arquivo para analisar.");
  }
  if (trimmed.startsWith("{")) {
    try {
      return parseJsonSheet(trimmed);
    } catch {
      // Not valid JSON; continue as plain text
    }
  }

  const doc: ExtractedDocument = {
    lines: cleanLines(trimmed),
    tables: [],
    rawText: trimmed,
    sourceFormat: "text",
  };
  const preview = parseOfficialSheetDocument(doc);
  if (aiConfig?.enabled) {
    const patch = await aiAdapter.enrichPreview(preview.rawText, preview, aiConfig);
    return { ...preview, ...patch };
  }
  return preview;
}

export function buildSheetFromPreview(params: {
  id?: string;
  ownerId: string;
  ownerNickname?: string;
  preview: ImportedCharacterPreview;
}): CharacterSheet {
  const { preview, ownerId, ownerNickname } = params;

  if (preview.directSheet) {
    const editedAttrs: Record<AttributeKey, number> = {
      FOR: preview.attributes.FOR.value ?? preview.directSheet.attributes.FOR,
      DES: preview.attributes.DES.value ?? preview.directSheet.attributes.DES,
      MAG: preview.attributes.MAG.value ?? preview.directSheet.attributes.MAG,
      VIT: preview.attributes.VIT.value ?? preview.directSheet.attributes.VIT,
      INT: preview.attributes.INT.value ?? preview.directSheet.attributes.INT,
      CAR: preview.attributes.CAR.value ?? preview.directSheet.attributes.CAR,
    };
    return syncComputedVitals({
      ...preview.directSheet,
      id: params.id ?? makeUuid(),
      ownerId,
      ownerNickname: ownerNickname ?? preview.directSheet.ownerNickname,
      name: preview.name.value.trim() || preview.directSheet.name,
      level: preview.level.value || preview.directSheet.level,
      raceId: preview.raceId,
      matrixId: preview.matrixId,
      classId: preview.classId,
      subclassId: preview.subclassId,
      element: preview.elementId ?? preview.directSheet.element ?? null,
      rp: preview.rp.value || preview.directSheet.rp,
      attributes: editedAttrs,
      inventoryExpanded: preview.inventoryLimit.useExpanded,
      currencies: {
        fb: preview.currencies.fb.value ?? preview.directSheet.currencies.fb,
        tp: preview.currencies.tp.value ?? preview.directSheet.currencies.tp,
        do: preview.currencies.do.value ?? preview.directSheet.currencies.do,
        lc: preview.currencies.lc.value ?? preview.directSheet.currencies.lc,
      },
      bio: {
        ...preview.directSheet.bio,
        age: preview.age.value.trim() || preview.directSheet.bio.age,
        height: preview.height.value.trim() || preview.directSheet.bio.height,
        origin: preview.origin.value.trim() || preview.directSheet.bio.origin,
        personality: preview.bio.personality.value.trim() || preview.directSheet.bio.personality,
        appearance: preview.bio.appearance.value.trim() || preview.directSheet.bio.appearance,
        past: preview.bio.past.value.trim() || preview.directSheet.bio.past,
      },
      updatedAt: new Date().toISOString(),
    });
  }

  const attrs: Record<AttributeKey, number> = {
    FOR: preview.attributes.FOR.value ?? 0,
    DES: preview.attributes.DES.value ?? 0,
    MAG: preview.attributes.MAG.value ?? 0,
    VIT: preview.attributes.VIT.value ?? 0,
    INT: preview.attributes.INT.value ?? 0,
    CAR: preview.attributes.CAR.value ?? 0,
  };

  const base = createNewCharacterSheet({
    id: params.id ?? makeUuid(),
    ownerId,
    ownerNickname,
    name: preview.name.value.trim() || "Aventureiro Importado",
    raceId: preview.raceId,
    matrixId: preview.matrixId,
    classId: preview.classId,
    subclassId: preview.subclassId,
    attributes: attrs,
  });

  const cls = getClassById(preview.classId);
  const lvl = Math.max(1, Math.min(100, preview.level.value || 1));
  const autoVitals = computeAutoMaxHpMn(cls.archetype, lvl, attrs);

  const hpConflict = preview.conflicts.find((c) => c.field === "hp");
  const chosenHpMax =
    hpConflict?.resolution === "imported" && preview.hp.altMax
      ? preview.hp.altMax
      : (preview.hp.max ?? autoVitals.hpMax);

  const mnConflict = preview.conflicts.find((c) => c.field === "mn");
  const chosenMnMax =
    mnConflict?.resolution === "imported" && preview.mn.altMax
      ? preview.mn.altMax
      : (preview.mn.max ?? autoVitals.mnMax);

  const moveConflict = preview.conflicts.find((c) => c.field === "movement");
  const movementOverride = moveConflict?.resolution === "imported" ? preview.movement.value : null;

  const skillOverrides: Partial<Record<SkillId, string>> = {};
  for (const [sid, pf] of Object.entries(preview.skillBonuses)) {
    if (pf?.value?.trim()) {
      skillOverrides[sid as SkillId] = pf.value.trim();
    }
  }

  const weapons: WeaponEntry[] = preview.weapons
    .filter((w) => w.destination === "weapon")
    .map((w) => ({
      id: w.id,
      name: w.name,
      category: w.category,
      attackTest: w.attackTest,
      damage: w.damage,
      crit: w.crit,
      critThreshold: w.critThreshold,
      slots: w.slots,
      notes: w.notes,
    }));

  const shieldItems: InventoryItem[] = preview.weapons
    .filter((w) => w.destination === "shield")
    .map((w) => ({
      id: w.id,
      name: w.name,
      category: "Escudo",
      quantity: 1,
      slotsEach: 1,
      notes: [w.attackTest ? `Teste: ${w.attackTest}` : "", w.damage ? `Bônus: ${w.damage}` : ""]
        .filter(Boolean)
        .join(" • "),
    }));

  const spells: SpellEntry[] = preview.spells.map((s) => ({
    id: s.id,
    name: s.name,
    element: s.element,
    gd: s.gd,
    costMn: s.costMn,
    description: s.description,
    custom: s.custom,
  }));

  const importedAbilities: AbilityEntry[] = preview.abilities.map((a) => ({
    id: a.id,
    name: a.name,
    source: a.source,
    kind: a.kind,
    costMn: a.costMn,
    description: a.description,
  }));

  const coreAbilities = buildCoreAbilities(preview.raceId, preview.classId, preview.subclassId);
  const mergedAbilities = [
    ...importedAbilities,
    ...coreAbilities.filter(
      (ca) =>
        !importedAbilities.some(
          (ia) => ia.name.trim().toLowerCase() === ca.name.trim().toLowerCase(),
        ),
    ),
  ];

  const notesParts: string[] = [];
  if (preview.bio.notes.value.trim()) notesParts.push(preview.bio.notes.value.trim());
  for (const snip of preview.unmappedSnippets) {
    if (snip.action === "notes" && snip.text.trim()) {
      notesParts.push(snip.text.trim());
    }
  }

  const sheet: CharacterSheet = {
    ...base,
    level: lvl,
    element: preview.elementId ?? base.element ?? null,
    rp: preview.rp.value.trim(),
    movementOverride,
    hpCurrent: preview.hp.current ?? chosenHpMax,
    hpMax: chosenHpMax,
    hpMaxOverride: chosenHpMax !== autoVitals.hpMax ? chosenHpMax : null,
    mnCurrent: preview.mn.current ?? chosenMnMax,
    mnMax: chosenMnMax,
    mnMaxOverride: chosenMnMax !== autoVitals.mnMax ? chosenMnMax : null,
    skillOverrides,
    activeConditions: preview.activeConditions.value ?? [],
    weapons,
    spells,
    abilities: mergedAbilities,
    inventory: [...preview.inventoryItems, ...shieldItems],
    inventoryExpanded: preview.inventoryLimit.useExpanded,
    currencies: {
      fb: preview.currencies.fb.value ?? 0,
      tp: preview.currencies.tp.value ?? 0,
      do: preview.currencies.do.value ?? 0,
      lc: preview.currencies.lc.value ?? 0,
    },
    bio: {
      ...base.bio,
      age: preview.age.value.trim(),
      height: preview.height.value.trim(),
      origin: preview.origin.value.trim(),
      personality: preview.bio.personality.value.trim(),
      appearance: preview.bio.appearance.value.trim(),
      houseOrClan: preview.bio.houseOrClan.value.trim() || base.bio.houseOrClan,
      guild: preview.bio.guild.value.trim() || base.bio.guild,
      adventurerRank: preview.bio.adventurerRank.value.trim() || base.bio.adventurerRank,
      birthMonth: preview.bio.birthMonth.value.trim() || base.bio.birthMonth,
      birthDay: preview.bio.birthDay.value !== "" ? preview.bio.birthDay.value : base.bio.birthDay,
      past: preview.bio.past.value.trim(),
      goal: preview.bio.goal.value.trim(),
      fear: preview.bio.fear.value.trim(),
      quirk: preview.bio.quirk.value.trim(),
      notes: notesParts.join("\n"),
    },
  };

  return syncComputedVitals(applyEcoInerteMana(sheet));
}
