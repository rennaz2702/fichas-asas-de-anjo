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
  // 21 Itens Comuns Oficiais (Seção 4.11, pp. 117-118) + Utilitários de Aventura
  {
    name: "Mochila de Aventureiro",
    category: "Item",
    slotsEach: 0,
    iconKey: "backpack",
    notes: "Amplia capacidade de inventário (ativa limite Aumentado).",
  },
  {
    name: "Poção de Cura",
    category: "Item",
    slotsEach: 0.5,
    iconKey: "potion-hp",
    notes: "Consumível • 15 Tálions de Prata. Recupera 1d12+2 de HP ao ser ingerida.",
  },
  {
    name: "Elixir de Mana",
    category: "Item",
    slotsEach: 0.5,
    iconKey: "potion-mn",
    notes: "Consumível • 15 Tálions de Prata. Recupera 1d12+2 de MN ao ser ingerido.",
  },
  {
    name: "Lanterna Eterna",
    category: "Item",
    slotsEach: 1,
    iconKey: "lantern",
    notes:
      "20 Florins de Bronze. Lamparina mágica que nunca se apaga (cor escolhida pelo portador); ideal para exploração no escuro.",
  },
  {
    name: "Amuleto de Cura",
    category: "Item",
    slotsEach: 0.5,
    iconKey: "amulet",
    notes:
      "Consumível (3 usos) • 25 Tálions de Prata (0,5 slot não equipado). Ao fim de cada rodada, cura 1d8+2 de HP.",
  },
  {
    name: "Kit-médico",
    category: "Item",
    slotsEach: 2,
    iconKey: "medkit",
    notes:
      "Consumível • 20 Florins de Bronze. Caixa de primeiros socorros para ajudar aliados caídos (+1d de Socorro como bônus).",
  },
  {
    name: "Capa do Silêncio",
    category: "Item",
    slotsEach: 2,
    iconKey: "cloak",
    notes:
      "180 Tálions de Prata (2 slots não equipada). Aumenta em +2d6 a GD de Percepção ou Arcanismo do adversário até movimento brusco ou ataque.",
  },
  {
    name: "Colar Elemental",
    category: "Item",
    slotsEach: 0.5,
    iconKey: "necklace",
    notes:
      "Consumível • 50 Tálions de Prata (0,5 slot não equipado). Concede +5 RP de um elemento específico por uma cena inteira.",
  },
  {
    name: "Pedra Comunicadora",
    category: "Item",
    slotsEach: 1,
    iconKey: "stone",
    notes:
      "70 Tálions de Prata (1 slot por par). Par de pedras rúnicas para comunicação a até 100m de distância.",
  },
  {
    name: "Brinco da Intuição",
    category: "Item",
    slotsEach: 0.5,
    iconKey: "earring",
    notes:
      "60 Tálions de Prata (0,5 slot por par não equipado). Concede +1d modificador de bônus em testes envolvendo Carisma.",
  },
  {
    name: "Pílula da Fúria",
    category: "Item",
    slotsEach: 0.5,
    iconKey: "pill",
    notes:
      "Consumível • 35 Tálions de Prata. Concede +2d em Violência por 1d6 rodadas (início da rodada 1d4: par atinge inimigos, ímpar ataca o ser mais próximo).",
  },
  {
    name: "Óculos de Visão Mágica",
    category: "Item",
    slotsEach: 1,
    iconKey: "glasses",
    notes: "35 Tálions de Prata. Concede +2d de bônus em Arcanismo em um raio de 15m por uma cena.",
  },
  {
    name: "Livro dos Ecos",
    category: "Item",
    slotsEach: 2,
    iconKey: "book",
    notes:
      "60 Tálions de Prata. Ao abrir, grava até três frases ditas em um raio de 5m e pode reproduzir o som para enganar ou despistar.",
  },
  {
    name: "Pó dos Sonhos",
    category: "Item",
    slotsEach: 1,
    iconKey: "powder",
    notes:
      "Consumível • 55 Tálions de Prata. Lançado sobre um alvo, exige Fortitude GD 25; se falhar, adormece por 1d6 rodadas.",
  },
  {
    name: "Cristal Efêmero",
    category: "Item",
    slotsEach: 1,
    iconKey: "crystal",
    notes:
      "Consumível • 70 Tálions de Prata. Dissolve-se ao toque e aumenta em +1d base de dano os feitiços da Septarquia Elemental.",
  },
  {
    name: "Elixir do Refúgio",
    category: "Item",
    slotsEach: 0.5,
    iconKey: "elixir",
    notes:
      "Consumível • 95 Tálions de Prata. Líquido dourado que envolve o corpo e concede 10 RP por 1d3 rodadas.",
  },
  {
    name: "Pergaminho da Purificação",
    category: "Item",
    slotsEach: 1,
    iconKey: "scroll",
    notes:
      "Consumível • 110 Tálions de Prata. Papiro que se desfaz em pó dissipando más condições (exceto Morrendo e Desmaiado).",
  },
  {
    name: "Bracelete da Firmeza",
    category: "Item",
    slotsEach: 1,
    iconKey: "bracer",
    notes:
      "65 Tálions de Prata (1 slot por par não equipado). Emite brilho dourado e concede +1d de bônus na perícia Fortitude.",
  },
  {
    name: "Talismã do Ritmo",
    category: "Item",
    slotsEach: 0.5,
    iconKey: "talisman",
    notes:
      "Consumível • 85 Tálions de Prata. Caixa que se consome ao abrir e aumenta o deslocamento em +5 por 3 rodadas.",
  },
  {
    name: "Granada de Fumaça Negra",
    category: "Item",
    slotsEach: 0.5,
    iconKey: "smoke",
    notes:
      "Consumível • 45 Tálions de Prata. Solta fumaça por 1d3 rodadas, permitindo fuga com +2d de bônus em Furtividade.",
  },
  {
    name: "Lente do Observador",
    category: "Item",
    slotsEach: 0.5,
    iconKey: "lens",
    notes:
      "35 Tálions de Prata (0,5 slot não equipado). Monóculo prateado que detecta detalhes ocultos (+2d de bônus em Percepção).",
  },
  {
    name: "Anel do Protetor",
    category: "Item",
    slotsEach: 0.5,
    iconKey: "ring",
    notes:
      "75 Tálions de Prata (0,5 slot não equipado). Sempre que o portador protege um aliado, concede +1 em DEF de Bloqueio.",
  },
  {
    name: "Bálsamo do Peregrino",
    category: "Item",
    slotsEach: 1,
    iconKey: "balm",
    notes:
      "Consumível • 55 Florins de Bronze. Unguento tradicional que reduz em -1 nível a condição Exausto.",
  },
  {
    name: "Antídoto Universal",
    category: "Item",
    slotsEach: 1,
    iconKey: "potion-antidote",
    notes: "Remove a condição Envenenado.",
  },
  {
    name: "Kit de Alquimia",
    category: "Item",
    slotsEach: 3,
    iconKey: "alchemy",
    notes: "+1d6 em Alquimia. Permite preparar poções e reagentes em viagem.",
  },
  {
    name: "Kit de Ferramentas de Engenharia",
    category: "Item",
    slotsEach: 2,
    iconKey: "tools",
    notes: "+1d6 em Engenharia de ação. Chaves, engrenagens e pinças.",
  },
  {
    name: "Gazua",
    category: "Item",
    slotsEach: 1,
    iconKey: "lockpick",
    notes: "+1d6 em Ladinagem. Para abrir fechaduras e desarmar armadilhas.",
  },
  {
    name: "Corda de Cânhamo (15m)",
    category: "Item",
    slotsEach: 1,
    iconKey: "rope",
    notes: "Resistente para escaladas e travessias.",
  },
  {
    name: "Tocha",
    category: "Item",
    slotsEach: 3,
    iconKey: "torch",
    notes:
      "Ilumina ambientes por até 3 cenas consecutivas; uma vez apagada, não acende e precisa gastar outra. Ocupa 3 de espaço e cada unidade utilizada deixa 1 slot vazio no inventário.",
  },
  {
    name: "Ração de Viagem (3 dias)",
    category: "Item",
    slotsEach: 1,
    iconKey: "ration",
    notes: "Alimento seco que evita Exaustão em jornadas.",
  },
  {
    name: "Cantil de Água",
    category: "Item",
    slotsEach: 1,
    iconKey: "canteen",
    notes: "Reservatório essencial em regiões áridas.",
  },
  {
    name: "Saco de Dormir",
    category: "Item",
    slotsEach: 2,
    iconKey: "bedroll",
    notes: "Garante descanso adequado ao ar livre.",
  },
  {
    name: "Luneta de Bronze",
    category: "Item",
    slotsEach: 1,
    iconKey: "lens",
    notes: "Auxilia Percepção e Exploração a longa distância.",
  },
  {
    name: "Algema de Ferro",
    category: "Item",
    slotsEach: 1,
    iconKey: "shackle",
    notes: "Aplica condição Restrito em alvos imobilizados.",
  },

  // 4 Armaduras Oficiais (Seção 4.11, p. 119)
  {
    name: "Cota de Malha",
    category: "Armadura",
    slotsEach: 4,
    iconKey: "armor-chain",
    notes:
      "120 Tálions de Prata • Concede 5 RP contra ataques físicos. Receita: 200 anéis de aço e 4 tiras de couro.",
  },
  {
    name: "Armadura de Placas",
    category: "Armadura",
    slotsEach: 6,
    iconKey: "armor-plate",
    notes:
      "200 Tálions de Prata • Concede 10 RP contra golpes físicos, diminuindo deslocamento em -3m. Receita: 6 placas de aço forjado e 4 tiras de couro.",
  },
  {
    name: "Armadura de Ossos",
    category: "Armadura",
    slotsEach: 6,
    iconKey: "armor-bone",
    notes:
      "350 Tálions de Prata • Concede 15 RP contra golpes físicos, -5m deslocamento e +1d em Intimidação. Receita: 10 ossos de criatura grande e 2 tiras de couro.",
  },
  {
    name: "Armadura de Escamas de Dragão",
    category: "Armadura",
    slotsEach: 5,
    iconKey: "armor-dragon",
    notes:
      "500 Tálions de Prata • Concede 20 RP contra golpes físicos e mágicos (Septarquia ou Ruptura Absoluta). Receita: 4 escamas de dragão, 2 ossos de dragão e 2 tiras de couro.",
  },

  // 3 Escudos Oficiais (Seção 4.11, pp. 119-120)
  {
    name: "Escudo de Madeira",
    category: "Escudo",
    slotsEach: 2,
    iconKey: "shield-wood",
    notes:
      "100 Tálions de Prata • Concede +3 DEF contra ataques físicos. Receita: 5 tábuas de madeira, 2 tiras de couro e 15 pregos.",
  },
  {
    name: "Escudo Torre",
    category: "Escudo",
    slotsEach: 4,
    iconKey: "shield-tower",
    notes:
      "140 Tálions de Prata • Concede +5 DEF contra golpes físicos e projéteis; diminui DES em -1 e -5 em deslocamento. Receita: 6 placas de madeira, 2 reforços de aço e 20 pregos.",
  },
  {
    name: "Escudo Espinhoso",
    category: "Escudo",
    slotsEach: 3,
    iconKey: "shield-spiked",
    notes:
      "220 Tálions de Prata • Concede +7 DEF contra golpes físicos e causa 3d6 de dano se o portador revidar. Receita: 4 placas de aço, 6 espinhos de ferro e tiras de couro.",
  },

  // 3 Flechas Oficiais (Seção 4.11, p. 120)
  {
    name: "Flechas Comuns (10)",
    category: "Munição",
    slotsEach: 1,
    ammoPerPack: 10,
    ammoUsed: 0,
    iconKey: "arrow-common",
    notes:
      "15 Tálions (10 flechas = 1 slot) • Alcance médio (17m). Receita: gravetos, ferro e penas.",
  },
  {
    name: "Flecha Élfica (10)",
    category: "Munição",
    slotsEach: 1,
    ammoPerPack: 10,
    ammoUsed: 0,
    iconKey: "arrow-elven",
    notes:
      "55 Tálions (10 flechas = 1 slot) • Alcance longo (30m); aumento significativo no acerto crítico. Receita: aço em espiral e pena de pombas brancas.",
  },
  {
    name: "Flecha Sibilante (10)",
    category: "Munição",
    slotsEach: 1,
    ammoPerPack: 10,
    ammoUsed: 0,
    iconKey: "arrow-whistling",
    notes:
      "95 Tálions (10 flechas = 1 slot) • Alcance médio (17m); alvo atingido faz Coragem GD 25 ou passa 1d3 rodadas paralisado. Receita: madeira de lei, penas de corvos negros e aço furado.",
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
      "Lança de Maré",
      15,
      "4 MN",
      "Ação – Padrão | Alcance – 9m distância | Dano – 1d12+2 de Água | Reúne um pequeno fluxo de água na palma da mão e o dispara como uma lança líquida de alta pressão.",
    ],
    [
      "Dilúvio Cortante",
      15,
      "9 MN",
      "Ação – Padrão | Alcance – 7m distância | Dano – 2d4+4 de Água | Invoca diversas lâminas de água, que giram ao redor do usuário antes de serem lançadas no inimigo.",
    ],
    [
      "Couraça Serena",
      15,
      "7 MN",
      "Ação – Padrão | Alcance – Pessoal / Toque | Proteção – +5 RP a golpes físicos | Uma camada de água envolve o braço não dominante do alvo (usuário ou um aliado), criando escudo.",
    ],
    [
      "Resfriamento Revitalizante",
      15,
      "6 MN",
      "Ação – Padrão | Alcance – 5m raio | Cura – 1d8+2 | Uma névoa suave que regenera as feridas superficiais do alvo.",
    ],
    [
      "Purificação Límpida",
      15,
      "3 MN",
      "Ação – Livre | Alcance – 9m distância/profundidade | Purifica toda a água no alcance do feitiço, tornando-a potável.",
    ],
    [
      "Jato Turbilhonante",
      20,
      "12 MN",
      "Ação – Padrão | Alcance – 13m distância | Dano – 3d6 de Água | Lança um jato de água pressurizada, derrubando o alvo caso o teste de Fortitude (GD do Feitiço) falhe.",
    ],
    [
      "Garras Abissais",
      20,
      "19 MN",
      "Ação – Completa | Alcance – 12m raio | Dano – 2d10+4 de Água | Em um raio curto, surgem garras feitas de água do chão ou da superfície mais próxima. Para evitar, o alvo faz um teste de Reflexos (GD Feitiço).",
    ],
    [
      "Armadura de Correnteza",
      20,
      "14 MN",
      "Ação – Movimento | Alcance – Pessoal / Toque | Proteção – +15 RP a golpes físicos | Uma camada protetora de água que flui ao redor do conjurador ou do alvo selecionado. Uma cena inteira.",
    ],
    [
      "Corrente Vitalizante",
      20,
      "17 MN",
      "Ação – Padrão | Alcance – 10m raio | Cura – 2d6+4 | Invoca correntes de água que restauram a saúde de todos os aliados em um raio de 9m. Aqueles que estão com alguma condição negativa jogam 1d4, valor par retira essa condição.",
    ],
    [
      "Espelho d’ Água",
      20,
      "15 MN",
      "Ação – Padrão | Alcance – 14m distância | Uma superfície ilusória para confundir os inimigos, replicando sons e imagens. Feitiço sustentado.",
    ],
    [
      "Escamas de Leviatã",
      25,
      "26 MN",
      "Ação – Padrão | Alcance – 19m distância | Dano – 4d8+4 de Água | Grandes arcos de água giratória surgem ao redor do usuário, assumindo a forma de lâminas curvas, como um leviatã.",
    ],
    [
      "Sepultura em Tsunami",
      25,
      "30 MN",
      "Ação – Completa | Alcance – 24m distância | Dano – 4d12 de Água | Invoca densa massa de água que se fecha ao inimigo (Reflexos GD 50 evita), prendendo-o por 1d4 rodadas, leva dano contínuo. Feitiço sustentado.",
    ],
    [
      "Bastilha Abissal",
      25,
      "27 MN",
      "Ação – Padrão | Alcance – 10m altura e 18m largura | Proteção – +25 RP geral | 3 rodadas | Muralha semicircular extremamente de água compacta, cujo ergue-se diante do usuário e seus aliados, protegendo-os de golpes gerais.",
    ],
    [
      "Sopro Primordial",
      25,
      "27 MN",
      "Ação – Padrão | Alcance – Pessoal / Toque | Cura – 4d8+4 por 1d4 rodadas | Canaliza água límpida e ancestral, restaurando a saúde de um aliado ou de si mesmo de forma contínua.",
    ],
    [
      "Caminho da Maré",
      25,
      "24 MN",
      "Ação – Movimento | Alcance – 18m raio | Manipula a umidade do ambiente, concede +5 no deslocamento dos aliados na área do feitiço. Uma cena.",
    ],
    [
      "Julgamento Oceânico",
      30,
      "37 MN",
      "Ação – Padrão | Alcance – 36m distância | Dano – 8d8+2 de Água | Invoca uma colossal torrente de água que se ergue do solo, assumindo a forma de uma enorme serpente, atacando de forma brutal.",
    ],
    [
      "Vórtice Abissal",
      30,
      "45 MN",
      "Ação – Completa | Alcance – 35m raio | Dano – 14d6+6 de Água | Poderoso redemoinho se forma ao redor de um ponto escolhido, atingindo até os aliados dentro desse raio. Reflexos GD 45 reduz dano pela metade.",
    ],
    [
      "Égide Marítima",
      30,
      "37 MN",
      "Ação – Padrão | Alcance – Pessoal | Proteção – +40 RP a danos gerais | Uma armadura completa, brilhando em branco e azul escuro, com detalhes dourados, protegendo o usuário de todo tipo de dano existente.",
    ],
    [
      "Chuva Vital",
      30,
      "38 MN",
      "Ação – Padrão | Alcance – 20m raio | Cura – 6d10+4 | Uma chuva curativa, que regenera todos os aliados presentes no raio de alcance do feitiço por 3 rodadas.",
    ],
    [
      "Chamado das Correntes",
      30,
      "36 MN",
      "Ação – Padrão | Alcance – 26m raio | Manipula grande volume de água no raio do feitiço, abrindo caminhos ou secando lagoas.",
    ],
  ]),
  // FOGO (20)
  ...buildSpells("fogo", [
    [
      "Faísca Incandescente",
      15,
      "4 MN",
      "Ação – Padrão | Alcance – 9m distância | Dano – 2d4+2 de Fogo | Concentra chamas em sua mão, lançando essa energia com a ponta dos seus dedos. Em caso de crítico para Feiticeiros, incendeia o alvo, 1d6 de dano por rodada.",
    ],
    [
      "Mandíbula da Brasa",
      15,
      "8 MN",
      "Ação – Completa | Alcance – 6m raio | Dano – 1d10+4 de Fogo | Chama densa que se molda em uma mandíbula animalesca de fogo, avançando em apenas um inimigo. Reflexos GD do Feitiço evita.",
    ],
    [
      "Escudo Ígneo",
      15,
      "7 MN",
      "Ação – Padrão | Alcance – Pessoal / Toque | Proteção – +5 RP a golpes físicos | Um escudo que não queima o usuário, mas sim quem o ataca fisicamente, causando 1d4 de dano.",
    ],
    [
      "Calor Revigorante",
      15,
      "5 MN",
      "Ação – Movimento | Alcance – Pessoal / Toque | Cura – 1d6+2 | Chama suave que envolve o corpo do alvo ao toque, acelerando a cicatrização com um calor confortável.",
    ],
    [
      "Tocha do Peregrino",
      15,
      "6 MN",
      "Ação – Livre | Alcance – 5m raio | Cria uma chama que navega ao lado ou na mão do usuário, iluminando locais. Feitiço sustentado.",
    ],
    [
      "Dardo Solar",
      20,
      "14 MN",
      "Ação – Padrão | Alcance – 14m distância | Dano – 3d6 de Fogo | Comprime energia para o tamanho de um dardo luminoso, deixando o alvo com um mal-estar, ou seja, -1d base bônus em qualquer perícia.",
    ],
    [
      "Bola de Fogo",
      20,
      "18 MN",
      "Ação – Padrão | Alcance – 12m raio | Dano – 2d8+8 de Fogo | Explode ao contato com o alvo, causando dano moderado em um raio de 9m, podendo atingir aliados. Reflexos GD Feitiço reduz dano metade.",
    ],
    [
      "Proteção da Labareda",
      20,
      "17 MN",
      "Ação – Completa | Alcance – 8m altura e 5m largura | Proteção – +15 RP contra projéteis | Uma parede vertical feita de chamas surge, protegendo o usuário e os aliados atrás dela contra flechas.",
    ],
    [
      "Chama Restauradora",
      20,
      "16 MN",
      "Ação – Padrão | Alcance – 9m raio | Cura – 2d8+2 | Uma aura de fogo busca as feridas do alvo, e amarrando como se fosse um laço, restaura e cicatriza o alvo.",
    ],
    [
      "Olho da Brasa",
      20,
      "15 MN",
      "Ação – Padrão | Alcance – 20m raio | Pequena brasa flutuante que é enviada para observar áreas, iluminando de forma discreta, enquanto transmite imagens para o usuário.",
    ],
    [
      "Serpentes das Cinzas",
      25,
      "26 MN",
      "Ação – Padrão | Alcance – 18m distância do usuário | Dano – 4d8+8 de Fogo | Das mãos do usuário surgem duas correntes de fogo em forma sinuosa, se movendo como serpentes vivas. Feitiço sustentado.",
    ],
    [
      "Chuva de Meteoros",
      25,
      "31 MN",
      "Ação – Completa | Alcance – 22m raio | Dano – 4d12+5 de Fogo | Uma série de meteoros flamejantes caem sobre os inimigos em uma área mediana. Reflexos GD Feitiço reduz dano pela metade.",
    ],
    [
      "Bastilha da Caldeira",
      25,
      "27 MN",
      "Ação – Completa | Alcance – 10m altura e 18m largura | Proteção – +25 RP geral | 3 rodadas | Uma barreira em formato de semicírculo é formada através de um fogo denso diante do usuário e seus aliados, protegendo-os de golpes gerais.",
    ],
    [
      "Cura das Cinzas",
      25,
      "28 MN",
      "Ação – Padrão | Alcance – 18m raio | Cura – 4d10+4 | As cinzas presentes no campo de batalha emergem, envolvendo os aliados do usuário dentro da área.",
    ],
    [
      "Braseiro do Vigia",
      25,
      "25 MN",
      "Ação – Movimento | Alcance – 16m distância do usuário | Cria um foco de fogo estável, servindo como um vigilante arcano. Feitiço sustentado.",
    ],
    [
      "Veredito Solar",
      30,
      "38 MN",
      "Ação – Padrão | Alcance – 20m raio | Dano – 10d6+6 de Fogo | Erguendo as mãos para o céu, o usuário convoca uma esfera parecida com o sol, que ao ser lançada em um alvo, carboniza tudo em seu alcance.",
    ],
    [
      "Fornalha Aberta",
      30,
      "48 MN",
      "Ação – Completa | Alcance – 36m raio | Dano – 10d8+10 de Fogo | O usuário atira uma flecha feita de fogo, queimando tudo no alcance por três rodadas. Sustentado.",
    ],
    [
      "Coroa de Cinzas",
      30,
      "40 MN",
      "Ação – Padrão | Alcance – Pessoal | Proteção – +40 RP a danos gerais | Uma coroa feita de cinzas que aparece sob a cabeça do usuário, expandindo-se pelo seu corpo, criando uma armadura inteira de cinzas.",
    ],
    [
      "Cura Ígnea",
      30,
      "41 MN",
      "Ação – Padrão | Alcance – 22m raio | Cura – 6d8+6 | Uma chama dourada se manifesta no peito dos aliados no alcance do feitiço, pulsando como um coração.",
    ],
    [
      "Inferno Ilusório",
      30,
      "37 MN",
      "Ação – Padrão | Alcance – 28m raio | O conjurador cria imagens ilusórias de fogo para confundir inimigos em combates ou cenas furtivas. Feitiço sustentado.",
    ],
  ]),
  // GELO (20)
  ...buildSpells("gelo", [
    [
      "Fragmento Gélido",
      15,
      "5 MN",
      "Ação – Padrão | Alcance – 9m distância | Dano – 1d8+2 de Gelo | Usuário gera uma agulha de gelo em sua mão, e a lança no alvo. É necessário um teste de Fortitude GD 18, se falhar, -2 deslocamento na cena inteira.",
    ],
    [
      "Rajada Glacial",
      15,
      "8 MN",
      "Ação – Padrão | Alcance – 6m raio | Dano – 3d4+4 de Gelo | Uma corrente de vento frio carregado de cristais surge da mão do usuário, atingindo os inimigos na área.",
    ],
    [
      "Escudo do Gelo Nórdico",
      15,
      "7 MN",
      "Ação – Padrão | Alcance – Pessoal / Toque | Proteção – +5 RP a golpes físicos | Um escudo sólido de gelo forma-se no braço não dominante do usuário, ou do alvo do feitiço.",
    ],
    [
      "Toque Refrescante",
      15,
      "6 MN",
      "Ação – Movimento | Alcance – Pessoal / Toque | Cura – 1d6+2 | O usuário toca o corpo de até três alvos com as suas mãos cobertas de gelo, causando uma sensação de frio confortável, curando-os.",
    ],
    [
      "Passo da Nevasca",
      15,
      "4 MN",
      "Ação – Completa | Alcance – 8m raio | Manipula o gelo e a neve que está ao redor, criando uma superfície escorregadia para dificultar perseguições ou retardar inimigos.",
    ],
    [
      "Estilhaço Boreal",
      20,
      "19 MN",
      "Ação – Padrão | Alcance – 14m distância | Dano – 4d6+4 de Gelo | Gera um enorme fragmento de gelo que ao dispará-lo, se divide em diversos estilhaços, atingindo até aliados na área de alcance do feitiço.",
    ],
    [
      "Prisão da Geada",
      20,
      "16 MN",
      "Ação – Padrão | Alcance – 16m raio | Correntes de gelo surgem do chão ao redor do inimigo, envolvendo seus membros, aprisionando-o. Fortitude GD Feitiço escapa. Reflexos GD 25 evita.",
    ],
    [
      "Parede de Neve",
      20,
      "17 MN",
      "Ação – Completa | Alcance – 8m altura e 12m largura | Proteção – +15 RP a danos gerais | Uma parede feita de neve inteiramente, subindo como um muro, protegendo o usuário e seus aliados.",
    ],
    [
      "Sereno de Neve",
      20,
      "18 MN",
      "Ação – Padrão | Alcance – 12m raio | Cura – 2d10+2 | Flocos de neves mágicos começam a cair suavemente ao redor do alvo. Ao tocar o corpo, os flocos dissolvem numa energia fria que reduz inflamações e ferimentos maiores.",
    ],
    [
      "Caminhada Congelada",
      20,
      "15 MN",
      "Ação – Movimento | Alcance – Pessoal / Toque | Permite ao usuário ou alvo andar sem deslizar sobre superfícies congeladas. Feitiço sustentado.",
    ],
    [
      "Tempestade de Gelo",
      25,
      "25 MN",
      "Ação – Padrão | Alcance – 24m distância | Dano – 6d6+6 de Gelo | Uma lança com fissuras de gelo puro é formada e jogada no alvo. Reflexos GD Feitiço evita.",
    ],
    [
      "Nevasca Uivante",
      25,
      "31 MN",
      "Ação – Completa | Alcance – 28m raio | Dano – 5d10+8 de Gelo | Um círculo onde todos os inimigos são atingidos por uma nevasca furiosa que uiva como um lobo ártico. Fortitude GD Feitiço reduz metade.",
    ],
    [
      "Bastilha Invernal",
      25,
      "27 MN",
      "Ação – Completa | Alcance – 10m altura e 18m largura | Proteção – +25 RP geral | 3 rodadas | Uma muralha em forma de semicírculo que se ergue com neve e gelo, protegendo todos de golpes gerais.",
    ],
    [
      "Essência da Geada",
      25,
      "28 MN",
      "Ação – Padrão | Alcance – 17m distância | Cura – 4d8+4 | Uma corrente de gelo translúcido percorre o ar, envolvendo o corpo de até três alvos, e se dissolvendo em energia curativa.",
    ],
    [
      "Sopro Ártico",
      25,
      "26 MN",
      "Ação – Padrão | Alcance – 24m raio | Um vento congelante que reduz o deslocamento inimigo em -5m dentro de uma área de 12m. Coragem GD Feitiço evita. Feitiço sustentado.",
    ],
    [
      "Trono da Geleira",
      30,
      "38 MN",
      "Ação – Completa | Alcance – 28m raio | Dano – 5d12+6 de Gelo | Ergue-se uma formação enorme de gelo que se fecha ao redor do inimigo como as presas de um monstro. Fortitude GD Feitiço reduz metade.",
    ],
    [
      "Avalanche Implacável",
      30,
      "43 MN",
      "Ação – Padrão | Alcance – 30m raio | Dano – 11d8+2 de Gelo | Invoca uma avalanche que soterra os inimigos em uma área de 30m. Fortitude GD Feitiço reduz metade.",
    ],
    [
      "Couraça do Monarca",
      30,
      "38 MN",
      "Ação – Padrão | Alcance – Pessoal | Proteção – +40 RP a danos gerais | Placas de gelo profundo se formam sobre o corpo do usuário, encaixando como uma armadura antiga forjada pela própria geada.",
    ],
    [
      "Aura do Ártico",
      30,
      "40 MN",
      "Ação – Completa | Alcance – 20m raio | Cura – 8d12+10 | Uma aurora boreal pulsa dentro do alcance por 1d3 rodada, curando os aliados. Feitiço sustentado.",
    ],
    [
      "Sentinela de Gelo",
      30,
      "39 MN",
      "Ação – Movimento | Alcance – 20m distância do usuário | Gera uma estátua de gelo que permanece imóvel. Reage ao movimento ou presença de criaturas, emitindo um estalo que alerta o usuário.",
    ],
  ]),
  // METAL (20)
  ...buildSpells("metal", [
    [
      "Rebite Cinético",
      15,
      "4 MN",
      "Ação – Padrão | Alcance – 7m distância | Dano – 1d6+4 de Metal | O usuário condensa várias partículas metálicas no ambiente ou componentes que carrega, atirando no alvo. Fortitude GD Feitiço reduz metade.",
    ],
    [
      "Corrente Constrita",
      15,
      "7 MN",
      "Ação – Completa | Alcance – 8m raio | Dano – 1d8+6 de Metal | Segmentos metálicos que surgem do chão se juntam, formando uma corrente viva, que está agora nas mãos do usuário. Recebe +1d base em Mira. 1 cena.",
    ],
    [
      "Escudo de Liga Rígida",
      15,
      "7 MN",
      "Ação – Padrão | Alcance – Pessoal / Toque | Proteção – +10 RP a golpes físicos | Um escudo circular feito completamente por metal bruto, gerado no braço não dominante do usuário.",
    ],
    [
      "Pulso da Reforja",
      15,
      "8 MN",
      "Ação – Padrão | Alcance – 6m raio | Cura – 1d6+2 | Inspirado no princípio da forja, o usuário canaliza energia metálica para “reajustar” o corpo de até três alvos dentro da área.",
    ],
    [
      "Tocha do Ferralume",
      15,
      "5 MN",
      "Ação – Movimento | Alcance – 4m raio | Desperta partículas de metal, fazendo-as brilhar e iluminar as áreas onde passa. Feitiço sustentado.",
    ],
    [
      "Rajada de Lâminas",
      20,
      "14 MN",
      "Ação – Padrão | Alcance – 12m distância | Dano – 2d6+6 de Metal | Um líquido prateado ronda o usuário, e dele surge diversas lâminas que atiram em direção ao alvo. Fortitude GD Feitiço reduz metade.",
    ],
    [
      "Martelo Magnético",
      20,
      "19 MN",
      "Ação – Completa | Alcance – 16m distância | Dano – 3d8+4 de Metal | Um grande martelo é gerado, e caso tenha sucesso em um 2º teste de Feitiço, pode puxar um alvo com itens de metal, funciona com ferronianos.",
    ],
    [
      "Armadura Real",
      20,
      "16 MN",
      "Ação – Completa | Alcance – Pessoal / Toque | Proteção – +20 RP a danos gerais | O usuário é coberto por uma armadura parecida com a realeza de origem da região, protegendo-o de golpes físicos, flechas e feitiços elementais.",
    ],
    [
      "Alma do Ferro",
      20,
      "17 MN",
      "Ação – Padrão | Alcance – 14m raio | Cura – 2d6+2 | O ferro presente no sangue do alvo é estimulado, se tornando mais regenerativo, +3 nas DEFs.",
    ],
    [
      "Orbe Condutor",
      20,
      "15 MN",
      "Ação – Movimento | Alcance – 12m raio | Uma pequena esfera de metal que vaga analisando o ambiente. Algo sai do controle, e ela alerta o usuário.",
    ],
    [
      "Veredito da Bigorna",
      25,
      "25 MN",
      "Ação – Padrão | Alcance – 24m raio | Dano – 5d8+4 de Metal | Pesada massa metálica que se forma acima do alvo como uma grande bigorna espectral. Reflexos GD Feitiço evita, ou, Fortitude GD Feitiço reduz metade, apenas uma das opções.",
    ],
    [
      "Estilhaço do Aço",
      25,
      "30 MN",
      "Ação – Padrão | Alcance – 28m distância | Dano – 8d6+8 de Metal | Diversos fragmentos de metal voam em alta velocidade contra o alvo. Reflexos GD Feitiço reduz metade.",
    ],
    [
      "Bastilha do Ferro Antigo",
      25,
      "27 MN",
      "Ação – Completa | Alcance – 10m altura e 18m largura | Proteção – +30 RP geral | 1d3 rodadas | Uma muralha em forma de semicírculo que se ergue com metal rígido, protegendo todos de golpes gerais.",
    ],
    [
      "Fortalecimento Mineral",
      25,
      "26 MN",
      "Ação – Padrão | Alcance – Pessoal / Toque | Cura – 2d12+2 | O usuário do feitiço gera algumas pedras com minerais em sua mão, e passando elas em até três alvos, cura-os ao toque.",
    ],
    [
      "Sentido Metálico",
      25,
      "25 MN",
      "Ação – Movimento | Alcance – 22m raio | A sua percepção arcana se torna absoluta, e itens metálicos são identificados ao longe. Feitiço sustentado.",
    ],
    [
      "Coroa das Mil Lâminas",
      30,
      "46 MN",
      "Ação – Completa | Alcance – 30m raio | Dano – 9d8+8 de Metal | Dezenas de lâminas se formam ao seu redor como uma coroa, e com um gesto, elas disparam em sequência no alvo.",
    ],
    [
      "Mandato do Colosso",
      30,
      "55 MN",
      "Ação – Padrão | Alcance – 38m raio | Dano – 12d12 de Metal | Surge do solo a forma de um gigantesco braço metálico, como um membro de um titã. A mão ataca o alvo ou o chão. Dano dobrado caso ataque o solo.",
    ],
    [
      "Égide do Imperador",
      30,
      "38 MN",
      "Ação – Padrão | Alcance – Pessoal | Proteção – +45 RP a danos gerais | Placas metálicas densas se formam no usuário, protegendo-o de golpes em geral.",
    ],
    [
      "Núcleo de Titânio",
      30,
      "39 MN",
      "Ação – Padrão | Alcance – 24m raio | Cura – 5d12+12 | Energia mágica adentra o corpo dos alvos, tornando o coração um metal resistente, pulsando e regenerando.",
    ],
    [
      "Magnetismo",
      30,
      "37 MN",
      "Ação – Padrão | Alcance – 23m raio | Permite controlar e mover grandes objetos metálicos, criando obstáculos ou armas improvisadas. Feitiço sustentado.",
    ],
  ]),
  // NATUREZA (20)
  ...buildSpells("natureza", [
    [
      "Espinho do Bosque",
      15,
      "4 MN",
      "Ação – Padrão | Alcance – 6m distância | Dano – 2d4+2 de Natureza | Espinho vegetal rígida brota do chão, semelhante a uma roseira, disparando-se contra o inimigo.",
    ],
    [
      "Lianas Afiadas",
      15,
      "9 MN",
      "Ação – Padrão | Alcance – 9m distância | Dano – 1d10+1d6 / 1d3 rodadas | Vinhas que chicoteiam e arranham o alvo, e ao rodar 1d3, o valor que cair define quantas rodadas o alvo ficará preso. Atletismo GD Feitiço anula.",
    ],
    [
      "Escudo da Casca Antiga",
      15,
      "7 MN",
      "Ação – Movimento | Alcance – Pessoal / Toque | Proteção – +5 RP a golpes físicos | Uma placa de madeira semelhante a uma casa de árvore, em formato circular, crescendo no braço não dominante do usuário.",
    ],
    [
      "Seiva Restauradora",
      15,
      "8 MN",
      "Ação – Padrão | Alcance – 5m raio | Cura – 2d6 | Energia vital em formato de seiva escorre do braço do usuário, e ao ser derramada no chão, cria uma área de cura para todos os aliados.",
    ],
    [
      "Sussurro das Folhas",
      15,
      "5 MN",
      "Ação – Livre | Alcance – 7m raio | Desperta as plantas ao redor, e folhas reagem ao movimento, revelando posições escondidas.",
    ],
    [
      "Raízes Agressivas",
      20,
      "14 MN",
      "Ação – Padrão | Alcance – 14m distância | Dano – 3d4+6 de Natureza | Raízes atacam o alvo, podendo envenená-lo por 1d4 rodadas, cada rodada causa 1d6 de dano. Fortitude GD Feitiço reduz veneno pela metade.",
    ],
    [
      "Jardim Predador",
      20,
      "19 MN",
      "Ação – Completa | Alcance – 18m raio | Dano – 2d12+4 de Natureza | Plantas carnívoras são geradas em uma área onde o usuário deseja, atacando os inimigos dentro dela. Reflexos GD Feitiço reduz metade.",
    ],
    [
      "Barreira de Vinhas",
      20,
      "15 MN",
      "Ação – Movimento | Alcance – 4m altura e 8m largura | Proteção – +15 RP a danos gerais | Vinhas surgem do solo, gerando uma barreira que protege o usuário e os aliados de forma eficiente.",
    ],
    [
      "Broto da Renovação",
      20,
      "17 MN",
      "Ação – Padrão | Alcance – Pessoal / Toque | Cura – 2d6+4 | Um pequeno broto surge na ferida do alvo, e se entrelaçando a ferida, se dissipa em energia mágica, recuperando saúde.",
    ],
    [
      "Passos da Floresta",
      20,
      "16 MN",
      "Ação – Padrão | Alcance – Pessoal / Toque | Harmoniza o corpo do alvo com a natureza ao redor, silenciando sons. +1d base em Furtividade.",
    ],
    [
      "Colmeia Selvagem",
      25,
      "26 MN",
      "Ação – Completa | Alcance – 22m raio | Dano – 4d10+5 de Natureza | Um tronco oco surge do solo e se rompe, gerando um enxame de insetos como abelha e vespas espirituais. Fortitude GD Feitiço reduz metade.",
    ],
    [
      "Explosão de Esporos",
      25,
      "30 MN",
      "Ação – Padrão | Alcance – 28m raio | Dano – 5d10+6 de Natureza | Esporos venenosos que explodem na área do feitiço. Em caso de crítico, o dano de veneno após a explosão se torna contínuo por 1d3 rodadas, causando 1d10+2 por rodada.",
    ],
    [
      "Bastilha de Troncos",
      25,
      "27 MN",
      "Ação – Completa | Alcance – 10m altura e 18m largura | Proteção – +25 RP geral | 3 rodadas | Uma muralha em forma de semicírculo que se ergue com troncos e cascos, protegendo todos de golpes gerais.",
    ],
    [
      "Coração Verdejante",
      25,
      "29 MN",
      "Ação – Padrão | Alcance – 20m raio | Cura – 8d4+2 | Uma energia de cor verde pulsa sobre o peito dos alvos dentro da área, como o brotar de uma nova vida.",
    ],
    [
      "Perícia Florestal",
      25,
      "26 MN",
      "Ação – Movimento | Alcance – 16m raio | O usuário faz com que plantas criem obstáculos no caminho, causa -1d base de bônus no adversário.",
    ],
    [
      "Fúria do Bosque",
      30,
      "37 MN",
      "Ação – Completa | Alcance – 30m raio | Dano – 10d6+5 de Natureza | Invoca a força da floresta, onde árvores, vinhas e outras criaturas da natureza atacam de forma coordenada os inimigos. Feitiço sustentado.",
    ],
    [
      "Enredamento Mortal",
      30,
      "42 MN",
      "Ação – Padrão | Alcance – 36m raio | Dano – 7d12+6 de Natureza | Vinhas colossais e rígidas prendem e machucam até cinco alvos. Fortitude GD Feitiço evita.",
    ],
    [
      "Corpo Enraizado",
      30,
      "39 MN",
      "Ação – Padrão | Alcance – Pessoal | Proteção – +40 RP a danos gerais | Raízes e outros tipos de planta agem sozinhas, envolvendo o corpo do usuário, protegendo-o.",
    ],
    [
      "Renovação da Vida",
      30,
      "38 MN",
      "Ação – Padrão | Alcance – 22m raio | Cura – 10d12+20 | Pólen é espalhado por um raio de 25m, curando todos os aliados e removendo qualquer condição negativa.",
    ],
    [
      "Gênese",
      30,
      "45 MN",
      "Ação – Completa | Alcance – 15m raio | Uma pequena floresta, que é uma área segura, ou seja, só seres que o usuário considera como aliados podem entrar. Permanece ativa por 2 rodadas. Feitiço sustentado.",
    ],
  ]),
  // RAIO (20)
  ...buildSpells("raio", [
    [
      "Estalo do Trovão",
      15,
      "4 MN",
      "Ação – Padrão | Alcance – 8m distância | Dano – 1d6+4 de Raio | Um curto arco elétrico é liberado entre os dedos do usuário, indo na direção do alvo. Fortitude GD Feitiço não atordoa o alvo.",
    ],
    [
      "Saltar da Faísca",
      15,
      "9 MN",
      "Ação – Padrão | Alcance – 5m distância | Dano – 3d4+4 de Raio | Uma descarga elétrica é disparada contra o alvo, e ao atingi-lo, salta para um inimigo até 2m próximo. Percorre por até quatro alvos no total. Fortitude GD Feitiço evita transmissão.",
    ],
    [
      "Escudo Pulsante",
      15,
      "6 MN",
      "Ação – Movimento | Alcance – Pessoal / Toque | Proteção – +5 RP a golpes físicos | Um escudo redondo que solta faíscas roxas, verdes ou amarelas surge no braço não dominante do alvo.",
    ],
    [
      "Estímulo Nervoso",
      15,
      "7 MN",
      "Ação – Padrão | Alcance – Pessoal / Toque | Cura – 1d6+4 | Impulsos elétricos que passam pelos nervos do alvo, estimulando a recuperação vital do corpo dele.",
    ],
    [
      "Farol da Tempestade",
      15,
      "5 MN",
      "Ação – Padrão | Alcance – 8m raio | Esfera elétrica flutuante que emite clarões. Inimigos fazem teste de Percepção GD Feitiço para não cegarem.",
    ],
    [
      "Dardo da Tempestade",
      20,
      "14 MN",
      "Ação – Padrão | Alcance – 14m distância | Dano – 1d12+6 de Raio | Concentra eletricidade em um ponto brilhante e a dispara como um dardo veloz.",
    ],
    [
      "Campo de Descarga",
      20,
      "18 MN",
      "Ação – Completa | Alcance – 12m raio | Dano – 3d8+8 de Raio | Uma rede de energia é disparada dentro da área de alcance. Fortitude GD Feitiço reduz metade.",
    ],
    [
      "Campo Elétrico",
      20,
      "15 MN",
      "Ação – Completa | Alcance – 6m raio e 3m altura | Proteção – +15 RP a danos gerais | Um campo de energia resistente, que supera ataques físicos, projéteis e feitiços. Feitiço sustentado.",
    ],
    [
      "Pulso Revitalizante",
      20,
      "19 MN",
      "Ação – Movimento | Alcance – 10m distância | Cura – 2d6+8 | Pulso elétrico percorre o corpo de um alvo, ao ser lançado pelo usuário, causando um estímulo maior e fazendo seu corpo regenerar.",
    ],
    [
      "Sensor Errante",
      20,
      "16 MN",
      "Ação – Livre | Alcance – 18m raio | Uma pequena faísca de energia é liberada, percorrendo o raio de alcance dela. Ao detectar algo ou uma presença diferente, emite alertas na mana do usuário.",
    ],
    [
      "Veredito da Tempestade",
      25,
      "24 MN",
      "Ação – Padrão | Alcance – 20m raio | Dano – 4d10+10 de Raio | O usuário ergue sua mão, e convoca um enorme raio vindo direto do céu, recaindo sobre um alvo, e destruindo parte do raio de alcance.",
    ],
    [
      "Explosão do Trovão",
      25,
      "28 MN",
      "Ação – Padrão | Alcance – 22m distância | Dano – 9d6+9 de Raio | Uma descarga intensa que atinge um alvo, causando estrago elevado e atordoando-o por 2 rodadas. Fortitude GD Feitiço não atordoa.",
    ],
    [
      "Bastilha Crepitante",
      25,
      "26 MN",
      "Ação – Completa | Alcance – 10m altura e 18m largura | Proteção – +25 RP geral | 3 rodadas | Uma muralha em forma de semicírculo que se ergue com energia e raios, protegendo todos de golpes gerais.",
    ],
    [
      "Centelha da Reanimação",
      25,
      "27 MN",
      "Ação – Padrão | Alcance – Pessoal / Toque | Cura – 4d12+6 | Canaliza pulsos elétricos profundos no corpo do alvo, semelhante ao despertar de um coração parado.",
    ],
    [
      "Salto Relâmpago",
      25,
      "26 MN",
      "Ação – Padrão | Alcance – Pessoal / Toque | O usuário teletransporta em até 15m de distância ou 15m de altura, em combate ou não. Feitiço sustentado.",
    ],
    [
      "Corrente de Fúria Elétrica",
      30,
      "36 MN",
      "Ação – Completa | Alcance – 28m raio | Dano – 6d10+5 de Raio | Corrente que serpenteia o ar, sendo gerada através de raios vindos do céu. Após serem formadas, ficam nas mãos do usuário apenas.",
    ],
    [
      "Filho do Trovão",
      30,
      "42 MN",
      "Ação – Padrão | Alcance – 34m raio | Dano – 8d10+10 de Raio | O conjurador cria uma nuvem de tempestade que atinge vários alvos (até aliados) em uma área grande por 3 rodadas. Para não ser atingido, rola- se 1d20 e tirar mais que 15, abaixo disso é atingido. Feitiço sustentado.",
    ],
    [
      "Armação de Raios",
      30,
      "36 MN",
      "Ação – Padrão | Alcance – Pessoal | Proteção – +40 RP a danos gerais | Placas energizadas se formam ao redor do corpo do usuário, criando assim uma armadura viva de raio.",
    ],
    [
      "Cura Eletromagnética",
      30,
      "37 MN",
      "Ação – Padrão | Alcance – 22m raio | Cura – 7d10+8 | Poderosa onda de energia restauradora de aliados dentro da área.",
    ],
    [
      "Impulso Magnético",
      30,
      "38 MN",
      "Ação – Completa | Alcance – 30m raio | Gera uma explosão que desativa objetos mecânicos e afasta inimigos, sem causar dano.",
    ],
  ]),
  // VENTO (20)
  ...buildSpells("vento", [
    [
      "Corte de Ar Rápido",
      15,
      "5 MN",
      "Ação – Padrão | Alcance – 8m distância | Dano – 2d4+2 de Vento | O ar se comprime na frente do usuário, liberando um corte. Fortitude GD Feitiço reduz metade.",
    ],
    [
      "Redemoinho Desalinhado",
      15,
      "9 MN",
      "Ação – Completa | Alcance – 9m raio | Dano – 2d8 de Vento | Uma pequena coluna de vento instável se forma ao redor de um ponto determinado pelo usuário (até 9m). Reflexos GD Feitiço reduz metade.",
    ],
    [
      "Escudo da Corrente",
      15,
      "7 MN",
      "Ação – Movimento | Alcance – Pessoal / Toque | Proteção – +5 RP a golpes físicos | O ar ao redor do usuário passa a girar violentamente, criando um escudo no braço não dominante dele.",
    ],
    [
      "Sopro Vital",
      15,
      "8 MN",
      "Ação – Padrão | Alcance – 5m raio | Cura – 1d6+2 | Ar puro sai dos lábios do usuário, indo em direção ao alvo, restaurando através de suas vias aéreas o restante do corpo.",
    ],
    [
      "Passos Aéreos",
      15,
      "5 MN",
      "Ação – Padrão | Alcance – Pessoal / Toque | O usuário reduz o seu peso, ou do alvo, e manipula as correntes de ar para ser mais silencioso e discreto em seus movimentos. Feitiço sustentado.",
    ],
    [
      "Lâmina de Pressão",
      20,
      "15 MN por rodada",
      "Ação – Movimento | Alcance – Toque | Dano – 4d4+2 de Vento | O usuário comprime ar em suas mãos, fazendo assim uma espada de vento. Feitiço sustentado.",
    ],
    [
      "Dança dos Turbilhões",
      20,
      "20 MN",
      "Ação – Completa | Alcance – 17m raio | Dano – 5d6+2 de Vento | Vários redemoinhos se formam ao redor de um ponto específico escolhido pelo usuário, causando dano contínuo. Feitiço sustentado.",
    ],
    [
      "Manto de Ventania",
      20,
      "17 MN",
      "Ação – Padrão | Alcance – Pessoal / Toque | Proteção – +15 RP a danos gerais | O usuário cria uma forte corrente de ar ao redor dele ou do alvo, desviando projéteis, feitiços ou armas.",
    ],
    [
      "Brisa Curativa",
      20,
      "18 MN",
      "Ação – Movimento | Alcance – 8m raio | Cura – 2d6+2 | Um vento refrescante toma a área de alcance do feitiço, curando os aliados do usuário e o próprio usuário dentro desse raio.",
    ],
    [
      "Salto do Tornado",
      20,
      "14 MN",
      "Ação – Livre | Alcance – Pessoal / Toque | O usuário ou alvo do feitiço se torna capaz de saltar por 13m de altura, ou até por 13m de distância. Feitiço sustentado.",
    ],
    [
      "Guilhotina Aérea",
      25,
      "26 MN",
      "Ação – Padrão | Alcance – 22m distância | Dano – 8d6+2 de Vento | O usuário comprime duas massas de ar opostas e as libera, causando um golpe de vento como uma “pinça”. Fortitude GD Feitiço reduz metade.",
    ],
    [
      "Furacão Concentrado",
      25,
      "30 MN",
      "Ação – Completa | Alcance – 20m raio | Dano – 6d10+6 de Vento | Um poderoso tornado que ataca em uma área grande, atingindo diversos inimigos e o ambiente também.",
    ],
    [
      "Bastilha Errante",
      25,
      "26 MN",
      "Ação – Completa | Alcance – 10m largura e 18m altura | Proteção – +25 RP geral | Uma muralha em forma de semicírculo que se ergue com ventos sinuosos, protegendo todos em geral.",
    ],
    [
      "Pulmão Sereno",
      25,
      "27 MN",
      "Ação – Padrão | Alcance – 18m raio | Cura – 9d4+9 | Um fraco vento adentra os pulmões do alvo, restaurando sua respiração e suas vias aéreas.",
    ],
    [
      "Globo Aéreo",
      25,
      "29 MN",
      "Ação – Padrão | Alcance – Pessoal / Toque | Cria uma esfera de vento, parecida com um orbe, que permite ao alvo ou o usuário dela levitar por 1d4 rodadas / ações. Feitiço sustentado.",
    ],
    [
      "Juízo das Asas",
      30,
      "36 MN",
      "Ação – Padrão | Alcance – 28m raio | Dano – 15d4+5 de Vento | Correntes de ventos de altíssima pressão são convocadas pelo usuário na área de alcance por 3 rodadas. Feitiço sustentado.",
    ],
    [
      "Olho do Vendaval",
      30,
      "41 MN",
      "Ação – Completa | Alcance – 34m raio | Dano – 11d8+2 de Vento | Um forte vendaval atinge todos os inimigos em uma área de 28m. Reflexos GD Feitiço reduz metade. Feitiço sustentado.",
    ],
    [
      "Armadura do Vento Soberano",
      30,
      "38 MN",
      "Ação – Padrão | Alcance – Pessoal | Proteção – +40 RP a danos gerais | Uma tempestade com ventos absurdamente fortes envolve o usuário, protegendo-o de golpes gerais.",
    ],
    [
      "Essência do Redemoinho",
      30,
      "38 MN",
      "Ação – Padrão | Alcance – 26m raio | Cura – 8d8+2 | Cura todos em uma área de 26m ao redor do usuário com um redemoinho forte, porém, inofensivo.",
    ],
    [
      "Corrente Aérea",
      30,
      "35 MN",
      "Ação – Movimento | Alcance – 26m raio | Permite ao usuário do feitiço manipular o vento para empurrar, erguer, mover ou transportar objetos ou aliados. Feitiço sustentado.",
    ],
  ]),
  // O INDIZÍVEL (8)
  ...buildSpells("indizivel", [
    [
      "Rasgo do Não-ser",
      15,
      "13 MN",
      "Ação – Padrão | Alcance – 14m distância | Dano – 4d6+6 de Nulificação | Uma fissura instável é aberta pelo usuário, consumindo matéria que toca, e assim que some, deixa uma leve instabilidade que causa dano parcial (2d6+3) no local.",
    ],
    [
      "Anular Feitiçaria",
      15,
      "16 MN",
      "Ação – Completa | Alcance – 20m raio | Apaga pequenas fontes de mana da Septarquia Elemental, ou seja, anula feitiços de GD 15 ao alcance.",
    ],
    [
      "Sopro da Ausência",
      20,
      "25 MN",
      "Ação – Padrão | Alcance – 18m raio | Dano – 4d10+5 de Nulificação | Uma esfera irregular é lançada e explode em silêncio, causando um estrago absurdo. Também enfraquece por 1d3 rodadas a mana da Septarquia Elemental na área.",
    ],
    [
      "Selo do Vazio",
      20,
      "23 MN",
      "Ação – Padrão | Alcance – 20m raio | O usuário marca uma área, fazendo com que qualquer feitiço da Septarquia não funcione dentro dela. Arcanismo GD Feitiço torna perceptível.",
    ],
    [
      "Colapso do Silêncio",
      25,
      "32 MN",
      "Ação – Completa | Alcance – 28m raio | Dano – 12d8+14 de Nulificação | O espaço ao redor do usuário falha, comprimindo e expandido simultaneamente, causando dano severo e desorientação aos atingidos pelo feitiço. Fortitude GD Feitiço não atordoa.",
    ],
    [
      "Domínio da Interrupção",
      25,
      "38 MN",
      "Ação – Padrão | Alcance – 36m raio | Uma zona é criada, onde os feitiços da Septarquia Elemental se tornam instáveis, ou seja, aumentando em 1 nível para cada um dos graus de dificuldade. Feitiço sustentado.",
    ],
    [
      "Vazio Absoluto",
      30,
      "45 MN",
      "Ação – Padrão | Alcance – 35m distância | Dano – 15d10+15 de Nulificação | Evoca o poder do vazio na ponta dos seus dedos, criando uma esfera negra, causando dano massivo, que consome e evapora tudo por onde passa. Fortitude GD Feitiço reduz metade.",
    ],
    [
      "Trono da Inexistência",
      30,
      "50 MN",
      "Ação – Completa | Alcance – 75m raio | O usuário estabelece um domínio onde leis naturais e mágicas são suprimidas, ou seja, dentro do alcance desse feitiço, os feitiços da Septarquia e os artefatos e itens mágicos com base nos elementos da Septarquia não funcionam, como se estivessem simplesmente com uma espécie de defeito.",
    ],
  ]),
  // A RUPTURA ABSOLUTA / SEM-ELEMENTO (12)
  ...buildSpells("ruptura", [
    [
      "Impacto Desvinculado",
      15,
      "7 MN",
      "Ação – Padrão | Alcance – 7m distância | Dano – 2d6+4 | Um golpe invisível, como um soco desprovido de qualquer energia elemental, atingindo o alvo diretamente. Arcanismo GD Feitiço percebe o golpe e dá possibilidade de reação.",
    ],
    [
      "Passo Fora do Fluxo",
      15,
      "6 MN",
      "Ação – Movimento | Alcance – 5m raio | O usuário se desloca de forma sutil, como se por um instante não estivesse sujeito às forças naturais. Um reposicionamento rápido, em resumo.",
    ],
    [
      "Conversar com Animais",
      15,
      "5 MN",
      "Ação – Livre | Alcance – 10m raio | Ao realizar esse feitiço, o usuário consegue conversar com todas as criaturas presentes no Bestiário (p. 124), exceção somente às criaturas do Indizível.",
    ],
    [
      "Estilhaço Inerente",
      20,
      "18 MN",
      "Ação – Padrão | Alcance – 11m raio | Dano – 4d8+4 | Fragmentos de matéria pura são lançados, causando dano direto. Fortitude GD Feitiço reduz metade.",
    ],
    [
      "Estado Inócuo",
      20,
      "17 MN",
      "Ação – Padrão | Alcance – Pessoal / Toque | A presença do usuário se torna quase imperceptível a percepção arcana dos inimigos, ideal para missões furtivas, etc. Arcanismo GD Feitiço anula.",
    ],
    [
      "Acelerar Corpo",
      20,
      "16 MN",
      "Ação – Movimento | Alcance – Pessoal / Toque | O alvo fica mais veloz de forma não-natural, manifestando a ausência de mana elemental. +1 ação à escolha do alvo (Padrão, Movimento ou Reação). Dura uma cena inteira.",
    ],
    [
      "Ruína Tangível",
      25,
      "26 MN",
      "Ação – Padrão | Alcance – 20m distância | Dano – 6d10+5 | Uma força densa e crua se manifesta e colide contra o alvo, como um touro. Fortitude GD Feitiço reduz metade.",
    ],
    [
      "Suspensão de Influência",
      25,
      "25 MN",
      "Ação – Padrão | Alcance – 18m raio | Uma área onde feitiços e artefatos mágicos não têm influência. Debuffs e maldições tornam-se instáveis contra o usuário e aliados dentro da área.",
    ],
    [
      "Teletransporte",
      25,
      "24 MN",
      "Ação – Completa | Alcance – Pessoal / Toque | O usuário e os aliados adjacentes a ele são teletransportados para um local de desejo em até 300m do raio atual. É necessário que o usuário imagine o local de destino, se concentrando.",
    ],
    [
      "Queda da Estrutura",
      30,
      "42 MN",
      "Ação – Completa | Alcance – 36m raio | Dano – 10d8+10 | O usuário colapsa de forma momentânea a estabilidade dos alvos na área de alcance, atingindo não apenas sua mana, mas sim sua própria integridade física. Causa dano massivo. Fortitude GD Feitiço reduz metade.",
    ],
    [
      "Horizonte da Inércia",
      30,
      "41 MN",
      "Ação – Padrão | Alcance – 34m raio | Uma zona é estabelecida pelo usuário, onde nada responde como deveria: movimento tornam-se pesados, ativações lentas e interações imprecisas. Não há magia ou mana elemental a ser anulado, apenas a ausência que impede o funcionamento pleno de tudo. Todos os inimigos na área de alcance estão -3d base bônus de qualquer perícia. Coragem GD Feitiço reduz para -1d base bônus.",
    ],
    [
      "Duplicata Temporal",
      30,
      "40 MN",
      "Ação – Padrão | Alcance – Pessoal / Toque | O usuário cria uma cópia de si mesmo, ou do alvo que tocar. Os status (HP e MN) dessa cópia são equivalentes a 75% da ficha do usuário original, atributos são idênticos, assim como as perícias. A duplicata possui a duração de uma sessão inteira, ou até ser destruída. Poções e feitiços de cura não funcionam na duplicata.",
    ],
  ]),
];
