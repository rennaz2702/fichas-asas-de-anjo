import type {
  CharacterSheet,
  SessionInvite,
  SessionLinkedMember,
  SessionRecord,
  UserProfile,
} from "../types/rpg";
import type { RollRecord } from "../vendor/sanctuary-dice";
import {
  type DataService,
  MAX_SHEETS_PER_SESSION,
  makeUuid,
  validateNickname,
} from "./dataService";

interface StoredLocalUser extends UserProfile {
  passwordHash: string;
  passwordSalt?: string;
}

interface LocalDb {
  users: StoredLocalUser[];
  characters: CharacterSheet[];
  sessions: SessionRecord[];
  invites: SessionInvite[];
  rolls?: RollRecord[];
}

const DB_KEY = "asas_de_anjo_local_db_v1";
const DB_CORRUPT_BACKUP_KEY = "asas_de_anjo_local_db_corrupt_backup";
const CURRENT_USER_KEY = "asas_de_anjo_local_current_user_v1";

function toHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function generateSalt(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return toHex(bytes);
}

async function legacyHashPassword(raw: string): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const encoded = new TextEncoder().encode(`asas-de-anjo::${raw}`);
    const digest = await crypto.subtle.digest("SHA-256", encoded);
    return toHex(digest);
  }
  let h = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv-${h >>> 0}`;
}

async function hashPasswordPbkdf2(raw: string, salt: string): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(raw),
      "PBKDF2",
      false,
      ["deriveBits"],
    );
    const derived = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: new TextEncoder().encode(salt),
        iterations: 100000,
        hash: "SHA-256",
      },
      keyMaterial,
      256,
    );
    return `pbkdf2:${toHex(derived)}`;
  }
  return legacyHashPassword(`${salt}:${raw}`);
}

async function verifyPassword(user: StoredLocalUser, raw: string): Promise<boolean> {
  if (user.passwordSalt && user.passwordHash.startsWith("pbkdf2:")) {
    const computed = await hashPasswordPbkdf2(raw, user.passwordSalt);
    return computed === user.passwordHash;
  }
  const legacy = await legacyHashPassword(raw);
  return legacy === user.passwordHash;
}

function loadDb(): LocalDb {
  const raw = localStorage.getItem(DB_KEY);
  if (!raw) {
    return { users: [], characters: [], sessions: [], invites: [], rolls: [] };
  }
  try {
    const parsed = JSON.parse(raw) as Partial<LocalDb>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      characters: Array.isArray(parsed.characters) ? parsed.characters : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      invites: Array.isArray(parsed.invites) ? parsed.invites : [],
      rolls: Array.isArray(parsed.rolls) ? parsed.rolls : [],
    };
  } catch {
    try {
      localStorage.setItem(DB_CORRUPT_BACKUP_KEY, raw);
    } catch {
      // ignore backup quota error
    }
    throw new Error(
      "Os dados locais parecem corrompidos. Um backup de emergência foi preservado no navegador.",
    );
  }
}

function saveDb(db: LocalDb): void {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch (err) {
    if (err instanceof DOMException && err.name === "QuotaExceededError") {
      throw new Error(
        "Armazenamento local cheio! Exclua fichas antigas ou conecte o modo Nuvem Supabase.",
      );
    }
    throw new Error("Não foi possível salvar os dados locais.");
  }
}

function normalizeNickname(nick: string): string {
  return nick.trim().toLowerCase();
}

export function createLocalDataService(): DataService {
  return {
    mode: "local",

    hasAnyAccounts(): boolean {
      try {
        return loadDb().users.length > 0;
      } catch {
        return false;
      }
    },

    async getCurrentUser(): Promise<UserProfile | null> {
      const userId = localStorage.getItem(CURRENT_USER_KEY);
      if (!userId) return null;
      const db = loadDb();
      const found = db.users.find((u) => u.id === userId);
      if (!found) return null;
      return { id: found.id, nickname: found.nickname, displayName: found.displayName };
    },

    async signUp(nickname: string, password: string): Promise<UserProfile> {
      const cleanNick = validateNickname(nickname);
      if (password.length < 4) {
        throw new Error("A senha precisa ter pelo menos 4 caracteres.");
      }

      const db = loadDb();
      const exists = db.users.some(
        (u) => normalizeNickname(u.nickname) === normalizeNickname(cleanNick),
      );
      if (exists) {
        throw new Error(`O nickname "${cleanNick}" já está em uso neste dispositivo.`);
      }

      const passwordSalt = generateSalt();
      const passwordHash = await hashPasswordPbkdf2(password, passwordSalt);
      const user: StoredLocalUser = {
        id: makeUuid(),
        nickname: cleanNick,
        displayName: cleanNick,
        passwordSalt,
        passwordHash,
      };
      db.users.push(user);
      saveDb(db);
      localStorage.setItem(CURRENT_USER_KEY, user.id);

      return { id: user.id, nickname: user.nickname, displayName: user.displayName };
    },

    async signIn(nickname: string, password: string): Promise<UserProfile> {
      const cleanNick = nickname.trim();
      const db = loadDb();
      const user = db.users.find(
        (u) => normalizeNickname(u.nickname) === normalizeNickname(cleanNick),
      );
      if (!user) {
        throw new Error("Usuário não encontrado. Verifique o nickname ou crie uma conta.");
      }
      const valid = await verifyPassword(user, password);
      if (!valid) {
        throw new Error("Senha incorreta.");
      }
      // Upgrade legacy hash transparently on sign-in
      if (!user.passwordSalt) {
        user.passwordSalt = generateSalt();
        user.passwordHash = await hashPasswordPbkdf2(password, user.passwordSalt);
        saveDb(db);
      }
      localStorage.setItem(CURRENT_USER_KEY, user.id);
      return { id: user.id, nickname: user.nickname, displayName: user.displayName };
    },

    async signOut(): Promise<void> {
      localStorage.removeItem(CURRENT_USER_KEY);
    },

    async listMyCharacters(userId: string): Promise<CharacterSheet[]> {
      const db = loadDb();
      return db.characters
        .filter((c) => c.ownerId === userId)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },

    async saveCharacter(sheet: CharacterSheet): Promise<CharacterSheet> {
      const db = loadDb();
      const updated: CharacterSheet = {
        ...sheet,
        id: sheet.id || makeUuid(),
        updatedAt: new Date().toISOString(),
      };
      const idx = db.characters.findIndex((c) => c.id === updated.id);
      if (idx >= 0) {
        if (db.characters[idx].ownerId !== updated.ownerId) {
          throw new Error("Sem permissão para alterar a ficha de outro usuário.");
        }
        db.characters[idx] = updated;
      } else {
        db.characters.push(updated);
      }
      for (const inv of db.invites) {
        if (inv.characterId === updated.id) {
          inv.characterName = updated.name;
        }
      }
      saveDb(db);
      return updated;
    },

    async deleteCharacter(characterId: string, userId: string): Promise<void> {
      const db = loadDb();
      db.characters = db.characters.filter((c) => !(c.id === characterId && c.ownerId === userId));
      for (const inv of db.invites) {
        if (inv.characterId === characterId) {
          inv.characterId = null;
          inv.characterName = null;
          inv.status = "pending";
        }
      }
      saveDb(db);
    },

    async listGmSessions(gmId: string): Promise<SessionRecord[]> {
      const db = loadDb();
      return db.sessions
        .filter((s) => s.gmId === gmId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },

    async createSession(
      gm: UserProfile,
      title: string,
      description: string,
    ): Promise<SessionRecord> {
      const cleanTitle = title.trim();
      if (!cleanTitle) {
        throw new Error("Informe um título para a sessão.");
      }
      const db = loadDb();
      const session: SessionRecord = {
        id: makeUuid(),
        gmId: gm.id,
        gmNickname: gm.nickname,
        title: cleanTitle,
        description: description.trim(),
        joinCode: `ANJO-${makeUuid().slice(0, 8).toUpperCase()}`,
        createdAt: new Date().toISOString(),
      };
      db.sessions.push(session);
      saveDb(db);
      return session;
    },

    async deleteSession(sessionId: string, gmId: string): Promise<void> {
      const db = loadDb();
      db.sessions = db.sessions.filter((s) => !(s.id === sessionId && s.gmId === gmId));
      db.invites = db.invites.filter((i) => i.sessionId !== sessionId);
      saveDb(db);
    },

    async listSessionInvitesForGm(sessionId: string): Promise<SessionInvite[]> {
      const db = loadDb();
      return db.invites
        .filter((i) => i.sessionId === sessionId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },

    async sendSessionInvite(
      session: SessionRecord,
      inviteeNickname: string,
    ): Promise<SessionInvite> {
      const cleanNick = inviteeNickname.trim();
      if (!cleanNick) {
        throw new Error("Digite o nickname do jogador para convidar.");
      }
      const db = loadDb();
      const normClean = normalizeNickname(cleanNick);
      const pendingDup = db.invites.find(
        (i) =>
          i.sessionId === session.id &&
          normalizeNickname(i.inviteeNickname) === normClean &&
          i.status === "pending",
      );
      if (pendingDup) {
        throw new Error(`Já existe um convite pendente para "${cleanNick}" nesta sessão.`);
      }
      const acceptedCount = db.invites.filter(
        (i) =>
          i.sessionId === session.id &&
          normalizeNickname(i.inviteeNickname) === normClean &&
          i.status === "accepted",
      ).length;
      if (acceptedCount >= MAX_SHEETS_PER_SESSION) {
        throw new Error(
          `"${cleanNick}" já atingiu o limite de ${MAX_SHEETS_PER_SESSION} fichas vinculadas nesta missão.`,
        );
      }
      // Remove stale declined invite for same nickname so the UI stays clean
      db.invites = db.invites.filter(
        (i) =>
          !(
            i.sessionId === session.id &&
            normalizeNickname(i.inviteeNickname) === normalizeNickname(cleanNick) &&
            i.status === "declined"
          ),
      );
      const matchedUser = db.users.find(
        (u) => normalizeNickname(u.nickname) === normalizeNickname(cleanNick),
      );
      const invite: SessionInvite = {
        id: makeUuid(),
        sessionId: session.id,
        sessionTitle: session.title,
        sessionDescription: session.description,
        gmId: session.gmId,
        gmNickname: session.gmNickname,
        inviteeNickname: matchedUser?.nickname ?? cleanNick,
        inviteeId: matchedUser?.id ?? null,
        characterId: null,
        characterName: null,
        status: "pending",
        createdAt: new Date().toISOString(),
      };
      db.invites.push(invite);
      saveDb(db);
      return invite;
    },

    async cancelSessionInvite(inviteId: string, requesterId?: string): Promise<void> {
      const db = loadDb();
      const target = db.invites.find((i) => i.id === inviteId);
      if (!target) return;
      if (requesterId && target.gmId !== requesterId && target.inviteeId !== requesterId) {
        throw new Error("Sem permissão para remover este convite.");
      }
      db.invites = db.invites.filter((i) => i.id !== inviteId);
      saveDb(db);
    },

    async listIncomingInvites(user: UserProfile): Promise<SessionInvite[]> {
      const db = loadDb();
      const norm = normalizeNickname(user.nickname);
      return db.invites
        .filter(
          (i) =>
            i.inviteeId === user.id ||
            (!i.inviteeId && normalizeNickname(i.inviteeNickname) === norm) ||
            (i.gmId === user.id && i.status === "accepted"),
        )
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },

    async respondToInvite(
      inviteId: string,
      user: UserProfile,
      status: "accepted" | "declined",
      character?: CharacterSheet,
    ): Promise<SessionInvite> {
      const db = loadDb();
      const inv = db.invites.find((i) => i.id === inviteId);
      if (!inv) {
        throw new Error("Convite não encontrado.");
      }
      const norm = normalizeNickname(user.nickname);
      const isRecipient =
        inv.inviteeId === user.id ||
        (!inv.inviteeId && normalizeNickname(inv.inviteeNickname) === norm);
      if (!isRecipient) {
        throw new Error("Este convite não pertence à sua conta.");
      }
      if (status === "accepted") {
        if (!character || character.ownerId !== user.id) {
          throw new Error("Selecione uma ficha de sua autoria para vincular à sessão.");
        }
        const alreadyLinked = db.invites.some(
          (i) =>
            i.id !== inv.id &&
            i.sessionId === inv.sessionId &&
            i.status === "accepted" &&
            i.characterId === character.id,
        );
        if (alreadyLinked) {
          throw new Error("Esta ficha já está vinculada a esta missão.");
        }
        const acceptedCount = db.invites.filter(
          (i) =>
            i.id !== inv.id &&
            i.sessionId === inv.sessionId &&
            i.status === "accepted" &&
            (i.inviteeId === user.id ||
              (!i.inviteeId && normalizeNickname(i.inviteeNickname) === norm)),
        ).length;
        if (acceptedCount >= MAX_SHEETS_PER_SESSION) {
          throw new Error(
            `Limite de ${MAX_SHEETS_PER_SESSION} fichas por conta nesta missão atingido.`,
          );
        }
      }
      inv.inviteeId = user.id;
      inv.inviteeNickname = user.nickname;
      inv.status = status;
      inv.characterId = status === "accepted" ? character!.id : null;
      inv.characterName = status === "accepted" ? character!.name : null;
      saveDb(db);
      return inv;
    },

    async searchNicknames(query: string): Promise<string[]> {
      const q = query.trim().toLowerCase();
      if (q.length < 2) return [];
      const db = loadDb();
      const curId = localStorage.getItem(CURRENT_USER_KEY);
      return db.users
        .filter((u) => u.id !== curId && u.nickname.toLowerCase().startsWith(q))
        .map((u) => u.nickname)
        .slice(0, 8);
    },

    async joinSessionByCode(
      code: string,
      user: UserProfile,
      character: CharacterSheet,
    ): Promise<SessionInvite> {
      const db = loadDb();
      const target = db.sessions.find(
        (s) => (s.joinCode ?? "").toUpperCase() === code.trim().toUpperCase(),
      );
      if (!target) {
        throw new Error("Código de mesa não encontrado.");
      }
      const norm = normalizeNickname(user.nickname);
      const alreadyLinked = db.invites.some(
        (i) =>
          i.sessionId === target.id && i.status === "accepted" && i.characterId === character.id,
      );
      if (alreadyLinked) {
        throw new Error("Esta ficha já está vinculada a esta missão.");
      }
      const acceptedCount = db.invites.filter(
        (i) =>
          i.sessionId === target.id &&
          i.status === "accepted" &&
          (i.inviteeId === user.id ||
            (!i.inviteeId && normalizeNickname(i.inviteeNickname) === norm)),
      ).length;
      if (acceptedCount >= MAX_SHEETS_PER_SESSION) {
        throw new Error(
          `Limite de ${MAX_SHEETS_PER_SESSION} fichas por conta nesta missão atingido.`,
        );
      }
      const pendingInvite = db.invites.find(
        (i) =>
          i.sessionId === target.id &&
          i.status === "pending" &&
          (i.inviteeId === user.id ||
            (!i.inviteeId && normalizeNickname(i.inviteeNickname) === norm)),
      );
      if (pendingInvite) {
        pendingInvite.inviteeId = user.id;
        pendingInvite.inviteeNickname = user.nickname;
        pendingInvite.status = "accepted";
        pendingInvite.characterId = character.id;
        pendingInvite.characterName = character.name;
        saveDb(db);
        return pendingInvite;
      }
      const invite: SessionInvite = {
        id: makeUuid(),
        sessionId: target.id,
        sessionTitle: target.title,
        sessionDescription: target.description,
        gmId: target.gmId,
        gmNickname: target.gmNickname,
        inviteeNickname: user.nickname,
        inviteeId: user.id,
        characterId: character.id,
        characterName: character.name,
        status: "accepted",
        createdAt: new Date().toISOString(),
      };
      db.invites.push(invite);
      saveDb(db);
      return invite;
    },

    async linkOwnCharacterToSession(
      session: SessionRecord,
      user: UserProfile,
      character: CharacterSheet,
    ): Promise<SessionInvite> {
      const db = loadDb();
      const target = db.sessions.find((s) => s.id === session.id);
      if (!target) {
        throw new Error("Sessão não encontrada.");
      }
      if (target.gmId !== user.id) {
        throw new Error("Apenas o Mestre da sessão pode vincular fichas próprias aqui.");
      }
      if (character.ownerId !== user.id) {
        throw new Error("Selecione uma ficha de sua própria autoria.");
      }
      const norm = normalizeNickname(user.nickname);
      const alreadyLinked = db.invites.some(
        (i) =>
          i.sessionId === target.id && i.status === "accepted" && i.characterId === character.id,
      );
      if (alreadyLinked) {
        throw new Error("Esta ficha já está vinculada a esta missão.");
      }
      const acceptedCount = db.invites.filter(
        (i) =>
          i.sessionId === target.id &&
          i.status === "accepted" &&
          (i.inviteeId === user.id ||
            (!i.inviteeId && normalizeNickname(i.inviteeNickname) === norm)),
      ).length;
      if (acceptedCount >= MAX_SHEETS_PER_SESSION) {
        throw new Error(
          `Limite de ${MAX_SHEETS_PER_SESSION} fichas por conta nesta missão atingido.`,
        );
      }
      const pendingInvite = db.invites.find(
        (i) =>
          i.sessionId === target.id &&
          i.status === "pending" &&
          (i.inviteeId === user.id ||
            (!i.inviteeId && normalizeNickname(i.inviteeNickname) === norm)),
      );
      if (pendingInvite) {
        pendingInvite.inviteeId = user.id;
        pendingInvite.inviteeNickname = user.nickname;
        pendingInvite.status = "accepted";
        pendingInvite.characterId = character.id;
        pendingInvite.characterName = character.name;
        saveDb(db);
        return pendingInvite;
      }
      const invite: SessionInvite = {
        id: makeUuid(),
        sessionId: target.id,
        sessionTitle: target.title,
        sessionDescription: target.description,
        gmId: target.gmId,
        gmNickname: target.gmNickname,
        inviteeNickname: user.nickname,
        inviteeId: user.id,
        characterId: character.id,
        characterName: character.name,
        status: "accepted",
        createdAt: new Date().toISOString(),
      };
      db.invites.push(invite);
      saveDb(db);
      return invite;
    },

    async listSessionLinkedMembers(sessionId: string): Promise<SessionLinkedMember[]> {
      const db = loadDb();
      const acceptedInvites = db.invites.filter(
        (i) => i.sessionId === sessionId && i.status === "accepted" && i.characterId,
      );
      const members: SessionLinkedMember[] = [];
      for (const inv of acceptedInvites) {
        const char = db.characters.find((c) => c.id === inv.characterId);
        if (char) {
          members.push({
            inviteId: inv.id,
            playerNickname: inv.inviteeNickname,
            character: char,
          });
        }
      }
      return members;
    },

    async listSessionRolls(sessionId: string): Promise<RollRecord[]> {
      const db = loadDb();
      return (db.rolls ?? [])
        .filter((r) => r.sessionId === sessionId)
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
        .slice(0, 80);
    },

    async saveSessionRoll(roll: RollRecord): Promise<void> {
      const db = loadDb();
      const prev = db.rolls ?? [];
      if (prev.some((r) => r.id === roll.id)) return;
      db.rolls = [roll, ...prev].slice(0, 200);
      saveDb(db);
    },
  };
}
