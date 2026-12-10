import type {
  AbilityEntry,
  ArchetypeId,
  ElementId,
  InventoryItem,
  SpellEntry,
  WeaponEntry,
} from "../types/rpg";

// ============================================================
// 21 OFFICIAL WEAPONS (Asas de Anjo v.1.4 - p. 55-56)
// ============================================================
export const WEAPON_CATALOG: Omit<WeaponEntry, "id">[] = [
  // Leves (7)
  {
    name: "Punhal",
    category: "Leve",
    attackTest: "Violência",
    damage: "2d4 corte",
    crit: "2x",
    slots: 1,
    notes: "Arma leve e rápida para combate próximo.",
  },
  {
    name: "Balestra",
    category: "Leve",
    attackTest: "Mira",
    damage: "2d4+2 projétil",
    crit: "2x",
    slots: 2,
    notes: "Disparo preciso de curto/médio alcance.",
  },
  {
    name: "Manoplas",
    category: "Leve",
    attackTest: "Violência",
    damage: "2d6 impacto",
    crit: "2x",
    slots: 1,
    notes: "Protege e amplia golpes desarmados.",
  },
  {
    name: "Varinha",
    category: "Leve",
    attackTest: "Feitiço",
    damage: "+1d Feitiços",
    crit: "2x",
    slots: 1,
    notes: "Catalisador arcano leve (+1d em feitiços).",
  },
  {
    name: "Rapieira",
    category: "Leve",
    attackTest: "Violência",
    damage: "1d10 corte",
    crit: "3x",
    slots: 2,
    notes: "Lâmina elegante de alto crítico.",
  },
  {
    name: "Adaga",
    category: "Leve",
    attackTest: "Violência",
    damage: "1d6 corte",
    crit: "2x",
    slots: 1,
    notes: "Fácil de ocultar e arremessar.",
  },
  {
    name: "Nunchaku",
    category: "Leve",
    attackTest: "Violência",
    damage: "2d4 impacto",
    crit: "3x",
    slots: 1,
    notes: "Arma ágil de artes marciais.",
  },

  // Médias (7)
  {
    name: "Machado",
    category: "Média",
    attackTest: "Violência",
    damage: "1d12 corte",
    crit: "3x",
    slots: 2,
    notes: "Corte pesado e versátil.",
  },
  {
    name: "Marreta",
    category: "Média",
    attackTest: "Violência",
    damage: "2d6 impacto",
    crit: "3x",
    slots: 2,
    notes: "Esmaga escudos e armaduras rígidas.",
  },
  {
    name: "Chicote",
    category: "Média",
    attackTest: "Mira",
    damage: "1d8 corte",
    crit: "2x",
    slots: 1,
    notes: "Alcance estendido e manobras de controle.",
  },
  {
    name: "Katana",
    category: "Média",
    attackTest: "Violência",
    damage: "1d10 corte",
    crit: "2x",
    slots: 2,
    notes: "Lâmina curva balanceada de corte veloz.",
  },
  {
    name: "Espada",
    category: "Média",
    attackTest: "Violência",
    damage: "1d8 corte",
    crit: "3x",
    slots: 2,
    notes: "Arma clássica de aventureiros e cavaleiros.",
  },
  {
    name: "Grimório",
    category: "Média",
    attackTest: "Feitiço",
    damage: "+1d Feitiços",
    crit: "3x",
    slots: 1,
    notes: "Catalisador arcano de alto potencial crítico.",
  },
  {
    name: "Clava",
    category: "Média",
    attackTest: "Violência",
    damage: "1d12 impacto",
    crit: "4x",
    slots: 3,
    notes: "Golpe brutal com multiplicador 4x.",
  },

  // Pesadas (7)
  {
    name: "Montante",
    category: "Pesada",
    attackTest: "Violência",
    damage: "2d10 corte",
    crit: "3x",
    slots: 4,
    notes: "Espada colossal de duas mãos.",
  },
  {
    name: "Lança",
    category: "Pesada",
    attackTest: "Mira / Violência",
    damage: "2d8 (Mira) / 2d6 (Violência) perfuração",
    crit: "3x",
    slots: 4,
    notes: "Pode ser usada em estocada ou arremesso.",
  },
  {
    name: "Machados Duplos",
    category: "Pesada",
    attackTest: "Violência",
    damage: "2d12 corte",
    crit: "4x",
    slots: 6,
    notes: "Devastação máxima em combate corpo a corpo.",
  },
  {
    name: "Arco",
    category: "Pesada",
    attackTest: "Mira",
    damage: "2d8 projétil",
    crit: "4x",
    slots: 5,
    notes: "Longo alcance com crítico letal 4x.",
  },
  {
    name: "Tridente",
    category: "Pesada",
    attackTest: "Mira / Violência",
    damage: "2d6 (Mira) / 2d8 (Violência) perfuração",
    crit: "3x",
    slots: 5,
    notes: "Popular em Atlántica; versátil em terra e mar.",
  },
  {
    name: "Foice Grande",
    category: "Pesada",
    attackTest: "Violência",
    damage: "4d4 corte",
    crit: "4x",
    slots: 5,
    notes: "Golpes amplos e ceifadores.",
  },
  {
    name: "Cajado",
    category: "Pesada",
    attackTest: "Feitiço",
    damage: "+1d Feitiços",
    crit: "4x",
    slots: 4,
    notes: "Catalisador maior com crítico 4x em feitiços.",
  },
];

// ============================================================
// OFFICIAL EQUIPMENT, ARMORS, SHIELDS, ARROWS & ARTIFACTS
// ============================================================
export const ITEM_CATALOG: Omit<InventoryItem, "id" | "quantity">[] = [
  // 21 Itens Comuns
  {
    name: "Mochila de Aventureiro",
    category: "Item",
    slotsEach: 0,
    notes: "Amplia capacidade de inventário (ativa limite Aumentado).",
  },
  { name: "Poção de Cura Menor", category: "Item", slotsEach: 1, notes: "Recupera 2d6+4 de HP." },
  { name: "Poção de Cura Maior", category: "Item", slotsEach: 1, notes: "Recupera 4d8+8 de HP." },
  { name: "Elixir de Mana Menor", category: "Item", slotsEach: 1, notes: "Recupera 2d6+4 de MN." },
  { name: "Elixir de Mana Maior", category: "Item", slotsEach: 1, notes: "Recupera 4d8+8 de MN." },
  {
    name: "Antídoto Universal",
    category: "Item",
    slotsEach: 1,
    notes: "Remove a condição Envenenado.",
  },
  {
    name: "Kit de Socorro",
    category: "Item",
    slotsEach: 2,
    notes: "Necessário para estabilizar aliados Morrendo (+1d Socorro).",
  },
  {
    name: "Kit de Alquimia Portátil",
    category: "Item",
    slotsEach: 3,
    notes: "Permite preparar poções e reagentes em viagem.",
  },
  {
    name: "Kit de Ferramentas de Engenharia",
    category: "Item",
    slotsEach: 2,
    notes: "Chaves, engrenagens e pinças para testes de Engenharia.",
  },
  {
    name: "Gazua / Kit de Ladinagem",
    category: "Item",
    slotsEach: 1,
    notes: "Para abrir fechaduras e desarmar armadilhas.",
  },
  {
    name: "Corda de Cânhamo (15m)",
    category: "Item",
    slotsEach: 1,
    notes: "Resistente para escaladas e travessias.",
  },
  {
    name: "Tocha (conjunto com 3)",
    category: "Item",
    slotsEach: 1,
    notes: "Ilumina ambientes escuros por 1 hora cada.",
  },
  {
    name: "Lanterna de Óleo",
    category: "Item",
    slotsEach: 1,
    notes: "Iluminação estável à prova de vento leve.",
  },
  {
    name: "Ração de Viagem (3 dias)",
    category: "Item",
    slotsEach: 1,
    notes: "Alimento seco que evita Exaustão em jornadas.",
  },
  {
    name: "Cantil de Água",
    category: "Item",
    slotsEach: 1,
    notes: "Reservatório essencial em regiões áridas.",
  },
  {
    name: "Saco de Dormir",
    category: "Item",
    slotsEach: 2,
    notes: "Garante descanso adequado ao ar livre.",
  },
  {
    name: "Luneta de Bronze",
    category: "Item",
    slotsEach: 1,
    notes: "Auxilia Percepção e Exploração a longa distância.",
  },
  {
    name: "Bússola de Evermere",
    category: "Item",
    slotsEach: 1,
    notes: "Aponta com precisão para os Pilares Elementais.",
  },
  {
    name: "Sinalizador Arcano",
    category: "Item",
    slotsEach: 1,
    notes: "Dispara clarão visível a quilômetros.",
  },
  {
    name: "Bomba de Fumaça",
    category: "Item",
    slotsEach: 1,
    notes: "Cria cobertura visual instantânea para fuga.",
  },
  {
    name: "Algema de Ferro",
    category: "Item",
    slotsEach: 1,
    notes: "Aplica condição Restrito em alvos imobilizados.",
  },

  // 4 Armaduras
  {
    name: "Armadura de Couro",
    category: "Armadura",
    slotsEach: 2,
    notes: "Leve. Concede +3 RP físico sem penalizar DES.",
  },
  {
    name: "Cota de Malha",
    category: "Armadura",
    slotsEach: 4,
    notes: "Média. Concede +6 RP físico.",
  },
  {
    name: "Armadura de Placas",
    category: "Armadura",
    slotsEach: 6,
    notes: "Pesada. Concede +10 RP físico; -1d Furtividade.",
  },
  {
    name: "Manto Arcano Reforçado",
    category: "Armadura",
    slotsEach: 2,
    notes: "Leve. Concede +5 RP contra dano elemental.",
  },

  // 3 Escudos
  { name: "Broquel", category: "Escudo", slotsEach: 1, notes: "Escudo leve (+2 Bloqueio)." },
  {
    name: "Escudo Médio",
    category: "Escudo",
    slotsEach: 2,
    notes: "Escudo balanceado (+4 Bloqueio).",
  },
  {
    name: "Escudo Torre",
    category: "Escudo",
    slotsEach: 4,
    notes: "Escudo pesado (+6 Bloqueio e cobertura total frontal).",
  },

  // 3 Munições / Flechas
  {
    name: "Aljava de Flechas Comuns (20)",
    category: "Munição",
    slotsEach: 1,
    notes: "Munição padrão para Arco ou Balestra.",
  },
  {
    name: "Flechas Perfurantes (10)",
    category: "Munição",
    slotsEach: 1,
    notes: "Ignoram 4 pontos de RP do alvo.",
  },
  {
    name: "Flechas Elementais (6)",
    category: "Munição",
    slotsEach: 1,
    notes: "Adicionam +1d6 de dano elemental escolhido.",
  },

  // 24 Artefatos Elementais (3 por elemento da Septarquia + 3 Especiais)
  {
    name: "Anel da Maré Serena",
    category: "Artefato",
    slotsEach: 1,
    notes: "Água: +5 RP contra Água e respiração subaquática.",
  },
  {
    name: "Cálice de Atlántica",
    category: "Artefato",
    slotsEach: 1,
    notes: "Água: purifica líquidos e cura +1d6 HP 1x/dia.",
  },
  {
    name: "Tridente de Coral Vivo",
    category: "Artefato",
    slotsEach: 3,
    notes: "Água: +1d em feitiços de Água.",
  },
  {
    name: "Brasa Eterna de Pyrosia",
    category: "Artefato",
    slotsEach: 1,
    notes: "Fogo: +5 RP contra Fogo e ilumina como tocha.",
  },
  {
    name: "Bracelete de Obsidiana",
    category: "Artefato",
    slotsEach: 1,
    notes: "Fogo: ataques físicos causam +1d4 de dano ígneo.",
  },
  {
    name: "Amuleto da Pira Real",
    category: "Artefato",
    slotsEach: 1,
    notes: "Fogo: reduz em 2 MN o custo de feitiços de Fogo.",
  },
  {
    name: "Cristal de Frostguard",
    category: "Artefato",
    slotsEach: 1,
    notes: "Gelo: +5 RP contra Gelo e imunidade ao frio extremo.",
  },
  {
    name: "Broche da Aurora Boreal",
    category: "Artefato",
    slotsEach: 1,
    notes: "Gelo: +2 em testes de Fortitude.",
  },
  {
    name: "Pingente de Neve Eterna",
    category: "Artefato",
    slotsEach: 1,
    notes: "Gelo: desacelera inimigos atingidos por feitiços de Gelo.",
  },
  {
    name: "Relógio de Ferrostoke",
    category: "Artefato",
    slotsEach: 1,
    notes: "Metal: +1d em testes de Engenharia.",
  },
  {
    name: "Engrenagem de Aço Celeste",
    category: "Artefato",
    slotsEach: 1,
    notes: "Metal: +5 RP físico contra ataques cortantes.",
  },
  {
    name: "Núcleo de Vapor Compacto",
    category: "Artefato",
    slotsEach: 2,
    notes: "Metal: impulsiona saltos e deslocamento (+2m por 1 cena).",
  },
  {
    name: "Semente de Eldenwood",
    category: "Artefato",
    slotsEach: 1,
    notes: "Natureza: +5 RP contra Natureza e venenos.",
  },
  {
    name: "Coroa de Folhas Douradas",
    category: "Artefato",
    slotsEach: 1,
    notes: "Natureza: +1d em testes de Socorro e Sobrevivência.",
  },
  {
    name: "Cajado de Raiz Ancestral",
    category: "Artefato",
    slotsEach: 3,
    notes: "Natureza: amplifica curas mágicas em +1d6.",
  },
  {
    name: "Bobina de Zephiron",
    category: "Artefato",
    slotsEach: 1,
    notes: "Raio: +5 RP contra Raio e +1d Reflexos.",
  },
  {
    name: "Anel do Relâmpago",
    category: "Artefato",
    slotsEach: 1,
    notes: "Raio: 1x/combate age primeiro na iniciativa.",
  },
  {
    name: "Prisma de Tempest",
    category: "Artefato",
    slotsEach: 2,
    notes: "Raio: armazena até 10 MN extras de reserva.",
  },
  {
    name: "Pena de Silfiano",
    category: "Artefato",
    slotsEach: 1,
    notes: "Vento: anula dano de queda.",
  },
  {
    name: "Manto de Brocira",
    category: "Artefato",
    slotsEach: 1,
    notes: "Vento: +2m de deslocamento e +2 Esquiva.",
  },
  {
    name: "Flauta das Correntes",
    category: "Artefato",
    slotsEach: 1,
    notes: "Vento: +1d em testes de Persuasão e Acrobacia.",
  },
  {
    name: "Insígnia Asas de Anjo",
    category: "Artefato",
    slotsEach: 0,
    notes: "Símbolo oficial da Guilda em Hereforge; acesso a missões e descontos.",
  },
  {
    name: "Selo do Indizível",
    category: "Artefato",
    slotsEach: 1,
    notes: "Proibido: +1d em feitiços Indizíveis, porém impõe risco mental.",
  },
  {
    name: "Fragmento de Ruptura",
    category: "Artefato",
    slotsEach: 1,
    notes: "Proibido: amplifica dano crítico em +1d10 1x/sessão.",
  },
];

// ============================================================
// 27 ARCHETYPE ABILITIES (9 Pugnadores, 9 Feiticeiros, 9 Exímios)
// ============================================================
export interface ArchetypeAbilityCatalogEntry extends Omit<AbilityEntry, "id" | "source"> {
  archetype: ArchetypeId;
}

export const ARCHETYPE_ABILITIES_CATALOG: ArchetypeAbilityCatalogEntry[] = [
  // Pugnadores (9)
  {
    archetype: "pugnadores",
    name: "Golpe Brutal",
    description: "Gasta 3 MN para adicionar +1d8 de dano em um ataque físico corpo a corpo.",
  },
  {
    archetype: "pugnadores",
    name: "Postura Inabalável",
    description: "Recebe +4 em Bloqueio até o início do próximo turno.",
  },
  {
    archetype: "pugnadores",
    name: "Investida Implacável",
    description: "Move-se até o dobro do deslocamento em linha reta e realiza um ataque com +1d.",
  },
  {
    archetype: "pugnadores",
    name: "Fôlego de Guerra",
    description: "Ação bônus: recupera 1d8+VIT de HP 1 vez por combate.",
  },
  {
    archetype: "pugnadores",
    name: "Quebra-Escudo",
    description: "Ataque físico ignora metade do RP de armaduras ou escudos do alvo.",
  },
  {
    archetype: "pugnadores",
    name: "Contra-Ataque Marcial",
    description: "Reação: ao bloquear um ataque corpo a corpo, desfere um golpe imediato.",
  },
  {
    archetype: "pugnadores",
    name: "Grito de Batalha",
    description: "Aliados em 9m recebem +1d em testes de Violência e Coragem por 2 rodadas.",
  },
  {
    archetype: "pugnadores",
    name: "Domínio das Armas",
    description: "Aumenta em +1 a margem de crítico com sua arma favorita.",
  },
  {
    archetype: "pugnadores",
    name: "Vontade de Ferro",
    description: "Pode refazer 1 teste falho de Fortitude ou Coragem por combate.",
  },

  // Feiticeiros (9)
  {
    archetype: "feiticeiros",
    name: "Canalização Eficiente",
    description: "Reduz em 2 MN o custo de um feitiço (mínimo 1 MN).",
  },
  {
    archetype: "feiticeiros",
    name: "Foco Elemental",
    description:
      "Escolhe 1 elemento da Septarquia: recebe +1d em testes de Feitiço desse elemento.",
  },
  {
    archetype: "feiticeiros",
    name: "Escudo de Mana",
    description: "Reação: absorve dano sofrido descontando o valor de MN em vez de HP.",
  },
  {
    archetype: "feiticeiros",
    name: "Conjuração Dupla",
    description: "Permite conjurar dois feitiços de GD 15 na mesma rodada gastando +4 MN.",
  },
  {
    archetype: "feiticeiros",
    name: "Recuperação Arcana",
    description: "Durante um descanso curto, recupera 1d10+MAG de MN adicional.",
  },
  {
    archetype: "feiticeiros",
    name: "Sobrecarga Mágica",
    description: "Adiciona +2d6 de dano a um feitiço ofensivo; exige teste de Fortitude.",
  },
  {
    archetype: "feiticeiros",
    name: "Ruptura de Barreira",
    description: "Seus feitiços ignoram 5 pontos de resistência elemental do alvo.",
  },
  {
    archetype: "feiticeiros",
    name: "Sentido Arcano",
    description: "Detecta automaticamente auras mágicas e armadilhas arcanas a até 15m.",
  },
  {
    archetype: "feiticeiros",
    name: "Eco Elemental",
    description: "O efeito secundário de um feitiço persiste por +1 rodada extra.",
  },

  // Exímios (9)
  {
    archetype: "eximios",
    name: "Mestre das Perícias",
    description: "Aplica INT d4 como bônus adicional em testes de perícias escolhidas.",
  },
  {
    archetype: "eximios",
    name: "Olho Clínico",
    description: "Identifica pontos fracos do alvo concedendo +1d no próximo ataque do grupo.",
  },
  {
    archetype: "eximios",
    name: "Esquiva Acrobática",
    description: "Reação: soma +4 à Esquiva contra um ataque e move-se 3m sem provocar reação.",
  },
  {
    archetype: "eximios",
    name: "Mãos Ligeiras",
    description: "Usa itens do inventário ou aplica poções como ação livre.",
  },
  {
    archetype: "eximios",
    name: "Plano Tático",
    description: "Troca a ordem de iniciativa entre dois aliados dispostos.",
  },
  {
    archetype: "eximios",
    name: "Emboscada Calculada",
    description: "Na 1ª rodada do combate, seus ataques causam +2d6 de dano extra.",
  },
  {
    archetype: "eximios",
    name: "Engenhoca Improvisada",
    description: "Cria um dispositivo rápido em cena com teste de Engenharia.",
  },
  {
    archetype: "eximios",
    name: "Passo Silencioso",
    description: "Move-se em velocidade normal enquanto furtivo sem penalidade.",
  },
  {
    archetype: "eximios",
    name: "Versatilidade Exímia",
    description: "1x por sessão, realiza um teste de perícia restrita (*) mesmo sem treinamento.",
  },
];

// ============================================================
// 160 OFFICIAL SPELLS (Asas de Anjo v.1.4 - Septarquia + Proibidos)
// 20 per Septarquia element (5 per GD 15/20/25/30)
// 8 Indizível (2 per GD) + 12 Ruptura Absoluta (3 per GD)
// ============================================================
type RawSpell = [string, 15 | 20 | 25 | 30, string, string];

function buildSpells(element: ElementId, list: RawSpell[]): Omit<SpellEntry, "id">[] {
  return list.map(([name, gd, costMn, description]) => ({
    name,
    element,
    gd,
    costMn,
    description,
  }));
}

export const SPELL_CATALOG: Omit<SpellEntry, "id">[] = [
  // ÁGUA (20)
  ...buildSpells("agua", [
    [
      "Jato Hídrico",
      15,
      "2 MN",
      "Dispara um jato pressurizado causando 2d6 de dano de Água e empurrando 2m.",
    ],
    [
      "Névoa Costeira",
      15,
      "2 MN",
      "Cria névoa densa em raio de 6m que reduz visibilidade inimiga.",
    ],
    [
      "Purificar Águas",
      15,
      "1 MN",
      "Remove toxinas e contaminações de líquidos ou atenua venenos leves.",
    ],
    [
      "Passo Fluido",
      15,
      "2 MN",
      "Permite caminhar sobre a água e aumenta deslocamento em +3m por 2 rodadas.",
    ],
    ["Orvalho Curativo", 15, "3 MN", "Restaura 2d6+MAG de HP em um aliado tocado."],
    ["Onda Cortante", 20, "4 MN", "Lâmina líquida em cone de 6m causando 3d8 de dano de Água."],
    [
      "Prisão de Bolha",
      20,
      "4 MN",
      "Envolve um alvo em esfera aquática (condição Restrito se falhar Fortitude).",
    ],
    ["Escudo de Maré", 20, "4 MN", "Barreira líquida que reduz o próximo dano sofrido em 2d8+MAG."],
    [
      "Chuva Restauradora",
      20,
      "5 MN",
      "Chuva suave em área de 6m que cura 2d8 de HP de todos os aliados.",
    ],
    [
      "Serpente das Águas",
      20,
      "5 MN",
      "Invoca serpente aquática que ataca alvos próximos por 3 rodadas.",
    ],
    [
      "Turbilhão Abissal",
      25,
      "7 MN",
      "Redemoinho de 9m que puxa inimigos ao centro e causa 4d10 de dano.",
    ],
    ["Cura das Profundezas", 25, "7 MN", "Restaura 4d10+MAG de HP e remove 1 condição negativa."],
    [
      "Muralha Oceânica",
      25,
      "6 MN",
      "Parede alta de água sob pressão que bloqueia projéteis e avanço.",
    ],
    [
      "Pressão das Fossas",
      25,
      "8 MN",
      "Esmaga um alvo com pressão marinha causando 5d8 e aplicando Atordoado.",
    ],
    [
      "Forma Líquida",
      25,
      "7 MN",
      "Corpo torna-se água por 2 rodadas: imunidade a golpes físicos comuns.",
    ],
    [
      "Tsunami de Atlántica",
      30,
      "12 MN",
      "Onda titânica em grande área causando 8d10 de dano e derrubando tudo no caminho.",
    ],
    [
      "Dilúvio Primordial",
      30,
      "12 MN",
      "Inunda o campo de batalha, drenando inimigos e fortalecendo aliados aquáticos.",
    ],
    [
      "Milagre da Fonte Eterna",
      30,
      "11 MN",
      "Recupera 6d12 de HP do grupo inteiro e purga maldições leves.",
    ],
    [
      "Avatar do Oceano",
      30,
      "12 MN",
      "Manifestação colossal de água pura que protege e golpeia por 3 rodadas.",
    ],
    [
      "Juízo do Abismo",
      30,
      "13 MN",
      "Arrasta inimigos para esmagamento abissal causando 9d10 de dano de Água.",
    ],
  ]),

  // FOGO (20)
  ...buildSpells("fogo", [
    ["Chama Inicial", 15, "2 MN", "Projétil ígneo que causa 2d8 de dano de Fogo a até 12m."],
    [
      "Lâmina Incandescente",
      15,
      "2 MN",
      "Imbui uma arma com chamas (+1d6 de dano de Fogo por 3 rodadas).",
    ],
    ["Centelha Ofuscante", 15, "2 MN", "Clarão de brasas que pode aplicar Cego por 1 rodada."],
    [
      "Manto de Brasas",
      15,
      "3 MN",
      "Envolve o conjurador em calor; atacantes corpo a corpo sofrem 1d6 de Fogo.",
    ],
    ["Sopro Vulcânico", 15, "3 MN", "Cone curto de fumaça e faíscas causando 2d6 de dano em área."],
    ["Bola de Fogo", 20, "5 MN", "Esfera explosiva em raio de 6m causando 4d8 de dano de Fogo."],
    ["Chicote de Lava", 20, "4 MN", "Golpe flexível de magma causando 3d8 e puxando o inimigo."],
    ["Barreira de Chamas", 20, "4 MN", "Linha flamejante que causa 2d10 a quem tentar atravessar."],
    [
      "Combustão Interna",
      20,
      "5 MN",
      "Aquece armaduras ou sangue inimigo causando 3d10 e dano contínuo.",
    ],
    [
      "Fênix Menor",
      20,
      "5 MN",
      "Ave de fogo que mergulha no alvo causando 3d8 e iluminando a arena.",
    ],
    [
      "Erupção de Pyrosia",
      25,
      "8 MN",
      "Abre fissura vulcânica sob os inimigos causando 5d10 de dano em área.",
    ],
    ["Pilar Solar", 25, "7 MN", "Coluna vertical de fogo puro causando 5d8 e dissipando sombras."],
    [
      "Forja Viva",
      25,
      "7 MN",
      "Superaquece armas aliadas (+2d6 Fogo) e enfraquece armaduras inimigas.",
    ],
    [
      "Chuva de Meteoritos",
      25,
      "8 MN",
      "Três impactos flamejantes de 3d8 cada em pontos escolhidos.",
    ],
    ["Coração de Magma", 25, "7 MN", "Concede imunidade a Fogo e +2d em ataques por 3 rodadas."],
    [
      "Supernova",
      30,
      "13 MN",
      "Explosão estelar devastadora de 10d10 de dano de Fogo em grande raio.",
    ],
    [
      "Cataclismo Vulcânico",
      30,
      "12 MN",
      "Transforma o terreno em lava ardente causando 8d10 contínuos.",
    ],
    [
      "Asas da Fênix Imortal",
      30,
      "12 MN",
      "Se cair a 0 HP em 3 rodadas, renasce em explosão flamejante com metade do HP.",
    ],
    [
      "Sol de Molgrad",
      30,
      "12 MN",
      "Esfera solar suspensa que incinera inimigos a cada turno (6d10).",
    ],
    [
      "Incinerar Absoluto",
      30,
      "13 MN",
      "Concentra chama branca em um único alvo causando 11d10 de dano.",
    ],
  ]),

  // GELO (20)
  ...buildSpells("gelo", [
    ["Estaca Glacial", 15, "2 MN", "Lança de gelo que causa 2d6+2 de dano de Gelo."],
    [
      "Geada Súbita",
      15,
      "2 MN",
      "Congela o chão em 4m, reduzindo deslocamento inimigo pela metade.",
    ],
    ["Armadura de Gelo", 15, "3 MN", "Concede +5 RP temporário contra dano físico por 3 rodadas."],
    [
      "Sopro Ártico",
      15,
      "2 MN",
      "Vento gelado que causa 2d6 de dano e aplica calafrio (-1d ataque).",
    ],
    [
      "Cristalizar Ferida",
      15,
      "2 MN",
      "Estanca sangramento imediato e concede 1d8 de proteção temporária.",
    ],
    [
      "Lança de Frostguard",
      20,
      "4 MN",
      "Projétil perfurante glacial causando 4d6 e risco de imobilizar.",
    ],
    [
      "Cúpula de Nevasca",
      20,
      "5 MN",
      "Tempestade localizada em 6m causando 3d8 e dificultando visão.",
    ],
    [
      "Prisão Criogênica",
      20,
      "5 MN",
      "Congela o alvo em bloco de gelo (Restrito por 1-2 rodadas).",
    ],
    ["Espelho Gélido", 20, "4 MN", "Reflete parte de um feitiço recebido de volta ao atacante."],
    [
      "Passos da Geleira",
      20,
      "4 MN",
      "Cria pontes e rampas de gelo sólido para reposicionamento tático.",
    ],
    ["Avalanche", 25, "8 MN", "Massa colossal de neve e gelo causando 5d10 e empurrando inimigos."],
    [
      "Zero Absoluto Local",
      25,
      "7 MN",
      "Congela equipamentos e reduz defesas inimigas em -4 por 2 rodadas.",
    ],
    ["Estalactites Celestes", 25, "7 MN", "Chuva de lanças glaciais causando 5d8 em área."],
    [
      "Estátua de Cristal",
      25,
      "8 MN",
      "Protege um aliado em invulnerabilidade congelada por 1 turno.",
    ],
    ["Lobo de Inverno", 25, "7 MN", "Invoca fera glacial que rastreia e congela inimigos."],
    [
      "Era Glacial",
      30,
      "12 MN",
      "Congela toda a arena causando 8d10 e aplicando Exausto/Restrito.",
    ],
    [
      "Coração de Rimehold",
      30,
      "12 MN",
      "Tempestade perpétua ao redor do conjurador causando 6d10 por turno.",
    ],
    [
      "Shatter (Estilhaçar)",
      30,
      "13 MN",
      "Detona todo gelo na área causando 10d10 em alvos congelados.",
    ],
    [
      "Palácio de Cristal",
      30,
      "11 MN",
      "Ergue fortaleza impenetrável de gelo para proteger o grupo.",
    ],
    [
      "Silêncio Eterno do Norte",
      30,
      "13 MN",
      "Congela o próprio fluxo de mana inimigo e causa 9d10 de dano.",
    ],
  ]),

  // METAL (20)
  ...buildSpells("metal", [
    [
      "Estilhaço de Aço",
      15,
      "2 MN",
      "Dispara fragmentos metálicos causando 2d6+2 de dano cortante.",
    ],
    ["Reforçar Lâmina", 15, "2 MN", "Aumenta o dano de uma arma metálica em +1d6 por 3 rodadas."],
    ["Magnetismo Leve", 15, "2 MN", "Puxa ou afasta objetos metálicos pequenos a até 9m."],
    ["Pele de Bronze", 15, "3 MN", "Endurece a pele concedendo +4 RP físico por 2 rodadas."],
    ["Reparo Rápido", 15, "2 MN", "Restaura armas, armaduras ou mecanismos danificados."],
    [
      "Chuva de Agulhas",
      20,
      "4 MN",
      "Saraivada metálica em cone causando 3d8 e ignorando parte do bloqueio.",
    ],
    [
      "Correntes de Ferrostoke",
      20,
      "5 MN",
      "Correntes emergem do chão aplicando Restrito no alvo.",
    ],
    [
      "Escudo Giratório",
      20,
      "4 MN",
      "Engrenagem flutuante concede +4 Esquiva/Bloqueio por 3 rodadas.",
    ],
    [
      "Desarmar Magnético",
      20,
      "4 MN",
      "Arranca a arma metálica da mão do oponente (teste de FOR para resistir).",
    ],
    ["Lâmina Serra", 20, "5 MN", "Disco giratório veloz que atravessa inimigos em linha (4d6)."],
    [
      "Golem de Vapor",
      25,
      "8 MN",
      "Invoca autômato blindado de Ferrostoke para combater por 3 rodadas.",
    ],
    ["Jaula de Ferro", 25, "7 MN", "Prende múltiplos inimigos em barras de aço reforçado."],
    [
      "Pulso Ferromagnético",
      25,
      "7 MN",
      "Arremessa todos os inimigos armadurados e causa 5d8 de dano.",
    ],
    [
      "Armadura Titânica",
      25,
      "8 MN",
      "Reveste o conjurador em exoesqueleto arcano (+12 RP e +2 FOR).",
    ],
    ["Lança de Tungstênio", 25, "7 MN", "Disparo perfurante de altíssima velocidade causando 6d8."],
    [
      "Fortaleza Celeste",
      30,
      "12 MN",
      "Cria plataforma metálica flutuante armada para o esquadrão.",
    ],
    [
      "Tempestade de Lâminas",
      30,
      "13 MN",
      "Milhares de espadas orbitais retalham a área causando 9d10.",
    ],
    [
      "Colosso de Ferrostoke",
      30,
      "12 MN",
      "Manifesta titã mecânico colossal que domina o campo de batalha.",
    ],
    [
      "Singularidade Magnética",
      30,
      "12 MN",
      "Colapsa todo metal num ponto central causando 10d8 de impacto.",
    ],
    [
      "Corpo de Oricalco",
      30,
      "11 MN",
      "Torna-se praticamente indestrutível (+25 RP) por 2 rodadas.",
    ],
  ]),

  // NATUREZA (20)
  ...buildSpells("natureza", [
    ["Chicote de Vinhas", 15, "2 MN", "Golpeia a até 6m causando 2d6 e podendo derrubar o alvo."],
    [
      "Espinhos Terrestres",
      15,
      "2 MN",
      "Faz espinhos brotarem em 4m causando 2d6 a quem andar na área.",
    ],
    ["Bálsamo Botânico", 15, "2 MN", "Cura 2d6+MAG de HP e alivia fadiga leve."],
    [
      "Falar com Feras",
      15,
      "1 MN",
      "Comunica-se com animais e plantas da região para obter informações.",
    ],
    ["Esporos Soníferos", 15, "3 MN", "Nuvem de pólen que pode aplicar Confuso ou Atordoado."],
    ["Raízes Aprisionadoras", 20, "4 MN", "Prende até 2 inimigos no solo (condição Restrito)."],
    [
      "Toxina Selvagem",
      20,
      "4 MN",
      "Aplica Envenenado potente causando 3d6 inicial + dano contínuo.",
    ],
    ["Casca de Carvalho", 20, "4 MN", "Concede +6 RP físico e resistência contra empurrões."],
    [
      "Flor da Vitalidade",
      20,
      "5 MN",
      "Invoca flor luminosa que cura 2d6 por rodada em aliados próximos.",
    ],
    ["Matilha Espiritual", 20, "5 MN", "Invoca lobos vegetais que flanqueiam e causam 3d8."],
    ["Fúria da Floresta", 25, "8 MN", "Árvores e raízes esmagam inimigos em área causando 5d10."],
    ["Miasma Venenoso", 25, "7 MN", "Nuvem tóxica persistente de 9m causando 4d8 e Envenenado."],
    [
      "Regeneração de Eldenwood",
      25,
      "7 MN",
      "Aliado recupera 3d8 de HP no início de cada turno por 3 rodadas.",
    ],
    [
      "Muralha de Espinheiros",
      25,
      "6 MN",
      "Barreira densa que bloqueia passagem e fere atacantes.",
    ],
    [
      "Aspecto da Fera Ancestral",
      25,
      "7 MN",
      "Amplia atributos físicos (+2 FOR, +2 VIT) por 3 rodadas.",
    ],
    [
      "Despertar da Grande Árvore",
      30,
      "12 MN",
      "Cria santuário florestal que cura totalmente condições e protege o grupo.",
    ],
    ["Praga Primordial", 30, "13 MN", "Enxame corrosivo e veneno letal em área causando 9d10."],
    [
      "Titã de Terranovus",
      30,
      "12 MN",
      "Desperta guardião arbóreo gigante para esmagar exércitos.",
    ],
    [
      "Ciclo da Vida",
      30,
      "12 MN",
      "Ressuscita ou estabiliza instantaneamente aliados Morrendo com metade do HP.",
    ],
    [
      "Selva Devoradora",
      30,
      "13 MN",
      "Engole o campo de batalha em flora carnívora causando 10d8.",
    ],
  ]),

  // RAIO (20)
  ...buildSpells("raio", [
    ["Centelha Elétrica", 15, "2 MN", "Descarga rápida causando 2d6+2 de dano de Raio."],
    ["Passo Relâmpago", 15, "2 MN", "Teleporte elétrico curto de até 6m em linha reta."],
    ["Toque Chocante", 15, "2 MN", "Causa 2d8 corpo a corpo e impede reações do alvo por 1 turno."],
    ["Sobrecarga de Reflexos", 15, "3 MN", "Concede +3 Esquiva e +1d Reflexos por 2 rodadas."],
    ["Arco Voltaico", 15, "3 MN", "Raio salta entre 2 alvos próximos causando 2d6 em cada."],
    ["Relâmpago Linear", 20, "5 MN", "Raio em linha de 15m causando 4d8 de dano de Raio."],
    [
      "Campo Eletrostático",
      20,
      "4 MN",
      "Aura elétrica que fere (2d6) quem se aproxima do conjurador.",
    ],
    [
      "Descarga Paralisante",
      20,
      "5 MN",
      "Causa 3d8 e aplica Atordoado se o alvo falhar Fortitude.",
    ],
    ["Lança de Fulminis", 20, "5 MN", "Arremessa dardo elétrico teleguiado causando 4d8."],
    ["Bateria Arcana", 20, "4 MN", "Transfere até 6 MN para um aliado à distância."],
    [
      "Tempestade de Raios",
      25,
      "8 MN",
      "Convoca nuvem sobre a arena que atinge inimigos com 5d10 por turno.",
    ],
    [
      "Velocidade do Trovão",
      25,
      "7 MN",
      "Concede uma ação adicional no turno seguinte e dobra deslocamento.",
    ],
    ["Cadeia Fulminante", 25, "8 MN", "Raio salta por até 5 inimigos causando 5d8 em cada."],
    ["Gaiola de Faraday", 25, "7 MN", "Anula feitiços de Raio e protege aliados em área."],
    ["Martelo do Trovão", 25, "7 MN", "Impacto sônico e elétrico causando 5d10 e aplicando Surdo."],
    ["Ira de Tempest", 30, "13 MN", "Mega-relâmpago celeste causando 10d10 de dano puro de Raio."],
    [
      "Ascensão Galvânica",
      30,
      "12 MN",
      "Corpo vira energia pura: voo livre, ataques elétricos e alta esquiva.",
    ],
    [
      "Apagão Continental",
      30,
      "12 MN",
      "Pulso eletromagnético colossal que desativa máquinas e causa 8d10.",
    ],
    [
      "Julgamento dos Céus",
      30,
      "13 MN",
      "Sete pilares de relâmpago caem sobre inimigos escolhidos (9d10).",
    ],
    [
      "Singularidade de Plasma",
      30,
      "13 MN",
      "Esfera elétrica superaquecida que implode causando 11d8.",
    ],
  ]),

  // VENTO (20)
  ...buildSpells("vento", [
    ["Lufada", 15, "2 MN", "Empurra um alvo a 4m e desvia projéteis leves (1d8 impacto)."],
    ["Lâmina de Ar", 15, "2 MN", "Corte invisível à distância causando 2d6+2 de dano."],
    ["Queda Suave", 15, "1 MN", "Reação: anula dano de queda para até 3 aliados."],
    ["Sussurro nos Ventos", 15, "1 MN", "Envia mensagem falada através do ar até 1 km."],
    ["Brisa Aceleradora", 15, "2 MN", "Aumenta o deslocamento de um aliado em +4m por 3 rodadas."],
    ["Tornado Menor", 20, "5 MN", "Redemoinho de 6m que levanta inimigos e causa 3d8."],
    [
      "Barreira de Vento",
      20,
      "4 MN",
      "Desvia automaticamente flechas e ataques à distância leves.",
    ],
    ["Asas de Brocira", 20, "5 MN", "Concede capacidade de voo por 3 rodadas."],
    [
      "Vácuo Súbito",
      20,
      "5 MN",
      "Retira o ar ao redor do alvo causando 3d10 e impedindo fala/conjuração.",
    ],
    ["Corte Sônico", 20, "4 MN", "Onda de choque em cone causando 4d6 e empurrando inimigos."],
    [
      "Furacão",
      25,
      "8 MN",
      "Vento violento em grande área causando 5d10 e dispersando nuvens/fogo.",
    ],
    [
      "Passo do Zéfiro",
      25,
      "7 MN",
      "Move-se instantaneamente entre sombras e correntes sem sofrer reações.",
    ],
    ["Guilhota Aérea", 25, "7 MN", "Pressão de vento altamente afiada causando 6d8 de corte."],
    ["Domo Silencioso", 25, "6 MN", "Impede propagação de som e protege contra ataques sônicos."],
    [
      "Corrente Ascendente Coletiva",
      25,
      "7 MN",
      "Permite que todo o grupo voe ou salte grandes abismos.",
    ],
    [
      "Ciclone Soberano",
      30,
      "13 MN",
      "Tempestade ciclônica massiva causando 9d10 e arremessando inimigos.",
    ],
    [
      "Asfixia do Vazio",
      30,
      "12 MN",
      "Cria câmara sem ar em área ampla causando 8d10 e Desmaiado.",
    ],
    [
      "Tempestade de Arvandor",
      30,
      "12 MN",
      "Cortes contínuos invisíveis por toda a arena (7d10 por turno).",
    ],
    ["Senhor dos Céus", 30, "11 MN", "Domínio climático total e voo supersônico por toda a cena."],
    ["Explosão de Pressão", 30, "13 MN", "Onda atmosférica devastadora causando 10d10 de dano."],
  ]),

  // INDIZÍVEL (8 - 2 por GD)
  ...buildSpells("indizivel", [
    [
      "Sussurro do Abismo",
      15,
      "3 MN",
      "Vozes proibidas causam 2d8 psíquico e impõem teste de Coragem.",
    ],
    ["Olhar Profano", 15, "3 MN", "Aplica Amedrontado leve ou penalidade de -1d no alvo."],
    [
      "Manto de Pesadelos",
      20,
      "6 MN",
      "Distorce a percepção ao redor causando 4d8 e aplicando Confuso.",
    ],
    ["Drenar Sanidade", 20, "5 MN", "Rouba 3d8 de HP ou MN do alvo enquanto o atormenta."],
    [
      "Fenda do Vazio",
      25,
      "9 MN",
      "Rasga a realidade puxando inimigos e causando 6d10 + Amaldiçoado.",
    ],
    [
      "Eco dos Esquecidos",
      25,
      "8 MN",
      "Alucinações terríveis aplicam Amedrontado em área e 5d8 psíquico.",
    ],
    [
      "Presença Indizível",
      30,
      "14 MN",
      "Manifesta terror cósmico causando 10d10 e paralisando mentes frágeis.",
    ],
    [
      "Apagar Existência",
      30,
      "15 MN",
      "Maldição proibida suprema que devora 12d10 de essência vital.",
    ],
  ]),

  // RUPTURA ABSOLUTA (12 - 3 por GD)
  ...buildSpells("ruptura", [
    [
      "Fissura Espacial",
      15,
      "3 MN",
      "Corte dimensional curto causando 2d8+2 que ignora armaduras comuns.",
    ],
    [
      "Pulso de Ruptura",
      15,
      "3 MN",
      "Onda de energia instável causando 2d8 e quebrando barreiras fracas.",
    ],
    ["Salto Dimensional", 15, "3 MN", "Teleporta-se até 9m ignorando obstáculos físicos."],
    ["Anular Magia", 20, "6 MN", "Dissipa instantaneamente um feitiço ativo de GD 20 ou inferior."],
    ["Lâmina do Caos", 20, "5 MN", "Ataque de energia pura causando 4d10 com risco de sobrecarga."],
    [
      "Distorção Gravitacional",
      20,
      "5 MN",
      "Aumenta ou reduz gravidade em 6m, derrubando ou erguendo inimigos.",
    ],
    ["Colapso Arcano", 25, "9 MN", "Detona a mana residual em área causando 6d10 de dano puro."],
    [
      "Portal de Evermere",
      25,
      "9 MN",
      "Abre passagem entre dois locais conhecidos durante 2 rodadas.",
    ],
    ["Corte da Realidade", 25, "8 MN", "Rasga defesas absolutas causando 7d8 de dano verdadeiro."],
    [
      "Cataclismo de Ruptura",
      30,
      "15 MN",
      "Desestabiliza espaço-tempo em área causando 11d10 de dano puro.",
    ],
    [
      "Parar o Tempo",
      30,
      "15 MN",
      "Congela o fluxo temporal concedendo 2 turnos completos consecutivos.",
    ],
    [
      "Juízo da Ruptura Absoluta",
      30,
      "16 MN",
      "Convergência proibida de todos os pilares causando 12d12.",
    ],
  ]),
];
