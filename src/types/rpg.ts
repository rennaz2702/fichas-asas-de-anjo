export type AttributeKey = "FOR" | "DES" | "MAG" | "VIT" | "INT" | "CAR";

export type ArchetypeId = "pugnadores" | "feiticeiros" | "eximios";

export type ElementId =
  | "agua"
  | "fogo"
  | "gelo"
  | "metal"
  | "natureza"
  | "raio"
  | "vento"
  | "indizivel"
  | "ruptura";

export type SkillId =
  | "violencia"
  | "acrobacia"
  | "engenharia_acao"
  | "furtividade"
  | "ladinagem"
  | "mira"
  | "reflexos"
  | "arcanismo"
  | "feitico"
  | "atletismo"
  | "fortitude"
  | "sobrevivencia"
  | "alquimia"
  | "engenharia_intencao"
  | "estrategia"
  | "exploracao"
  | "percepcao"
  | "socorro"
  | "trabalho_em_equipe"
  | "coragem"
  | "empatia"
  | "intimidacao"
  | "lideranca"
  | "persuasao";

export interface RaceDef {
  id: string;
  name: string;
  bonusAttr: AttributeKey;
  baseMovement: 6 | 9 | 12;
  summary: string;
  traits: string[];
  skillBonuses?: Partial<Record<SkillId, string>>;
  attrSkillBonuses?: Partial<Record<AttributeKey, string>>;
  hasWingColor?: boolean;
}

export interface MatrixDef {
  id: string;
  name: string;
  bonusSkill: SkillId;
  bonusDice: string;
  description: string;
}

export interface SubclassDef {
  id: string;
  name: string;
  bonusAttr: AttributeKey;
  description: string;
  features: string[];
}

export interface ClassDef {
  id: string;
  name: string;
  archetype: ArchetypeId;
  bonusAttr: AttributeKey;
  description: string;
  features: string[];
  subclasses: SubclassDef[];
}

export interface ArchetypeDef {
  id: ArchetypeId;
  name: string;
  description: string;
  baseHp: number;
  baseMn: number;
  hpGainLow: number;
  mnGainLow: number;
  hpGainMid: number;
  mnGainMid: number;
  hpGainMax: number;
  mnGainMax: number;
  slotsCommon: number;
  slotsExpanded: number;
}

export interface SkillDef {
  id: SkillId;
  name: string;
  attribute: AttributeKey;
  requiresTraining: boolean;
  description: string;
}

export interface ConditionDef {
  id: string;
  name: string;
  effect: string;
}

export interface WeaponEntry {
  id: string;
  name: string;
  category: "Leve" | "Média" | "Pesada" | "Personalizada";
  attackTest: string;
  damage: string;
  crit: string;
  /** Minimum d20 roll for a critical hit (20 by default; reduces at levels 30, 70, 95). */
  critThreshold?: number;
  /** Optional spell ID linked to spell-catalyst weapons (Varinha, Grimório, Cajado). */
  linkedSpellId?: string;
  slots: number;
  notes?: string;
}

export interface SpellEntry {
  id: string;
  name: string;
  element: ElementId;
  gd: 15 | 20 | 25 | 30;
  costMn?: string;
  description: string;
  custom?: boolean;
}

export interface AbilityEntry {
  id: string;
  name: string;
  source: "Raça" | "Classe" | "Subclasse" | "Arquétipo" | "Personalizada";
  kind?: "Ativa" | "Passiva";
  costMn?: string;
  prerequisite?: string;
  description: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: "Item" | "Armadura" | "Escudo" | "Munição" | "Artefato" | "Personalizado";
  quantity: number;
  slotsEach: number;
  notes?: string;
  ammoPerPack?: number;
  ammoUsed?: number;
  iconKey?: string;
}

export interface Currencies {
  fb: number; // Florim de Bronze
  tp: number; // Tálion de Prata
  do: number; // Dourin de Ouro
  lc: number; // Lustrium de Cristal
}

export interface CharacterBio {
  age?: string;
  height?: string;
  origin?: string;
  houseOrClan: string;
  guild: string;
  adventurerRank: string;
  birthMonth: string;
  birthDay: number | "";
  wingColor: string;
  appearance: string;
  personality: string;
  past: string;
  goal: string;
  fear: string;
  quirk: string;
  notes: string;
}

export type DruidFormId = "aguia" | "camaleao" | "lobo" | "sapo" | "urso";

export interface NecromancerSoul {
  id: string;
  name: string;
  tier: string;
  gd: number;
  mnCost: number;
  hpCurrent: number;
  hpMax: number;
  summoned: boolean;
  attributes?: Record<AttributeKey, number>;
  attackExpr?: string;
  damageExpr?: string;
  notes?: string;
}

export type BardTechniqueMode = "attack" | "damage";

export interface CharacterSheet {
  id: string;
  ownerId: string;
  ownerNickname?: string;
  name: string;
  level: number;
  element?: ElementId | null;
  rp?: string;
  bardTechnique?: BardTechniqueMode | null;
  movementOverride?: string | null;
  raceId: string;
  matrixId: string;
  archetypeId: ArchetypeId;
  classId: string;
  subclassId: string;
  attributes: Record<AttributeKey, number>;
  hpCurrent: number;
  hpMax: number;
  hpMaxOverride: number | null;
  mnCurrent: number;
  mnMax: number;
  mnMaxOverride: number | null;
  /** Manual bonus dice or override text added in Edit mode, keyed by SkillId */
  skillOverrides: Partial<Record<SkillId, string>>;
  activeConditions: string[];
  weapons: WeaponEntry[];
  spells: SpellEntry[];
  abilities: AbilityEntry[];
  inventory: InventoryItem[];
  inventoryExpanded: boolean;
  currencies: Currencies;
  bio: CharacterBio;
  necromancerSouls?: NecromancerSoul[];
  druidActiveForm?: { formId: DruidFormId; hpCurrent: number } | null;
  updatedAt: string;
}

export interface UserProfile {
  id: string;
  nickname: string;
  displayName: string;
}

export interface SessionRecord {
  id: string;
  gmId: string;
  gmNickname: string;
  title: string;
  description: string;
  joinCode?: string;
  createdAt: string;
}

export type InviteStatus = "pending" | "accepted" | "declined";

export interface SessionInvite {
  id: string;
  sessionId: string;
  sessionTitle: string;
  sessionDescription?: string;
  gmId: string;
  gmNickname: string;
  inviteeNickname: string;
  inviteeId?: string | null;
  characterId?: string | null;
  characterName?: string | null;
  status: InviteStatus;
  createdAt: string;
}

export interface SessionLinkedMember {
  inviteId: string;
  playerNickname: string;
  character: CharacterSheet;
}

export interface GmNpcAttack {
  id: string;
  name: string;
  attackTest: string;
  damage: string;
}

export interface GmNpcEntry {
  id: string;
  name: string;
  kind: "Criatura" | "NPC" | "Inimigo";
  ep: number | null;
  hpCurrent: number;
  hpMax: number;
  mnCurrent: number;
  mnMax: number;
  attributes: Record<AttributeKey, number>;
  attacks: GmNpcAttack[];
  updatedAt: string;
}

export type EvermereKingdomId =
  | "pyrosia"
  | "frostguard"
  | "terranovus"
  | "brocira"
  | "atlantica"
  | "fulminis"
  | "ferrostoke";

export interface EvermereCity {
  id: string;
  name: string;
  mapLabel?: string;
  kingdomId: EvermereKingdomId;
  kingdomName: string;
  element: ElementId;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  isNomadic?: boolean;
  isFloating?: boolean;
  isCapitalOrLandmark?: boolean;
  government: string;
  shortSummary: string;
  description: string;
  culture: string;
  clothing: string;
  holidays: string;
  religion: string;
  races: string;
}
