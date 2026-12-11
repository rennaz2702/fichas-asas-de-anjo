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
  // 17 Itens Comuns
  {
    name: "Mochila de Aventureiro",
    category: "Item",
    slotsEach: 0,
    notes: "Amplia capacidade de inventário (ativa limite Aumentado).",
  },
  { name: "Poção de Cura", category: "Item", slotsEach: 1, notes: "Recupera 1d12+2 de HP." },
  { name: "Elixir de Mana", category: "Item", slotsEach: 1, notes: "Recupera 1d12+2 de MN." },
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
    name: "Kit de Alquimia",
    category: "Item",
    slotsEach: 3,
    notes: "+1d6 em Alquimia. Permite preparar poções e reagentes em viagem.",
  },
  {
    name: "Kit de Ferramentas de Engenharia",
    category: "Item",
    slotsEach: 2,
    notes: "+1d6 em Engenharia de ação. Chaves, engrenagens e pinças.",
  },
  {
    name: "Gazua",
    category: "Item",
    slotsEach: 1,
    notes: "+1d6 em Ladinagem. Para abrir fechaduras e desarmar armadilhas.",
  },
  {
    name: "Corda de Cânhamo (15m)",
    category: "Item",
    slotsEach: 1,
    notes: "Resistente para escaladas e travessias.",
  },
  {
    name: "Tocha",
    category: "Item",
    slotsEach: 3,
    notes:
      "Ilumina ambientes por até 3 cenas consecutivas; uma vez apagada, não acende e precisa gastar outra. Ocupa 3 de espaço e cada unidade utilizada deixa 1 slot vazio no inventário.",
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

  // 24 Artefatos Elementais Oficiais (Seção 3.4, pp. 55-59) + 1 Insígnia da Guilda
  {
    name: "Manto da Maré",
    category: "Artefato",
    slotsEach: 1,
    notes:
      "Água: cria onda que empurra inimigos 3m e concede +1d em resistências à água (Alquimia, Feitiço e Sobrevivência) enquanto vestido.",
  },
  {
    name: "Cajado da Correnteza",
    category: "Artefato",
    slotsEach: 2,
    notes:
      "Água: conjura Muralha de Água (GD 10) sem gasto de MN 1x/combate, protegendo por 2 rodadas.",
  },
  {
    name: "Anel do Oceano Profundo",
    category: "Artefato",
    slotsEach: 1,
    notes: "Água: controla correntes aquáticas em 6m de raio 1x/cena enquanto vestido.",
  },
  {
    name: "Essência da Chama Eterna",
    category: "Artefato",
    slotsEach: 1,
    notes:
      "Fogo: cinzas mágicas; ao aplicar em lâmina ou flechas, concede +1d6 de dano de Fogo por 1d3 rodadas.",
  },
  {
    name: "Amuleto da Fornalha",
    category: "Artefato",
    slotsEach: 1,
    notes:
      "Fogo: permite conjurar fagulhas de bola de fogo causando 1d6+2 de dano de Fogo (1x/dia).",
  },
  {
    name: "Lâmina Vulcânica",
    category: "Artefato",
    slotsEach: 1,
    notes:
      "Fogo: adaga de dano 2d6+2 de Fogo (crítico 2x); no crítico, libera erupção de +4d4 de Fogo em 4m.",
  },
  {
    name: "Escudo de Gelo Puro",
    category: "Artefato",
    slotsEach: 2,
    notes:
      "Gelo: reduz dano corpo a corpo em -10 RP; com resultado par em 1d4, congela a arma inimiga (-1d dano) por 3 rodadas.",
  },
  {
    name: "Arco da Geada",
    category: "Artefato",
    slotsEach: 2,
    notes:
      "Gelo: flechas podem congelar membros do alvo (Fortitude GD 18), reduzindo testes do membro em -1d bônus.",
  },
  {
    name: "Botas da Nevasca",
    category: "Artefato",
    slotsEach: 1,
    notes:
      "Gelo: move-se normalmente em terrenos difíceis cobertos de neve ou gelo enquanto calçadas.",
  },
  {
    name: "Martelo da Forja Eterna",
    category: "Artefato",
    slotsEach: 2,
    notes:
      "Metal: +1d em Violência, 2d6 de dano de Metal (+1d6 contra armaduras de Natureza ou Vento).",
  },
  {
    name: "Escudo de Aço Vivo",
    category: "Artefato",
    slotsEach: 2,
    notes:
      "Metal: absorve 5 ou 10 de dano contra projéteis/golpes físicos (1d10: 1-5 = 5 RP; 6-10 = 10 RP).",
  },
  {
    name: "Corrente de Prata Fluída",
    category: "Artefato",
    slotsEach: 1,
    notes: "Metal: prende inimigos ou objetos; escapar exige Fortitude GD 22 com -1d de bônus.",
  },
  {
    name: "Cinturão Enraizado",
    category: "Artefato",
    slotsEach: 1,
    notes: "Natureza: concede +2d de modificador de bônus em Fortitude enquanto vestido.",
  },
  {
    name: "Martelo de Rocha Viva",
    category: "Artefato",
    slotsEach: 3,
    notes:
      "Natureza: 1d10+4 de dano de Natureza (crítico 3x), +1d6 contra Água/Raio e dano triplicado contra estruturas.",
  },
  {
    name: "Botas do Tremor",
    category: "Artefato",
    slotsEach: 1,
    notes:
      "Natureza: ao pisar forte (FOR GD 10), cria tremor que derruba inimigos próximos (Fortitude GD 25 com -1d).",
  },
  {
    name: "Bidente do Trovão",
    category: "Artefato",
    slotsEach: 2,
    notes:
      "Raio: ao lançar, evoca raio que atinge até 3 alvos (3m) por 2d6+6 elétrico; dano base 2d8 (Mira) / 2d6 (Violência), crítico 3x.",
  },
  {
    name: "Amuleto da Tempestade",
    category: "Artefato",
    slotsEach: 1,
    notes:
      "Raio: conjura relâmpago direcionado 1x/dia causando 1d8 de dano elétrico sem gasto de MN.",
  },
  {
    name: "Manoplas da Condutância",
    category: "Artefato",
    slotsEach: 1,
    notes:
      "Raio: canaliza energia elétrica nos socos, causando +2d4 de dano de Raio em golpes corpo a corpo.",
  },
  {
    name: "Capa dos Ventos Uivantes",
    category: "Artefato",
    slotsEach: 1,
    notes:
      "Vento: flutua levemente evitando armadilhas de chão e concede +3m de deslocamento enquanto vestida.",
  },
  {
    name: "Amostra do Vendaval",
    category: "Artefato",
    slotsEach: 1,
    notes: "Vento: despejada em lâmina, ao 3º golpe cria rajada que empurra inimigos a 2,5m.",
  },
  {
    name: "Braceletes da Brisa",
    category: "Artefato",
    slotsEach: 1,
    notes:
      "Vento: concedem +2d base de bônus em Reflexos e +2 na DEF de Esquiva enquanto vestidos.",
  },
  {
    name: "Manto do Silêncio",
    category: "Artefato",
    slotsEach: 1,
    notes:
      "Indizível: torna o portador indetectável por qualquer feitiço ou artefato enquanto vestido.",
  },
  {
    name: "Orbe da Negação",
    category: "Artefato",
    slotsEach: 1,
    notes:
      "Indizível: absorve até 3 feitiços (máx. GD 20) e libera onda de 2d8+2 de dano Indizível.",
  },
  {
    name: "Anel do Vazio",
    category: "Artefato",
    slotsEach: 1,
    notes:
      "Indizível: cria zona de 9m de raio que nulifica feitiços e artefatos da Septarquia Elemental.",
  },
  {
    name: "Insígnia Asas de Anjo",
    category: "Artefato",
    slotsEach: 0,
    notes: "Símbolo oficial da Guilda em Hereforge; acesso a missões e descontos.",
  },
];

// ============================================================
// 27 ARCHETYPE ABILITIES (9 Pugnadores, 9 Feiticeiros, 9 Exímios)
// ============================================================
export interface ArchetypeAbilityCatalogEntry extends Omit<AbilityEntry, "id" | "source"> {
  archetype: ArchetypeId;
}

export const ARCHETYPE_ABILITIES_CATALOG: ArchetypeAbilityCatalogEntry[] = [
  // Pugnadores (9 - Seção 4.10.1)
  {
    archetype: "pugnadores",
    name: "Golpe Impactante",
    kind: "Ativa",
    costMn: "7 MN",
    description:
      "Canaliza energia mágica em sua arma, causando um impacto maior e afastando o alvo do golpe em até 5m de distância.",
  },
  {
    archetype: "pugnadores",
    name: "Força Inabalável",
    kind: "Ativa",
    costMn: "9 MN",
    description:
      "Aumenta em +1 o atributo FOR por 1d3 rodadas, elevando também o bônus de Violência em 1 nível conforme a tabela de perícias, se aplicável.",
  },
  {
    archetype: "pugnadores",
    name: "Fúria Destrutiva",
    kind: "Ativa",
    costMn: "10 MN",
    description:
      "Canaliza energia mágica pelo corpo entrando em estado de fúria; aumenta o dano de suas armas físicas em +1d base por 3 turnos em um combate.",
  },
  {
    archetype: "pugnadores",
    name: "Postura Defensiva",
    kind: "Ativa",
    costMn: "8 MN",
    prerequisite: "3 em DES ou 3 em VIT",
    description:
      "Assume uma posição defensiva, aumentando em +3 as Defesas Padrão, Esquiva e Bloqueio.",
  },
  {
    archetype: "pugnadores",
    name: "Vigor Incessante",
    kind: "Passiva",
    description:
      "Lvl. I: recupera 1d8+6 de HP ao derrotar um inimigo. Lvl. II (Lvl. 35): 1d10+8 HP. Lvl. III (Lvl. 70): 1d12+10 HP. Precisa ser escolhida apenas uma vez.",
  },
  {
    archetype: "pugnadores",
    name: "Resistência Inata",
    kind: "Passiva",
    prerequisite: "4 em VIT ou 1d6 em Fortitude",
    description: "Recebe +5 RP contra golpes físicos naturais.",
  },
  {
    archetype: "pugnadores",
    name: "Domínio de Armas",
    kind: "Passiva",
    prerequisite: "5 em INT",
    description:
      "Adquire +1d base de bônus em uma perícia de ataque com armas à escolha do jogador (Feitiço, Mira ou Violência).",
  },
  {
    archetype: "pugnadores",
    name: "Proteção Aliada",
    kind: "Passiva",
    prerequisite: "3 em CAR",
    description:
      "Fornece +15 RP para até dois aliados em curto alcance (9m) que estejam com menos de 1/4 do HP máximo.",
  },
  {
    archetype: "pugnadores",
    name: "Aprimorar Combate",
    kind: "Passiva",
    description:
      "Recebe 2d6 para distribuir entre suas perícias de ataque (Mira ou Violência). Pode ser escolhida várias vezes.",
  },

  // Feiticeiros (9 - Seção 4.10.2)
  {
    archetype: "feiticeiros",
    name: "Explosão Arcana",
    kind: "Ativa",
    costMn: "8 MN",
    description:
      "Ao acertar um feitiço crítico, pode gastar energia mágica extra para causar uma explosão do mesmo elemento, causando 2d4 de dano em uma área de 5m.",
  },
  {
    archetype: "feiticeiros",
    name: "Esfera Caótica",
    kind: "Ativa",
    costMn: "6 MN",
    description:
      "Conjura uma esfera que flutua por 9m até o inimigo, causando 2d6 de dano em área de 3m de um elemento aleatório em 1d7 (1 Água, 2 Fogo, 3 Gelo, 4 Metal, 5 Raio, 6 Natureza, 7 Vento).",
  },
  {
    archetype: "feiticeiros",
    name: "Conjuração Rápida",
    kind: "Ativa",
    costMn: "15 MN",
    description:
      "Ao lançar um feitiço duplo que normalmente exigiria 2 turnos, consegue executá-lo em apenas 1 turno.",
  },
  {
    archetype: "feiticeiros",
    name: "Escudo Septárquico",
    kind: "Ativa",
    costMn: "9 MN",
    prerequisite: "3 em MAG",
    description:
      "Cria um escudo de 10 RP que protege contra um elemento específico à escolha do usuário por 1d4 rodadas.",
  },
  {
    archetype: "feiticeiros",
    name: "Bruxaria Infinita",
    kind: "Passiva",
    description:
      "Lvl. I: recupera 1d8+6 de MN ao fim do combate. Lvl. II (Lvl. 35): 1d10+8 MN. Lvl. III (Lvl. 70): 1d12+10 MN. Precisa ser escolhida apenas uma vez.",
  },
  {
    archetype: "feiticeiros",
    name: "Erudição Mágica",
    kind: "Passiva",
    prerequisite: "3 em MAG ou 1d8 em Arcanismo",
    description:
      "Ao interagir com textos, runas ou artefatos mágicos, consegue identificar detalhes ocultos com maior facilidade.",
  },
  {
    archetype: "feiticeiros",
    name: "Barreira Mágica",
    kind: "Passiva",
    description: "Recebe +10 RP contra o primeiro feitiço ofensivo de que for alvo na cena.",
  },
  {
    archetype: "feiticeiros",
    name: "Fluxo Contínuo",
    kind: "Passiva",
    description:
      "Após conjurar um feitiço, o próximo terá seu custo de MN reduzido em -5 (se custar 5 MN ou menos, passa a custar 1 MN).",
  },
  {
    archetype: "feiticeiros",
    name: "Aprimorar Magias",
    kind: "Passiva",
    description: "Recebe 1d6+1d4 ou 1d10 em Feitiço. Pode ser escolhida várias vezes.",
  },

  // Exímios (9 - Seção 4.10.3)
  {
    archetype: "eximios",
    name: "Rastreamento Silencioso",
    kind: "Ativa",
    costMn: "5 MN",
    description:
      "Aumenta em +1d base o bônus das perícias de Exploração e Percepção para localizar rastros e pistas durante uma cena inteira.",
  },
  {
    archetype: "eximios",
    name: "Disputa Sombria",
    kind: "Ativa",
    costMn: "10 MN",
    description:
      "Faz um teste de Furtividade contra a Percepção do oponente; em sucesso, reduz em -1d base o bônus de Percepção inimiga por 1d3 rodadas.",
  },
  {
    archetype: "eximios",
    name: "Mapa Mental",
    kind: "Ativa",
    costMn: "9 MN",
    prerequisite: "3 em INT",
    description:
      "Ao entrar em uma masmorra ou local fechado, memoriza o caminho de volta para que o grupo não se perca lá dentro.",
  },
  {
    archetype: "eximios",
    name: "Tiro Explosivo",
    kind: "Ativa",
    costMn: "8 MN",
    description:
      "Ao atirar com arco ou balestra, um dos quatro primeiros projéteis (decidido em 1d4) explode causando 1d8+2 de dano (inimigos a até 3m sofrem metade).",
  },
  {
    archetype: "eximios",
    name: "Evasão Perfeita",
    kind: "Passiva",
    description:
      "Recebe +2d base em Reflexos contra ataques em área: igual à GD leva 3/4 do dano; +3 acima leva 1/2; +7 acima leva 1/4; +10 ou mais anula o dano.",
  },
  {
    archetype: "eximios",
    name: "Agilidade de Dois Gumes",
    kind: "Passiva",
    description:
      "No início do combate, antes da iniciativa, rola 1d4: 4 vai para o topo da ordem; 2 ou 3 rola normalmente; 1 vai para o último lugar sem teste.",
  },
  {
    archetype: "eximios",
    name: "Caçador de Fracos",
    kind: "Passiva",
    prerequisite: "3 em DES ou FOR, ou 1d8 em Mira ou Violência",
    description:
      "Recebe +2d base de bônus da sua arma empunhada contra inimigos com RP menor que o seu.",
  },
  {
    archetype: "eximios",
    name: "Contra-ataque Ágil",
    kind: "Passiva",
    description:
      "Sempre que esquivar de um ataque com uma reação, rola 1d4; em resultado par, realiza um ataque imediato com a arma sacada (ímpar não faz nada).",
  },
  {
    archetype: "eximios",
    name: "Aprimorar Versatilidade",
    kind: "Passiva",
    description:
      "Recebe 2d8 para distribuir entre Reflexos e Fortitude, ou entre Mira e Violência. Pode ser escolhida várias vezes.",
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
