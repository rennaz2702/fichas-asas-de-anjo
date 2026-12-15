import { describe, expect, it } from "vitest";
import { BESTIARY_PRESETS } from "../data/bestiary";
import {
  ARCHETYPE_ABILITIES_CATALOG,
  ITEM_CATALOG,
  SPELL_CATALOG,
  WEAPON_CATALOG,
} from "../data/catalog";
import { EVERMERE_CITIES } from "../data/evermere";
import {
  CLASSES,
  CONDITIONS,
  DRUID_WILD_SHAPES,
  FEITICEIRO_CLASS_TESTS,
  MATRICES,
  RACES,
  SKILLS,
} from "../data/rules";
import {
  isSupabaseServiceRoleKey,
  normalizeSearchText,
  validateNickname,
} from "../services/dataService";
import type { WeaponEntry } from "../types/rpg";
import {
  applyEcoInerteMana,
  buildCoreAbilities,
  canAddWeaponCategory,
  computeAutoMaxHpMn,
  computeDefenses,
  computeInventoryStats,
  computeLevelVitalsDelta,
  computeMovement,
  computeSkills,
  createNewCharacterSheet,
  evaluateAbilityPrerequisite,
  filterAbilitiesByArchetype,
  getAttributeBonusDie,
  getDefaultCritThreshold,
  getInnateRacialElement,
  getStartingBonuses,
  groupAcceptedInvitesBySession,
  isInviteForUser,
  resolveSheetElementDisplay,
  sanitizeSpellDisplayText,
  syncComputedVitals,
} from "./calculations";

describe("Asas de Anjo v.1.4 Rules Engine & Security Helpers", () => {
  it("contains complete official rulebook counts", () => {
    expect(RACES).toHaveLength(18);
    expect(MATRICES).toHaveLength(18);
    expect(CLASSES).toHaveLength(21);
    expect(CLASSES.reduce((sum, c) => sum + c.subclasses.length, 0)).toBe(42);
    expect(SKILLS).toHaveLength(24);
    expect(CONDITIONS).toHaveLength(11);
    expect(WEAPON_CATALOG).toHaveLength(21);
    expect(ARCHETYPE_ABILITIES_CATALOG).toHaveLength(27);
    expect(SPELL_CATALOG).toHaveLength(160);
    expect(SPELL_CATALOG.some((s) => s.name === "Lança de Maré" && s.element === "agua")).toBe(
      true,
    );
    expect(
      SPELL_CATALOG.some((s) => s.name === "Faísca Incandescente" && s.element === "fogo"),
    ).toBe(true);
    expect(
      SPELL_CATALOG.some((s) => s.name === "Rasgo do Não-ser" && s.element === "indizivel"),
    ).toBe(true);
    expect(ITEM_CATALOG.length).toBeGreaterThanOrEqual(50);
    expect(EVERMERE_CITIES.length).toBeGreaterThanOrEqual(28);
  });

  it("calculates starting free bonuses from Race + Class + Subclass", () => {
    const bonus = getStartingBonuses("dragoriano", "guerreiro", "campeao");
    expect(bonus.base.FOR).toBe(3);
    expect(bonus.base.DES).toBe(0);
    expect(bonus.totalFreePoints).toBe(3);
  });

  it("grants Humano +1 extra free point only for 3 equal non-zero attributes (never 0,0,0)", () => {
    const withZeros = { FOR: 2, DES: 0, MAG: 0, VIT: 0, INT: 0, CAR: 1 };
    expect(
      getStartingBonuses("humano", "guerreiro", "campeao", withZeros).extraHumanFreePoint,
    ).toBe(false);

    const withTripleNonZero = { FOR: 2, DES: 2, MAG: 2, VIT: 1, INT: 0, CAR: 1 };
    const bonus = getStartingBonuses("humano", "guerreiro", "campeao", withTripleNonZero);
    expect(bonus.extraHumanFreePoint).toBe(true);
    expect(bonus.totalFreePoints).toBe(4);
  });

  it("maps attribute values to exact perícia bonus dice", () => {
    expect(getAttributeBonusDie(0)).toBe("Sem bônus");
    expect(getAttributeBonusDie(1)).toBe("1d4");
    expect(getAttributeBonusDie(3)).toBe("1d4");
    expect(getAttributeBonusDie(4)).toBe("1d6");
    expect(getAttributeBonusDie(6)).toBe("1d6");
    expect(getAttributeBonusDie(7)).toBe("1d8");
    expect(getAttributeBonusDie(9)).toBe("1d8");
    expect(getAttributeBonusDie(10)).toBe("1d10");
    expect(getAttributeBonusDie(12)).toBe("1d10");
    expect(getAttributeBonusDie(13)).toBe("1d12");
    expect(getAttributeBonusDie(15)).toBe("1d12");
    expect(getAttributeBonusDie(16)).toBe("1d20");
  });

  it("computes Defenses including Elfo passive when INT > 6", () => {
    const normal = computeDefenses({ FOR: 2, DES: 4, MAG: 2, VIT: 3, INT: 8, CAR: 1 }, "humano");
    expect(normal.padrao).toBe(18);
    expect(normal.esquiva).toBe(22);
    expect(normal.bloqueio).toBe(21);
    expect(normal.elfoBonus).toBe(0);

    const elfoLow = computeDefenses({ FOR: 2, DES: 4, MAG: 2, VIT: 3, INT: 6, CAR: 1 }, "elfo");
    expect(elfoLow.elfoBonus).toBe(0);

    const elfoHigh = computeDefenses({ FOR: 2, DES: 4, MAG: 2, VIT: 3, INT: 9, CAR: 1 }, "elfo");
    expect(elfoHigh.elfoBonus).toBe(4);
    expect(elfoHigh.padrao).toBe(19);
    expect(elfoHigh.esquiva).toBe(27);
    expect(elfoHigh.bloqueio).toBe(26);
  });

  it("computes inventory limits, halves movement and penalizes DES skills when overloaded", () => {
    const sheet = createNewCharacterSheet({
      id: "char-1",
      ownerId: "u1",
      name: "Kaelen",
      raceId: "silfiano",
      matrixId: "aventureiro",
      classId: "guerreiro",
      subclassId: "campeao",
      attributes: { FOR: 3, DES: 4, MAG: 0, VIT: 2, INT: 1, CAR: 0 },
    });

    const invEmpty = computeInventoryStats(sheet);
    expect(invEmpty.maxSlots).toBe(10);
    expect(invEmpty.isOverloaded).toBe(false);
    expect(computeMovement(sheet.attributes, sheet.raceId, invEmpty.isOverloaded).effective).toBe(
      15,
    );

    sheet.inventory.push({
      id: "i1",
      name: "Armadura de Placas",
      category: "Armadura",
      quantity: 2,
      slotsEach: 6,
    });
    const invOver = computeInventoryStats(sheet);
    expect(invOver.usedSlots).toBe(12);
    expect(invOver.isOverloaded).toBe(true);
    expect(computeMovement(sheet.attributes, sheet.raceId, invOver.isOverloaded).effective).toBe(7);

    const skillsOver = computeSkills(sheet, true);
    expect(skillsOver.find((s) => s.id === "acrobacia")!.isPenalizedByOverload).toBe(true);
    expect(skillsOver.find((s) => s.id === "violencia")!.isPenalizedByOverload).toBe(false);

    sheet.inventoryExpanded = true;
    expect(computeInventoryStats(sheet).isOverloaded).toBe(false);
  });

  it("computes auto HP/MN progression across all level tiers (1, 5, 10, 75, 100) and syncs stored vitals", () => {
    const attrs = { FOR: 4, DES: 2, MAG: 3, VIT: 4, INT: 2, CAR: 1 };
    expect(computeAutoMaxHpMn("pugnadores", 1, attrs)).toMatchObject({ hpMax: 15, mnMax: 13 });
    expect(computeAutoMaxHpMn("pugnadores", 5, attrs)).toMatchObject({ hpMax: 24, mnMax: 19 });
    expect(computeAutoMaxHpMn("pugnadores", 10, attrs)).toMatchObject({ hpMax: 33, mnMax: 25 });

    // 14 milestones <= 70: 15 + 14*(5+4) = 141 HP; + lvl 75 (7+4 = 11) = 152 HP
    const lvl75 = computeAutoMaxHpMn("pugnadores", 75, attrs);
    expect(lvl75.hpMax).toBe(152);
    expect(lvl75.mnMax).toBe(13 + 14 * (3 + 3) + (5 + 3));

    // Lvl 100: 14 low + 5 mid (75..95) + 1 max (100: 10+4=14)
    const lvl100 = computeAutoMaxHpMn("pugnadores", 100, attrs);
    expect(lvl100.hpMax).toBe(15 + 14 * 9 + 5 * 11 + 14);
    expect(lvl100.mnMax).toBe(13 + 14 * 6 + 5 * 8 + 11);

    const sheet = createNewCharacterSheet({
      id: "char-lvl",
      ownerId: "u1",
      name: "Veterano",
      raceId: "humano",
      matrixId: "soldado",
      classId: "guerreiro",
      subclassId: "campeao",
      attributes: attrs,
    });
    const delta = computeLevelVitalsDelta(sheet.archetypeId, 1, 10, sheet.attributes);
    expect(delta).toEqual({ hpDelta: 18, mnDelta: 12 });
    const leveled = syncComputedVitals({
      ...sheet,
      level: 10,
      hpMax: sheet.hpMax + delta.hpDelta,
      mnMax: sheet.mnMax + delta.mnDelta,
    });
    expect(leveled.hpMax).toBe(33);
    expect(leveled.mnMax).toBe(25);

    // Changing VIT or MAG without leveling up must NOT retroactively alter hpMax or mnMax
    const attrChanged = syncComputedVitals({
      ...leveled,
      attributes: { ...leveled.attributes, VIT: 10, MAG: 10 },
    });
    expect(attrChanged.hpMax).toBe(33);
    expect(attrChanged.mnMax).toBe(25);
  });

  it("keeps Anão 1x/session bonus from unblocking training and supports Clarion/override skills", () => {
    const anao = createNewCharacterSheet({
      id: "char-anao",
      ownerId: "u1",
      name: "Doran",
      raceId: "anao",
      matrixId: "soldado",
      classId: "guerreiro",
      subclassId: "campeao",
      attributes: { FOR: 2, DES: 0, MAG: 0, VIT: 2, INT: 0, CAR: 0 },
    });
    const engAcao = computeSkills(anao).find((r) => r.id === "engenharia_acao")!;
    expect(engAcao.blockedByTraining).toBe(true);

    const clarion = createNewCharacterSheet({
      id: "char-2",
      ownerId: "u1",
      name: "Lyra",
      raceId: "clarion",
      matrixId: "herbalista",
      classId: "mago",
      subclassId: "destrutivo",
      attributes: { FOR: 0, DES: 1, MAG: 4, VIT: 1, INT: 4, CAR: 0 },
    });
    const rows = computeSkills(clarion);
    expect(rows.find((r) => r.id === "violencia")!.blockedByTraining).toBe(true);
    expect(rows.find((r) => r.id === "socorro")!.autoExtras.length).toBe(2);

    clarion.skillOverrides.violencia = "1d8 + 1d4";
    const updatedViolencia = computeSkills(clarion).find((r) => r.id === "violencia")!;
    expect(updatedViolencia.displayDice).toBe("1d8 + 1d4");
    expect(updatedViolencia.blockedByTraining).toBe(false);
    expect(buildCoreAbilities("elfo", "mago", "destrutivo").length).toBeGreaterThanOrEqual(4);
  });

  it("validates nicknames, normalizes accents for search, and detects Supabase service_role JWT", () => {
    expect(validateNickname("kaelen_01")).toBe("kaelen_01");
    expect(() => validateNickname("..bad..")).toThrow();
    expect(() => validateNickname("ab")).toThrow();
    expect(normalizeSearchText("Atlántica Poção Água")).toBe("atlantica pocao agua");

    const fakeServiceJwt = `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify({ role: "service_role" }))}.sig`;
    const fakeAnonJwt = `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify({ role: "anon" }))}.sig`;
    expect(isSupabaseServiceRoleKey(fakeServiceJwt)).toBe(true);
    expect(isSupabaseServiceRoleKey(fakeAnonJwt)).toBe(false);
  });

  it("computes default crit threshold by level (20 -> 19 -> 18 -> 17) and validates official archetype abilities", () => {
    expect(getDefaultCritThreshold(1)).toBe(20);
    expect(getDefaultCritThreshold(29)).toBe(20);
    expect(getDefaultCritThreshold(30)).toBe(19);
    expect(getDefaultCritThreshold(69)).toBe(19);
    expect(getDefaultCritThreshold(70)).toBe(18);
    expect(getDefaultCritThreshold(94)).toBe(18);
    expect(getDefaultCritThreshold(95)).toBe(17);
    expect(getDefaultCritThreshold(100)).toBe(17);

    expect(ARCHETYPE_ABILITIES_CATALOG.filter((a) => a.archetype === "pugnadores")).toHaveLength(9);
    expect(ARCHETYPE_ABILITIES_CATALOG.filter((a) => a.archetype === "feiticeiros")).toHaveLength(
      9,
    );
    expect(ARCHETYPE_ABILITIES_CATALOG.filter((a) => a.archetype === "eximios")).toHaveLength(9);

    const activeAbilities = ARCHETYPE_ABILITIES_CATALOG.filter((a) => a.kind === "Ativa");
    expect(activeAbilities).toHaveLength(12);
    for (const ab of activeAbilities) {
      expect(ab.costMn).toMatch(/^\d+\s+MN$/);
    }

    expect(
      ARCHETYPE_ABILITIES_CATALOG.find((a) => a.name === "Postura Defensiva")?.prerequisite,
    ).toBe("3 em DES ou 3 em VIT");
    expect(
      ARCHETYPE_ABILITIES_CATALOG.find((a) => a.name === "Escudo Septárquico")?.prerequisite,
    ).toBe("3 em MAG");
    expect(ARCHETYPE_ABILITIES_CATALOG.find((a) => a.name === "Mapa Mental")?.prerequisite).toBe(
      "3 em INT",
    );
  });

  it("builds official rulebook passive abilities for races, classes, and subclasses", () => {
    const core = buildCoreAbilities("elfo", "guerreiro", "campeao");
    expect(core.length).toBeGreaterThanOrEqual(3);
    for (const ab of core) {
      expect(ab.kind).toBe("Passiva");
      expect(ab.description).not.toMatch(/^Subclasse .* de /i);
      if (!ab.name.startsWith("Atributo Racial")) {
        expect(ab.description.length).toBeGreaterThan(20);
      }
    }
    expect(core.some((ab) => ab.source === "Raça" && ab.name === "Passiva Racial (Elfo)")).toBe(
      true,
    );
    expect(core.some((ab) => ab.source === "Classe" && ab.name === "Indomável")).toBe(true);
    expect(core.some((ab) => ab.source === "Subclasse" && ab.name === "Golpe Avassalador")).toBe(
      true,
    );
  });

  it("enforces item catalog removals, alterations, and official Section 3.4 artifacts", () => {
    const names = new Set(ITEM_CATALOG.map((i) => i.name));
    const removed = [
      "Poção de Cura Maior",
      "Elixir de Mana Maior",
      "Bússola de Evermere",
      "Sinalizador Arcano",
      "Relógio de Ferrostoke",
      "Engrenagem de Aço Celeste",
      "Núcleo de Vapor Compacto",
      "Semente de Eldenwood",
      "Coroa de Folhas Douradas",
      "Cajado de Raiz Ancestral",
      "Bobina de Zephiron",
      "Anel do Relâmpago",
      "Prisma de Tempest",
      "Pena de Silfiano",
      "Manto de Brocira",
      "Flauta das Correntes",
      "Selo do Indizível",
      "Fragmento de Ruptura",
    ];
    for (const name of removed) {
      expect(names.has(name)).toBe(false);
    }

    expect(ITEM_CATALOG.find((i) => i.name === "Poção de Cura")?.notes).toContain("1d12+2");
    expect(ITEM_CATALOG.find((i) => i.name === "Elixir de Mana")?.notes).toContain("1d12+2");
    expect(ITEM_CATALOG.find((i) => i.name === "Kit de Alquimia")?.notes).toContain(
      "+1d6 em Alquimia",
    );
    expect(
      ITEM_CATALOG.find((i) => i.name === "Kit de Ferramentas de Engenharia")?.notes,
    ).toContain("+1d6 em Engenharia de ação");
    expect(ITEM_CATALOG.find((i) => i.name === "Gazua")?.notes).toContain("+1d6 em Ladinagem");
    const torch = ITEM_CATALOG.find((i) => i.name === "Tocha");
    expect(torch?.slotsEach).toBe(3);
    expect(torch?.notes).toContain("3 cenas consecutivas");

    const officialArtifacts = [
      "Manto da Maré",
      "Cajado da Correnteza",
      "Anel do Oceano Profundo",
      "Essência da Chama Eterna",
      "Amuleto da Fornalha",
      "Lâmina Vulcânica",
      "Escudo de Gelo Puro",
      "Arco da Geada",
      "Botas da Nevasca",
      "Martelo da Forja Eterna",
      "Escudo de Aço Vivo",
      "Corrente de Prata Fluída",
      "Cinturão Enraizado",
      "Martelo de Rocha Viva",
      "Botas do Tremor",
      "Bidente do Trovão",
      "Amuleto da Tempestade",
      "Manoplas da Condutância",
      "Capa dos Ventos Uivantes",
      "Amostra do Vendaval",
      "Braceletes da Brisa",
      "Manto do Silêncio",
      "Orbe da Negação",
      "Anel do Vazio",
    ];
    for (const art of officialArtifacts) {
      expect(names.has(art)).toBe(true);
    }
  });

  it("forces MN current and max to 1 when level >= 50 and element is Eco Inerte (ruptura)", () => {
    const base = createNewCharacterSheet({
      id: "char-eco",
      ownerId: "u1",
      name: "Vex",
      raceId: "humano",
      matrixId: "academico",
      classId: "mago",
      subclassId: "destrutivo",
      attributes: { FOR: 0, DES: 1, MAG: 4, VIT: 1, INT: 4, CAR: 0 },
    });

    // Below level 50, applyEcoInerteMana must not override MN
    const lowLvl = applyEcoInerteMana({ ...base, level: 49, element: "ruptura" });
    expect(lowLvl.mnCurrent).toBe(base.mnCurrent);
    expect(lowLvl.mnMaxOverride).toBeNull();

    // At level 50 with a Septarquia element, MN remains normal
    const fireLvl50 = applyEcoInerteMana({ ...base, level: 50, element: "fogo" });
    expect(fireLvl50.mnCurrent).toBe(base.mnCurrent);
    expect(fireLvl50.mnMaxOverride).toBeNull();

    // At level 50 with Eco Inerte (ruptura), both mnCurrent and mnMax/mnMaxOverride become 1
    const ecoLvl50 = applyEcoInerteMana({ ...base, level: 50, element: "ruptura" });
    expect(ecoLvl50.mnCurrent).toBe(1);
    expect(ecoLvl50.mnMax).toBe(1);
    expect(ecoLvl50.mnMaxOverride).toBe(1);
  });

  it("pre-fills innate element from level 1 for Thalmo, Sombriano, Fadíneo, Silfiano, and Dragoriano (including metallic wings)", () => {
    const baseParams = {
      id: "char-innate",
      ownerId: "u1",
      name: "Inato",
      matrixId: "soldado",
      classId: "guerreiro",
      subclassId: "campeao",
      attributes: { FOR: 2, DES: 1, MAG: 1, VIT: 1, INT: 1, CAR: 1 },
    };

    const thalmo = createNewCharacterSheet({ ...baseParams, raceId: "thalmo" });
    expect(thalmo.element).toBe("agua");
    expect(resolveSheetElementDisplay(thalmo)?.label).toBe("Água");

    const sombriano = createNewCharacterSheet({ ...baseParams, raceId: "sombriano" });
    expect(sombriano.element).toBe("fogo");
    expect(resolveSheetElementDisplay(sombriano)?.label).toBe("Fogo");

    const fadineo = createNewCharacterSheet({ ...baseParams, raceId: "fadineo" });
    expect(fadineo.element).toBe("natureza");
    expect(resolveSheetElementDisplay(fadineo)?.label).toBe("Natureza");

    const silfiano = createNewCharacterSheet({ ...baseParams, raceId: "silfiano" });
    expect(silfiano.element).toBe("vento");
    expect(resolveSheetElementDisplay(silfiano)?.label).toBe("Vento");

    const ferroniano = createNewCharacterSheet({ ...baseParams, raceId: "ferroniano" });
    expect(ferroniano.element).toBe("metal");
    expect(resolveSheetElementDisplay(ferroniano)?.label).toBe("Metal");

    const dragRed = createNewCharacterSheet({
      ...baseParams,
      raceId: "dragoriano",
      wingColor: "Vermelho (Fogo)",
    });
    expect(dragRed.element).toBe("fogo");
    expect(resolveSheetElementDisplay(dragRed)?.label).toBe("Fogo");

    const dragGold = createNewCharacterSheet({
      ...baseParams,
      raceId: "dragoriano",
      wingColor: "Dourado (Magma)",
    });
    expect(dragGold.element).toBeNull();
    const goldDisplay = resolveSheetElementDisplay(dragGold);
    expect(goldDisplay?.label).toBe("Magma");
    expect(goldDisplay?.isMetallicOrNeutral).toBe(true);
    expect(getInnateRacialElement("humano")).toBeNull();
  });

  it("validates official Bestiary presets (EP, HP, MN, attributes, and attacks)", () => {
    expect(BESTIARY_PRESETS.length).toBeGreaterThanOrEqual(50);
    for (const c of BESTIARY_PRESETS) {
      expect(c.name.length).toBeGreaterThan(0);
      expect(c.ep).toBeGreaterThan(0);
      expect(c.hpMax).toBeGreaterThan(0);
      expect(c.mnMax).toBeGreaterThanOrEqual(0);
      expect(c.attacks.length).toBeGreaterThanOrEqual(1);
    }
    const nereth = BESTIARY_PRESETS.find((c) => c.name === "Nereth");
    expect(nereth?.ep).toBe(60);
    expect(nereth?.hpMax).toBe(130);
    expect(nereth?.mnMax).toBe(100);
  });

  it("keeps SKILLS and computeSkills sorted alphabetically in pt-BR", () => {
    const names = SKILLS.map((s) => s.name);
    const sorted = [...names].sort((a, b) => a.localeCompare(b, "pt-BR"));
    expect(names).toEqual(sorted);
    expect(names[0]).toBe("Acrobacia");
    expect(names[names.length - 1]).toBe("Violência");

    const sheet = createNewCharacterSheet({
      id: "alpha-test",
      ownerId: "u1",
      name: "Alpha",
      raceId: "humano",
      matrixId: "aventureiro",
      classId: "guerreiro",
      subclassId: "campeao",
      attributes: { FOR: 2, DES: 2, MAG: 1, VIT: 2, INT: 1, CAR: 1 },
    });
    const computedNames = computeSkills(sheet).map((r) => r.name);
    expect(computedNames).toEqual(sorted);
  });

  it("enforces the 6 official weapon loadout limits and blocks overflow", () => {
    const mk = (category: WeaponEntry["category"], i: number): WeaponEntry => ({
      id: `w-${category}-${i}`,
      name: `Arma ${category} ${i}`,
      category,
      attackTest: "Violência",
      damage: "1d6",
      crit: "2x",
      slots: category === "Pesada" ? 3 : category === "Média" ? 2 : 1,
    });

    // 2L + 1M + 1P -> full
    const combo1 = [mk("Leve", 1), mk("Leve", 2), mk("Média", 1), mk("Pesada", 1)];
    expect(canAddWeaponCategory(combo1, "Leve").allowed).toBe(false);
    expect(canAddWeaponCategory(combo1, "Média").allowed).toBe(false);
    expect(canAddWeaponCategory(combo1, "Pesada").allowed).toBe(false);

    // 3L + 1M -> full
    const combo2 = [mk("Leve", 1), mk("Leve", 2), mk("Leve", 3), mk("Média", 1)];
    expect(canAddWeaponCategory(combo2, "Leve").allowed).toBe(false);
    expect(canAddWeaponCategory(combo2, "Média").allowed).toBe(false);
    expect(canAddWeaponCategory(combo2, "Pesada").allowed).toBe(false);

    // 1L + 2M -> full
    const combo3 = [mk("Leve", 1), mk("Média", 1), mk("Média", 2)];
    expect(canAddWeaponCategory(combo3, "Leve").allowed).toBe(false);
    expect(canAddWeaponCategory(combo3, "Média").allowed).toBe(false);
    expect(canAddWeaponCategory(combo3, "Pesada").allowed).toBe(false);

    // 4L -> full
    const combo4 = [mk("Leve", 1), mk("Leve", 2), mk("Leve", 3), mk("Leve", 4)];
    expect(canAddWeaponCategory(combo4, "Leve").allowed).toBe(false);
    expect(canAddWeaponCategory(combo4, "Média").allowed).toBe(false);

    // 3M -> full
    const combo5 = [mk("Média", 1), mk("Média", 2), mk("Média", 3)];
    expect(canAddWeaponCategory(combo5, "Leve").allowed).toBe(false);
    expect(canAddWeaponCategory(combo5, "Média").allowed).toBe(false);

    // 2P -> full
    const combo6 = [mk("Pesada", 1), mk("Pesada", 2)];
    expect(canAddWeaponCategory(combo6, "Leve").allowed).toBe(false);
    expect(canAddWeaponCategory(combo6, "Média").allowed).toBe(false);
    expect(canAddWeaponCategory(combo6, "Pesada").allowed).toBe(false);

    // 1P -> still allows Leve, Média, or 2nd Pesada
    const oneHeavy = [mk("Pesada", 1)];
    expect(canAddWeaponCategory(oneHeavy, "Leve").allowed).toBe(true);
    expect(canAddWeaponCategory(oneHeavy, "Média").allowed).toBe(true);
    expect(canAddWeaponCategory(oneHeavy, "Pesada").allowed).toBe(true);
  });

  it("blocks catalog abilities when prerequisites are not met", () => {
    const lowSheet = createNewCharacterSheet({
      id: "low",
      ownerId: "u1",
      name: "Low",
      raceId: "humano",
      matrixId: "aventureiro",
      classId: "guerreiro",
      subclassId: "campeao",
      attributes: { FOR: 1, DES: 1, MAG: 1, VIT: 1, INT: 1, CAR: 1 },
    });

    expect(evaluateAbilityPrerequisite(lowSheet, "3 em CAR").met).toBe(false);
    expect(evaluateAbilityPrerequisite(lowSheet, "3 em DES ou 3 em VIT").met).toBe(false);
    expect(
      evaluateAbilityPrerequisite(lowSheet, "3 em DES ou FOR, ou 1d8 em Mira ou Violência").met,
    ).toBe(false);
    expect(evaluateAbilityPrerequisite(lowSheet, "4 em VIT ou 1d6 em Fortitude").met).toBe(false);

    const highCarSheet = { ...lowSheet, attributes: { ...lowSheet.attributes, CAR: 3 } };
    expect(evaluateAbilityPrerequisite(highCarSheet, "3 em CAR").met).toBe(true);

    const trainedSkillSheet = {
      ...lowSheet,
      skillOverrides: { violencia: "1d8" },
    };
    expect(
      evaluateAbilityPrerequisite(trainedSkillSheet, "3 em DES ou FOR, ou 1d8 em Mira ou Violência")
        .met,
    ).toBe(true);
  });

  it("defines official Feiticeiros class tests and Druida wild shapes", () => {
    expect(Object.keys(FEITICEIRO_CLASS_TESTS).sort()).toEqual([
      "druida",
      "encantador",
      "ilusionista",
      "necromante",
    ]);
    expect(DRUID_WILD_SHAPES).toHaveLength(5);
    expect(DRUID_WILD_SHAPES.find((f) => f.id === "urso")).toMatchObject({
      hp: 130,
      mnCost: 15,
      attackTest: "1d20 + 1d12",
      damage: "2d10",
    });
  });

  it("filters archetype abilities strictly so characters only see their own archetype", () => {
    const pug = filterAbilitiesByArchetype(ARCHETYPE_ABILITIES_CATALOG, "pugnadores");
    expect(pug).toHaveLength(9);
    expect(pug.every((a) => a.archetype === "pugnadores")).toBe(true);

    const fei = filterAbilitiesByArchetype(ARCHETYPE_ABILITIES_CATALOG, "feiticeiros");
    expect(fei).toHaveLength(9);
    expect(fei.every((a) => a.archetype === "feiticeiros")).toBe(true);
    expect(fei.some((a) => a.name === "Postura Defensiva")).toBe(false);

    const exi = filterAbilitiesByArchetype(ARCHETYPE_ABILITIES_CATALOG, "eximios");
    expect(exi).toHaveLength(9);
    expect(exi.every((a) => a.archetype === "eximios")).toBe(true);
  });

  it("includes all official 4.11 common items, 0.5-slot items, armors, shields, and arrows", () => {
    const byName = new Map(ITEM_CATALOG.map((i) => [i.name, i]));

    const halfSlotItems = [
      "Poção de Cura",
      "Elixir de Mana",
      "Amuleto de Cura",
      "Colar Elemental",
      "Brinco da Intuição",
      "Pílula da Fúria",
      "Elixir do Refúgio",
      "Talismã do Ritmo",
      "Granada de Fumaça Negra",
      "Lente do Observador",
      "Anel do Protetor",
    ];
    for (const name of halfSlotItems) {
      expect(byName.get(name)?.slotsEach).toBe(0.5);
    }

    expect(byName.get("Lanterna Eterna")?.slotsEach).toBe(1);
    expect(byName.get("Kit-médico")?.slotsEach).toBe(2);
    expect(byName.get("Capa do Silêncio")?.slotsEach).toBe(2);
    expect(byName.get("Pedra Comunicadora")?.slotsEach).toBe(1);
    expect(byName.get("Óculos de Visão Mágica")?.slotsEach).toBe(1);
    expect(byName.get("Livro dos Ecos")?.slotsEach).toBe(2);
    expect(byName.get("Pó dos Sonhos")?.slotsEach).toBe(1);
    expect(byName.get("Cristal Efêmero")?.slotsEach).toBe(1);
    expect(byName.get("Pergaminho da Purificação")?.slotsEach).toBe(1);
    expect(byName.get("Bracelete da Firmeza")?.slotsEach).toBe(1);
    expect(byName.get("Bálsamo do Peregrino")?.slotsEach).toBe(1);

    const armors = ITEM_CATALOG.filter((i) => i.category === "Armadura").map((i) => i.name);
    expect(armors).toEqual([
      "Cota de Malha",
      "Armadura de Placas",
      "Armadura de Ossos",
      "Armadura de Escamas de Dragão",
    ]);

    const shields = ITEM_CATALOG.filter((i) => i.category === "Escudo").map((i) => i.name);
    expect(shields).toEqual(["Escudo de Madeira", "Escudo Torre", "Escudo Espinhoso"]);

    const arrows = ITEM_CATALOG.filter((i) => i.category === "Munição");
    expect(arrows.map((a) => a.name)).toEqual([
      "Flechas Comuns (10)",
      "Flecha Élfica (10)",
      "Flecha Sibilante (10)",
    ]);
    for (const arrow of arrows) {
      expect(arrow.slotsEach).toBe(1);
      expect(arrow.ammoPerPack).toBe(10);
    }

    const halfSlotInv = computeInventoryStats({
      archetypeId: "eximios",
      inventoryExpanded: false,
      weapons: [],
      inventory: [
        { id: "1", name: "Poção de Cura", category: "Item", quantity: 3, slotsEach: 0.5 },
        { id: "2", name: "Flecha Élfica (10)", category: "Munição", quantity: 1, slotsEach: 1 },
      ],
    });
    expect(halfSlotInv.itemSlots).toBe(2.5);
  });

  it("groups accepted session invites into 1 card per session with full character name list", () => {
    const gmUser = { id: "gm-1", nickname: "rennaz" };
    const invites = [
      {
        id: "1",
        sessionId: "sess-1",
        sessionTitle: "Ragnarok - 2ª Temporada",
        sessionDescription: "",
        gmId: "gm-1",
        gmNickname: "rennaz",
        inviteeNickname: "playerA",
        inviteeId: "p-a",
        characterId: "c-1",
        characterName: "Monge Sertum",
        status: "accepted" as const,
        createdAt: "2026-12-14T10:00:00Z",
      },
      {
        id: "2",
        sessionId: "sess-1",
        sessionTitle: "Ragnarok - 2ª Temporada",
        sessionDescription: "",
        gmId: "gm-1",
        gmNickname: "rennaz",
        inviteeNickname: "playerB",
        inviteeId: "p-b",
        characterId: "c-2",
        characterName: "Khadija Kharfann",
        status: "accepted" as const,
        createdAt: "2026-12-14T10:01:00Z",
      },
      {
        id: "3",
        sessionId: "sess-1",
        sessionTitle: "Ragnarok - 2ª Temporada",
        sessionDescription: "",
        gmId: "gm-1",
        gmNickname: "rennaz",
        inviteeNickname: "rennaz",
        inviteeId: "gm-1",
        characterId: "c-3",
        characterName: "Aliado do Mestre",
        status: "accepted" as const,
        createdAt: "2026-12-14T10:02:00Z",
      },
      {
        id: "4",
        sessionId: "sess-1",
        sessionTitle: "Ragnarok - 2ª Temporada",
        sessionDescription: "",
        gmId: "gm-1",
        gmNickname: "rennaz",
        inviteeNickname: "playerC",
        inviteeId: "p-c",
        characterId: null,
        characterName: null,
        status: "pending" as const,
        createdAt: "2026-12-14T10:03:00Z",
      },
    ];

    expect(isInviteForUser(invites[0], gmUser)).toBe(false);
    expect(isInviteForUser(invites[2], gmUser)).toBe(true);

    const grouped = groupAcceptedInvitesBySession(invites, gmUser);
    expect(grouped).toHaveLength(1);
    expect(grouped[0].isGm).toBe(true);
    expect(grouped[0].allCharacterNames).toEqual([
      "Monge Sertum",
      "Khadija Kharfann",
      "Aliado do Mestre",
    ]);
    expect(grouped[0].myLinks).toHaveLength(1);
    expect(grouped[0].myLinks[0].characterName).toBe("Aliado do Mestre");
  });

  it("removes septarquia and proibido terms from spell text case-insensitively", () => {
    expect(
      sanitizeSpellDisplayText("Feitiço Proibido da Septarquia: lança chama de SEPTARQUIA."),
    ).toBe("Feitiço: lança chama.");
    expect(sanitizeSpellDisplayText("Raio da septarquia proibido")).toBe("Raio");
  });
});
