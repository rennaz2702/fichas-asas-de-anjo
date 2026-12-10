import type { EvermereCity, EvermereKingdomId } from "../types/rpg";

export const EVERMERE_KINGDOMS: Record<
  EvermereKingdomId,
  { name: string; element: string; color: string; summary: string }
> = {
  pyrosia: {
    name: "Pyrosia",
    element: "Fogo",
    color: "#ef4444",
    summary: "Reino vulcânico de forjas ancestrais, cinzas e ritos ardentes no noroeste.",
  },
  frostguard: {
    name: "Frostguard",
    element: "Gelo",
    color: "#38bdf8",
    summary:
      "Terras glaciais do norte extremo, marcadas por picos nevados, honra rígida e cidades errantes.",
  },
  terranovus: {
    name: "Terranovus",
    element: "Natureza",
    color: "#22c55e",
    summary: "Coração florestal de Evermere, lar da sede da Guilda Asas de Anjo em Hereforge.",
  },
  brocira: {
    name: "Brocira",
    element: "Vento",
    color: "#eab308",
    summary: "Planícies ventosas, moinhos colossais e torres suspensas no sudoeste.",
  },
  atlantica: {
    name: "Atlántica",
    element: "Água",
    color: "#3b82f6",
    summary: "Arquipélagos, torres oceânicas e portos fluviais dedicados ao comércio e marés.",
  },
  fulminis: {
    name: "Fulminis",
    element: "Raio",
    color: "#a855f7",
    summary:
      "Território de tempestades perpétuas, energia galvânica e o Pilar Elemental dos Raios.",
  },
  ferrostoke: {
    name: "Ferrostoke",
    element: "Metal",
    color: "#94a3b8",
    summary:
      "Império steampunk flutuante nos céus de Evermere, movido a engrenagens e vapor arcano.",
  },
};

export const EVERMERE_CITIES: EvermereCity[] = [
  // ================= PYROSIA (FOGO) =================
  {
    id: "brashkaar",
    name: "Brashkaar",
    kingdomId: "pyrosia",
    kingdomName: "Pyrosia",
    element: "fogo",
    x: 31.2,
    y: 26.8,
    government: "República",
    shortSummary:
      "República vulcânica construída às sombras do grande vulcão, movida por guildas de ferreiros e comércio de obsidiana.",
    description:
      "Erguida nas encostas fumegantes ao norte de Pyrosia, Brashkaar prospera sobre o calor geotérmico e minas profundas de minérios incandescentes. Suas avenidas de pedra vulcânica são iluminadas por braseiros eternos.",
    culture:
      "Valoriza o mérito artesanal, a resistência física e debates acalorados no conselho cívico. Ferreiros e engenheiros gozam de grande prestígio social.",
    clothing:
      "Couros tratados contra calor, túnicas vermelho-escuro com detalhes de latão e aventais ignífugos no cotidiano.",
    holidays:
      "Festival da Primeira Forja, celebrado com competições de metalurgia e desfiles de tochas.",
    religion: "Devoção ao Pilar do Fogo como chama civilizadora da criação e do progresso.",
    races: "Humanos, Anões, Dragorianos de asas vermelhas e Sombrianos.",
  },
  {
    id: "emberfall",
    name: "Emberfall",
    kingdomId: "pyrosia",
    kingdomName: "Pyrosia",
    element: "fogo",
    x: 26.2,
    y: 36.8,
    government: "Oligarquia",
    shortSummary:
      "Cidade de fissuras flamejantes governada por casas mercantis que controlam o comércio de carvão arcano.",
    description:
      "Situada entre ravinas cortadas por rios de lava lenta, Emberfall é dominada por famílias oligárquicas que detêm monopólios de fundição e pedras térmicas.",
    culture:
      "Pragmática e competitiva; contratos selados em cera vermelha têm força de lei absoluta.",
    clothing: "Capas pesadas cinza-carvão com bordados dourados e medalhões de família.",
    holidays: "Noite das Brasas Caídas, marcada por leilões nobres e lanternas flutuantes.",
    religion: "Culto pragmático às chamas como símbolo de fortuna e poder duradouro.",
    races: "Humanos, Sombrianos, Anões e Skalvins negociantes.",
  },
  {
    id: "molgrad",
    name: "Molgrad",
    kingdomId: "pyrosia",
    kingdomName: "Pyrosia",
    element: "fogo",
    x: 34.8,
    y: 36.4,
    government: "Monarquia",
    shortSummary:
      "Bastilha monárquica de chaminés imponentes e corte tradicional de cavaleiros do fogo.",
    description:
      "Fortaleza-capital histórica da fronteira leste de Pyrosia, Molgrad combina palácios de basalto negro com enormes altos-fornos reais que abastecem exércitos inteiros.",
    culture:
      "Hierárquica e honrosa, guiada por códigos antigos de cavalaria flamejante e lealdade à coroa.",
    clothing: "Armaduras brunidas, mantos escarlates e brasões forjados em cobre e ouro.",
    holidays: "Coroação das Cinzas e Torneio da Chama Real.",
    religion: "Culto oficial à Chama Soberana, legitimando a linhagem real.",
    races: "Humanos, Dragorianos, Grimholks e Sombrianos.",
  },
  {
    id: "ashdell",
    name: "Ashdell",
    mapLabel: "Ashdali",
    kingdomId: "pyrosia",
    kingdomName: "Pyrosia",
    element: "fogo",
    x: 25.2,
    y: 44.2,
    government: "Ditadura",
    shortSummary:
      "Cidade militarizada sob regime férreo no extremo sul vulcânico, marcada por arenas e disciplina rígida.",
    description:
      "Cercada por muralhas de escória vulcânica, Ashdell (também grafada Ashdali em cartas náuticas) é mantida sob controle estrito de comandantes militares que exigem obediência absoluta.",
    culture:
      "Marcial e austera; disputas frequentemente se resolvem em duelos sancionados e provas de resistência.",
    clothing: "Uniformes escuros de placas leves, faixas de patente e botas reforçadas de ferro.",
    holidays: "Dia do Juramento de Ferro, com paradas militares obrigatórias.",
    religion: "Veneração ao Fogo como provação que separa os fortes dos fracos.",
    races: "Humanos, Grimholks, Reptálios e Sombrianos.",
  },
  {
    id: "varkrath",
    name: "Varkrath",
    kingdomId: "pyrosia",
    kingdomName: "Pyrosia",
    element: "fogo",
    x: 34.6,
    y: 41.2,
    government: "Teocracia",
    shortSummary:
      "Santuário teocrático onde sacerdotes piromantes preservam escrituras antigas e rituais purificadores.",
    description:
      "Seus templos em degraus de pedra vermelha cercam uma chama perpétua considerada sagrada por todo o reino. Peregrinos sobem as escadarias em busca de bênçãos ou purificação.",
    culture:
      "Devota, solene e profundamente ritualística, com cantos corais entoados ao amanhecer e ao crepúsculo.",
    clothing:
      "Vestes longas em tons de açafrão, carmesim e cinza, com incensários presos ao cinto.",
    holidays: "Solstício da Purificação e Vigília da Pira Eterna.",
    religion: "Teocracia centrada na Ordem da Chama Sagrada.",
    races: "Humanos, Sombrianos, Dragorianos e Clérigos de várias origens.",
  },

  // ================= FROSTGUARD (GELO) =================
  {
    id: "rimehold",
    name: "Rimehold",
    kingdomId: "frostguard",
    kingdomName: "Frostguard",
    element: "gelo",
    x: 41.2,
    y: 21.8,
    government: "Teocracia Ditatorial",
    shortSummary:
      "Cidadela congelada de dogmas severos onde o clero glacial governa com mão de ferro.",
    description:
      "Esculpida em geleiras milenares no noroeste de Frostguard, Rimehold impõe ordem absoluta sobre seus cidadãos para sobreviver às nevascas implacáveis.",
    culture:
      "Severa, silenciosa e disciplinada; a heresia ou desperdício de suprimentos são punidos duramente.",
    clothing:
      "Peles brancas espessas, mantos azul-gelo com símbolos clericais e máscaras contra vento cortante.",
    holidays: "Noite do Silêncio Branco, dia de jejum e meditação coletiva.",
    religion: "Doutrina ortodoxa do Gelo Eterno como preservador da pureza.",
    races: "Humanos, Lobarianos, Anões do norte e Elfos pálidos.",
  },
  {
    id: "hailspire",
    name: "Hailspire",
    mapLabel: "Hallspire",
    kingdomId: "frostguard",
    kingdomName: "Frostguard",
    element: "gelo",
    x: 47.2,
    y: 21.0,
    government: "Monarquia",
    shortSummary:
      "Reino montanhês de torres nevadas, caçadores de feras árticas e nobreza tradicional.",
    description:
      "Coroada pelos picos mais altos de Frostguard, Hailspire (Hallspire) abriga salões aquecidos por grandes lareiras e muralhas que resistem a avalanches e monstros glaciais.",
    culture:
      "Hospitalidade sagrada dentro dos salões de inverno, mesclada com orgulho aristocrático e sagas cantadas.",
    clothing: "Casacos forrados de pele de urso, broches de prata e estandartes azuis e prateados.",
    holidays: "Banquete da Aurora Boreal e Caçada do Grande Alce.",
    religion: "Reverência aos espíritos ancestrais das montanhas e ao Pilar do Gelo.",
    races: "Humanos, Lobarianos, Anões e Dragorianos de asas brancas.",
  },
  {
    id: "fjornstad",
    name: "Fjornstad",
    kingdomId: "frostguard",
    kingdomName: "Frostguard",
    element: "gelo",
    x: 40.8,
    y: 39.8,
    government: "Ditadura",
    shortSummary:
      "Cidade industrial gelada de torres de vapor e fortalezas que vigiam a fronteira com Pyrosia.",
    description:
      "Marcada por grandes caldeiras que mantêm seus canais livres do gelo, Fjornstad vive em prontidão militar constante devido à proximidade tensa com o reino vulcânico.",
    culture:
      "Funcional, dura e focada em sobrevivência, mineração de gelo arcano e guarda fronteiriça.",
    clothing: "Sobretudos pesados de lã impermeável, óculos de proteção e botas cravadas.",
    holidays: "Marcha do Degelo, celebrando a resistência da guarnição.",
    religion: "Fé discreta voltada à proteção contra o frio e a guerra.",
    races: "Humanos, Ferronianos, Anões e Grimholks.",
  },
  {
    id: "norrvik",
    name: "Norrvik",
    kingdomId: "frostguard",
    kingdomName: "Frostguard",
    element: "gelo",
    x: 46.8,
    y: 35.0,
    government: "República",
    shortSummary:
      "Próspera vila-república de pescadores, artesãos de madeira e comerciantes das rotas do norte.",
    description:
      "Com casas de troncos esculpidos e telhados íngremes, Norrvik é o ponto mais acolhedor de Frostguard, servindo de entreposto entre as montanhas e as florestas de Terranovus.",
    culture:
      "Comunitária e democrática; decisões importantes são tomadas em assembleias abertas na praça central.",
    clothing: "Túnicas bordadas em lã colorida, gorros de pele e mantos práticos para viagem.",
    holidays: "Feira das Lanternas de Gelo e Festival da Colheita Invernal.",
    religion: "Panteão aberto de agradecimento pelas marés frias e boas viagens.",
    races: "Humanos, Lobarianos, Anões, Gatonianos e viajantes de Terranovus.",
  },
  {
    id: "glacethorn",
    name: "Glacethorn",
    kingdomId: "frostguard",
    kingdomName: "Frostguard",
    element: "gelo",
    x: 41.5,
    y: 29.0,
    isNomadic: true,
    government: "Oligarquia (Cidade Nômade)",
    shortSummary:
      "Cidade nômade de caravanas e trenós colossais que migra pelas planícies congeladas de Frostguard.",
    description:
      "Sem endereço fixo no mapa, Glacethorn desloca-se sobre enormes plataformas puxadas por bestas árticas e velas de vento, seguindo rotas seguras entre as tempestades de neve.",
    culture:
      "Regida por um conselho de clãs navegadores que guardam mapas secretos do gelo mutável.",
    clothing:
      "Vestes modulares leves porém térmicas, com sinos de prata que evitam perder-se na nevasca.",
    holidays: "Noite do Acampamento Novo, a cada grande migração sazonal.",
    religion: "Culto às estrelas-guia e aos ventos congelantes.",
    races: "Humanos, Lobarianos, Elfos, Centauros árticos e Skalvins.",
  },

  // ================= TERRANOVUS (NATUREZA) =================
  {
    id: "eldenwood",
    name: "Eldenwood",
    kingdomId: "terranovus",
    kingdomName: "Terranovus",
    element: "natureza",
    x: 55.2,
    y: 31.0,
    government: "Monarquia",
    shortSummary:
      "Reino ancestral entre árvores colossais onde a corte élfica e druídica preserva o equilíbrio verde.",
    description:
      "Suas torres vivas crescem integradas a carvalhos seculares cortados por pontes suspensas e riachos límpidos. É o coração espiritual da tradição florestal de Terranovus.",
    culture:
      "Artística, contemplativa e respeitosa aos ciclos da vida; música de harpas e poesia são altamente valorizadas.",
    clothing: "Sedas vegetais em verde-musgo, marrom e dourado, adornadas com folhas prateadas.",
    holidays: "Despertar da Primavera e Dança das Folhas Douradas.",
    religion: "Veneração à Grande Árvore e ao Pilar da Natureza.",
    races: "Elfos, Fadíneos, Sátiros, Centauros e Humanos.",
  },
  {
    id: "sylvaria",
    name: "Sylvaria",
    kingdomId: "terranovus",
    kingdomName: "Terranovus",
    element: "natureza",
    x: 64.8,
    y: 27.5,
    government: "Oligarquia Ditatorial",
    shortSummary:
      "Domínio florestal fechado sob controle rígido de linhagens poderosas que guardam segredos botânicos.",
    description:
      "Escondida entre copas densas e colinas escarpadas no nordeste de Terranovus, Sylvaria mantém fronteiras vigiadas e leis severas contra intrusos.",
    culture:
      "Elitista e reservada; casas nobres disputam influência através de venenos raros, alquimia e feitiçaria natural.",
    clothing: "Mantos escuros esmeralda com golas altas, joias de âmbar e máscaras cerimoniais.",
    holidays: "Baile das Orquídeas Sombrias, restrito à elite governante.",
    religion: "Culto severo à lei da selva: apenas os mais aptos merecem florescer.",
    races: "Elfos, Silvagantes, Fadíneos e Humanos aristocratas.",
  },
  {
    id: "hereforge",
    name: "Hereforge",
    mapLabel: "Heretorge",
    kingdomId: "terranovus",
    kingdomName: "Terranovus",
    element: "natureza",
    x: 61.8,
    y: 34.8,
    isCapitalOrLandmark: true,
    government: "República (Sede da Guilda Asas de Anjo)",
    shortSummary:
      "Encruzilhada vibrante de aventureiros e sede oficial da lendária Guilda Asas de Anjo!",
    description:
      "Construída junto à confluência dos grandes rios de Terranovus, Hereforge (Heretorge) é o centro cosmopolita onde heróis de todos os reinos se registram, aceitam missões de Grau D a Grau Especial e partem em expedições.",
    culture:
      "Acolhedora, agitada e meritocrática. Suas tavernas, murais de contratos e mercados de equipamentos funcionam dia e noite.",
    clothing:
      "Mistura livre de estilos de toda Evermere, com destaque para capas de viagem e insígnias douradas de guilda.",
    holidays:
      "Festival das Asas Douradas, celebrando a fundação da Guilda e homenageando aventureiros.",
    religion: "Liberdade de culto ampla; santuários dedicados a todos os elementos da Septarquia.",
    races: "Todas as 18 raças de Evermere convivem diariamente em Hereforge.",
  },
  {
    id: "patrobitos",
    name: "Patrobitos",
    mapLabel: "Patrobitoe",
    kingdomId: "terranovus",
    kingdomName: "Terranovus",
    element: "natureza",
    x: 52.8,
    y: 41.8,
    government: "Ditadura",
    shortSummary:
      "Fortaleza ribeirinha de disciplina rígida dedicada à exploração de recursos florestais e defesa fluvial.",
    description:
      "Localizada na margem sudoeste de Terranovus, Patrobitos (Patrobitoe) controla o tráfego fluvial e extrai madeiras raras sob comando de um regente autoritário.",
    culture:
      "Focada no trabalho pesado, segurança constante e desconfiança com forasteiros sem salvo-conduto.",
    clothing: "Roupas práticas em verde-oliva e couro marrom, com braçadeiras de identificação.",
    holidays: "Dia da Colheita Obrigatória e Revista das Tropas Fluviais.",
    religion: "Devoção utilitária à terra que provê sustento mediante esforço.",
    races: "Humanos, Silvagantes, Reptálios e Grimholks.",
  },
  {
    id: "greenholt",
    name: "Greenholt",
    kingdomId: "terranovus",
    kingdomName: "Terranovus",
    element: "natureza",
    x: 68.2,
    y: 41.2,
    government: "Teocracia",
    shortSummary:
      "Cidade-santuário de druidas e curandeiros cercada por bosques sagrados e jardins medicinais.",
    description:
      "Erguida no sudeste de Terranovus, Greenholt é famosa por seus hospitais botânicos, bibliotecas de herbologia e ordens clericais voltadas à cura.",
    culture:
      "Pacífica, compassiva e voltada ao estudo da vida, onde feridos de guerra recebem abrigo independentemente de bandeira.",
    clothing: "Túnicas brancas e verdes de linho natural, coroas de ramos e bolsas de ervas.",
    holidays: "Semana da Cura Plena e Benção das Sementes.",
    religion: "Teocracia druídica devota à harmonia vital da Natureza.",
    races: "Elfos, Fadíneos, Clarions, Humanos e Centauros.",
  },

  // ================= BROCIRA (VENTO) =================
  {
    id: "wyndholm",
    name: "Wyndholm",
    kingdomId: "brocira",
    kingdomName: "Brocira",
    element: "vento",
    x: 20.5,
    y: 59.5,
    government: "República",
    shortSummary:
      "República livre entre cânions ventosos e oásis verdes, lar de exploradores, mensageiros e planadores.",
    description:
      "Situada a oeste das grandes planícies de Brocira, Wyndholm aproveita as correntes ascendentes para transporte ágil, comunicações e comércio livre.",
    culture:
      "Espírito independente, valoriza a liberdade individual, corridas aéreas e hospitalidade a viajantes.",
    clothing:
      "Tecidos leves esvoaçantes em ocre, creme e azul-celeste, lenços contra poeira e óculos de voo.",
    holidays: "Festival dos Planadores e Corrida da Brisa Livre.",
    religion: "Culto leve e poético ao Vento como sopro de liberdade.",
    races: "Silfianos, Humanos, Gatonianos, Sátiros e Centauros.",
  },
  {
    id: "arvandor",
    name: "Arvandor",
    kingdomId: "brocira",
    kingdomName: "Brocira",
    element: "vento",
    x: 35.8,
    y: 57.5,
    government: "Monarquia",
    shortSummary:
      "Capital dourada de torres esguias e palácios ao vento que domina o norte de Brocira.",
    description:
      "Com pináculos dourados visíveis a léguas de distância, Arvandor é o centro diplomático e artístico do reino do Vento, famosa por seus bailes e academias de esgrima.",
    culture: "Refinada, cortês e apreciadora das artes, música e oratória.",
    clothing: "Capas assimétricas douradas e azuis, broches emplumados e calçados leves.",
    holidays: "Grande Baile das Nuvens e Aniversário da Coroa.",
    religion: "Veneração solene aos céus limpos e ao Pilar do Vento.",
    races: "Humanos, Silfianos, Elfos e Clarions.",
  },
  {
    id: "skylorne",
    name: "Skylorne",
    kingdomId: "brocira",
    kingdomName: "Brocira",
    element: "vento",
    x: 29.8,
    y: 68.5,
    government: "Ditadura",
    shortSummary:
      "Centro dos gigantescos moinhos de vento de Brocira, controlado por um regime industrial autoritário.",
    description:
      "Dominada por moinhos colossais que geram força mecânica para toda a região central, Skylorne vive sob rígidas cotas de produção e patrulhas constantes.",
    culture:
      "Pragmática e tensa; trabalhadores organizam silenciosas redes de solidariedade sob o olhar dos supervisores.",
    clothing: "Macacões de lona resistente, faixas amarelas de setor e proteções auriculares.",
    holidays: "Dia da Grande Engrenagem, celebração oficial do regime.",
    religion: "Culto estatal que associa a obediência ao fluxo constante do vento.",
    races: "Humanos, Skalvins, Anões e Silfianos.",
  },
  {
    id: "aerindor",
    name: "Aerindor",
    kingdomId: "brocira",
    kingdomName: "Brocira",
    element: "vento",
    x: 24.8,
    y: 78.8,
    government: "Oligarquia",
    shortSummary:
      "Cidadela entre picos secos do sudoeste controlada por consórcios de rotas aéreas e mercadores.",
    description:
      "Cravada entre montanhas esculpidas por vendavais, Aerindor concentra cofres mercantis, caravanas do deserto e guildas de transporte rápido.",
    culture:
      "Sofisticada nos negócios, valoriza astúcia, riqueza e influência entre famílias mercantis.",
    clothing: "Seda leve cor de areia, joias delicadas e turbantes ou echarpes bordadas.",
    holidays: "Feira dos Mil Ventos, o maior mercado sazonal do sudoeste.",
    religion: "Benevolência aos espíritos das correntes favoráveis de viagem.",
    races: "Humanos, Gatonianos, Silfianos e Sátiros.",
  },
  {
    id: "galewatch",
    name: "Galewatch",
    kingdomId: "brocira",
    kingdomName: "Brocira",
    element: "vento",
    x: 35.8,
    y: 76.2,
    government: "Teocracia Monárquica",
    shortSummary:
      "Fortaleza-templo fronteiriça que guarda a passagem entre Brocira e as terras litorâneas de Atlántica.",
    description:
      "Erguida diante do grande cinturão verde que separa os dois reinos, Galewatch une a autoridade de um monarca-sacerdote a sentinelas que preveem tempestades e invasões.",
    culture: "Vigilante, piedosa e hospitaleira com peregrinos que cruzam a fronteira em paz.",
    clothing:
      "Tabardos brancos e dourados sobre armaduras leves, sempre acompanhados de estandartes ao vento.",
    holidays: "Vigília dos Quatro Ventos e Bênção das Sentinelas.",
    religion: "Teocracia do Sopro Sagrado, unindo fé e linhagem real.",
    races: "Humanos, Silfianos, Centauros e Elfos.",
  },

  // ================= ATLÁNTICA (ÁGUA) =================
  {
    id: "lynmare",
    name: "Lynmare",
    kingdomId: "atlantica",
    kingdomName: "Atlántica",
    element: "agua",
    x: 51.2,
    y: 64.5,
    government: "Monarquia",
    shortSummary:
      "Elegante cidade costeira de lagos cristalinos e palácios refletidos nas águas tranquilas.",
    description:
      "Construída ao redor de uma baía azul-turquesa protegida, Lynmare é a joia diplomática de Atlántica, celebrada por seus aquedutos, jardins aquáticos e escolas de magia hídrica.",
    culture: "Elegante, musical e ligada às marés; a etiqueta local valoriza serenidade e fluidez.",
    clothing: "Tecidos fluidos azul-marinho, turquesa e pérola, adornados com conchas lapidadas.",
    holidays: "Festival da Lua nas Águas, com barcos iluminados cobrindo toda a baía.",
    religion: "Veneração ao Pilar da Água e aos ciclos lunares.",
    races: "Thalmos, Humanos, Elfos e Clarions.",
  },
  {
    id: "tideholm",
    name: "Tideholm",
    mapLabel: "Tidehehn",
    kingdomId: "atlantica",
    kingdomName: "Atlántica",
    element: "agua",
    x: 41.8,
    y: 82.8,
    government: "República",
    shortSummary:
      "Porto republicano movimentado de marinheiros, estaleiros e comércio marítimo livre.",
    description:
      "Apoiado na ponta sul do continente ocidental, Tideholm (Tidehehn) reúne docas agitadas, guildas de navegadores e mercados de especiarias vindas de todo o oceano.",
    culture:
      "Descontraída, franca e aventureira; histórias de monstros marinhos e tesouros ecoam em cada taverna portuária.",
    clothing:
      "Casacos impermeáveis de marinheiro, botas altas e amuletos de sorte contra tempestades.",
    holidays: "Regata da Maré Alta e Noite dos Navegadores.",
    religion: "Preces práticas às correntes seguras e espíritos do mar.",
    races: "Humanos, Thalmos, Gatonianos, Piratas de todas as raças.",
  },
  {
    id: "aquaris",
    name: "Aquaris",
    kingdomId: "atlantica",
    kingdomName: "Atlántica",
    element: "agua",
    x: 59.5,
    y: 76.0,
    government: "Ditadura",
    shortSummary:
      "Três torres colossais erguidas diretamente do oceano profundo, controlando as rotas centrais com mão firme.",
    description:
      "Símbolo inconfundível de Atlántica, Aquaris consiste em torres monumentais de pedra marinha que se estendem das profundezas até acima das ondas, cobrando pedágios e vigiando o mar aberto.",
    culture:
      "Rígida, disciplinada e verticalizada; cada andar das torres reflete posição social e acesso à luz solar.",
    clothing: "Uniformes azul-escuro e prata, capas impermeáveis e insígnias de nível.",
    holidays: "Dia da Grande Maré, com inspeção da frota oceânica.",
    religion: "Culto estatal ao domínio absoluto sobre o abismo marinho.",
    races: "Thalmos, Humanos, Reptálios e Dragorianos de asas azul-escuro.",
  },
  {
    id: "velmora",
    name: "Velmora",
    kingdomId: "atlantica",
    kingdomName: "Atlántica",
    element: "agua",
    x: 55.2,
    y: 88.2,
    government: "Oligarquia",
    shortSummary:
      "Arquipélago tropical exuberante governado por famílias mercantis de pérolas, corais e alquimia marinha.",
    description:
      "Composto por ilhas verdejantes cercadas por recifes brilhantes ao sul, Velmora é um paraíso opulento onde consórcios marítimos negociam raridades subaquáticas.",
    culture: "Festiva, opulenta e movida por influência comercial e mecenato artístico.",
    clothing: "Vestes leves tropicais, colares de pérolas e tecidos tingidos de coral e esmeralda.",
    holidays: "Carnaval das Pérolas e Festival dos Recifes Luminosos.",
    religion: "Agradecimento festivo às águas férteis que trazem abundância.",
    races: "Thalmos, Humanos, Sátiros e Reptálios.",
  },
  {
    id: "naquora",
    name: "Naquora",
    kingdomId: "atlantica",
    kingdomName: "Atlántica",
    element: "agua",
    x: 62.5,
    y: 81.8,
    government: "Teocracia",
    shortSummary: "Ilhas sagradas de templos submersos e oráculos das águas profundas.",
    description:
      "Pequeno arquipélago místico envolto em névoa suave, Naquora abriga mosteiros metade acima, metade abaixo da linha da maré, onde profetas escutam os sussurros do oceano.",
    culture: "Contemplativa, silenciosa e hospitaleira a buscadores espirituais e curandeiros.",
    clothing: "Mantos branco-espuma e azul-claro, descalços nos pátios molhados dos templos.",
    holidays: "Eclipse da Maré Calma e Rito do Batismo Oceânico.",
    religion: "Teocracia mística dedicada à pureza primordial da Água.",
    races: "Thalmos, Elfos, Clarions e Humanos devotos.",
  },

  // ================= FULMINIS (RAIO) =================
  {
    id: "arcspire",
    name: "Arcspire",
    kingdomId: "fulminis",
    kingdomName: "Fulminis",
    element: "raio",
    x: 69.2,
    y: 60.5,
    government: "Ditadura",
    shortSummary:
      "Fortaleza de para-raios arcanos no oeste de Fulminis que concentra poder elétrico sob comando autoritário.",
    description:
      "Coberta por nuvens carregadas constantes, Arcspire captura descargas elétricas em torres negras para alimentar armas, barreiras e fábricas controladas pelo regime.",
    culture:
      "Intensa, veloz e implacável; a eficiência e a força bruta elétrica definem o valor de cada cidadão.",
    clothing: "Casacos de couro isolante roxo-escuro, detalhes de cobre e luvas aterradas.",
    holidays: "Dia da Alta Voltagem, marcado por descargas sincronizadas no céu.",
    religion: "Culto à potência indomável do relâmpago como instrumento de domínio.",
    races: "Humanos, Ferronianos, Dragorianos de asas roxas/ciano e Sombrianos.",
  },
  {
    id: "castelo_tempest",
    name: "Castelo de Tempest",
    kingdomId: "fulminis",
    kingdomName: "Fulminis",
    element: "raio",
    x: 76.2,
    y: 63.5,
    isCapitalOrLandmark: true,
    government: "Marco Elemental (Pilar dos Raios)",
    shortSummary:
      "Cidadela lendária no coração de Fulminis que guarda o Pilar Elemental dos Raios.",
    description:
      "Erguido sobre colinas violetas sob tempestades eternas, o Castelo de Tempest pulsa com energia pura da Septarquia. Estudiosos, heróis e conquistadores disputam o acesso aos seus segredos.",
    culture: "Mística e solene, protegida por guardiões veteranos e barreiras galvânicas.",
    clothing: "Armaduras isoladas com filamentos dourados e mantos púrpura cerimoniais.",
    holidays: "Convergência da Trovoada, quando os raios iluminam todo o continente.",
    religion: "Centro sagrado de reverência ao Pilar Elemental dos Raios.",
    races: "Guardiões de múltiplas raças, Clarions, Ferronianos e Elfos arcanos.",
  },
  {
    id: "stormfall",
    name: "Stormfall",
    kingdomId: "fulminis",
    kingdomName: "Fulminis",
    element: "raio",
    x: 84.8,
    y: 59.0,
    government: "Teocracia",
    shortSummary:
      "Cidade-templo no nordeste de Fulminis onde sacerdotes interpretam os trovões como voz divina.",
    description:
      "Construída sob nuvens baixas que jamais cessam de trovejar, Stormfall reúne seminários de magia elétrica e tribunais clericais que julgam em nome da tempestade.",
    culture:
      "Fervorosa, ritualística e apaixonada; discursos são feitos em tom vibrante como o trovão.",
    clothing: "Túnicas violetas com raios bordados em fio dourado e cajados condutores.",
    holidays: "Vigília do Grande Relâmpago.",
    religion: "Teocracia devota à Tempestade Sagrada.",
    races: "Humanos, Clarions, Dragorianos e Silfianos.",
  },
  {
    id: "zephiron",
    name: "Zephiron",
    kingdomId: "fulminis",
    kingdomName: "Fulminis",
    element: "raio",
    x: 73.6,
    y: 76.8,
    government: "Oligarquia",
    shortSummary:
      "Torre-cidadela do sudoeste governada por arquimagos e inventores de baterias elementais.",
    description:
      "Zephiron concentra os maiores laboratórios galvânicos de Evermere, exportando cristais carregados e dispositivos de iluminação para todo o continente.",
    culture:
      "Inovadora, excêntrica e competitiva; descobertas científicas garantem assento no conselho.",
    clothing:
      "Jalecos reforçados de couro e tecido púrpura, óculos de lentes escuras e bobinas portáteis.",
    holidays: "Simpósio da Centelha, grande feira de invenções elétricas.",
    religion: "Visão filosófica do Raio como a fagulha do intelecto.",
    races: "Clarions, Skalvins, Humanos e Ferronianos.",
  },
  {
    id: "stormwatch",
    name: "Stormwatch",
    kingdomId: "fulminis",
    kingdomName: "Fulminis",
    element: "raio",
    x: 82.2,
    y: 71.5,
    government: "Império",
    shortSummary:
      "Sede imperial militarista entre montanhas elétricas que busca expandir sua influência sobre Fulminis.",
    description:
      "Guarnecida por picos escarpados e legiões disciplinadas equipadas com armas energizadas, Stormwatch projeta poder imperial sobre o sudeste do mapa.",
    culture: "Orgulhosa, ambiciosa e altamente estruturada em patentes civis e militares.",
    clothing: "Uniformes imperiais púrpura e aço escovado, capas curtas e brasões de relâmpago.",
    holidays: "Dia da Ascensão Imperial e Jogos da Tempestade.",
    religion: "Culto imperial que exalta a grandeza do raio soberano.",
    races: "Humanos, Ferronianos, Grimholks e Dragorianos.",
  },
  {
    id: "thundorrah",
    name: "Thundorrah",
    kingdomId: "fulminis",
    kingdomName: "Fulminis",
    element: "raio",
    x: 78.5,
    y: 55.8,
    isNomadic: true,
    government: "República (Cidade Nômade)",
    shortSummary:
      "Comboio republicano nômade de veículos eletromagnéticos que persegue tempestades para recarregar energia.",
    description:
      "Formada por caravanas blindadas interligadas que se deslocam ao longo dos corredores de tempestade de Fulminis, Thundorrah negocia baterias e resgata viajantes perdidos.",
    culture:
      "Solidária, dinâmica e democrática; todos a bordo têm voz nas rotas e divisão de carga.",
    clothing: "Trajes práticos isolantes com capas refletoras e ferramentas à cintura.",
    holidays: "Noite da Carga Plena, celebrada após tempestades especialmente intensas.",
    religion: "Gratidão coletiva às nuvens que mantêm a cidade viva.",
    races: "Skalvins, Humanos, Gatonianos, Silfianos e Ferronianos.",
  },

  // ================= FERROSTOKE (METAL - CÉUS) =================
  {
    id: "ferrostoke",
    name: "Ferrostoke",
    kingdomId: "ferrostoke",
    kingdomName: "Ferrostoke",
    element: "metal",
    x: 86.5,
    y: 23.0,
    isFloating: true,
    isCapitalOrLandmark: true,
    government: "Império Steampunk Flutuante",
    shortSummary:
      "Colossal arquipélago imperial de ferro, latão e vapor que flutua permanentemente acima das nuvens de Evermere!",
    description:
      "Suspensa nos céus por motores titânicos de vapor arcano e núcleos do Pilar do Metal, Ferrostoke não repousa sobre terra firme. Seus dirigíveis conectam os céus aos reinos abaixo, tornando-a a maior potência tecnológica de Evermere.",
    culture:
      "Fascinada por precisão mecânica, relojoaria, engenharia e progresso industrial. Cada cidadão orgulha-se de sua contribuição à grande engrenagem imperial.",
    clothing:
      "Estética steampunk refinada: sobretudos de couro e lã, coletes de latão, relógios de bolso, óculos de aviador e próteses mecânicas ornamentadas.",
    holidays: "Festival das Caldeiras Celestes e Desfile dos Dirigíveis Imperiais.",
    religion: "Reverência ao Pilar do Metal e à perfeição eterna da Grande Máquina.",
    races: "Ferronianos, Skalvins, Anões, Humanos e Clarions.",
  },
];
