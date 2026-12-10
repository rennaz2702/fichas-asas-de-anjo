import { describe, expect, it } from "vitest";
import {
  buildSheetFromImportDraft,
  extractDraftFromText,
  type ImportedCharacterDraft,
  matchCatalogIdsFromDraft,
} from "./sheetImporter";

describe("Sheet Importer (3-page mapping & types)", () => {
  it("matches catalog IDs from partial hints", () => {
    const draft: ImportedCharacterDraft = {
      name: "Kaelen",
      level: 5,
      raceHint: "Elfo",
      matrixHint: "Aventureiro",
      classHint: "Mago",
      subclassHint: "Destrutivo",
      attributes: { FOR: 1, DES: 2, MAG: 4, VIT: 2, INT: 5, CAR: 1 },
      notes: "",
      rawPreview: "",
    };

    const matched = matchCatalogIdsFromDraft(draft);
    expect(matched.raceId).toBe("elfo");
    expect(matched.matrixId).toBe("aventureiro");
    expect(matched.classId).toBe("mago");
    expect(matched.subclassId).toBe("destrutivo");
    expect(matched.archetypeId).toBe("feiticeiros");
  });

  it("maps skills, currencies, weapons, spells, inventory and bio into CharacterSheet", () => {
    const draft: ImportedCharacterDraft = {
      name: "Lyra Importada",
      playerName: "Renato",
      level: 8,
      age: "24",
      height: "1.70m",
      raceHint: "Humano",
      matrixHint: "Aventureiro",
      classHint: "Mago",
      subclassHint: "Destrutivo",
      element: "Fogo",
      protectionRank: "Leve",
      condition: "Envenenado",
      attributes: { FOR: 2, DES: 3, MAG: 5, VIT: 3, INT: 6, CAR: 2 },
      hpCurrent: 22,
      hpMax: 28,
      mnCurrent: 30,
      mnMax: 36,
      skills: { arcanismo: 3, engenharia: 2 },
      currencies: { fb: 12, tp: 4, do: 1, lc: 0 },
      weapons: [{ name: "Punhal", attackTest: "Violência", damage: "2d4", crit: "2x" }],
      spells: [{ name: "Feitiço Customizado", gd: 20 }],
      abilities: [{ name: "Marca Solar", description: "Brilha no escuro", costMn: "1 MN" }],
      inventory: [{ name: "Corda", description: "10 metros", slots: 1 }],
      personality: "Curiosa",
      appearance: "Cabelos prateados",
      clan: "Casa Aurivell",
      guild: "Ordem da Chama",
      adventurerRank: "Grau B",
      birthDate: "12 de Solis",
      backstory: "Estudiosa de Evermere",
      goal: "Encontrar o tomo perdido",
      fear: "Escuridão absoluta",
      mania: "Anotar tudo",
      notes: "Observação extra",
      rawPreview: "preview",
    };

    const matched = matchCatalogIdsFromDraft(draft);
    const sheet = buildSheetFromImportDraft({
      id: "sheet-1",
      ownerId: "user-1",
      ownerNickname: "renato",
      draft,
      ...matched,
    });

    expect(sheet.name).toBe("Lyra Importada");
    expect(sheet.level).toBe(8);
    expect(sheet.hpCurrent).toBe(22);
    expect(sheet.hpMax).toBe(28);
    expect(sheet.mnCurrent).toBe(30);
    expect(sheet.mnMax).toBe(36);
    expect(sheet.skillOverrides.arcanismo).toBe("+3");
    expect(sheet.skillOverrides.engenharia_acao).toBe("+2");
    expect(sheet.currencies).toEqual({ fb: 12, tp: 4, do: 1, lc: 0 });
    expect(sheet.weapons[0]?.name).toBe("Punhal");
    expect(sheet.weapons[0]?.category).toBe("Leve");
    expect(sheet.spells[0]?.element).toBe("fogo");
    expect(sheet.spells[0]?.gd).toBe(20);
    expect(sheet.abilities.some((a) => a.name === "Marca Solar")).toBe(true);
    expect(sheet.abilities.length).toBeGreaterThan(1); // keeps base class/race abilities
    expect(sheet.inventory[0]?.category).toBe("Personalizado");
    expect(sheet.bio.houseOrClan).toBe("Casa Aurivell");
    expect(sheet.bio.guild).toBe("Ordem da Chama");
    expect(sheet.bio.adventurerRank).toBe("Grau B");
    expect(sheet.bio.past).toBe("Estudiosa de Evermere");
    expect(sheet.bio.quirk).toBe("Anotar tudo");
    expect(sheet.bio.notes).toContain("Jogador: Renato");
  });

  it("extracts weapons and inventory from single-space PDF/DOCX text ignoring Limite header", () => {
    const sample = `
Nome Personagem: Kaelen   Nível: 4
Força 3  Destreza 4  Magia 2
Arcanismo: 1d6 + 2
Tabela de Armas
Nomes Testes Danos Multiplicador Crítico
Espada Longa Violência 2d6 corte 2x
Tabela de Inventário   Limite: 4 / 10
Nomes Itens Descrição dos Itens Slots
Limite: 4 / 10
Mochila de Couro 2
Poção de Cura | Recupera HP | 1
`;
    const draft = extractDraftFromText(sample);
    expect(draft.attributes.FOR).toBe(3);
    expect(draft.attributes.DES).toBe(4);
    expect(draft.skills?.arcanismo).toBe(2);
    expect(draft.weapons).toHaveLength(1);
    expect(draft.weapons?.[0]).toEqual({
      name: "Espada Longa",
      attackTest: "Violência",
      damage: "2d6 corte",
      crit: "2x",
    });
    expect(draft.inventory).toHaveLength(2);
    expect(draft.inventory?.[0]).toEqual({
      name: "Mochila de Couro",
      description: "",
      slots: 2,
    });
    expect(draft.inventory?.[1]).toEqual({
      name: "Poção de Cura",
      description: "Recupera HP",
      slots: 1,
    });
  });
});
