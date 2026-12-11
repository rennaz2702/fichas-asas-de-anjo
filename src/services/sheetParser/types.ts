import type {
  AbilityEntry,
  AttributeKey,
  CharacterSheet,
  ElementId,
  InventoryItem,
  SkillId,
  WeaponEntry,
} from "../../types/rpg";

export type FieldConfidence = "recognized" | "conflict" | "empty";

export interface ParsedField<T> {
  value: T;
  status: FieldConfidence;
  note?: string;
}

export interface ParsedVitalPair {
  current: number | null;
  max: number | null;
  altMax: number | null;
  useAltMax: boolean;
  status: FieldConfidence;
}

export interface ParsedAbilityItem {
  id: string;
  name: string;
  sourceTag: string;
  source: AbilityEntry["source"];
  kind: "Ativa" | "Passiva";
  costMn: string;
  description: string;
}

export interface ParsedWeaponItem {
  id: string;
  name: string;
  category: WeaponEntry["category"];
  attackTest: string;
  damage: string;
  crit: string;
  critThreshold: number;
  slots: number;
  notes?: string;
  isDefensiveCandidate: boolean;
  destination: "weapon" | "shield";
}

export interface ParsedSpellItem {
  id: string;
  name: string;
  matchedCatalogId: string | null;
  element: ElementId;
  gd: 15 | 20 | 25 | 30;
  attackOrTest: string;
  effectOrDamage: string;
  costMn: string;
  description: string;
  custom: boolean;
}

export interface ParsedConflict {
  id: string;
  field: "movement" | "hp" | "mn";
  label: string;
  importedValue: string;
  autoValue: string;
  resolution: "auto" | "imported";
}

export interface UnmappedSnippet {
  id: string;
  text: string;
  action: "notes" | "discard";
}

export interface ParsedTable {
  headers: string[];
  rows: string[][];
}

export interface ExtractedDocument {
  lines: string[];
  tables: ParsedTable[];
  rawText: string;
  sourceFormat: "docx" | "pdf" | "text" | "json";
}

export interface ImportedCharacterPreview {
  sourceFormat: "docx" | "pdf" | "text" | "json";
  name: ParsedField<string>;
  level: ParsedField<number>;
  raceHint: ParsedField<string>;
  matrixHint: ParsedField<string>;
  classHint: ParsedField<string>;
  subclassHint: ParsedField<string>;
  elementHint: ParsedField<string>;
  age: ParsedField<string>;
  height: ParsedField<string>;
  origin: ParsedField<string>;
  movement: ParsedField<string>;
  rp: ParsedField<string>;
  raceId: string;
  matrixId: string;
  classId: string;
  subclassId: string;
  elementId: ElementId | null;
  attributes: Record<AttributeKey, ParsedField<number>>;
  hp: ParsedVitalPair;
  mn: ParsedVitalPair;
  activeConditions: ParsedField<string[]>;
  conditionRawText: string;
  skillBonuses: Partial<Record<SkillId, ParsedField<string>>>;
  currencies: {
    fb: ParsedField<number>;
    tp: ParsedField<number>;
    do: ParsedField<number>;
    lc: ParsedField<number>;
  };
  inventoryItems: InventoryItem[];
  inventoryLimit: {
    current: number | null;
    max: number | null;
    suggestExpanded: boolean;
    useExpanded: boolean;
  };
  abilities: ParsedAbilityItem[];
  weapons: ParsedWeaponItem[];
  spells: ParsedSpellItem[];
  bio: {
    personality: ParsedField<string>;
    appearance: ParsedField<string>;
    houseOrClan: ParsedField<string>;
    guild: ParsedField<string>;
    adventurerRank: ParsedField<string>;
    birthMonth: ParsedField<string>;
    birthDay: ParsedField<number | "">;
    past: ParsedField<string>;
    goal: ParsedField<string>;
    fear: ParsedField<string>;
    quirk: ParsedField<string>;
    notes: ParsedField<string>;
  };
  conflicts: ParsedConflict[];
  unmappedSnippets: UnmappedSnippet[];
  rawText: string;
  /** Present when imported from an exported JSON backup */
  directSheet?: CharacterSheet;
}

export interface AiFallbackConfig {
  enabled: boolean;
  endpoint?: string;
  apiKey?: string;
  model?: string;
}

export interface AiFallbackAdapter {
  name: string;
  enrichPreview(
    rawText: string,
    preview: ImportedCharacterPreview,
    config: AiFallbackConfig,
  ): Promise<Partial<ImportedCharacterPreview>>;
}
