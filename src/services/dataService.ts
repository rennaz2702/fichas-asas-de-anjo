import type {
  CharacterSheet,
  SessionInvite,
  SessionLinkedMember,
  SessionRecord,
  UserProfile,
} from "../types/rpg";
import type { RollRecord } from "../vendor/sanctuary-dice";

export interface CloudConfig {
  url: string;
  anonKey: string;
}

const CLOUD_CONFIG_STORAGE_KEY = "asas_de_anjo_cloud_config_v1";
export const MAX_SHEETS_PER_SESSION = 5;

const NICKNAME_REGEX = /^[a-zA-Z0-9](?:[a-zA-Z0-9_-]|[.](?![.]))*[a-zA-Z0-9]$/;

export function validateNickname(nickname: string): string {
  const clean = nickname.trim();
  if (clean.length < 3 || clean.length > 32) {
    throw new Error("O nickname deve ter entre 3 e 32 caracteres.");
  }
  if (!NICKNAME_REGEX.test(clean)) {
    throw new Error(
      "Use apenas letras sem acento, números, ponto, hífen ou sublinhado (começando e terminando com letra ou número, sem pontos seguidos).",
    );
  }
  return clean;
}

export function makeUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  return "00000000-0000-4000-8000-000000000000".replace(/[0]/g, () =>
    Math.floor(Math.random() * 16).toString(16),
  );
}

export function normalizeSearchText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function isSupabaseServiceRoleKey(jwt: string): boolean {
  try {
    const parts = jwt.trim().split(".");
    if (parts.length !== 3) return false;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = JSON.parse(atob(base64)) as { role?: string };
    return json.role === "service_role";
  } catch {
    return false;
  }
}

export function getSavedCloudConfig(): CloudConfig | null {
  try {
    const raw = localStorage.getItem(CLOUD_CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CloudConfig> & { mode?: string };
      if (parsed.mode === "local") {
        return null;
      }
      if (parsed.url?.trim() && parsed.anonKey?.trim()) {
        return { url: parsed.url.trim(), anonKey: parsed.anonKey.trim() };
      }
    }
  } catch {
    // ignore storage errors
  }

  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (envUrl?.trim() && envKey?.trim()) {
    return { url: envUrl.trim(), anonKey: envKey.trim() };
  }
  return null;
}

export function saveCloudConfig(config: CloudConfig | null): void {
  if (!config?.url.trim() || !config.anonKey.trim()) {
    localStorage.setItem(CLOUD_CONFIG_STORAGE_KEY, JSON.stringify({ mode: "local" }));
  } else {
    localStorage.setItem(
      CLOUD_CONFIG_STORAGE_KEY,
      JSON.stringify({ url: config.url.trim(), anonKey: config.anonKey.trim() }),
    );
  }
}

export interface DataService {
  readonly mode: "supabase" | "local";
  hasAnyAccounts?(): boolean;
  getCurrentUser(): Promise<UserProfile | null>;
  signUp(nickname: string, password: string): Promise<UserProfile>;
  signIn(nickname: string, password: string): Promise<UserProfile>;
  signOut(): Promise<void>;

  listMyCharacters(userId: string): Promise<CharacterSheet[]>;
  saveCharacter(sheet: CharacterSheet): Promise<CharacterSheet>;
  deleteCharacter(characterId: string, userId: string): Promise<void>;

  listGmSessions(gmId: string): Promise<SessionRecord[]>;
  createSession(gm: UserProfile, title: string, description: string): Promise<SessionRecord>;
  deleteSession(sessionId: string, gmId: string): Promise<void>;

  listSessionInvitesForGm(sessionId: string): Promise<SessionInvite[]>;
  sendSessionInvite(session: SessionRecord, inviteeNickname: string): Promise<SessionInvite>;
  cancelSessionInvite(inviteId: string, requesterId?: string): Promise<void>;

  listIncomingInvites(user: UserProfile): Promise<SessionInvite[]>;
  respondToInvite(
    inviteId: string,
    user: UserProfile,
    status: "accepted" | "declined",
    character?: CharacterSheet,
  ): Promise<SessionInvite>;
  searchNicknames?(query: string): Promise<string[]>;
  joinSessionByCode?(
    code: string,
    user: UserProfile,
    character: CharacterSheet,
  ): Promise<SessionInvite>;
  linkOwnCharacterToSession?(
    session: SessionRecord,
    user: UserProfile,
    character: CharacterSheet,
  ): Promise<SessionInvite>;

  listSessionLinkedMembers(sessionId: string): Promise<SessionLinkedMember[]>;
  listSessionRolls?(sessionId: string): Promise<RollRecord[]>;
  saveSessionRoll?(roll: RollRecord): Promise<void>;

  subscribeRealtime?(onChange: () => void): () => void;
  onAuthStateChange?(callback: (signedOut: boolean) => void): () => void;
  dispose?(): void;
}
