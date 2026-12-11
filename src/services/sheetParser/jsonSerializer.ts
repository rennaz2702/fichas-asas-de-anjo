import type { CharacterSheet } from "../../types/rpg";
import { syncComputedVitals } from "../../utils/calculations";
import { makeUuid } from "../dataService";
import type { ImportedCharacterPreview } from "./types";

export interface ExportedSheetEnvelope {
  app: "fichas-asas-de-anjo";
  schemaVersion: 2;
  exportedAt: string;
  sheet: CharacterSheet;
}

export function serializeSheetToJson(sheet: CharacterSheet): string {
  const envelope: ExportedSheetEnvelope = {
    app: "fichas-asas-de-anjo",
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    sheet,
  };
  return JSON.stringify(envelope, null, 2);
}

export function parseJsonSheet(rawJson: string): ImportedCharacterPreview {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error("JSON inválido. Verifique a formatação do arquivo colado.");
  }

  if (!parsed || typeof parsed !== "object") {
    throw new Error("O conteúdo JSON não representa uma ficha válida.");
  }

  const obj = parsed as Record<string, unknown>;
  const rawSheet = (
    obj.app === "fichas-asas-de-anjo" && obj.sheet && typeof obj.sheet === "object"
      ? obj.sheet
      : obj
  ) as Partial<CharacterSheet>;

  if (!rawSheet.name || !rawSheet.attributes || !rawSheet.raceId || !rawSheet.classId) {
    throw new Error(
      "Este JSON não contém os campos obrigatórios de uma ficha Asas de Anjo (name, attributes, raceId, classId).",
    );
  }

  const normalizedSheet = syncComputedVitals({
    ...(rawSheet as CharacterSheet),
    id: makeUuid(),
    updatedAt: new Date().toISOString(),
  });

  const attrField = (val: number) => ({ value: val, status: "recognized" as const });

  return {
    sourceFormat: "json",
    name: { value: normalizedSheet.name, status: "recognized" },
    level: { value: normalizedSheet.level, status: "recognized" },
    raceHint: { value: normalizedSheet.raceId, status: "recognized" },
    matrixHint: { value: normalizedSheet.matrixId, status: "recognized" },
    classHint: { value: normalizedSheet.classId, status: "recognized" },
    subclassHint: { value: normalizedSheet.subclassId, status: "recognized" },
    elementHint: {
      value: normalizedSheet.element ?? "",
      status: normalizedSheet.element ? "recognized" : "empty",
    },
    age: {
      value: normalizedSheet.bio.age ?? "",
      status: normalizedSheet.bio.age ? "recognized" : "empty",
    },
    height: {
      value: normalizedSheet.bio.height ?? "",
      status: normalizedSheet.bio.height ? "recognized" : "empty",
    },
    origin: {
      value: normalizedSheet.bio.origin ?? "",
      status: normalizedSheet.bio.origin ? "recognized" : "empty",
    },
    movement: {
      value: normalizedSheet.movementOverride ?? "Automático",
      status: normalizedSheet.movementOverride ? "recognized" : "empty",
    },
    rp: { value: normalizedSheet.rp ?? "", status: normalizedSheet.rp ? "recognized" : "empty" },
    raceId: normalizedSheet.raceId,
    matrixId: normalizedSheet.matrixId,
    classId: normalizedSheet.classId,
    subclassId: normalizedSheet.subclassId,
    elementId: normalizedSheet.element ?? null,
    attributes: {
      FOR: attrField(normalizedSheet.attributes.FOR ?? 0),
      DES: attrField(normalizedSheet.attributes.DES ?? 0),
      MAG: attrField(normalizedSheet.attributes.MAG ?? 0),
      VIT: attrField(normalizedSheet.attributes.VIT ?? 0),
      INT: attrField(normalizedSheet.attributes.INT ?? 0),
      CAR: attrField(normalizedSheet.attributes.CAR ?? 0),
    },
    hp: {
      current: normalizedSheet.hpCurrent,
      max: normalizedSheet.hpMax,
      altMax: null,
      useAltMax: false,
      status: "recognized",
    },
    mn: {
      current: normalizedSheet.mnCurrent,
      max: normalizedSheet.mnMax,
      altMax: null,
      useAltMax: false,
      status: "recognized",
    },
    activeConditions: {
      value: normalizedSheet.activeConditions ?? [],
      status: "recognized",
    },
    conditionRawText: "",
    skillBonuses: {},
    currencies: {
      fb: { value: normalizedSheet.currencies.fb ?? 0, status: "recognized" },
      tp: { value: normalizedSheet.currencies.tp ?? 0, status: "recognized" },
      do: { value: normalizedSheet.currencies.do ?? 0, status: "recognized" },
      lc: { value: normalizedSheet.currencies.lc ?? 0, status: "recognized" },
    },
    inventoryItems: normalizedSheet.inventory ?? [],
    inventoryLimit: {
      current: null,
      max: normalizedSheet.inventoryExpanded ? 20 : null,
      suggestExpanded: Boolean(normalizedSheet.inventoryExpanded),
      useExpanded: Boolean(normalizedSheet.inventoryExpanded),
    },
    abilities: normalizedSheet.abilities.map((a) => ({
      id: a.id,
      name: a.name,
      sourceTag: a.source,
      source: a.source,
      kind: a.kind ?? "Passiva",
      costMn: a.costMn ?? "",
      description: a.description,
    })),
    weapons: normalizedSheet.weapons.map((w) => ({
      id: w.id,
      name: w.name,
      category: w.category,
      attackTest: w.attackTest,
      damage: w.damage,
      crit: w.crit,
      critThreshold: w.critThreshold ?? 20,
      slots: w.slots,
      notes: w.notes,
      isDefensiveCandidate: false,
      destination: "weapon",
    })),
    spells: normalizedSheet.spells.map((s) => ({
      id: s.id,
      name: s.name,
      matchedCatalogId: s.custom ? null : s.id,
      element: s.element,
      gd: s.gd,
      attackOrTest: "",
      effectOrDamage: "",
      costMn: s.costMn ?? "",
      description: s.description,
      custom: Boolean(s.custom),
    })),
    bio: {
      personality: {
        value: normalizedSheet.bio.personality ?? "",
        status: normalizedSheet.bio.personality ? "recognized" : "empty",
      },
      appearance: {
        value: normalizedSheet.bio.appearance ?? "",
        status: normalizedSheet.bio.appearance ? "recognized" : "empty",
      },
      houseOrClan: {
        value: normalizedSheet.bio.houseOrClan ?? "",
        status: normalizedSheet.bio.houseOrClan ? "recognized" : "empty",
      },
      guild: {
        value: normalizedSheet.bio.guild ?? "",
        status: normalizedSheet.bio.guild ? "recognized" : "empty",
      },
      adventurerRank: {
        value: normalizedSheet.bio.adventurerRank ?? "",
        status: normalizedSheet.bio.adventurerRank ? "recognized" : "empty",
      },
      birthMonth: {
        value: normalizedSheet.bio.birthMonth ?? "",
        status: normalizedSheet.bio.birthMonth ? "recognized" : "empty",
      },
      birthDay: {
        value: normalizedSheet.bio.birthDay ?? "",
        status: normalizedSheet.bio.birthDay ? "recognized" : "empty",
      },
      past: {
        value: normalizedSheet.bio.past ?? "",
        status: normalizedSheet.bio.past ? "recognized" : "empty",
      },
      goal: {
        value: normalizedSheet.bio.goal ?? "",
        status: normalizedSheet.bio.goal ? "recognized" : "empty",
      },
      fear: {
        value: normalizedSheet.bio.fear ?? "",
        status: normalizedSheet.bio.fear ? "recognized" : "empty",
      },
      quirk: {
        value: normalizedSheet.bio.quirk ?? "",
        status: normalizedSheet.bio.quirk ? "recognized" : "empty",
      },
      notes: {
        value: normalizedSheet.bio.notes ?? "",
        status: normalizedSheet.bio.notes ? "recognized" : "empty",
      },
    },
    conflicts: [],
    unmappedSnippets: [],
    rawText: rawJson,
    directSheet: normalizedSheet,
  };
}
