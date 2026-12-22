import type { AttributeKey, BardTechniqueMode, SpellEntry, WeaponEntry } from "../types/rpg";
import type { ComputedSkillRow } from "./calculations";

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export interface DiceTermResult {
  sign: 1 | -1;
  count: number;
  sides: number;
  rolls: number[];
  subtotal: number;
}

export interface DiceRollResult {
  id: string;
  label: string;
  category: "atributo" | "pericia" | "ataque" | "dano" | "critico" | "cura";
  formula: string;
  terms: DiceTermResult[];
  flatModifier: number;
  total: number;
  naturalD20: number | null;
  critThreshold: number | null;
  isCrit: boolean;
  isFumble: boolean;
  weaponId?: string;
  note?: string;
  timestamp: string;
}

export type RngFn = () => number;

function secureRandomInt(safeSides: number): number {
  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.getRandomValues) {
    // Rejection sampling eliminates modulo/floating-point bias for any die size (d6, d10, d12, d20, etc.)
    const limit = Math.floor(0x100000000 / safeSides) * safeSides;
    const buf = new Uint32Array(1);
    while (true) {
      globalThis.crypto.getRandomValues(buf);
      if (buf[0] < limit) {
        return (buf[0] % safeSides) + 1;
      }
    }
  }
  return Math.floor(Math.random() * safeSides) + 1;
}

export function rollDie(sides: number, rng?: RngFn): number {
  const safeSides = Number.isFinite(sides)
    ? Math.min(0xffffffff, Math.max(2, Math.floor(sides)))
    : 2;
  if (rng) {
    return Math.floor(rng() * safeSides) + 1;
  }
  return secureRandomInt(safeSides);
}

export function parseCritMultiplier(critText: string): number {
  const m = /(\d+)\s*x/i.exec(critText);
  if (m) {
    return Math.max(2, Number.parseInt(m[1], 10));
  }
  const lower = critText.toLowerCase();
  if (lower.includes("quadruplicado")) return 4;
  if (lower.includes("triplicado")) return 3;
  return 2;
}

export interface ParsedDiceSpec {
  terms: Array<{ sign: 1 | -1; count: number; sides: number }>;
  flatModifier: number;
  formula: string;
}

export function parseDiceExpression(expr: string, diceCountMultiplier = 1): ParsedDiceSpec {
  const mult = Math.max(1, Math.floor(diceCountMultiplier));
  const primaryExpr = expr.split("/")[0] ?? expr;
  const cleaned = primaryExpr.replace(/,/g, " ").trim();
  const terms: Array<{ sign: 1 | -1; count: number; sides: number }> = [];
  let flatModifier = 0;

  // Match signed dice terms (e.g. +2d6, -1d4, 1d20) or standalone signed/unsigned integers (e.g. +3, -2)
  const tokenRegex = /([+-]?)\s*(\d+)\s*d\s*(\d+)|([+-]?)\s*(\d+)(?!\s*d)/gi;
  for (const match of cleaned.matchAll(tokenRegex)) {
    if (match[2] && match[3]) {
      const sign: 1 | -1 = match[1] === "-" ? -1 : 1;
      const baseCount = Math.max(1, Number.parseInt(match[2], 10));
      const sides = Math.max(2, Number.parseInt(match[3], 10));
      terms.push({
        sign,
        count: baseCount * mult,
        sides,
      });
    } else if (match[5]) {
      // Skip bare numbers inside parentheticals or annotations like "(1x/sessão)" or "1x"
      const idx = match.index ?? 0;
      const after = cleaned.slice(idx + match[0].length);
      if (/^\s*x/i.test(after)) continue;
      const sign = match[4] === "-" ? -1 : 1;
      flatModifier += sign * Number.parseInt(match[5], 10);
    }
  }

  const parts: string[] = [];
  for (const t of terms) {
    const prefix = parts.length === 0 ? (t.sign < 0 ? "-" : "") : t.sign < 0 ? " - " : " + ";
    parts.push(`${prefix}${t.count}d${t.sides}`);
  }
  if (flatModifier !== 0) {
    const prefix =
      parts.length === 0 ? (flatModifier < 0 ? "-" : "") : flatModifier < 0 ? " - " : " + ";
    parts.push(`${prefix}${Math.abs(flatModifier)}`);
  }

  return {
    terms,
    flatModifier,
    formula: parts.join("") || "0",
  };
}

export function rollDiceExpression(
  expr: string,
  opts: {
    label: string;
    category: DiceRollResult["category"];
    diceCountMultiplier?: number;
    critThreshold?: number | null;
    weaponId?: string;
    note?: string;
    rng?: RngFn;
  },
): DiceRollResult {
  const parsed = parseDiceExpression(expr, opts.diceCountMultiplier ?? 1);
  const terms: DiceTermResult[] = parsed.terms.map((t) => {
    const rolls: number[] = [];
    let sum = 0;
    for (let i = 0; i < t.count; i += 1) {
      const val = rollDie(t.sides, opts.rng);
      rolls.push(val);
      sum += val;
    }
    return {
      sign: t.sign,
      count: t.count,
      sides: t.sides,
      rolls,
      subtotal: sum * t.sign,
    };
  });

  const total = terms.reduce((acc, t) => acc + t.subtotal, parsed.flatModifier);
  const firstD20 = terms.find((t) => t.sign === 1 && t.sides === 20 && t.rolls.length > 0);
  const naturalD20 = firstD20 ? firstD20.rolls[0] : null;
  const critThreshold = opts.critThreshold ?? null;
  const isCrit =
    naturalD20 !== null && critThreshold !== null ? naturalD20 >= critThreshold : false;
  const isFumble = naturalD20 === 1;

  return {
    id: `roll-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    label: opts.label,
    category: opts.category,
    formula: parsed.formula,
    terms,
    flatModifier: parsed.flatModifier,
    total,
    naturalD20,
    critThreshold,
    isCrit,
    isFumble,
    weaponId: opts.weaponId,
    note: opts.note,
    timestamp: new Date().toISOString(),
  };
}

export function rollAttributeTest(
  attrKey: AttributeKey,
  attrName: string,
  attrValue: number,
  rng?: RngFn,
): DiceRollResult {
  const signStr = attrValue >= 0 ? `+${attrValue}` : `${attrValue}`;
  const expr = attrValue === 0 ? "1d20" : `1d20 ${signStr}`;
  return rollDiceExpression(expr, {
    label: `Atributo: ${attrKey} (${attrName})`,
    category: "atributo",
    critThreshold: 20,
    rng,
  });
}

export function rollSkillTest(skillRow: ComputedSkillRow, rng?: RngFn): DiceRollResult {
  if (skillRow.blockedByTraining) {
    return {
      id: `roll-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      label: `Perícia: ${skillRow.name}`,
      category: "pericia",
      formula: "Bloqueada",
      terms: [],
      flatModifier: 0,
      total: 0,
      naturalD20: null,
      critThreshold: null,
      isCrit: false,
      isFumble: false,
      note: "Requer ao menos 1d4 de treinamento para realizar este teste.",
      timestamp: new Date().toISOString(),
    };
  }

  const bonus =
    skillRow.displayDice && skillRow.displayDice !== "Sem bônus" ? skillRow.displayDice.trim() : "";
  const expr = bonus ? (bonus.startsWith("-") ? `1d20 ${bonus}` : `1d20 + ${bonus}`) : "1d20";

  const notes: string[] = [];
  const relativeMatches = bonus.match(/[+-]\s*\d+\s*d(?!\s*\d)/gi);
  if (relativeMatches && relativeMatches.length > 0) {
    notes.push(`Modificador situacional/racial (${relativeMatches.join(", ").trim()})`);
  }
  if (skillRow.isPenalizedByOverload) {
    notes.push("Sobrecarga (-1d em DES)");
  }

  return rollDiceExpression(expr, {
    label: `Perícia: ${skillRow.name}`,
    category: "pericia",
    critThreshold: 20,
    note: notes.length > 0 ? notes.join(" • ") : undefined,
    rng,
  });
}

export function boostFirstDiceTerm(expr: string, extraDice: number): string {
  if (extraDice <= 0) return expr;
  return expr.replace(/(\d+)\s*d\s*(\d+)/i, (_full, countStr, sidesStr) => {
    const nextCount = Math.max(1, Number.parseInt(countStr, 10) + extraDice);
    return `${nextCount}d${sidesStr}`;
  });
}

function applyBardAttackBoost(matchedSkill: ComputedSkillRow): string {
  const rawDisplay =
    matchedSkill.displayDice && matchedSkill.displayDice !== "Sem bônus"
      ? matchedSkill.displayDice.trim()
      : "";
  const baseMatch = matchedSkill.baseDie.match(/(\d+)\s*d\s*(\d+)/i);
  if (baseMatch && rawDisplay) {
    const baseSides = baseMatch[2];
    const targetRe = new RegExp(`(\\d+)\\s*d\\s*${baseSides}\\b`, "i");
    if (targetRe.test(rawDisplay)) {
      return rawDisplay.replace(targetRe, (_full, countStr) => {
        const nextCount = Number.parseInt(countStr, 10) + 2;
        return `${nextCount}d${baseSides}`;
      });
    }
    return `2d${baseSides} + ${rawDisplay}`;
  }
  if (rawDisplay) {
    return boostFirstDiceTerm(rawDisplay, 2);
  }
  return "2d4";
}

export function rollWeaponAttack(
  weapon: WeaponEntry,
  skillRows: ComputedSkillRow[],
  defaultCritThreshold: number,
  rng?: RngFn,
  bardTechnique?: BardTechniqueMode | null,
): DiceRollResult {
  const effectiveCrit = weapon.critThreshold ?? defaultCritThreshold;
  const testSegments = weapon.attackTest.split("/").map((s) => normalizeText(s));
  const candidateSkills = testSegments
    .map((seg) => skillRows.find((r) => seg.includes(normalizeText(r.name))))
    .filter((r): r is ComputedSkillRow => Boolean(r));

  const matchedSkill = candidateSkills.find((r) => !r.blockedByTraining) ?? candidateSkills[0];
  if (matchedSkill) {
    if (matchedSkill.blockedByTraining) {
      return {
        id: `roll-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        label: `Ataque: ${weapon.name} (${matchedSkill.name})`,
        category: "ataque",
        formula: "Bloqueado",
        terms: [],
        flatModifier: 0,
        total: 0,
        naturalD20: null,
        critThreshold: effectiveCrit,
        isCrit: false,
        isFumble: false,
        weaponId: weapon.id,
        note: `Perícia ${matchedSkill.name} requer treinamento (mín. 1d4) para atacar.`,
        timestamp: new Date().toISOString(),
      };
    }

    const isBardAttack = bardTechnique === "attack";
    const bonus = isBardAttack
      ? applyBardAttackBoost(matchedSkill)
      : matchedSkill.displayDice && matchedSkill.displayDice !== "Sem bônus"
        ? matchedSkill.displayDice.trim()
        : "";
    const expr = bonus ? (bonus.startsWith("-") ? `1d20 ${bonus}` : `1d20 + ${bonus}`) : "1d20";

    return rollDiceExpression(expr, {
      label: `Ataque: ${weapon.name} (${matchedSkill.name})`,
      category: "ataque",
      critThreshold: effectiveCrit,
      weaponId: weapon.id,
      note: isBardAttack ? "Técnica de Bardo ativa (+2d base no dado de atributo)." : undefined,
      rng,
    });
  }

  // Fallback for custom attackTest expressions
  const hasD20 = /d20/i.test(weapon.attackTest);
  const baseExpr = hasD20 ? weapon.attackTest : `1d20 + ${weapon.attackTest}`;
  const expr = bardTechnique === "attack" ? `${baseExpr} + 2d4` : baseExpr;
  return rollDiceExpression(expr, {
    label: `Ataque: ${weapon.name}`,
    category: "ataque",
    critThreshold: effectiveCrit,
    weaponId: weapon.id,
    note: bardTechnique === "attack" ? "Técnica de Bardo ativa (+2d base de Ataque)." : undefined,
    rng,
  });
}

export function rollWeaponDamage(
  weapon: WeaponEntry,
  isCrit: boolean,
  rng?: RngFn,
  bardTechnique?: BardTechniqueMode | null,
): DiceRollResult {
  const mult = isCrit ? parseCritMultiplier(weapon.crit) : 1;
  const isBardDamage = bardTechnique === "damage";
  const effectiveExpr = isBardDamage ? boostFirstDiceTerm(weapon.damage, 2) : weapon.damage;
  const parsed = parseDiceExpression(effectiveExpr, mult);

  if (parsed.terms.length === 0 && parsed.flatModifier === 0) {
    return {
      id: `roll-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      label: isCrit ? `Dano Crítico (${mult}x): ${weapon.name}` : `Dano: ${weapon.name}`,
      category: isCrit ? "critico" : "dano",
      formula: weapon.damage,
      terms: [],
      flatModifier: 0,
      total: 0,
      naturalD20: null,
      critThreshold: null,
      isCrit,
      isFumble: false,
      weaponId: weapon.id,
      note: `Bônus/efeito especial: ${weapon.damage}`,
      timestamp: new Date().toISOString(),
    };
  }

  const notes: string[] = [];
  if (isCrit) {
    notes.push(`Crítico ${mult}x: quantidade de dados multiplicada antes da rolagem.`);
  }
  if (isBardDamage) {
    notes.push("Técnica de Bardo ativa (+2d base de Dano).");
  }

  return rollDiceExpression(effectiveExpr, {
    label: isCrit ? `Dano Crítico (${mult}x): ${weapon.name}` : `Dano: ${weapon.name}`,
    category: isCrit ? "critico" : "dano",
    diceCountMultiplier: mult,
    weaponId: weapon.id,
    note: notes.length > 0 ? notes.join(" ") : undefined,
    rng,
  });
}

export interface SpellDiceAction {
  kind: "dano" | "cura";
  expression: string;
}

export function extractSpellDiceAction(description: string): SpellDiceAction | null {
  if (!description) return null;
  const structured = description.match(/(Dano|Cura)\s*[–—:-]\s*([^\n|]+)/i);
  if (structured) {
    const kind: "dano" | "cura" = structured[1].toLowerCase() === "cura" ? "cura" : "dano";
    const diceMatch = structured[2].match(
      /(\d+\s*d\s*\d+(?:\s*[+-]\s*(?:\d+\s*d\s*\d+|\d+(?!\s*d\s*\d)))*)/i,
    );
    if (diceMatch) {
      return {
        kind,
        expression: diceMatch[1].replace(/\s+/g, ""),
      };
    }
  }

  // Fallback for custom spells
  const isHeal = /\b(cura|curar|recupera|restaura)\b/i.test(description);
  const isDmg = /\bdano\b/i.test(description);
  if (!isHeal && !isDmg) return null;

  const fallbackDice = description.match(
    /(\d+\s*d\s*(?!20\b)\d+(?:\s*[+-]\s*(?:\d+\s*d\s*\d+|\d+(?!\s*d\s*\d)))*)/i,
  );
  if (!fallbackDice) return null;
  return {
    kind: isHeal && !isDmg ? "cura" : "dano",
    expression: fallbackDice[1].replace(/\s+/g, ""),
  };
}

export function isSpellCatalystWeapon(weapon: Pick<WeaponEntry, "attackTest" | "damage">): boolean {
  const atk = normalizeText(weapon.attackTest);
  const dmg = normalizeText(weapon.damage);
  return atk === "feitico" || /feitico/i.test(dmg);
}

export function getCatalystBonusDiceCount(damageText: string): number {
  const m = /\+\s*(\d+)\s*d(?!\s*\d)/i.exec(damageText);
  if (m) {
    return Math.max(0, Number.parseInt(m[1], 10));
  }
  return 0;
}

export function rollCatalystSpellEffect(
  weapon: WeaponEntry,
  spell: Pick<SpellEntry, "name" | "description">,
  action: SpellDiceAction,
  isCrit: boolean,
  rng?: RngFn,
  bardTechnique?: BardTechniqueMode | null,
): DiceRollResult {
  const mult = isCrit ? parseCritMultiplier(weapon.crit) : 1;
  const catalystBonus = getCatalystBonusDiceCount(weapon.damage);
  const isBardDamage = action.kind === "dano" && bardTechnique === "damage";
  const totalBonusDice = catalystBonus + (isBardDamage ? 2 : 0);
  const effectiveExpr =
    totalBonusDice > 0 ? boostFirstDiceTerm(action.expression, totalBonusDice) : action.expression;

  const notes: string[] = [];
  if (catalystBonus > 0) {
    notes.push(`${weapon.name} (+${catalystBonus}d no feitiço).`);
  }
  if (isCrit) {
    notes.push(`Crítico ${mult}x: quantidade de dados multiplicada antes da rolagem.`);
  }
  if (isBardDamage) {
    notes.push("Técnica de Bardo ativa (+2d base de Dano).");
  }

  const actionWord = action.kind === "cura" ? "Cura" : "Dano";
  const label = isCrit
    ? `${actionWord} Crítico (${mult}x • ${weapon.name}): ${spell.name}`
    : `${actionWord} (${weapon.name}): ${spell.name}`;

  return rollDiceExpression(effectiveExpr, {
    label,
    category: action.kind === "cura" ? "cura" : isCrit ? "critico" : "dano",
    diceCountMultiplier: mult,
    weaponId: weapon.id,
    note: notes.length > 0 ? notes.join(" ") : undefined,
    rng,
  });
}

export function rollSpellEffect(
  spell: Pick<SpellEntry, "name" | "description">,
  action: SpellDiceAction,
  rng?: RngFn,
  bardTechnique?: BardTechniqueMode | null,
): DiceRollResult {
  const isBardDamage = action.kind === "dano" && bardTechnique === "damage";
  const effectiveExpr = isBardDamage ? boostFirstDiceTerm(action.expression, 2) : action.expression;
  const prefix = action.kind === "cura" ? "Cura do Feitiço" : "Dano do Feitiço";
  return rollDiceExpression(effectiveExpr, {
    label: `${prefix}: ${spell.name}`,
    category: action.kind === "cura" ? "cura" : "dano",
    note: isBardDamage ? "Técnica de Bardo ativa (+2d base de Dano)." : undefined,
    rng,
  });
}

export function rollCustomTest(params: {
  label: string;
  expression: string;
  category: DiceRollResult["category"];
  critThreshold?: number | null;
  note?: string;
  rng?: RngFn;
}): DiceRollResult {
  return rollDiceExpression(params.expression, {
    label: params.label,
    category: params.category,
    critThreshold: params.critThreshold ?? null,
    note: params.note,
    rng: params.rng,
  });
}
