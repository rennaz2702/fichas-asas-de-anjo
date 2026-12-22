import { describe, expect, it } from "vitest";
import type { WeaponEntry } from "../types/rpg";
import { computeSkills, createNewCharacterSheet } from "./calculations";
import {
  extractSpellDiceAction,
  isSpellCatalystWeapon,
  parseCritMultiplier,
  parseDiceExpression,
  rollAttributeTest,
  rollCatalystSpellEffect,
  rollDie,
  rollSkillTest,
  rollSpellEffect,
  rollWeaponAttack,
  rollWeaponDamage,
} from "./diceRoller";

function seqRng(values: number[]): () => number {
  let idx = 0;
  return () => {
    const v = values[idx % values.length];
    idx += 1;
    return v;
  };
}

describe("Virtual Dice Roller (Asas de Anjo RPG)", () => {
  it("parses dice expressions and multiplies only dice count on critical hits", () => {
    const normal = parseDiceExpression("2d6 impacto", 1);
    expect(normal.formula).toBe("2d6");
    expect(normal.terms).toEqual([{ sign: 1, count: 2, sides: 6 }]);

    const crit2x = parseDiceExpression("2d6 impacto", 2);
    expect(crit2x.formula).toBe("4d6");
    expect(crit2x.terms).toEqual([{ sign: 1, count: 4, sides: 6 }]);

    const crit3xWithFlat = parseDiceExpression("2d4+2 projétil", 3);
    expect(crit3xWithFlat.formula).toBe("6d4 + 2");
    expect(crit3xWithFlat.terms).toEqual([{ sign: 1, count: 6, sides: 4 }]);
    expect(crit3xWithFlat.flatModifier).toBe(2);

    const penalized = parseDiceExpression("1d20 + 1d6 - 1d4", 1);
    expect(penalized.formula).toBe("1d20 + 1d6 - 1d4");
    expect(penalized.terms).toHaveLength(3);

    expect(parseCritMultiplier("2x")).toBe(2);
    expect(parseCritMultiplier("Triplicado (3x)")).toBe(3);
    expect(parseCritMultiplier("4x")).toBe(4);
  });

  it("rolls attribute tests as 1d20 + attribute value", () => {
    // rng = 0.5 -> floor(0.5 * 20) + 1 = 11
    const res = rollAttributeTest("FOR", "Força", 3, seqRng([0.5]));
    expect(res.formula).toBe("1d20 + 3");
    expect(res.naturalD20).toBe(11);
    expect(res.total).toBe(14);
    expect(res.isCrit).toBe(false);
  });

  it("rolls skill tests as 1d20 + skill bonus dice and respects training block", () => {
    const sheet = createNewCharacterSheet({
      id: "char-dice",
      ownerId: "u1",
      name: "Dante",
      raceId: "humano",
      matrixId: "soldado",
      classId: "guerreiro",
      subclassId: "campeao",
      attributes: { FOR: 3, DES: 2, MAG: 0, VIT: 2, INT: 1, CAR: 0 },
    });
    sheet.skillOverrides.violencia = "1d4 + 1d6";
    const rows = computeSkills(sheet);
    const violencia = rows.find((r) => r.id === "violencia")!;
    // Soldado +1d6, FOR 3 -> 1d4: 1d4 + 1d6
    // rng: d20=15 (0.7), d4=2 (0.25), d6=4 (0.5)
    const res = rollSkillTest(violencia, seqRng([0.7, 0.25, 0.5]));
    expect(res.formula).toBe("1d20 + 1d4 + 1d6");
    expect(res.terms.map((t) => `${t.count}d${t.sides}`)).toEqual(["1d20", "1d4", "1d6"]);
    expect(res.total).toBe(15 + 2 + 4);

    const blockedRow = rows.find((r) => r.id === "feitico")!;
    expect(blockedRow.blockedByTraining).toBe(true);
    const blockedRes = rollSkillTest(blockedRow);
    expect(blockedRes.formula).toBe("Bloqueada");
    expect(blockedRes.total).toBe(0);
  });

  it("rolls weapon attack with custom crit threshold and rolls multiplied dice on critical damage", () => {
    const sheet = createNewCharacterSheet({
      id: "char-wpn",
      ownerId: "u1",
      name: "Kael",
      raceId: "humano",
      matrixId: "soldado",
      classId: "guerreiro",
      subclassId: "campeao",
      attributes: { FOR: 3, DES: 2, MAG: 0, VIT: 2, INT: 1, CAR: 0 },
    });
    sheet.skillOverrides.violencia = "1d4 + 1d6";
    const rows = computeSkills(sheet);
    const weapon: WeaponEntry = {
      id: "w-1",
      name: "Espada Longa",
      category: "Média",
      attackTest: "Violência",
      damage: "2d6 corte",
      crit: "2x",
      critThreshold: 19,
      slots: 2,
      notes: "",
    };

    // d20 = 19 (0.9 -> floor(0.9 * 20) + 1 = 19), d4 = 1 (0), d6 = 1 (0)
    const atk = rollWeaponAttack(weapon, rows, 20, seqRng([0.9, 0, 0]));
    expect(atk.naturalD20).toBe(19);
    expect(atk.isCrit).toBe(true);
    expect(atk.total).toBe(19 + 1 + 1);

    const normalDmg = rollWeaponDamage(weapon, false, seqRng([0.5, 0.5]));
    expect(normalDmg.formula).toBe("2d6");
    expect(normalDmg.terms[0].rolls).toHaveLength(2);
    expect(normalDmg.total).toBe(8); // 4 + 4

    // Critical 2x on 2d6 must roll 4d6 (NOT 2d6 * 2)
    const critDmg = rollWeaponDamage(weapon, true, seqRng([0, 0.5, 0.85, 0.2]));
    expect(critDmg.formula).toBe("4d6");
    expect(critDmg.terms[0].rolls).toHaveLength(4);
    expect(critDmg.terms[0].rolls).toEqual([1, 4, 6, 2]);
    expect(critDmg.total).toBe(13);

    // Multi-mode weapon (Lança) must roll only the primary mode (2d8), not sum 2d8 + 2d6
    const lanca: WeaponEntry = {
      id: "w-lanca",
      name: "Lança",
      category: "Pesada",
      attackTest: "Mira / Violência",
      damage: "2d8 (Mira) / 2d6 (Violência) perfuração",
      crit: "3x",
      slots: 3,
      notes: "",
    };
    const lancaDmg = rollWeaponDamage(lanca, false, seqRng([0.5, 0.5]));
    expect(lancaDmg.formula).toBe("2d8");
    expect(lancaDmg.terms[0].rolls).toHaveLength(2);

    // Flat-only damage (+5) must roll total 5
    const flatWpn: WeaponEntry = { ...weapon, id: "w-flat", damage: "+5" };
    expect(rollWeaponDamage(flatWpn, false).total).toBe(5);
  });

  it("extracts spell damage/healing dice and rolls them cleanly", () => {
    const dmgAction = extractSpellDiceAction(
      "Ação – Padrão | Alcance – 9m distância | Dano – 2d4+2 de Fogo | Lança chamas.",
    );
    expect(dmgAction).toEqual({ kind: "dano", expression: "2d4+2" });

    const healAction = extractSpellDiceAction(
      "Ação – Padrão | Alcance – Pessoal / Toque | Cura – 4d8+4 por 1d4 rodadas | Restaura saúde.",
    );
    expect(healAction).toEqual({ kind: "cura", expression: "4d8+4" });

    const utilAction = extractSpellDiceAction(
      "Ação – Padrão | Alcance – 10m | Proteção – +25 RP geral | Muralha.",
    );
    expect(utilAction).toBeNull();

    const healRoll = rollSpellEffect(
      { name: "Sopro Primordial", description: "" },
      healAction!,
      seqRng([0.5]),
    );
    expect(healRoll.category).toBe("cura");
    expect(healRoll.formula).toBe("4d8 + 4");
    expect(healRoll.total).toBe(5 * 4 + 4);
  });

  it("applies Bard Technique (+2d attribute attack die or +2d base damage including crit)", () => {
    const sheet = createNewCharacterSheet({
      id: "char-bard",
      ownerId: "u1",
      name: "Fulano",
      raceId: "humano",
      matrixId: "soldado",
      classId: "guerreiro",
      subclassId: "campeao",
      attributes: { FOR: 4, DES: 2, MAG: 0, VIT: 2, INT: 1, CAR: 0 },
    });
    // FOR 4 grants baseDie 1d6; add extra 1d8 so displayDice is "1d6 + 1d8"
    sheet.skillOverrides.violencia = "1d6 + 1d8";
    const rows = computeSkills(sheet);

    const axe: WeaponEntry = {
      id: "w-axe",
      name: "Machado",
      category: "Média",
      attackTest: "Violência",
      damage: "1d8 corte",
      crit: "3x",
      slots: 2,
      notes: "",
    };

    // Normal attack without Bard Technique: 1d20 + 1d6 + 1d8
    const normalAtk = rollWeaponAttack(axe, rows, 20, seqRng([0.5]), null);
    expect(normalAtk.formula).toBe("1d20 + 1d6 + 1d8");

    // Bard Technique (attack): ONLY the attribute die (1d6) increases by +2d -> 1d20 + 3d6 + 1d8
    const bardAtk = rollWeaponAttack(axe, rows, 20, seqRng([0.5]), "attack");
    expect(bardAtk.formula).toBe("1d20 + 3d6 + 1d8");

    // Bard Technique (damage): 1d8 -> 3d8 normal; and crit 3x multiplies Bard dice too -> 9d8
    const bardDmg = rollWeaponDamage(axe, false, seqRng([0.5]), "damage");
    expect(bardDmg.formula).toBe("3d8");
    const bardCritDmg = rollWeaponDamage(axe, true, seqRng([0.5]), "damage");
    expect(bardCritDmg.formula).toBe("9d8");

    // Bard Technique (damage) also boosts damage spells (+2d base), but not healing spells
    const spellDmg = rollSpellEffect(
      { name: "Faísca Incandescente", description: "" },
      { kind: "dano", expression: "2d4+2" },
      seqRng([0]),
      "damage",
    );
    expect(spellDmg.formula).toBe("4d4 + 2");
  });

  it("maintains uniform CSPRNG distribution without modulo bias across d4, d6, d8, d10, d12, and d20", () => {
    const diceSizes = [4, 6, 8, 10, 12, 20] as const;
    const sampleSize = 6000;
    for (const sides of diceSizes) {
      const counts = new Array<number>(sides).fill(0);
      for (let i = 0; i < sampleSize; i += 1) {
        const val = rollDie(sides);
        expect(val).toBeGreaterThanOrEqual(1);
        expect(val).toBeLessThanOrEqual(sides);
        counts[val - 1] += 1;
      }
      const expected = sampleSize / sides;
      for (const count of counts) {
        expect(count).toBeGreaterThan(expected * 0.72);
        expect(count).toBeLessThan(expected * 1.28);
      }
    }
  });

  it("links Varinha, Grimório, and Cajado to damage/healing spells with +1d bonus and crit multiplication", () => {
    const grimoire: WeaponEntry = {
      id: "w-grimorio",
      name: "Grimório",
      category: "Média",
      attackTest: "Feitiço",
      damage: "+1d Feitiços",
      crit: "3x",
      slots: 1,
    };
    const staff: WeaponEntry = {
      id: "w-cajado",
      name: "Cajado",
      category: "Pesada",
      attackTest: "Feitiço",
      damage: "+1d Feitiços",
      crit: "4x",
      slots: 4,
    };
    const sword: WeaponEntry = {
      id: "w-espada",
      name: "Espada",
      category: "Média",
      attackTest: "Violência",
      damage: "1d8 corte",
      crit: "2x",
      slots: 2,
    };

    expect(isSpellCatalystWeapon(grimoire)).toBe(true);
    expect(isSpellCatalystWeapon(staff)).toBe(true);
    expect(isSpellCatalystWeapon(sword)).toBe(false);

    // Damage spell 2d4+2 + Grimório (+1d) = 3d4 + 2 normal, 9d4 + 2 on 3x crit
    const dmgSpell = { name: "Faísca Incandescente", description: "Dano – 2d4+2 ígneo." };
    const dmgAction = extractSpellDiceAction(dmgSpell.description)!;
    const normalRes = rollCatalystSpellEffect(grimoire, dmgSpell, dmgAction, false, seqRng([0.5]));
    expect(normalRes.formula).toBe("3d4 + 2");
    expect(normalRes.category).toBe("dano");

    const critRes = rollCatalystSpellEffect(grimoire, dmgSpell, dmgAction, true, seqRng([0.5]));
    expect(critRes.formula).toBe("9d4 + 2");
    expect(critRes.category).toBe("critico");

    // Healing spell 1d8+2 + Cajado (+1d) = 2d8 + 2 normal, 8d8 + 2 on 4x crit
    const healSpell = { name: "Toque Restaurador", description: "Cura – 1d8+2 de vida." };
    const healAction = extractSpellDiceAction(healSpell.description)!;
    const healNormal = rollCatalystSpellEffect(staff, healSpell, healAction, false, seqRng([0]));
    expect(healNormal.formula).toBe("2d8 + 2");
    expect(healNormal.category).toBe("cura");

    const healCrit = rollCatalystSpellEffect(staff, healSpell, healAction, true, seqRng([0]));
    expect(healCrit.formula).toBe("8d8 + 2");
    expect(healCrit.category).toBe("cura");
  });
});
