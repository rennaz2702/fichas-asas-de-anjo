export type SanctuaryVisibility = "publico" | "mestre";
export type SanctuarySyncStatus = "conectado" | "sincronizando" | "offline";
export type SanctuaryRole = "jogador" | "mestre";

export interface SanctuaryDiceTermResult {
  sides: number;
  rolls: number[];
  sign: 1 | -1;
}

export interface RollRecord {
  id: string;
  sessionId: string;
  actor: string;
  playerId?: string;
  visibility: SanctuaryVisibility;
  label: string;
  diceResults: SanctuaryDiceTermResult[];
  modifier: number;
  mode: string;
  total: number;
  timestamp: string;
}

export interface SanctuaryDiceElement extends HTMLElement {
  open(): void;
  close(): void;
  toggle(): void;
  setHistory(records: RollRecord[]): void;
  receiveRemoteRoll(record: RollRecord): void;
  setSyncStatus(status: SanctuarySyncStatus): void;
}
