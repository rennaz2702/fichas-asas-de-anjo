import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import {
  buildSheetFromPreview,
  parseSheetFile,
  parseSheetText,
  serializeSheetToJson,
} from "./index";

const OFFICIAL_MODEL_TEXT = `
Asas de Anjo – Ficha de Jogo
____________________________________________________
Nome: Kaelen Valen   Raça: Humano   Idade: 27   Altura: 1,82m   Origem: Arvandor
Desloc: 15m   RP: 14   Nível: 25   Classe: Paladino   Subclasse: Cruzado Luminar   Elemento: (à escolha do jogador)
HP: 87 / 87 (ou 367)   MN: 40 / 40 (ou 277)   Condição Atual: Normal
FOR: 4   MAG: 3   INT: 2   DES: 3   VIT: 3   CAR: 4

Perícias
Atletismo: 1d12 + 1d10   Fortitude: 1d8 + 1d10   Trabalho Equipe: 1d10 + 1d12
Violência: 1d12 + 1d10   Liderança: 1d10 + 1d12   Empatia: —

Florim: 12   Tálion: 5   Dourin: 2   Lustrium:0
Inventário: Tocha, Corda, Poção de Cura   Limite: 12 / 20
Trecho solto de anotação antiga do jogador

Nome da Habilidade | Descrição | Mana
Juramento da Alvorada (Paladino) | Canaliza luz sagrada na lâmina. | 10 MN
Vigor Inabalável (Racial) | Resistência natural em combate. | Passiva

Nome Arma | Teste | Dano | Multiplica | Margem
Espada (Média) | 1d20 + FOR | 1d10+4 | 2x | 20
Escudo Redondo | Defesa / Bloqueio | +5 RP | — | —

Nome Feitiço | GD | Teste | Dano / Cura / Efeito | Mana
Lança de Maré | 15 | 1d20 + MAG | 2d8 água | 5 MN
Brilho de Éter Custom | 20 | 1d20 + MAG | 2d10 luz | 8 MN

História e Características
Personalidade: Leal e obstinado.
Aparência: Armadura prateada com capa gasta.
Casa, Clã ou Família Nobre: Casa Valen
Guilda, Ordem ou Organização: Ordem da Aurora
Data de Nascimento (Calendário de Evermere): Solis, 14
História: Sobrevivente das muralhas de Arvandor.
`;

async function buildSyntheticDocxFile(): Promise<File> {
  const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:r><w:t>Asas de Anjo – Ficha de Jogo</w:t></w:r></w:p>
    <w:p><w:r><w:t>____________________________________</w:t></w:r></w:p>
    <w:p><w:r><w:t>Nome: Lyra Noctis   Raça: Ferroniano   Idade: 22   Altura: 1,70m   Origem: Ferrostoke</w:t></w:r></w:p>
    <w:p><w:r><w:t>Desloc: 15m   RP: 12   Nível: 15   Classe: Paladino   Subclasse: Cruzado Luminar   Elemento: Metal</w:t></w:r></w:p>
    <w:p><w:r><w:t>HP: 87 / 87 (ou 367)   MN: 40 / 40 (ou 277)   Condição Atual: Normal</w:t></w:r></w:p>
    <w:p><w:r><w:t>FOR: 3   MAG: 2   INT: 2   DES: 2   VIT: 4   CAR: 3</w:t></w:r></w:p>
    <w:p><w:r><w:t>Trabalho Equipe: 1d8 + 1d10   Atletismo: 1d10 + 1d12</w:t></w:r></w:p>
    <w:p><w:r><w:t>Florim: 4   Tálion: 1   Dourin: 0   Lustrium:0</w:t></w:r></w:p>
    <w:p><w:r><w:t>Inventário: Kit de Alquimia, Tocha   Limite: 14 / 20</w:t></w:r></w:p>
    <w:tbl>
      <w:tr>
        <w:tc><w:p><w:r><w:t>Nome da Habilidade</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>Descrição</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>Mana</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:t>Luz do Juramento (Cruzado Luminar)</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>Ilumina aliados próximos.</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>10 MN</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:t></w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>(à escolha do jogador)</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t></w:t></w:r></w:p></w:tc>
      </w:tr>
    </w:tbl>
    <w:tbl>
      <w:tr>
        <w:tc><w:p><w:r><w:t>Nome Arma</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>Teste</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>Dano</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>Multiplica</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>Margem</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:t>Espada (Média)</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>1d20 + FOR</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>1d10</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>2x</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>20</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:t>Escudo Redondo</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>Defesa</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>+5 RP</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>—</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>—</w:t></w:r></w:p></w:tc>
      </w:tr>
    </w:tbl>
    <w:tbl>
      <w:tr>
        <w:tc><w:p><w:r><w:t>Nome Feitiço</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>GD</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>Teste</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>Dano / Cura / Efeito</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>Mana</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:t>Faísca Incandescente</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>15</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>1d20 + MAG</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>2d6 fogo</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>5 MN</w:t></w:r></w:p></w:tc>
      </w:tr>
    </w:tbl>
    <w:p><w:r><w:t>Personalidade: Calma e analítica.</w:t></w:r></w:p>
    <w:p><w:r><w:t>Aparência: Olhos metálicos.</w:t></w:r></w:p>
    <w:p><w:r><w:t>História: Forjada nas guildas de Ferrostoke.</w:t></w:r></w:p>
  </w:body>
</w:document>`;

  const zip = new JSZip();
  zip.file("word/document.xml", xml);
  const bytes = await zip.generateAsync({ type: "uint8array" });
  return {
    name: "lyra-oficial.docx",
    text: async () => "",
    arrayBuffer: async () =>
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  } as unknown as File;
}

describe("sheetParser — Modelo Oficial Asas de Anjo", () => {
  it("reconhece campos multi-coluna, HP/MN com parênteses, Lustrium:0, perícias e conflito de Desloc", async () => {
    const preview = await parseSheetText(OFFICIAL_MODEL_TEXT);

    expect(preview.name.value).toBe("Kaelen Valen");
    expect(preview.age.value).toBe("27");
    expect(preview.height.value).toBe("1,82m");
    expect(preview.origin.value).toBe("Arvandor");
    expect(preview.rp.value).toBe("14");
    expect(preview.level.value).toBe(25);
    expect(preview.elementHint.status).toBe("empty"); // (à escolha do jogador) ignorado

    // HP: 87 / 87 (ou 367) e MN: 40 / 40 (ou 277)
    expect(preview.hp.current).toBe(87);
    expect(preview.hp.max).toBe(87);
    expect(preview.hp.altMax).toBe(367);
    expect(preview.mn.current).toBe(40);
    expect(preview.mn.max).toBe(40);
    expect(preview.mn.altMax).toBe(277);
    expect(preview.activeConditions.value).toEqual([]);

    // Atributos
    expect(preview.attributes.FOR.value).toBe(4);
    expect(preview.attributes.MAG.value).toBe(3);
    expect(preview.attributes.INT.value).toBe(2);
    expect(preview.attributes.DES.value).toBe(3);
    expect(preview.attributes.VIT.value).toBe(3);
    expect(preview.attributes.CAR.value).toBe(4);

    // Perícias multi-coluna + alias Trabalho Equipe
    expect(preview.skillBonuses.atletismo?.value).toBe("1d12 + 1d10");
    expect(preview.skillBonuses.fortitude?.value).toBe("1d8 + 1d10");
    expect(preview.skillBonuses.trabalho_em_equipe?.value).toBe("1d10 + 1d12");
    expect(preview.skillBonuses.empatia).toBeUndefined(); // `—` ignorado

    // Moedas incluindo Lustrium:0 sem espaço
    expect(preview.currencies.fb.value).toBe(12);
    expect(preview.currencies.tp.value).toBe(5);
    expect(preview.currencies.do.value).toBe(2);
    expect(preview.currencies.lc.value).toBe(0);

    // Inventário e Limite 12 / 20 -> sugere Inventário Aumentado
    expect(preview.inventoryItems.map((i) => i.name)).toEqual(["Tocha", "Corda", "Poção de Cura"]);
    expect(preview.inventoryLimit.suggestExpanded).toBe(true);
    expect(preview.inventoryLimit.useExpanded).toBe(true);

    // Armas + detecção de Escudo Redondo
    const espada = preview.weapons.find((w) => w.name === "Espada");
    expect(espada?.category).toBe("Média");
    const escudo = preview.weapons.find((w) => w.name === "Escudo Redondo");
    expect(escudo?.isDefensiveCandidate).toBe(true);
    expect(escudo?.destination).toBe("shield");

    // Feitiços (fuzzy match no catálogo oficial vs customizado)
    expect(preview.spells[0].matchedCatalogId).toBeTruthy();
    expect(preview.spells[1].custom).toBe(true);

    // História e Características + Regra de Sobra Limpa
    expect(preview.bio.personality.value).toBe("Leal e obstinado.");
    expect(preview.bio.appearance.value).toBe("Armadura prateada com capa gasta.");
    expect(preview.bio.houseOrClan.value).toBe("Casa Valen");
    expect(preview.bio.guild.value).toBe("Ordem da Aurora");
    expect(preview.bio.birthDay.value).toBe(14);
    expect(preview.bio.past.value).toContain("Sobrevivente das muralhas");
    expect(preview.unmappedSnippets.map((u) => u.text)).toEqual([
      "Trecho solto de anotação antiga do jogador",
    ]);

    // Conflito Desloc 15m vs automático (9 + floor((3+3)/2) = 12m)
    const moveConflict = preview.conflicts.find((c) => c.field === "movement");
    expect(moveConflict).toBeDefined();
    expect(moveConflict?.importedValue).toBe("15m");
    expect(moveConflict?.autoValue).toBe("12m");
  });

  it("lê tabelas estruturadas de .docx via JSZip + word/document.xml", async () => {
    const file = await buildSyntheticDocxFile();
    const preview = await parseSheetFile(file);

    expect(preview.sourceFormat).toBe("docx");
    expect(preview.name.value).toBe("Lyra Noctis");
    expect(preview.abilities.length).toBe(1);
    expect(preview.abilities[0].name).toBe("Luz do Juramento");
    expect(preview.abilities[0].sourceTag).toBe("Cruzado Luminar");
    expect(preview.abilities[0].costMn).toBe("10 MN");

    expect(preview.weapons.length).toBe(2);
    expect(preview.weapons[0].name).toBe("Espada");
    expect(preview.weapons[0].category).toBe("Média");
    expect(preview.weapons[1].isDefensiveCandidate).toBe(true);

    expect(preview.spells.length).toBe(1);
    expect(preview.spells[0].matchedCatalogId).toBeTruthy();
  });

  it("permite exportar e reimportar em .json preservando compatibilidade", async () => {
    const preview = await parseSheetText(OFFICIAL_MODEL_TEXT);
    const moveConflict = preview.conflicts.find((c) => c.field === "movement");
    if (moveConflict) moveConflict.resolution = "imported";

    const built = buildSheetFromPreview({
      ownerId: "user-1",
      ownerNickname: "tester",
      preview,
    });

    expect(built.movementOverride).toBe("15m");
    expect(built.bio.notes).toBe(""); // Sobra descartada por padrão, sem despejar texto inteiro
    expect(
      built.inventory.some((i) => i.name === "Escudo Redondo" && i.category === "Escudo"),
    ).toBe(true);

    const json = serializeSheetToJson(built);
    const reimported = await parseSheetText(json);
    expect(reimported.sourceFormat).toBe("json");
    expect(reimported.name.value).toBe("Kaelen Valen");
    expect(reimported.movement.value).toBe("15m");
  });
});
