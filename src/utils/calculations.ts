import {
  ARCHETYPES,
  CLASSES,
  DRAGORIANO_WING_COLORS,
  ELEMENT_INFO,
  MATRICES,
  RACES,
  SKILLS,
} from "../data/rules";
import type {
  AbilityEntry,
  ArchetypeId,
  AttributeKey,
  CharacterSheet,
  ElementId,
  SessionInvite,
  SkillId,
  UserProfile,
  WeaponEntry,
} from "../types/rpg";

const _ATTRIBUTE_MIN = 0;
export const ATTRIBUTE_START_MAX = 6;
export const ATTRIBUTE_ABSOLUTE_MAX = 16;
const STARTING_FREE_POINTS = 3;

export interface StartingBonusBreakdown {
  base: Record<AttributeKey, number>;
  sources: Record<AttributeKey, string[]>;
  extraHumanFreePoint: boolean;
  totalFreePoints: number;
}

export function createZeroAttributes(): Record<AttributeKey, number> {
  return { FOR: 0, DES: 0, MAG: 0, VIT: 0, INT: 0, CAR: 0 };
}

export function getRaceById(id: string) {
  return RACES.find((r) => r.id === id) ?? RACES[0];
}

export function getMatrixById(id: string) {
  return MATRICES.find((m) => m.id === id) ?? MATRICES[0];
}

export function getClassById(id: string) {
  return CLASSES.find((c) => c.id === id) ?? CLASSES[0];
}

export function getSubclassById(classId: string, subclassId: string) {
  const cls = getClassById(classId);
  return cls.subclasses.find((s) => s.id === subclassId) ?? cls.subclasses[0];
}

export function getArchetypeById(id: ArchetypeId) {
  return ARCHETYPES[id] ?? ARCHETYPES.pugnadores;
}

function parseNamedFeature(
  raw: string,
  fallbackName: string,
): { name: string; description: string } {
  const colonIdx = raw.indexOf(":");
  if (colonIdx > 0) {
    return {
      name: raw.slice(0, colonIdx).trim(),
      description: raw.slice(colonIdx + 1).trim(),
    };
  }
  return { name: fallbackName, description: raw.trim() };
}

export function buildCoreAbilities(
  raceId: string,
  classId: string,
  subclassId: string,
): AbilityEntry[] {
  const race = getRaceById(raceId);
  const cls = getClassById(classId);
  const sub = getSubclassById(classId, subclassId);

  return [
    ...race.traits.map((t, i) => ({
      id: `race-${race.id}-${i}`,
      name: i === 0 ? `Atributo Racial (${race.name})` : `Passiva Racial (${race.name})`,
      source: "Raça" as const,
      kind: "Passiva" as const,
      description: t,
    })),
    ...cls.features.map((f, i) => {
      const parsed = parseNamedFeature(f, `Habilidade (${cls.name})`);
      return {
        id: `class-${cls.id}-${i}`,
        name: parsed.name,
        source: "Classe" as const,
        kind: "Passiva" as const,
        description: parsed.description,
      };
    }),
    ...sub.features.map((f, i) => {
      const parsed = parseNamedFeature(f, f);
      return {
        id: `sub-${sub.id}-${i}`,
        name: parsed.name,
        source: "Subclasse" as const,
        kind: "Passiva" as const,
        description: parsed.description,
      };
    }),
  ];
}

/**
 * Calculates free starting attribute bonuses (+1 Raça, +1 Classe, +1 Subclasse)
 * and checks the Humano passive (if 3 non-zero attributes share the same value, +1 free point).
 */
export function getStartingBonuses(
  raceId: string,
  classId: string,
  subclassId: string,
  currentAttributes?: Record<AttributeKey, number>,
): StartingBonusBreakdown {
  const base = createZeroAttributes();
  const sources: Record<AttributeKey, string[]> = {
    FOR: [],
    DES: [],
    MAG: [],
    VIT: [],
    INT: [],
    CAR: [],
  };

  const race = getRaceById(raceId);
  const cls = getClassById(classId);
  const sub = getSubclassById(classId, subclassId);

  base[race.bonusAttr] += 1;
  sources[race.bonusAttr].push(`Raça (${race.name})`);

  base[cls.bonusAttr] += 1;
  sources[cls.bonusAttr].push(`Classe (${cls.name})`);

  base[sub.bonusAttr] += 1;
  sources[sub.bonusAttr].push(`Subclasse (${sub.name})`);

  let extraHumanFreePoint = false;
  if (race.id === "humano" && currentAttributes) {
    const counts = new Map<number, number>();
    for (const val of Object.values(currentAttributes)) {
      if (val <= 0) continue; // Only non-zero triples trigger the bonus to avoid starting with 4 zeros
      counts.set(val, (counts.get(val) ?? 0) + 1);
      if ((counts.get(val) ?? 0) >= 3) {
        extraHumanFreePoint = true;
        break;
      }
    }
  }

  return {
    base,
    sources,
    extraHumanFreePoint,
    totalFreePoints: STARTING_FREE_POINTS + (extraHumanFreePoint ? 1 : 0),
  };
}

/**
 * Perícia base bonus die by attribute value (v.1.4 rulebook):
 * 0 -> Sem bônus, 1-3 -> 1d4, 4-6 -> 1d6, 7-9 -> 1d8,
 * 10-12 -> 1d10, 13-15 -> 1d12, 16 -> 1d20
 */
export function getAttributeBonusDie(attrValue: number): string {
  const v = Math.max(0, Math.min(ATTRIBUTE_ABSOLUTE_MAX, Math.floor(attrValue)));
  if (v <= 0) return "Sem bônus";
  if (v <= 3) return "1d4";
  if (v <= 6) return "1d6";
  if (v <= 9) return "1d8";
  if (v <= 12) return "1d10";
  if (v <= 15) return "1d12";
  return "1d20";
}

export interface ComputedDefenses {
  padrao: number;
  esquiva: number;
  bloqueio: number;
  elfoBonus: number;
}

export function computeDefenses(
  attributes: Record<AttributeKey, number>,
  raceId: string,
): ComputedDefenses {
  const padrao = 10 + attributes.INT;
  const elfoBonus = raceId === "elfo" && attributes.INT > 6 ? Math.floor(attributes.INT / 2) : 0;
  return {
    padrao,
    esquiva: padrao + attributes.DES + elfoBonus,
    bloqueio: padrao + attributes.VIT + elfoBonus,
    elfoBonus,
  };
}

export interface ComputedInventory {
  weaponSlots: number;
  itemSlots: number;
  usedSlots: number;
  maxSlots: number;
  isOverloaded: boolean;
  overloadAmount: number;
}

export function computeInventoryStats(
  sheet: Pick<CharacterSheet, "archetypeId" | "inventoryExpanded" | "weapons" | "inventory">,
): ComputedInventory {
  const arch = getArchetypeById(sheet.archetypeId);
  const maxSlots = sheet.inventoryExpanded ? arch.slotsExpanded : arch.slotsCommon;
  const weaponSlots =
    Math.round(sheet.weapons.reduce((acc, w) => acc + Math.max(0, w.slots || 0), 0) * 100) / 100;
  const itemSlots =
    Math.round(
      sheet.inventory.reduce(
        (acc, item) => acc + Math.max(0, item.quantity || 0) * Math.max(0, item.slotsEach || 0),
        0,
      ) * 100,
    ) / 100;
  const usedSlots = Math.round((weaponSlots + itemSlots) * 100) / 100;
  const isOverloaded = usedSlots > maxSlots;
  return {
    weaponSlots,
    itemSlots,
    usedSlots,
    maxSlots,
    isOverloaded,
    overloadAmount: isOverloaded ? Math.round((usedSlots - maxSlots) * 100) / 100 : 0,
  };
}

export interface ComputedMovement {
  baseRace: number;
  normal: number;
  effective: number;
  isOverloaded: boolean;
}

export function computeMovement(
  attributes: Record<AttributeKey, number>,
  raceId: string,
  isOverloaded: boolean,
): ComputedMovement {
  const race = getRaceById(raceId);
  const normal = race.baseMovement + Math.floor((attributes.DES + attributes.VIT) / 2);
  return {
    baseRace: race.baseMovement,
    normal,
    effective: isOverloaded ? Math.floor(normal / 2) : normal,
    isOverloaded,
  };
}

export interface EffectiveMovementResult extends ComputedMovement {
  displayText: string;
  isOverridden: boolean;
}

export function resolveEffectiveMovement(
  sheet: CharacterSheet,
  isOverloadedOverride?: boolean,
): EffectiveMovementResult {
  const isOverloaded =
    isOverloadedOverride !== undefined
      ? isOverloadedOverride
      : computeInventoryStats(sheet).isOverloaded;
  const base = computeMovement(sheet.attributes, sheet.raceId, isOverloaded);
  const override = sheet.movementOverride?.trim();
  if (override) {
    return {
      ...base,
      displayText: override,
      isOverridden: true,
    };
  }
  return {
    ...base,
    displayText: `${base.effective}m`,
    isOverridden: false,
  };
}

/**
 * Calculates auto HP and MN maximums for a given archetype, level, and attributes.
 * Level 1: baseHp / baseMn
 * Every 5 levels (5, 10, ..., 70): +hpGainLow+VIT / +mnGainLow+MAG
 * Levels 75, 80, ..., 95: +hpGainMid+VIT / +mnGainMid+MAG
 * Level 100: +hpGainMax+VIT / +mnGainMax+MAG
 */
export function computeAutoMaxHpMn(
  archetypeId: ArchetypeId,
  level: number,
  attributes: Record<AttributeKey, number>,
): { hpMax: number; mnMax: number; milestones: number } {
  const arch = getArchetypeById(archetypeId);
  let hp = arch.baseHp;
  let mn = arch.baseMn;
  let milestones = 0;

  const clampedLevel = Math.max(1, Math.min(100, Math.floor(level)));
  for (let lvl = 5; lvl <= clampedLevel; lvl += 5) {
    milestones += 1;
    if (lvl <= 70) {
      hp += arch.hpGainLow + attributes.VIT;
      mn += arch.mnGainLow + attributes.MAG;
    } else if (lvl < 100) {
      hp += arch.hpGainMid + attributes.VIT;
      mn += arch.mnGainMid + attributes.MAG;
    } else {
      hp += arch.hpGainMax + attributes.VIT;
      mn += arch.mnGainMax + attributes.MAG;
    }
  }

  return { hpMax: hp, mnMax: mn, milestones };
}

export function computeLevelVitalsDelta(
  archetypeId: ArchetypeId,
  fromLevel: number,
  toLevel: number,
  attributes: Record<AttributeKey, number>,
): { hpDelta: number; mnDelta: number } {
  const fromClamped = Math.max(1, Math.min(100, Math.floor(fromLevel)));
  const toClamped = Math.max(1, Math.min(100, Math.floor(toLevel)));
  if (fromClamped === toClamped) return { hpDelta: 0, mnDelta: 0 };

  const arch = getArchetypeById(archetypeId);
  const low = Math.min(fromClamped, toClamped);
  const high = Math.max(fromClamped, toClamped);
  const sign = toClamped > fromClamped ? 1 : -1;

  let hpDelta = 0;
  let mnDelta = 0;

  for (let lvl = 5; lvl <= high; lvl += 5) {
    if (lvl <= low) continue;
    if (lvl <= 70) {
      hpDelta += arch.hpGainLow + attributes.VIT;
      mnDelta += arch.mnGainLow + attributes.MAG;
    } else if (lvl < 100) {
      hpDelta += arch.hpGainMid + attributes.VIT;
      mnDelta += arch.mnGainMid + attributes.MAG;
    } else {
      hpDelta += arch.hpGainMax + attributes.VIT;
      mnDelta += arch.mnGainMax + attributes.MAG;
    }
  }

  return { hpDelta: hpDelta * sign, mnDelta: mnDelta * sign };
}

export function getEffectiveMaxHpMn(sheet: CharacterSheet): { hpMax: number; mnMax: number } {
  return {
    hpMax:
      sheet.hpMaxOverride !== null && sheet.hpMaxOverride !== undefined
        ? sheet.hpMaxOverride
        : sheet.hpMax,
    mnMax:
      sheet.mnMaxOverride !== null && sheet.mnMaxOverride !== undefined
        ? sheet.mnMaxOverride
        : sheet.mnMax,
  };
}

export function syncComputedVitals(sheet: CharacterSheet): CharacterSheet {
  const { hpMax, mnMax } = getEffectiveMaxHpMn(sheet);
  if (sheet.hpMax === hpMax && sheet.mnMax === mnMax) return sheet;
  return { ...sheet, hpMax, mnMax };
}

export function applyEcoInerteMana(sheet: CharacterSheet): CharacterSheet {
  if (sheet.level >= 50 && sheet.element === "ruptura") {
    return {
      ...sheet,
      mnCurrent: 1,
      mnMax: 1,
      mnMaxOverride: 1,
    };
  }
  return sheet;
}

export interface SheetElementDisplay {
  label: string;
  color: string;
  elementId: ElementId | null;
  isInnate: boolean;
  isMetallicOrNeutral: boolean;
  tooltip?: string;
}

const FIXED_RACIAL_ELEMENTS: Record<string, ElementId> = {
  thalmo: "agua",
  sombriano: "fogo",
  fadineo: "natureza",
  silfiano: "vento",
  ferroniano: "metal",
};

const DRAGORIANO_WING_ELEMENT_MAP: Record<
  string,
  { label: string; color: string; elementId: ElementId | null; isMetallicOrNeutral: boolean }
> = {
  "Azul Escuro (Água)": {
    label: "Água",
    color: ELEMENT_INFO.agua.color,
    elementId: "agua",
    isMetallicOrNeutral: false,
  },
  "Vermelho (Fogo)": {
    label: "Fogo",
    color: ELEMENT_INFO.fogo.color,
    elementId: "fogo",
    isMetallicOrNeutral: false,
  },
  "Branco (Gelo)": {
    label: "Gelo",
    color: ELEMENT_INFO.gelo.color,
    elementId: "gelo",
    isMetallicOrNeutral: false,
  },
  "Ciano / Roxo (Raio)": {
    label: "Raio",
    color: ELEMENT_INFO.raio.color,
    elementId: "raio",
    isMetallicOrNeutral: false,
  },
  "Marrom / Verde (Natureza)": {
    label: "Natureza",
    color: ELEMENT_INFO.natureza.color,
    elementId: "natureza",
    isMetallicOrNeutral: false,
  },
  "Cinza (Vento)": {
    label: "Vento",
    color: ELEMENT_INFO.vento.color,
    elementId: "vento",
    isMetallicOrNeutral: false,
  },
  "Cobre / Latão (Ácido)": {
    label: "Ácido",
    color: "#b45309",
    elementId: null,
    isMetallicOrNeutral: true,
  },
  "Dourado (Magma)": {
    label: "Magma",
    color: "#d97706",
    elementId: null,
    isMetallicOrNeutral: true,
  },
  "Prateado (Prata Fervente)": {
    label: "Prata Fervente",
    color: "#94a3b8",
    elementId: null,
    isMetallicOrNeutral: true,
  },
  "Esmeralda (Veneno)": {
    label: "Veneno",
    color: "#10b981",
    elementId: null,
    isMetallicOrNeutral: true,
  },
  "Ametista (Plasma)": {
    label: "Plasma",
    color: "#c084fc",
    elementId: null,
    isMetallicOrNeutral: true,
  },
};

export function getInnateRacialElement(
  raceId: string,
  wingColor?: string,
): SheetElementDisplay | null {
  const fixedId = FIXED_RACIAL_ELEMENTS[raceId];
  if (fixedId) {
    const info = ELEMENT_INFO[fixedId];
    return {
      label: info.name,
      color: info.color,
      elementId: fixedId,
      isInnate: true,
      isMetallicOrNeutral: false,
    };
  }
  if (raceId === "dragoriano") {
    const resolvedWing =
      wingColor && DRAGORIANO_WING_ELEMENT_MAP[wingColor] ? wingColor : DRAGORIANO_WING_COLORS[0];
    const mapped = DRAGORIANO_WING_ELEMENT_MAP[resolvedWing];
    return {
      label: mapped.label,
      color: mapped.color,
      elementId: mapped.elementId,
      isInnate: true,
      isMetallicOrNeutral: mapped.isMetallicOrNeutral,
      tooltip:
        "Dragoriano: elemento definido pela cor das asas (sem vantagem ou desvantagem contra elementos da Septarquia).",
    };
  }
  return null;
}

export function resolveSheetElementDisplay(sheet: CharacterSheet): SheetElementDisplay | null {
  if (sheet.level >= 50 && (sheet.element === "indizivel" || sheet.element === "ruptura")) {
    const info = ELEMENT_INFO[sheet.element];
    return {
      label: sheet.element === "ruptura" ? "Eco Inerte (Ruptura Absoluta)" : info.name,
      color: info.color,
      elementId: sheet.element,
      isInnate: false,
      isMetallicOrNeutral: false,
    };
  }
  const innate = getInnateRacialElement(sheet.raceId, sheet.bio?.wingColor);
  if (innate) {
    if (
      sheet.raceId !== "dragoriano" &&
      sheet.level >= 50 &&
      sheet.element &&
      ELEMENT_INFO[sheet.element]
    ) {
      const info = ELEMENT_INFO[sheet.element];
      return {
        label: info.name,
        color: info.color,
        elementId: sheet.element,
        isInnate: true,
        isMetallicOrNeutral: false,
      };
    }
    return innate;
  }
  if (sheet.level >= 50 && sheet.element && ELEMENT_INFO[sheet.element]) {
    const info = ELEMENT_INFO[sheet.element];
    return {
      label: info.name,
      color: info.color,
      elementId: sheet.element,
      isInnate: false,
      isMetallicOrNeutral: false,
    };
  }
  return null;
}

export interface ComputedSkillRow {
  id: SkillId;
  name: string;
  attribute: AttributeKey;
  requiresTraining: boolean;
  baseDie: string;
  autoExtras: string[];
  manualOverride: string;
  displayDice: string;
  blockedByTraining: boolean;
  isPenalizedByOverload: boolean;
}

export function computeSkills(
  sheet: CharacterSheet,
  isOverloadedOverride?: boolean,
): ComputedSkillRow[] {
  const race = getRaceById(sheet.raceId);
  const matrix = getMatrixById(sheet.matrixId);
  const isOverloaded =
    isOverloadedOverride !== undefined
      ? isOverloadedOverride
      : computeInventoryStats(sheet).isOverloaded;

  return SKILLS.map((skill) => {
    const attrVal = sheet.attributes[skill.attribute] ?? 0;
    const baseDie = getAttributeBonusDie(attrVal);
    const autoExtras: string[] = [];

    let hasPermanentDie = baseDie !== "Sem bônus";

    if (matrix.bonusSkill === skill.id) {
      autoExtras.push(`${matrix.bonusDice} (Matriz ${matrix.name})`);
      hasPermanentDie = true;
    }
    const raceSkillBonus = race.skillBonuses?.[skill.id];
    if (raceSkillBonus) {
      autoExtras.push(`${raceSkillBonus} (${race.name})`);
      // Situational 1x/sessão bonuses (e.g. Anão) do not grant permanent training
      if (!raceSkillBonus.toLowerCase().includes("1x/")) {
        hasPermanentDie = true;
      }
    }
    const raceAttrBonus = race.attrSkillBonuses?.[skill.attribute];
    if (raceAttrBonus) {
      autoExtras.push(`${raceAttrBonus} (${race.name})`);
      hasPermanentDie = true;
    }

    const manualOverride = (sheet.skillOverrides[skill.id] ?? "").trim();

    let displayDice = "";
    if (manualOverride) {
      displayDice = manualOverride;
    } else {
      const parts: string[] = [];
      if (baseDie !== "Sem bônus") parts.push(baseDie);
      if (matrix.bonusSkill === skill.id) parts.push(matrix.bonusDice);
      if (raceSkillBonus) parts.push(raceSkillBonus);
      if (raceAttrBonus) parts.push(raceAttrBonus);
      displayDice = parts.length > 0 ? parts.join(" ") : "Sem bônus";
    }

    const blockedByTraining = skill.requiresTraining && !manualOverride && !hasPermanentDie;

    return {
      id: skill.id,
      name: skill.name,
      attribute: skill.attribute,
      requiresTraining: skill.requiresTraining,
      baseDie,
      autoExtras,
      manualOverride,
      displayDice,
      blockedByTraining,
      isPenalizedByOverload: isOverloaded && skill.attribute === "DES",
    };
  });
}

export function getDefaultCritThreshold(level: number): number {
  if (level >= 95) return 17;
  if (level >= 70) return 18;
  if (level >= 30) return 19;
  return 20;
}

export interface WeaponLoadoutProfile {
  leve: number;
  media: number;
  pesada: number;
}

export const ALLOWED_WEAPON_LOADOUTS: WeaponLoadoutProfile[] = [
  { leve: 2, media: 1, pesada: 1 },
  { leve: 3, media: 1, pesada: 0 },
  { leve: 1, media: 2, pesada: 0 },
  { leve: 4, media: 0, pesada: 0 },
  { leve: 0, media: 3, pesada: 0 },
  { leve: 0, media: 0, pesada: 2 },
];

export function resolveWeaponPorte(
  category: WeaponEntry["category"],
  slots = 1,
): keyof WeaponLoadoutProfile {
  if (category === "Leve") return "leve";
  if (category === "Média") return "media";
  if (category === "Pesada") return "pesada";
  if (slots >= 3) return "pesada";
  if (slots <= 1) return "leve";
  return "media";
}

export function getWeaponCategoryCounts(weapons: WeaponEntry[]): WeaponLoadoutProfile {
  const counts: WeaponLoadoutProfile = { leve: 0, media: 0, pesada: 0 };
  for (const w of weapons) {
    counts[resolveWeaponPorte(w.category, w.slots)] += 1;
  }
  return counts;
}

export function canAddWeaponCategory(
  weapons: WeaponEntry[],
  nextCategory: WeaponEntry["category"],
  customSlots = 1,
): { allowed: boolean; counts: WeaponLoadoutProfile; reason?: string } {
  const counts = getWeaponCategoryCounts(weapons);
  const next: WeaponLoadoutProfile = { ...counts };
  const porte = resolveWeaponPorte(nextCategory, customSlots);
  next[porte] += 1;

  const allowed = ALLOWED_WEAPON_LOADOUTS.some(
    (profile) =>
      next.leve <= profile.leve && next.media <= profile.media && next.pesada <= profile.pesada,
  );

  if (allowed) {
    return { allowed: true, counts };
  }

  const label = porte === "leve" ? "Leve" : porte === "media" ? "Média" : "Pesada";
  return {
    allowed: false,
    counts,
    reason: `Limite de armas atingido para porte ${label} (atual: ${counts.leve}L / ${counts.media}M / ${counts.pesada}P).`,
  };
}

function normalizePrereqLookup(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function getMaxDieFromDisplay(displayDice: string): number {
  let maxDie = 0;
  for (const m of displayDice.matchAll(/\d*d(\d+)/gi)) {
    const val = Number(m[1]);
    if (val > maxDie) maxDie = val;
  }
  return maxDie;
}

/**
 * Evaluates catalog ability prerequisites such as:
 * - "3 em CAR"
 * - "3 em DES ou 3 em VIT"
 * - "3 em DES ou FOR, ou 1d8 em Mira ou Violência"
 * - "4 em VIT ou 1d6 em Fortitude"
 */
export function evaluateAbilityPrerequisite(
  sheet: CharacterSheet,
  prerequisite?: string,
  computedSkills?: ComputedSkillRow[],
): { met: boolean; reason?: string } {
  const raw = prerequisite?.trim();
  if (!raw) return { met: true };

  const skills = computedSkills ?? computeSkills(sheet);
  // Normalize separators `, ou ` and ` ou ` into OR-clauses
  const rawClauses = raw
    .split(/,\s*ou\s+|\s+ou\s+/i)
    .map((c) => c.trim())
    .filter(Boolean);

  let lastAttrThreshold = 0;
  let lastSkillDie = 0;

  for (const clause of rawClauses) {
    // 1. Explicit "N em ATTR"
    const attrFull = clause.match(/(\d+)\s+em\s+(FOR|DES|MAG|VIT|INT|CAR)\b/i);
    if (attrFull) {
      const needed = Number(attrFull[1]);
      const attr = attrFull[2].toUpperCase() as AttributeKey;
      lastAttrThreshold = needed;
      if ((sheet.attributes[attr] ?? 0) >= needed) {
        return { met: true };
      }
      continue;
    }

    // 2. Elliptic "FOR" following "3 em DES ou FOR"
    const attrOnly = clause.match(/^(FOR|DES|MAG|VIT|INT|CAR)$/i);
    if (attrOnly && lastAttrThreshold > 0) {
      const attr = attrOnly[1].toUpperCase() as AttributeKey;
      if ((sheet.attributes[attr] ?? 0) >= lastAttrThreshold) {
        return { met: true };
      }
      continue;
    }

    // 3. Explicit "1dX em <Skill>"
    const skillFull = clause.match(/1d(\d+)\s+em\s+(.+)/i);
    if (skillFull) {
      const neededDie = Number(skillFull[1]);
      const skillNameNorm = normalizePrereqLookup(skillFull[2]);
      lastSkillDie = neededDie;
      const row = skills.find((s) => normalizePrereqLookup(s.name) === skillNameNorm);
      if (row && !row.blockedByTraining && getMaxDieFromDisplay(row.displayDice) >= neededDie) {
        return { met: true };
      }
      continue;
    }

    // 4. Elliptic "<Skill>" following "1d8 em Mira ou Violência"
    if (lastSkillDie > 0) {
      const skillNameNorm = normalizePrereqLookup(clause);
      const row = skills.find((s) => normalizePrereqLookup(s.name) === skillNameNorm);
      if (row && !row.blockedByTraining && getMaxDieFromDisplay(row.displayDice) >= lastSkillDie) {
        return { met: true };
      }
    }
  }

  return {
    met: false,
    reason: `Pré-requisito não cumprido: ${raw}`,
  };
}

export function createNewCharacterSheet(params: {
  id: string;
  ownerId: string;
  ownerNickname?: string;
  name: string;
  raceId: string;
  matrixId: string;
  classId: string;
  subclassId: string;
  attributes: Record<AttributeKey, number>;
  wingColor?: string;
}): CharacterSheet {
  const race = getRaceById(params.raceId);
  const cls = getClassById(params.classId);
  const sub = getSubclassById(params.classId, params.subclassId);
  const arch = getArchetypeById(cls.archetype);
  const resolvedWingColor = race.hasWingColor ? params.wingColor || DRAGORIANO_WING_COLORS[0] : "";
  const innateElement = getInnateRacialElement(race.id, resolvedWingColor);

  return {
    id: params.id,
    ownerId: params.ownerId,
    ownerNickname: params.ownerNickname,
    name: params.name.trim() || "Aventureiro sem Nome",
    level: 1,
    element: innateElement?.elementId ?? null,
    rp: "",
    movementOverride: null,
    raceId: race.id,
    matrixId: params.matrixId,
    archetypeId: arch.id,
    classId: cls.id,
    subclassId: sub.id,
    attributes: { ...params.attributes },
    hpCurrent: arch.baseHp,
    hpMax: arch.baseHp,
    hpMaxOverride: null,
    mnCurrent: arch.baseMn,
    mnMax: arch.baseMn,
    mnMaxOverride: null,
    skillOverrides: {},
    activeConditions: [],
    weapons: [],
    spells: [],
    abilities: buildCoreAbilities(race.id, cls.id, sub.id),
    inventory: [],
    inventoryExpanded: false,
    currencies: { fb: 0, tp: 0, do: 0, lc: 0 },
    bio: {
      age: "",
      height: "",
      origin: "",
      houseOrClan: "Nenhuma / Plebeu",
      guild: "Asas de Anjo",
      adventurerRank: "Grau D",
      birthMonth: "Aquael (Água)",
      birthDay: 1,
      wingColor: resolvedWingColor,
      appearance: "",
      personality: "",
      past: "",
      goal: "",
      fear: "",
      quirk: "",
      notes: "",
    },
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Filtra habilidades de arquétipo para exibir exclusivamente as do arquétipo da ficha.
 */
export function filterAbilitiesByArchetype<T extends { archetype: ArchetypeId }>(
  catalog: readonly T[],
  archetypeId: ArchetypeId,
): T[] {
  return catalog.filter((ab) => ab.archetype === archetypeId);
}

export interface GroupedSessionSummary {
  sessionId: string;
  sessionTitle: string;
  gmId: string;
  gmNickname: string;
  isGm: boolean;
  allCharacterNames: string[];
  myLinks: SessionInvite[];
}

/**
 * Verifica se um convite pertence à conta informada (por ID ou nickname).
 */
export function isInviteForUser(
  inv: Pick<SessionInvite, "inviteeId" | "inviteeNickname">,
  user: Pick<UserProfile, "id" | "nickname"> | null | undefined,
): boolean {
  if (!user) return false;
  if (inv.inviteeId) return inv.inviteeId === user.id;
  return inv.inviteeNickname.trim().toLowerCase() === user.nickname.trim().toLowerCase();
}

/**
 * Agrupa vínculos aceitos por sessão para exibir apenas 1 card por sessão
 * com lista por extenso dos nomes das fichas vinculadas.
 */
export function groupAcceptedInvitesBySession(
  invites: readonly SessionInvite[],
  user: Pick<UserProfile, "id" | "nickname"> | null | undefined,
): GroupedSessionSummary[] {
  const map = new Map<string, GroupedSessionSummary>();

  for (const inv of invites) {
    if (inv.status !== "accepted") continue;
    let group = map.get(inv.sessionId);
    if (!group) {
      group = {
        sessionId: inv.sessionId,
        sessionTitle: inv.sessionTitle,
        gmId: inv.gmId,
        gmNickname: inv.gmNickname,
        isGm: Boolean(user && inv.gmId === user.id),
        allCharacterNames: [],
        myLinks: [],
      };
      map.set(inv.sessionId, group);
    }

    const charName = inv.characterName?.trim();
    if (charName && !group.allCharacterNames.includes(charName)) {
      group.allCharacterNames.push(charName);
    }
    if (isInviteForUser(inv, user)) {
      group.myLinks.push(inv);
    }
  }

  return Array.from(map.values());
}

/**
 * Remove as palavras "septarquia" e "proibido" (case-insensitive) dos textos de feitiços.
 */
export function sanitizeSpellDisplayText(text: string): string {
  return text
    .replace(/\b(?:da|de|do)?\s*septarquia(?:\s+elemental)?\b/gi, "")
    .replace(/\bproibid[oa]s?\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.;:)])/g, "$1")
    .trim();
}
