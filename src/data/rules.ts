import type {
  ArchetypeDef,
  ArchetypeId,
  AttributeKey,
  ClassDef,
  ConditionDef,
  ElementId,
  MatrixDef,
  RaceDef,
  SkillDef,
} from "../types/rpg";

export const ATTRIBUTE_LIST: {
  key: AttributeKey;
  name: string;
  shortDesc: string;
  icon: string;
}[] = [
  {
    key: "FOR",
    name: "Força",
    shortDesc: "Poder físico, combate corpo a corpo e capacidade de carga.",
    icon: "./assets/attr-for.png",
  },
  {
    key: "DES",
    name: "Destreza",
    shortDesc: "Agilidade, precisão, esquiva, furtividade e reflexos.",
    icon: "./assets/attr-des.png",
  },
  {
    key: "MAG",
    name: "Magia",
    shortDesc: "Afinidade elemental, reserva de mana e conjuração de feitiços.",
    icon: "./assets/attr-mag.png",
  },
  {
    key: "VIT",
    name: "Vitalidade",
    shortDesc: "Resistência corporal, pontos de vida, bloqueio e vigor.",
    icon: "./assets/attr-vit.png",
  },
  {
    key: "INT",
    name: "Inteligência",
    shortDesc: "Raciocínio, defesa padrão, tática, engenharia e percepção.",
    icon: "./assets/attr-int.png",
  },
  {
    key: "CAR",
    name: "Carisma",
    shortDesc: "Presença social, liderança, persuasão, coragem e empatia.",
    icon: "./assets/attr-car.png",
  },
];

export const ELEMENT_INFO: Record<
  ElementId,
  { name: string; color: string; icon: string; group: "Septarquia" | "Proibido" }
> = {
  agua: { name: "Água", color: "#3b82f6", icon: "./assets/elem-agua.png", group: "Septarquia" },
  fogo: { name: "Fogo", color: "#ef4444", icon: "./assets/elem-fogo.png", group: "Septarquia" },
  gelo: { name: "Gelo", color: "#38bdf8", icon: "./assets/elem-gelo.png", group: "Septarquia" },
  metal: { name: "Metal", color: "#94a3b8", icon: "./assets/elem-metal.png", group: "Septarquia" },
  natureza: {
    name: "Natureza",
    color: "#22c55e",
    icon: "./assets/elem-natureza.png",
    group: "Septarquia",
  },
  raio: { name: "Raio", color: "#a855f7", icon: "./assets/elem-raio.png", group: "Septarquia" },
  vento: { name: "Vento", color: "#eab308", icon: "./assets/elem-vento.png", group: "Septarquia" },
  indizivel: {
    name: "Indizível",
    color: "#be123c",
    icon: "./assets/elem-indizivel.png",
    group: "Proibido",
  },
  ruptura: {
    name: "Ruptura Absoluta",
    color: "#f97316",
    icon: "./assets/elem-ruptura.png",
    group: "Proibido",
  },
};

export const ARCHETYPES: Record<ArchetypeId, ArchetypeDef> = {
  pugnadores: {
    id: "pugnadores",
    name: "Pugnadores",
    description:
      "Guerreiros da linha de frente que confiam no aço, vigor e disciplina marcial. Recebem +3 em testes de ataques físicos.",
    baseHp: 15,
    baseMn: 13,
    hpGainLow: 5,
    mnGainLow: 3,
    hpGainMid: 7,
    mnGainMid: 5,
    hpGainMax: 10,
    mnGainMax: 8,
    slotsCommon: 10,
    slotsExpanded: 20,
  },
  feiticeiros: {
    id: "feiticeiros",
    name: "Feiticeiros",
    description:
      "Estudiosos e canalizadores da Septarquia Elemental. Recebem +1d no dano de feitiços e amplo reservatório de Mana.",
    baseHp: 13,
    baseMn: 15,
    hpGainLow: 3,
    mnGainLow: 5,
    hpGainMid: 5,
    mnGainMid: 7,
    hpGainMax: 8,
    mnGainMax: 10,
    slotsCommon: 15,
    slotsExpanded: 30,
  },
  eximios: {
    id: "eximios",
    name: "Exímios",
    description:
      "Especialistas táticos, exploradores e mestres das perícias. Versáteis em combate, engenharia, alquimia e suporte (INT d4 em Perícias).",
    baseHp: 14,
    baseMn: 14,
    hpGainLow: 4,
    mnGainLow: 4,
    hpGainMid: 6,
    mnGainMid: 6,
    hpGainMax: 9,
    mnGainMax: 9,
    slotsCommon: 20,
    slotsExpanded: 40,
  },
};

export const RACES: RaceDef[] = [
  {
    id: "humano",
    name: "Humano",
    bonusAttr: "CAR",
    baseMovement: 9,
    summary: "Versáteis e determinados, adaptam-se a qualquer reino de Evermere.",
    traits: [
      "+1 CAR",
      "Caso tenha 3 atributos equilibrados em quantidade de pontos, recebe +1 ponto para distribuir. Ocorre uma vez a cada nível de atributo, se for o caso.",
    ],
  },
  {
    id: "elfo",
    name: "Elfo",
    bonusAttr: "DES",
    baseMovement: 9,
    summary: "Longevos e precisos, combinam intelecto aguçado com graça em combate.",
    traits: [
      "+1 DES",
      "Com mais de 6 pontos em INT, o personagem soma metade dos pontos em suas outras defesas de Esquiva e Bloqueio também.",
    ],
  },
  {
    id: "anao",
    name: "Anão",
    bonusAttr: "INT",
    baseMovement: 6,
    summary: "Mestres da forja, engenharia e resistência inabalável.",
    traits: ["+1 INT", "Rola um teste de Engenharia com +1d base de bônus, 1x por sessão."],
    skillBonuses: { engenharia_acao: "+1d (1x/sessão)", engenharia_intencao: "+1d (1x/sessão)" },
  },
  {
    id: "dragoriano",
    name: "Dragoriano",
    bonusAttr: "FOR",
    baseMovement: 9,
    summary: "Descendentes dracônicos alados cuja cor de asa define sua afinidade elemental.",
    traits: [
      "+1 FOR",
      "Adquire um golpe elemental segundo o seu elemento de afinidade, sem gasto de MN, teste com Feitiço, causa 1d10+2 de dano, nomeado pelo jogador.",
    ],
    hasWingColor: true,
  },
  {
    id: "clarion",
    name: "Clarion",
    bonusAttr: "INT",
    baseMovement: 9,
    summary: "Eruditos de mente cristalina com notável aptidão analítica.",
    traits: [
      "+1 INT",
      "Recebe +1d6 de modificador de bônus nas perícias baseadas em Inteligência (INT).",
    ],
    attrSkillBonuses: { INT: "+1d6" },
  },
  {
    id: "fadineo",
    name: "Fadíneo",
    bonusAttr: "MAG",
    baseMovement: 6,
    summary: "Pequenos seres ligados às florestas e fluxos primordiais da Natureza.",
    traits: ["+1 MAG", "Recebe +10 RP contra feitiços de Natureza (alquimia e feitiços)."],
  },
  {
    id: "silfiano",
    name: "Silfiano",
    bonusAttr: "DES",
    baseMovement: 12,
    summary: "Leves como a brisa de Brocira, capazes de alçar voo breve em combate.",
    traits: [
      "+1 DES",
      "Pode voar por 1d10+2 metros em um combate como ação livre. Uma vez por combate.",
    ],
  },
  {
    id: "ferroniano",
    name: "Ferroniano",
    bonusAttr: "VIT",
    baseMovement: 12,
    summary: "Forjados em disciplina férrea e constituição metálica de Ferrostoke.",
    traits: ["+1 VIT", "Recebe +1d base de bônus em Fortitude."],
    skillBonuses: { fortitude: "+1d" },
  },
  {
    id: "grimholk",
    name: "Grimholk",
    bonusAttr: "FOR",
    baseMovement: 12,
    summary: "Colossos musculosos de punhos devastadores.",
    traits: [
      "+1 FOR",
      "O dano base do seu soco é 1d12, diferente das outras raças. Esse dano aumenta conforme os níveis passam: 1d12 (Lvl. 5); 2d12 (Lvl. 25); 3d12 (Lvl. 50); 4d12 (Lvl. 75); 5d12 (Lvl. 99).",
    ],
  },
  {
    id: "gatoniano",
    name: "Gatoniano",
    bonusAttr: "DES",
    baseMovement: 12,
    summary: "Felinos ágeis de passos silenciosos e reflexos felinos.",
    traits: ["+1 DES", "Recebe +1d base de modificador em Furtividade."],
    skillBonuses: { furtividade: "+1d" },
  },
  {
    id: "thalmo",
    name: "Thalmo",
    bonusAttr: "MAG",
    baseMovement: 9,
    summary: "Habitantes anfíbios ligados às correntes de Atlántica.",
    traits: ["+1 MAG", "Deslocamento é dobrado quando submerso na água."],
  },
  {
    id: "centauro",
    name: "Centauro",
    bonusAttr: "VIT",
    baseMovement: 12,
    summary: "Nobres cavaleiros naturais das planícies abertas.",
    traits: [
      "+1 VIT",
      "Durante o combate, rola 1d6; de acordo com o valor, resultará no total de rodadas com bônus de +1 em DES ou VIT, à escolha do usuário.",
    ],
  },
  {
    id: "sombriano",
    name: "Sombriano",
    bonusAttr: "MAG",
    baseMovement: 9,
    summary: "Nascidos entre cinzas e sombras, imunes ao calor abrasador.",
    traits: ["+1 MAG", "+10 RP contra danos de queimadura (alquimia ou feitiços)."],
  },
  {
    id: "satiro",
    name: "Sátiro",
    bonusAttr: "CAR",
    baseMovement: 9,
    summary: "Espíritos festivos e persuasivos de língua afiada.",
    traits: [
      "+1 CAR",
      "Durante um diálogo, no primeiro teste da cena envolvendo Carisma (CAR), recebe +1d base de modificador de bônus na perícia do teste.",
    ],
  },
  {
    id: "skalvin",
    name: "Skalvin",
    bonusAttr: "INT",
    baseMovement: 6,
    summary: "Inventores engenhosos das oficinas de engrenagens e vapor.",
    traits: ["+1 INT", "Recebe +2d base do modificador de bônus em Engenharia."],
    skillBonuses: { engenharia_acao: "+2d", engenharia_intencao: "+2d" },
  },
  {
    id: "reptalio",
    name: "Reptálio",
    bonusAttr: "VIT",
    baseMovement: 9,
    summary: "Escamosos resistentes com regeneração rápida após a batalha.",
    traits: ["+1 VIT", "A cada fim de cena de combate, recupera 1d6+4 em HP."],
  },
  {
    id: "lobariano",
    name: "Lobariano",
    bonusAttr: "VIT",
    baseMovement: 12,
    summary: "Guardiões lupinos leais à matilha e veteranos de guerra.",
    traits: [
      "+1 VIT",
      "Se tem acima de 50 anos, eleva a confiança do grupo, aumentando em +1d base de dano de todas as armas por 1d4 rodadas. Uma vez por combate.",
    ],
  },
  {
    id: "silvagante",
    name: "Silvagante",
    bonusAttr: "FOR",
    baseMovement: 12,
    summary: "Caçadores selvagens de fúria instintiva e vigor implacável.",
    traits: [
      "+1 FOR",
      "No primeiro teste de Violência, pode rolar até duas vezes novamente caso o teste falhe.",
    ],
  },
];

export const DRAGORIANO_WING_COLORS = [
  "Azul Escuro (Água)",
  "Vermelho (Fogo)",
  "Branco (Gelo)",
  "Ciano / Roxo (Raio)",
  "Marrom / Verde (Natureza)",
  "Cinza (Vento)",
  "Cobre / Latão (Ácido)",
  "Dourado (Magma)",
  "Prateado (Prata Fervente)",
  "Esmeralda (Veneno)",
  "Ametista (Plasma)",
];

export const MATRICES: MatrixDef[] = [
  {
    id: "artesao",
    name: "Artesão",
    bonusSkill: "engenharia_acao",
    bonusDice: "+1d6",
    description: "Mestre em oficinas, reparos e construção manual.",
  },
  {
    id: "aventureiro",
    name: "Aventureiro",
    bonusSkill: "violencia",
    bonusDice: "+1d6",
    description: "Acostumado a estradas perigosas e combates diretos.",
  },
  {
    id: "campones",
    name: "Camponês",
    bonusSkill: "sobrevivencia",
    bonusDice: "+1d6",
    description: "Conhecedor da terra, clima e resistência rural.",
  },
  {
    id: "cientista",
    name: "Cientista",
    bonusSkill: "alquimia",
    bonusDice: "+1d6",
    description: "Estudioso de compostos, reagentes e misturas.",
  },
  {
    id: "cortesao",
    name: "Cortesão",
    bonusSkill: "persuasao",
    bonusDice: "+1d6",
    description: "Habituado a intrigas palacianas e diplomacia.",
  },
  {
    id: "ermitao",
    name: "Ermitão",
    bonusSkill: "arcanismo",
    bonusDice: "+1d6",
    description: "Recluso dedicado aos segredos arcanos da Septarquia.",
  },
  {
    id: "escudeiro",
    name: "Escudeiro",
    bonusSkill: "fortitude",
    bonusDice: "+1d6",
    description: "Treinado desde jovem para suportar armaduras e golpes.",
  },
  {
    id: "ferreiro",
    name: "Ferreiro",
    bonusSkill: "engenharia_intencao",
    bonusDice: "+1d6",
    description: "Forjador de lâminas, ligas metálicas e projetos estruturais.",
  },
  {
    id: "guarda",
    name: "Guarda",
    bonusSkill: "lideranca",
    bonusDice: "+1d6",
    description: "Mantenedor da ordem urbana e comando de patrulhas.",
  },
  {
    id: "herbalista",
    name: "Herbalista",
    bonusSkill: "socorro",
    bonusDice: "+1d6",
    description: "Curandeiro conhecedor de ervas, cataplasmas e primeiros socorros.",
  },
  {
    id: "ladrao",
    name: "Ladrão",
    bonusSkill: "ladinagem",
    bonusDice: "+1d6",
    description: "Especialista em fechaduras, bolsos e artimanhas urbanas.",
  },
  {
    id: "mercador",
    name: "Mercador",
    bonusSkill: "persuasao",
    bonusDice: "+1d6",
    description: "Negociante viajado que sabe o preço de tudo em Evermere.",
  },
  {
    id: "mercenario",
    name: "Mercenário",
    bonusSkill: "intimidacao",
    bonusDice: "+1d6",
    description: "Soldado de aluguel temido pela postura implacável.",
  },
  {
    id: "pirata",
    name: "Pirata",
    bonusSkill: "reflexos",
    bonusDice: "+1d6",
    description: "Navegador veloz acostumado a convés instáveis e abordagens.",
  },
  {
    id: "predador",
    name: "Predador",
    bonusSkill: "exploracao",
    bonusDice: "+1d6",
    description: "Rastreador nato de trilhas, presas e terrenos hostis.",
  },
  {
    id: "sacerdote",
    name: "Sacerdote",
    bonusSkill: "feitico",
    bonusDice: "+1d6",
    description: "Devoto canalizador da fé e rituais sagrados.",
  },
  {
    id: "soldado",
    name: "Soldado",
    bonusSkill: "estrategia",
    bonusDice: "+1d6",
    description: "Veterano de batalhões treinado em tática militar.",
  },
  {
    id: "vagabundo",
    name: "Vagabundo",
    bonusSkill: "persuasao",
    bonusDice: "+1d6",
    description: "Andarilho sagaz capaz de dobrar qualquer conversa nas tavernas.",
  },
];

export const CLASSES: ClassDef[] = [
  // PUGNADORES (7)
  {
    id: "guerreiro",
    name: "Guerreiro",
    archetype: "pugnadores",
    bonusAttr: "FOR",
    description: "Mestre versátil das armas e disciplina de batalha.",
    features: [
      "Indomável: Uma vez por combate, pode rolar novamente um teste de ataque fracassado.",
    ],
    subclasses: [
      {
        id: "campeao",
        name: "Campeão",
        bonusAttr: "FOR",
        description: "Foco absoluto em impacto brutal.",
        features: [
          "Golpe Avassalador: Quando acerta um golpe físico crítico, o dano de sua arma aumenta em +1d base por 1d3 rodadas. Limite de +3d base por combate.",
        ],
      },
      {
        id: "runico",
        name: "Rúnico",
        bonusAttr: "MAG",
        description: "Grava runas elementais em suas armas.",
        features: [
          "Marca Rúnica: Golpes físicos críticos aplicam uma runa do elemento do usuário (ou de escolha do mestre) no inimigo, acumulando até três marcas, e quando acertado por um quarto golpe crítico, a marca explode, causando 1d6 de dano elemental por marca adicionada.",
        ],
      },
    ],
  },
  {
    id: "barbaro",
    name: "Bárbaro",
    archetype: "pugnadores",
    bonusAttr: "VIT",
    description: "Combatente movido por fúria primal e resistência feroz.",
    features: [
      "Berserk: Quando perde metade do seu HP durante um combate, recebe +1d de dano físico até o fim do combate.",
    ],
    subclasses: [
      {
        id: "besta",
        name: "Besta",
        bonusAttr: "VIT",
        description: "Ferocidade indomável em combate corporal.",
        features: [
          "Fúria Incontrolável: Se atingir 1/4 do seu HP atual em um combate, recebe +2d de dano físico até o fim do combate.",
        ],
      },
      {
        id: "xama",
        name: "Xamã",
        bonusAttr: "MAG",
        description: "Canaliza espíritos elementais na batalha.",
        features: [
          "Espírito da Tempestade: Se atingir 1/4 do seu HP atual em combate, invoca tempestades elementais ao seu redor, causando 2d6 de dano a cada 1d3 rodadas.",
        ],
      },
    ],
  },
  {
    id: "cavaleiro",
    name: "Cavaleiro",
    archetype: "pugnadores",
    bonusAttr: "CAR",
    description: "Defensor honrado de postura imponente no campo de guerra.",
    features: [
      "Presença Real: Pode realizar um teste de Carisma GD 15 para ter +1d base de modificador de bônus em perícias de combate, como Feitiço, Fortitude, Mira, Reflexos e Violência.",
    ],
    subclasses: [
      {
        id: "guardiao",
        name: "Guardião",
        bonusAttr: "VIT",
        description: "Baluarte defensivo impenetrável.",
        features: [
          "Muralha Imbatível: Quando utiliza um escudo, além do RP base do item, concede +10 RP contra elementos para até 3 aliados durante um combate, por uma cena inteira.",
        ],
      },
      {
        id: "mistico",
        name: "Místico",
        bonusAttr: "CAR",
        description: "Irradia proteção arcana aos companheiros.",
        features: [
          "Aura Protetora: Quando conjura um feitiço de defesa, restaura a MN de até 3 aliados em 2d6+2.",
        ],
      },
    ],
  },
  {
    id: "monge",
    name: "Monge",
    archetype: "pugnadores",
    bonusAttr: "DES",
    description: "Artista marcial de equilíbrio perfeito entre velocidade e espírito.",
    features: [
      "Mente e Corpo: Recebe +1d base de Coragem e Fortitude para resistir a feitiços que afetam a mente ou o corpo, como ilusões.",
    ],
    subclasses: [
      {
        id: "dragao",
        name: "Dragão",
        bonusAttr: "DES",
        description: "Sequências fulminantes de golpes.",
        features: [
          "Golpes Acelerados: Assim que acerta um golpe físico, recebe +1 ataque no próximo turno, acumulando até 3 ataques por combate.",
        ],
      },
      {
        id: "ventuoso",
        name: "Ventuoso",
        bonusAttr: "INT",
        description: "Domina o fluxo de ar e posicionamento.",
        features: [
          "Corrente Ascendente: Sempre que usa um feitiço, sua próxima reação, seja para Esquiva ou Bloqueio, aumenta em +3, não acumulativa.",
        ],
      },
    ],
  },
  {
    id: "paladino",
    name: "Paladino",
    archetype: "pugnadores",
    bonusAttr: "MAG",
    description: "Campeão sagrado que une aço, juramento e poder divino.",
    features: [
      "Aura Sagrada: Aliados próximos recebem +5 RP a efeitos negativos (veneno, queimadura, etc.) enquanto estiverem em até 5m de raio do Paladino.",
    ],
    subclasses: [
      {
        id: "defensor",
        name: "Defensor",
        bonusAttr: "VIT",
        description: "Protetor radiante da vanguarda.",
        features: [
          "Resplendor da Justiça: Ao bloquear um golpe, absorve 1/4 do dano para seu HP, restaurando sua saúde enquanto apanha.",
        ],
      },
      {
        id: "cruzado",
        name: "Cruzado",
        bonusAttr: "MAG",
        description: "Executor implacável de golpes luminosos.",
        features: [
          "Golpe da Luz: Cada vez que acerta um golpe crítico fisicamente, sua arma acumula energia, até 3 vezes. No 4º golpe crítico, causa dano somado aos dados anteriores, liberando um feixe de luz mortal.",
        ],
      },
    ],
  },
  {
    id: "gladiador",
    name: "Gladiador",
    archetype: "pugnadores",
    bonusAttr: "FOR",
    description: "Duelista de arena focado em espetáculo, pressão e golpes letais.",
    features: ["Golpe Cerimonial: O primeiro ataque físico de cada combate causa dano crítico."],
    subclasses: [
      {
        id: "carrasco",
        name: "Carrasco",
        bonusAttr: "FOR",
        description: "Sequência implacável de finalização.",
        features: [
          "Quatro Golpes Mortais: Após acertar quatro golpes físicos durante o combate, diminui sua margem de crítico em -5, e se acertar um golpe crítico após isso, multiplica em +1 nível seu multiplicador de crítico (ex.: 3x sobe para 4x).",
        ],
      },
      {
        id: "sanguineo",
        name: "Sanguíneo",
        bonusAttr: "MAG",
        description: "Drena vitalidade ao ferir o oponente.",
        features: [
          "Ataque Vampírico: Caso acerte um golpe físico crítico, recupera em HP a metade do dano causado. Se der o dano final no oponente, finalizando-o, e for crítico, cura em HP o dano completo.",
        ],
      },
    ],
  },
  {
    id: "samurai",
    name: "Samurai",
    archetype: "pugnadores",
    bonusAttr: "DES",
    description: "Espadachim disciplinado cuja lâmina corta antes mesmo do piscar.",
    features: ["Kiai: Aumenta o seu bônus de ataque em +1d base, uma vez a cada três rodadas."],
    subclasses: [
      {
        id: "honrado",
        name: "Honrado",
        bonusAttr: "DES",
        description: "Mestre da técnica impecável.",
        features: [
          "Acerto Garantido: Sempre que acerta um golpe físico crítico, sua margem de crítico diminui em -1, acumulando até -7; caso chegue a -7, teste de Fortitude GD 22 permite acumular até -10.",
        ],
      },
      {
        id: "espiritual",
        name: "Espiritual",
        bonusAttr: "MAG",
        description: "Imbui a lâmina com energia espiritual.",
        features: [
          "Corte Espiritual: Todo golpe físico que acerta acumula 1 ponto; ao atingir 5 pontos, o 6º golpe é um crítico garantido que corta todos os inimigos a até 5m na linha do golpe.",
        ],
      },
    ],
  },

  // FEITICEIROS (7)
  {
    id: "mago",
    name: "Mago",
    archetype: "feiticeiros",
    bonusAttr: "INT",
    description: "Estudioso versátil que combina elementos da Septarquia com maestria.",
    features: [
      "Fusão Suprema: Pode juntar dois feitiços de elementos diferentes para uma reação elemental, aumentando em +2d base de dano dos dois feitiços. Uma vez por combate.",
    ],
    subclasses: [
      {
        id: "destrutivo",
        name: "Destrutivo",
        bonusAttr: "MAG",
        description: "Especialista em dano arcano em área.",
        features: [
          "Explosão Arcana: Sempre que acerta três inimigos com um feitiço em área, recebe +1d base de dano em feitiços por 1d4 rodadas.",
        ],
      },
      {
        id: "protetor",
        name: "Protetor",
        bonusAttr: "MAG",
        description: "Ergue barreiras mágicas formidáveis.",
        features: [
          "Muralha Arcana: Sempre que conjura um feitiço que adiciona ou aumenta RP, recupera 1d6+2 MN por rodada que o feitiço estiver ativo.",
        ],
      },
    ],
  },
  {
    id: "conjurador",
    name: "Conjurador",
    archetype: "feiticeiros",
    bonusAttr: "MAG",
    description: "Evocador de entidades e manifestações elementais puras.",
    features: [
      "Invocação Elemental: Uma vez por sessão, pode invocar um artefato mágico sem custo de MN.",
    ],
    subclasses: [
      {
        id: "aproveitador",
        name: "Aproveitador",
        bonusAttr: "MAG",
        description: "Amplifica continuamente sua potência arcana.",
        features: [
          "Magia Crescente: Quando acerta um feitiço crítico da Septarquia, rola 1d4; caso o valor seja par, o custo dos feitiços nessa cena diminui em 1d6 MN. Uma vez por sessão.",
        ],
      },
      {
        id: "voraz",
        name: "Voraz",
        bonusAttr: "MAG",
        description: "Canaliza proteção celestial e drenagem.",
        features: [
          "Proteção Celestial: Quando invoca um artefato defensor durante o combate, todos os aliados recuperam 1d6+2 em HP por 1d4 rodadas durante a cena. Uma vez por sessão.",
        ],
      },
    ],
  },
  {
    id: "necromante",
    name: "Necromante",
    archetype: "feiticeiros",
    bonusAttr: "VIT",
    description: "Manipulador das sombras, vitalidade e fronteiras da morte.",
    features: [
      "Caminho das Sombras: Pode mover-se através das sombras de onde está por até 9m como ação livre. (Teste de Necromancia: 1d20 + Feitiço | GD 15 a 30 – 5 a 25 MN para adquirir servo).",
    ],
    subclasses: [
      {
        id: "lorde",
        name: "Lorde",
        bonusAttr: "MAG",
        description: "Drena sangue e essência vital.",
        features: [
          "Sede de Sangue: Na 1ª vez que derrota um inimigo na sessão, pode adquiri-lo como servo sem gastar MN realizando o teste e atingindo o GD; se falhar, a habilidade não é gasta.",
        ],
      },
      {
        id: "macabro",
        name: "Macabro",
        bonusAttr: "MAG",
        description: "Domina ritos profanos e maldições.",
        features: [
          "Ritos Profanos: Cada vez que adquire um servo novo, pode escolher até três membros em um raio de 10m para recuperarem 1d6+2 de HP ou MN, à escolha dos alvos. Uma vez por sessão.",
        ],
      },
    ],
  },
  {
    id: "ilusionista",
    name: "Ilusionista",
    archetype: "feiticeiros",
    bonusAttr: "DES",
    description: "Tecelão de miragens, clones e distorções sensoriais.",
    features: [
      "Mestre das Aparências: Pode lançar uma ilusão sem gastar MN uma vez por dia, girando apenas o teste de Feitiço; se falhar no GD, a habilidade não é gasta. (Teste de Ilusão: 1d20 + Feitiço | GD 15 – 5 MN).",
    ],
    subclasses: [
      {
        id: "pesadelo",
        name: "Pesadelo",
        bonusAttr: "MAG",
        description: "Semeia terror psicológico nos inimigos.",
        features: [
          "Medo Insidioso: Toda vez que um inimigo for afetado por um feitiço de ilusão, role 1d4; em valor par, ele sofre 1d8 de dano adicional.",
        ],
      },
      {
        id: "manipulador",
        name: "Manipulador",
        bonusAttr: "MAG",
        description: "Projeta espectros para confundir e atacar.",
        features: [
          "Espectros Ilusórios: Quando um aliado do ilusionista é alvo da ilusão de outro ilusionista, ele ganha +1 reação por 1d4 rodadas.",
        ],
      },
    ],
  },
  {
    id: "encantador",
    name: "Encantador",
    archetype: "feiticeiros",
    bonusAttr: "MAG",
    description: "Amplificador arcano que eleva o poder físico e defensivo do grupo.",
    features: [
      "Fortalecimento Absoluto: Durante uma cena inteira, aumenta em +1 algum atributo de até três aliados, à escolha dos alvos. Uma vez por sessão. (Teste de Encantamento: 1d20 + Feitiço | GD 15 – 5 MN por item/arma).",
    ],
    subclasses: [
      {
        id: "certame",
        name: "Certame",
        bonusAttr: "FOR",
        description: "Encantamentos ofensivos de combate direto.",
        features: [
          "Poderio Crescente: Sempre que aumenta em +1d dano base uma arma, rola 1d4; caindo ímpar, aumenta novamente em +1d dano base da mesma arma gratuitamente.",
        ],
      },
      {
        id: "couraca",
        name: "Couraça",
        bonusAttr: "VIT",
        description: "Fortalece defesas até níveis impenetráveis.",
        features: [
          "Defesa Sólida: Sempre que aumenta em +5 RP de uma armadura ou escudo, rola 1d4; caindo par, aumenta novamente em +5 RP da mesma armadura/escudo gratuitamente (não acumulativo por personagem).",
        ],
      },
    ],
  },
  {
    id: "druida",
    name: "Druida",
    archetype: "feiticeiros",
    bonusAttr: "INT",
    description: "Guardião dos ciclos naturais, florestas e metamorfoses.",
    features: [
      "Forma Selvagem: Uma vez por dia, durante uma cena, pode adquirir a forma de um animal com suas características e valores (Teste de Transformação: 1d20 + Feitiço | GD 15 – 5, 10 ou 15 MN).",
    ],
    subclasses: [
      {
        id: "prelado",
        name: "Prelado",
        bonusAttr: "MAG",
        description: "Desperta a fúria do ambiente contra inimigos.",
        features: [
          "Cólera Ambiental: Quando realiza um feitiço crítico da Septarquia, rola 1d7; se o valor corresponder à ordem do elemento (1 Água, 2 Fogo, 3 Gelo, 4 Metal, 5 Raio, 6 Natureza, 7 Vento), recupera 1d6+2 de MN. Várias vezes por cena.",
        ],
      },
      {
        id: "galeno",
        name: "Galeno",
        bonusAttr: "MAG",
        description: "Mestre da cura botânica e revitalização.",
        features: [
          "Florescer Curativo: Uma vez por cena, pode evocar uma área de 6m de raio que cura os aliados em até 1d10+2 de HP ou MN, à escolha do alvo, sem gasto de MN.",
        ],
      },
    ],
  },
  {
    id: "clerigo",
    name: "Clérigo",
    archetype: "feiticeiros",
    bonusAttr: "CAR",
    description: "Mensageiro da fé que cura feridas e julga profanadores.",
    features: [
      "Proteção Divina: Uma vez por combate, pode ativar uma aura protetora de 5m de raio, aumentando o RP dos aliados em +5 por 1d3+1 rodadas.",
    ],
    subclasses: [
      {
        id: "caca_herege",
        name: "Caça-Herege",
        bonusAttr: "MAG",
        description: "Purga ameaças com chamas sagradas.",
        features: [
          "Expurgo Sagrado: Uma vez por combate, ao acertar um feitiço crítico, libera uma explosão de luz que causa MAG d8 de dano em uma área de 8m de raio.",
        ],
      },
      {
        id: "conservador",
        name: "Conservador",
        bonusAttr: "VIT",
        description: "Mantém aliados de pé sob qualquer cerco.",
        features: [
          "Escudo da Pureza: Conjura uma barreira que bloqueia 3d10 de dano em um aliado dentro de um raio de até 6m; o resultado total é o RP temporário para o alvo durante uma cena.",
        ],
      },
    ],
  },

  // EXÍMIOS (7)
  {
    id: "arqueiro",
    name: "Arqueiro",
    archetype: "eximios",
    bonusAttr: "DES",
    description: "Atirador de precisão letal a longas distâncias.",
    features: [
      "Mira Precisa: Todos os seus ataques com arco ou balestra podem ser feitos sem utilizar duas ações (movimento e padrão), usando somente uma ação para atirar e poupando a movimentação.",
    ],
    subclasses: [
      {
        id: "atirador",
        name: "Atirador",
        bonusAttr: "DES",
        description: "Saraivada veloz de disparos contínuos.",
        features: [
          "Flechas Incessantes: Após acertar três disparos consecutivos, ganha +1d base de bônus em Mira, com limite de até +3d de bônus.",
        ],
      },
      {
        id: "afiado",
        name: "Afiado",
        bonusAttr: "INT",
        description: "Identifica pontos vitais e atravessa defesas.",
        features: [
          "Visão Penetrante: Recebe +1d base de bônus na perícia de Percepção como um geral, audição e visão.",
        ],
      },
    ],
  },
  {
    id: "ladino",
    name: "Ladino",
    archetype: "eximios",
    bonusAttr: "DES",
    description: "Infiltrador ágil especialista em emboscadas e subversão.",
    features: [
      "Ataque Furtivo: Uma vez por cena, caso consiga atacar um inimigo desprevenido usando sua Furtividade, causa dano crítico de forma garantida.",
    ],
    subclasses: [
      {
        id: "dancarino",
        name: "Dançarino",
        bonusAttr: "DES",
        description: "Movimentação acrobática e golpes surpresa.",
        features: [
          "Emboscada Letal: Ao atacar um inimigo distraído, diminui a margem de crítico da arma empunhada em -1 por 1d3 rodadas na cena.",
        ],
      },
      {
        id: "mentiroso",
        name: "Mentiroso",
        bonusAttr: "CAR",
        description: "Mestre da infiltração social e disfarces.",
        features: [
          "Disfarce Perfeito: Uma vez por cena, pode gerar uma máscara facial de uma pessoa que já viu, recebendo +1d base de modificador de bônus em testes que envolvam Carisma.",
        ],
      },
    ],
  },
  {
    id: "sentinela",
    name: "Sentinela",
    archetype: "eximios",
    bonusAttr: "INT",
    description: "Estrategista de campo capaz de antecipar cada movimento inimigo.",
    features: [
      "Visão Espacial: No início de uma cena, pode posicionar-se taticamente sem precisar de teste de Estratégia e recebe uma dica do Mestre para o combate quando desejar.",
    ],
    subclasses: [
      {
        id: "sagaz",
        name: "Sagaz",
        bonusAttr: "VIT",
        description: "Protege o perímetro e reage instantaneamente.",
        features: [
          "Instinto de Guardião: Toda vez que um aliado próximo (em um raio de 9m) for atacado, recebe +1d base de bônus em sua perícia de ataque preferida por 1d3 rodadas. Uma vez por combate.",
        ],
      },
      {
        id: "calculista",
        name: "Calculista",
        bonusAttr: "DES",
        description: "Prevê rotas e neutraliza ameaças antes do golpe.",
        features: [
          "Previsão Tática: Quando usa Visão Espacial, recebe +1d base em testes envolvendo CAR em cenas comuns por 1d3 ações, e +1d base em testes envolvendo DES em combate por 1d6 rodadas.",
        ],
      },
    ],
  },
  {
    id: "bardo",
    name: "Bardo",
    archetype: "eximios",
    bonusAttr: "CAR",
    description: "Artista carismático cuja música molda coragem e destino.",
    features: [
      "Canção Inspiradora: Uma vez por combate, rola 1d6 para determinar por quantas rodadas aliados recebem +2d base de bônus nos testes de ataque ou +2d base no dano de sua arma.",
    ],
    subclasses: [
      {
        id: "punk",
        name: "Punk",
        bonusAttr: "CAR",
        description: "Acordes rebeldes de impacto explosivo.",
        features: [
          "Eco Inspirador: Sempre que utiliza Canção Inspiradora, recebe +1d6 rodadas adicionais para manter a inspiração ativa (total de 2d6 rodadas).",
        ],
      },
      {
        id: "narrador",
        name: "Narrador",
        bonusAttr: "CAR",
        description: "Crônicas lendárias que ampliam influência.",
        features: [
          "Fama Crescente: No 1º teste derivado ou de Carisma na cena, recebe +2d base de bônus ou +2 no teste do atributo.",
        ],
      },
    ],
  },
  {
    id: "zelador",
    name: "Zelador",
    archetype: "eximios",
    bonusAttr: "VIT",
    description: "Socorrista de campo dedicado a preservar a vida do esquadrão.",
    features: [
      "Cuidado Constante: Enquanto aliados descansam entre cenas, recuperam 1d8+4 de cura, tanto em HP quanto em MN.",
    ],
    subclasses: [
      {
        id: "socorrista",
        name: "Socorrista",
        bonusAttr: "VIT",
        description: "Intervenção médica imediata sob fogo cruzado.",
        features: [
          "Resposta Imediata: Aliados em estado Morrendo em até 6m de raio permanecem estáveis por 1d3 rodadas, mantendo a contagem pausada pelo resultado do d3.",
        ],
      },
      {
        id: "prestativo",
        name: "Prestativo",
        bonusAttr: "INT",
        description: "Diagnóstico preciso e remoção de condições.",
        features: [
          "Tratamento Adequado: Pode selecionar até 3 aliados para recuperarem +1d8 de cura entre cenas, ativando junto com Cuidado Constante.",
        ],
      },
    ],
  },
  {
    id: "alquimista",
    name: "Alquimista",
    archetype: "eximios",
    bonusAttr: "INT",
    description: "Criador de elixires, bombas e catalisadores voláteis.",
    features: [
      "Catalisador Instável: Uma vez por combate, pode usar uma mistura explosiva de reação elemental causando dano elemental numa área de 7m.",
    ],
    subclasses: [
      {
        id: "explosivo",
        name: "Explosivo",
        bonusAttr: "VIT",
        description: "Especialista em frascos incendiários e detonadores.",
        features: [
          "Conduta Oscilante: Uma vez por combate, ao utilizar uma poção ofensiva, joga 1d4; em valor par, ocorre uma 2ª explosão com metade dos dados de dano anterior.",
        ],
      },
      {
        id: "esculapio",
        name: "Esculápio",
        bonusAttr: "INT",
        description: "Mestre em poções curativas e antídotos.",
        features: [
          "Mistura Curativa: Sempre que cria poções de cura (HP ou MN), adiciona +1d base no efeito de cura.",
        ],
      },
    ],
  },
  {
    id: "venenoso",
    name: "Venenoso",
    archetype: "eximios",
    bonusAttr: "VIT",
    description: "Especialista em toxinas, corrosivos e desgaste contínuo.",
    features: [
      "Toxina Persistente: Venenos e toxinas aplicadas por um Venenoso têm o efeito aumentado para 1d4+1 rodadas, ao invés de 1d3 rodadas apenas.",
    ],
    subclasses: [
      {
        id: "acidez",
        name: "Acidez",
        bonusAttr: "DES",
        description: "Derrete armaduras e barreiras inimigas.",
        features: [
          "Corrosão Avançada: Ao atingir armadura ou arma inimiga com uma toxina crítica (Teste de Mira Crítico), diminui em -5 RP ou -1d base de dano.",
        ],
      },
      {
        id: "miasma",
        name: "Miasma",
        bonusAttr: "MAG",
        description: "Dispersa névoas tóxicas silenciosas.",
        features: [
          "Nuvem Discreta: Uma vez por combate pode criar uma névoa invisível a olhos nus (exceto dragorianos, sombrianos e reptálios), causando 1d4+2 de dano contínuo por 1d3 rodadas.",
        ],
      },
    ],
  },
];

export const SKILLS: SkillDef[] = [
  {
    id: "acrobacia",
    name: "Acrobacia",
    attribute: "DES",
    requiresTraining: false,
    description: "Saltos, equilíbrio, quedas controladas e cambalhotas.",
  },
  {
    id: "alquimia",
    name: "Alquimia",
    attribute: "INT",
    requiresTraining: true,
    description: "Preparar poções, antídotos, venenos e bombas alquímicas.",
  },
  {
    id: "arcanismo",
    name: "Arcanismo",
    attribute: "MAG",
    requiresTraining: false,
    description: "Identificar magias, runas, artefatos e anomalias elementais.",
  },
  {
    id: "atletismo",
    name: "Atletismo",
    attribute: "VIT",
    requiresTraining: false,
    description: "Corrida prolongada, escalada, natação e esforço físico.",
  },
  {
    id: "coragem",
    name: "Coragem",
    attribute: "CAR",
    requiresTraining: false,
    description: "Resistir ao medo, intimidação e horrores indizíveis.",
  },
  {
    id: "empatia",
    name: "Empatia",
    attribute: "CAR",
    requiresTraining: true,
    description: "Ler intenções, detectar mentiras e acalmar emoções.",
  },
  {
    id: "engenharia_acao",
    name: "Engenharia (Ação)",
    attribute: "DES",
    requiresTraining: true,
    description: "Montar, desarmar ou operar mecanismos sob pressão.",
  },
  {
    id: "engenharia_intencao",
    name: "Engenharia (Intenção)",
    attribute: "INT",
    requiresTraining: true,
    description: "Projetar, analisar estruturas, máquinas e invenções.",
  },
  {
    id: "estrategia",
    name: "Estratégia",
    attribute: "INT",
    requiresTraining: true,
    description: "Planejar táticas militares, flancos e leitura de batalha.",
  },
  {
    id: "exploracao",
    name: "Exploração",
    attribute: "INT",
    requiresTraining: false,
    description: "Rastrear vestígios, mapear rotas e achar passagens.",
  },
  {
    id: "feitico",
    name: "Feitiço",
    attribute: "MAG",
    requiresTraining: true,
    description: "Conjurar feitiços da Septarquia, Indizível e Ruptura.",
  },
  {
    id: "fortitude",
    name: "Fortitude",
    attribute: "VIT",
    requiresTraining: false,
    description: "Resistir a venenos, doenças, frio extremo e restrições.",
  },
  {
    id: "furtividade",
    name: "Furtividade",
    attribute: "DES",
    requiresTraining: false,
    description: "Esconder-se, mover-se em silêncio e emboscar.",
  },
  {
    id: "intimidacao",
    name: "Intimidação",
    attribute: "CAR",
    requiresTraining: false,
    description: "Coagir, ameaçar ou quebrar o moral de adversários.",
  },
  {
    id: "ladinagem",
    name: "Ladinagem",
    attribute: "DES",
    requiresTraining: false,
    description: "Destrancar fechaduras, punguismo e prestidigitação.",
  },
  {
    id: "lideranca",
    name: "Liderança",
    attribute: "CAR",
    requiresTraining: false,
    description: "Comandar grupos, organizar defesas e inspirar confiança.",
  },
  {
    id: "mira",
    name: "Mira",
    attribute: "DES",
    requiresTraining: true,
    description: "Disparos com arcos, balestras, chicotes e arremessos.",
  },
  {
    id: "percepcao",
    name: "Percepção",
    attribute: "INT",
    requiresTraining: false,
    description: "Notar detalhes ocultos, emboscadas e pistas sutis.",
  },
  {
    id: "persuasao",
    name: "Persuasão",
    attribute: "CAR",
    requiresTraining: false,
    description: "Negociar, convencer, barganhar e fazer diplomacia.",
  },
  {
    id: "reflexos",
    name: "Reflexos",
    attribute: "DES",
    requiresTraining: false,
    description: "Reagir a armadilhas, explosões e perigos súbitos.",
  },
  {
    id: "sobrevivencia",
    name: "Sobrevivência",
    attribute: "VIT",
    requiresTraining: false,
    description: "Caça, abrigo, orientação em ermos e clima hostil.",
  },
  {
    id: "socorro",
    name: "Socorro",
    attribute: "INT",
    requiresTraining: true,
    description: "Estabilizar aliados morrendo (GD 25) e tratar ferimentos.",
  },
  {
    id: "trabalho_em_equipe",
    name: "Trabalho em Equipe",
    attribute: "INT",
    requiresTraining: true,
    description: "Coordenar ações combinadas e assistências táticas.",
  },
  {
    id: "violencia",
    name: "Violência",
    attribute: "FOR",
    requiresTraining: true,
    description: "Ataques corpo a corpo, força bruta e quebramento.",
  },
];

export const CONDITIONS: ConditionDef[] = [
  {
    id: "morrendo",
    name: "Morrendo",
    effect: "HP = 0. Tem 3 rodadas para ser estabilizado (Socorro GD 25).",
  },
  {
    id: "desmaiado",
    name: "Desmaiado",
    effect: "MN = 0 ou exaustão extrema. Inconsciente; precisa descansar 2 cenas.",
  },
  {
    id: "envenenado",
    name: "Envenenado",
    effect: "Sofre dano contínuo por rodada; cessa ao curar 1/4 do HP ou usar antídoto.",
  },
  {
    id: "atordoado",
    name: "Atordoado",
    effect: "Role 1d4 no turno: 1-3 não age; 4 age com -1d nos testes.",
  },
  {
    id: "cego",
    name: "Cego",
    effect:
      "Falha automática em testes de visão/Percepção visual; teste de CAR para não ficar Atordoado.",
  },
  { id: "surdo", name: "Surdo", effect: "Falha automática em testes dependentes de audição." },
  {
    id: "exausto",
    name: "Exausto",
    effect: "N1: -1/4 deslocamento | N2: -2d e -1 atributo | N3: Desmaia.",
  },
  {
    id: "amaldicoado",
    name: "Amaldiçoado",
    effect: "N1: Sem MN | N2: -1d combate | N3: 1d100 > 50 ataca aliados.",
  },
  {
    id: "amedrontado",
    name: "Amedrontado",
    effect: "Sem ação ofensiva direta contra a fonte do medo; -3d / -3d20.",
  },
  {
    id: "restrito",
    name: "Restrito",
    effect: "Imóvel; teste de Fortitude para escapar (-5 GD por aliado ajudando).",
  },
  {
    id: "confuso",
    name: "Confuso",
    effect: "Role 1d4 no turno para determinar comportamento caótico.",
  },
];

export const EVERMERE_MONTHS = [
  "Aquael (Água)",
  "Ignarion (Fogo)",
  "Glaciaris (Gelo)",
  "Ferronax (Metal)",
  "Terralis (Natureza)",
  "Stormarion (Raio)",
  "Aeralis (Vento)",
];

export const NOBLE_HOUSES = [
  "Nenhuma / Plebeu",
  "Casa Aurivell",
  "Clã Vetranor",
  "Clã Drevanis",
  "Clã Altherion",
  "Clã Ignavar",
  "Casa Syltherin",
  "Família Ventareal",
  "Clã Ferrovault",
  "Família Glacion",
  "Casa Fulminor",
];

export const GUILDS = [
  "Sem Guilda",
  "Asas de Anjo",
  "Ordem do Céu Infinito",
  "Garras Rubras",
  "Escudo da Aurora",
  "Círculo Prateado",
  "Lâminas do Silêncio",
];

export const ADVENTURER_RANKS = ["Grau D", "Grau C", "Grau B", "Grau A", "Grau S", "Grau Especial"];

export const DICE_MERGE_REFERENCE = [
  { level: 10, rule: "2d4 → 1d8" },
  { level: 40, rule: "1d4 + 1d6 → 1d10" },
  { level: 55, rule: "3d4 ou 2d6 → 1d12" },
  { level: 90, rule: "5d4 / 2d4+2d6 / 1d8+1d12 / 2d10 → 1d20" },
];

export interface FeiticeiroClassTestDef {
  classId: "necromante" | "ilusionista" | "encantador" | "druida";
  testName: string;
  formulaLabel: string;
  gdLabel: string;
  mnCostLabel: string;
  description: string;
  bonuses?: string[];
}

export const FEITICEIRO_CLASS_TESTS: Record<
  "necromante" | "ilusionista" | "encantador" | "druida",
  FeiticeiroClassTestDef
> = {
  necromante: {
    classId: "necromante",
    testName: "Teste de Necromancia",
    formulaLabel: "1d20 + Feitiço",
    gdLabel: "GD 15 a 30",
    mnCostLabel: "5 a 25 MN",
    description:
      "Para adquirir servo morto-vivo (o GD e o custo de Mana dependem do tamanho ou poder do servo, à mercê do Mestre).",
  },
  ilusionista: {
    classId: "ilusionista",
    testName: "Teste de Ilusão",
    formulaLabel: "1d20 + Feitiço",
    gdLabel: "GD 15",
    mnCostLabel: "5 MN",
    description:
      "Para criar uma ilusão sensorial (visões, sons ou sensações irreais para confundir ou enganar oponentes).",
  },
  encantador: {
    classId: "encantador",
    testName: "Teste de Encantamento",
    formulaLabel: "1d20 + Feitiço",
    gdLabel: "GD 15",
    mnCostLabel: "5 MN por item/arma",
    description:
      "Infunde Mana em armas, armaduras, escudos ou feitiços para fortalecer aliados ou enfraquecer oponentes.",
    bonuses: [
      "+1d base de dano em armas",
      "+1d base de cura em feitiços",
      "+5 RP em armaduras ou escudos",
      "+1d base de bônus de perícia",
    ],
  },
  druida: {
    classId: "druida",
    testName: "Teste de Transformação",
    formulaLabel: "1d20 + Feitiço",
    gdLabel: "GD 15",
    mnCostLabel: "5, 10 ou 15 MN",
    description:
      "Para assumir a forma de um animal da tabela de Transformações Animalescas durante uma cena (1x/dia pela Forma Selvagem).",
  },
};

export interface DruidWildShapeDef {
  id: "aguia" | "camaleao" | "lobo" | "sapo" | "urso";
  name: string;
  hp: number;
  mnCost: number;
  attackTest: string;
  damage: string;
}

export const DRUID_WILD_SHAPES: DruidWildShapeDef[] = [
  { id: "aguia", name: "Águia", hp: 50, mnCost: 5, attackTest: "1d20 + 1d8", damage: "2d4" },
  {
    id: "camaleao",
    name: "Camaleão",
    hp: 30,
    mnCost: 5,
    attackTest: "1d20 + 1d4",
    damage: "1d3",
  },
  { id: "lobo", name: "Lobo", hp: 70, mnCost: 10, attackTest: "1d20 + 1d10", damage: "1d12" },
  { id: "sapo", name: "Sapo", hp: 20, mnCost: 5, attackTest: "1d20 + 1d6", damage: "1d6" },
  { id: "urso", name: "Urso", hp: 130, mnCost: 15, attackTest: "1d20 + 1d12", damage: "2d10" },
];
