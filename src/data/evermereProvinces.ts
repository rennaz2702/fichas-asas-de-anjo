import type { EvermereKingdomId } from "../types/rpg";

export interface EvermereProvincePolygon {
  id: EvermereKingdomId;
  name: string;
  elementLabel: string;
  color: string;
  /** SVG polygon points in 0..100% coordinate space */
  points: string;
  labelX: number;
  labelY: number;
  geopolitics: string;
}

/**
 * Interactive vector province boundaries mapped 1:1 to the official Evermere map (0..100%).
 * Allows province hover highlighting, geopolitical tooltips, and click-to-focus filtering.
 */
export const EVERMERE_PROVINCES: EvermereProvincePolygon[] = [
  {
    id: "pyrosia",
    name: "Pyrosia",
    elementLabel: "Fogo",
    color: "#ef4444",
    points: "20,25 32,20 38,24 38,44 27,48 19,43 18,32",
    labelX: 29,
    labelY: 33,
    geopolitics:
      "Terras vulcânicas do noroeste. Abriga repúblicas de ferreiros (Brashkaar), oligarquias de carvão arcano e o santuário de Varkrath.",
  },
  {
    id: "frostguard",
    name: "Frostguard",
    elementLabel: "Gelo",
    color: "#38bdf8",
    points: "38,16 52,16 52,38 44,44 38,42",
    labelX: 45,
    labelY: 27,
    geopolitics:
      "Reino glacial do norte extremo. Picos nevados, fronteira militarizada com Pyrosia e a cidade nômade de Glacethorn.",
  },
  {
    id: "terranovus",
    name: "Terranovus",
    elementLabel: "Natureza",
    color: "#22c55e",
    points: "52,18 67,18 74,30 71,44 50,45 48,36",
    labelX: 60,
    labelY: 31,
    geopolitics:
      "Coração florestal de Evermere. Lar da sede oficial da Guilda Asas de Anjo em Hereforge e dos bosques élficos de Eldenwood.",
  },
  {
    id: "brocira",
    name: "Brocira",
    elementLabel: "Vento",
    color: "#eab308",
    points: "10,51 44,48 45,73 41,87 28,87 12,72",
    labelX: 27,
    labelY: 66,
    geopolitics:
      "Planícies de ventos constantes, moinhos colossais de Skylorne e as torres douradas de Arvandor.",
  },
  {
    id: "atlantica",
    name: "Atlántica",
    elementLabel: "Água",
    color: "#3b82f6",
    points: "44,58 56,57 65,70 65,91 40,91 38,76",
    labelX: 52,
    labelY: 77,
    geopolitics:
      "Baías, torres oceânicas de Aquaris, portos republicanos de Tideholm e arquipélagos de Velmora e Naquora.",
  },
  {
    id: "fulminis",
    name: "Fulminis",
    elementLabel: "Raio",
    color: "#a855f7",
    points: "64,51 91,50 92,76 74,84 65,72",
    labelX: 78,
    labelY: 66,
    geopolitics:
      "Domínio de tempestades perpétuas onde repousa o Castelo de Tempest (Pilar dos Raios) e a caravana elétrica de Thundorrah.",
  },
  {
    id: "ferrostoke",
    name: "Ferrostoke",
    elementLabel: "Metal",
    color: "#94a3b8",
    points: "79,15 94,15 94,31 79,31",
    labelX: 86.5,
    labelY: 23,
    geopolitics:
      "Império steampunk flutuante suspenso acima das nuvens por motores de vapor arcano e núcleos do Pilar do Metal.",
  },
];
