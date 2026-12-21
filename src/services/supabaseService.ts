import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  CharacterSheet,
  SessionInvite,
  SessionLinkedMember,
  SessionRecord,
  UserProfile,
} from "../types/rpg";
import type {
  RollRecord,
  SanctuaryDiceTermResult,
  SanctuaryVisibility,
} from "../vendor/sanctuary-dice";
import {
  type CloudConfig,
  type DataService,
  MAX_SHEETS_PER_SESSION,
  makeUuid,
  validateNickname,
} from "./dataService";

function nicknameToEmail(nickname: string): string {
  const slug = nickname
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "");
  return `${slug}@asasdeanjo.app`;
}

function mapInviteRow(row: Record<string, unknown>): SessionInvite {
  return {
    id: String(row.id),
    sessionId: String(row.session_id),
    sessionTitle: String(row.session_title ?? ""),
    sessionDescription: String(row.session_description ?? ""),
    gmId: String(row.gm_id),
    gmNickname: String(row.gm_nickname ?? ""),
    inviteeNickname: String(row.invitee_nickname ?? ""),
    inviteeId: row.invitee_id ? String(row.invitee_id) : null,
    characterId: row.character_id ? String(row.character_id) : null,
    characterName: row.character_name ? String(row.character_name) : null,
    status: (row.status as SessionInvite["status"]) ?? "pending",
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

export function createSupabaseDataService(config: CloudConfig): DataService {
  const supabase: SupabaseClient = createClient(config.url, config.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  });

  return {
    mode: "supabase",

    async getCurrentUser(): Promise<UserProfile | null> {
      const { data: authData, error } = await supabase.auth.getUser();
      if (error || !authData.user) return null;

      const { data: profile } = await supabase
        .from("profiles")
        .select("id, nickname, display_name")
        .eq("id", authData.user.id)
        .maybeSingle();

      if (profile) {
        return {
          id: profile.id,
          nickname: profile.nickname,
          displayName: profile.display_name,
        };
      }

      const fallbackNick =
        (authData.user.user_metadata?.nickname as string | undefined) ??
        authData.user.email?.split("@")[0] ??
        "Aventureiro";
      return { id: authData.user.id, nickname: fallbackNick, displayName: fallbackNick };
    },

    async signUp(nickname: string, password: string): Promise<UserProfile> {
      const cleanNick = validateNickname(nickname);
      if (password.length < 6) {
        throw new Error("No modo nuvem Supabase, a senha precisa ter pelo menos 6 caracteres.");
      }

      const email = nicknameToEmail(cleanNick);
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { nickname: cleanNick } },
      });
      if (error) {
        if (error.message.toLowerCase().includes("already registered")) {
          throw new Error(`O nickname "${cleanNick}" já está cadastrado na nuvem.`);
        }
        throw new Error(error.message);
      }
      if (!data.user) {
        throw new Error("Não foi possível criar a conta na nuvem.");
      }

      // Trigger creates profile automatically; upsert defensively if session is active
      if (data.session) {
        const { error: profileErr } = await supabase.from("profiles").upsert({
          id: data.user.id,
          nickname: cleanNick,
          display_name: cleanNick,
        });
        if (profileErr && !profileErr.message.toLowerCase().includes("duplicate")) {
          throw new Error(`Conta criada, mas erro ao gravar perfil: ${profileErr.message}`);
        }
      }

      return { id: data.user.id, nickname: cleanNick, displayName: cleanNick };
    },

    async signIn(nickname: string, password: string): Promise<UserProfile> {
      const cleanNick = nickname.trim();
      const email = nicknameToEmail(cleanNick);
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data.user) {
        throw new Error("Nickname ou senha inválidos na nuvem.");
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("id, nickname, display_name")
        .eq("id", data.user.id)
        .maybeSingle();

      if (!profile) {
        const validNick = validateNickname(
          (data.user.user_metadata?.nickname as string | undefined) ?? cleanNick,
        );
        const { error: upsertErr } = await supabase.from("profiles").upsert({
          id: data.user.id,
          nickname: validNick,
          display_name: validNick,
        });
        if (upsertErr) {
          throw new Error(`Erro ao sincronizar perfil na nuvem: ${upsertErr.message}`);
        }
        return { id: data.user.id, nickname: validNick, displayName: validNick };
      }

      return {
        id: profile.id,
        nickname: profile.nickname,
        displayName: profile.display_name,
      };
    },

    async signOut(): Promise<void> {
      await supabase.auth.signOut();
    },

    async listMyCharacters(userId: string): Promise<CharacterSheet[]> {
      const { data, error } = await supabase
        .from("characters")
        .select("id, data, updated_at")
        .eq("owner_id", userId)
        .order("updated_at", { ascending: false });

      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => ({
        ...(row.data as CharacterSheet),
        id: String(row.id),
        updatedAt: String(row.updated_at),
      }));
    },

    async saveCharacter(sheet: CharacterSheet): Promise<CharacterSheet> {
      const now = new Date().toISOString();
      const updatedSheet: CharacterSheet = {
        ...sheet,
        id: sheet.id || makeUuid(),
        updatedAt: now,
      };
      const payload = {
        id: updatedSheet.id,
        owner_id: updatedSheet.ownerId,
        name: updatedSheet.name,
        level: updatedSheet.level,
        race_id: updatedSheet.raceId,
        class_id: updatedSheet.classId,
        subclass_id: updatedSheet.subclassId,
        data: updatedSheet,
        updated_at: now,
      };

      const { data, error } = await supabase
        .from("characters")
        .upsert(payload)
        .select("id, data, updated_at")
        .single();

      if (error) throw new Error(error.message);

      return {
        ...(data.data as CharacterSheet),
        id: String(data.id),
        updatedAt: String(data.updated_at),
      };
    },

    async deleteCharacter(characterId: string, userId: string): Promise<void> {
      const { error } = await supabase
        .from("characters")
        .delete()
        .eq("id", characterId)
        .eq("owner_id", userId);
      if (error) throw new Error(error.message);
    },

    async listGmSessions(gmId: string): Promise<SessionRecord[]> {
      const { data, error } = await supabase
        .from("sessions")
        .select("*")
        .eq("gm_id", gmId)
        .order("created_at", { ascending: false });

      if (error) throw new Error(error.message);
      return (data ?? []).map((r) => ({
        id: String(r.id),
        gmId: String(r.gm_id),
        gmNickname: String(r.gm_nickname),
        title: String(r.title),
        description: String(r.description ?? ""),
        joinCode: r.join_code ? String(r.join_code) : undefined,
        createdAt: String(r.created_at),
      }));
    },

    async createSession(
      gm: UserProfile,
      title: string,
      description: string,
    ): Promise<SessionRecord> {
      const cleanTitle = title.trim();
      if (!cleanTitle) throw new Error("Informe um título para a sessão.");

      const { data, error } = await supabase
        .from("sessions")
        .insert({
          gm_id: gm.id,
          gm_nickname: gm.nickname,
          title: cleanTitle,
          description: description.trim(),
        })
        .select("*")
        .single();

      if (error) throw new Error(error.message);
      return {
        id: String(data.id),
        gmId: String(data.gm_id),
        gmNickname: String(data.gm_nickname),
        title: String(data.title),
        description: String(data.description ?? ""),
        joinCode: data.join_code ? String(data.join_code) : undefined,
        createdAt: String(data.created_at),
      };
    },

    async deleteSession(sessionId: string, gmId: string): Promise<void> {
      const { error } = await supabase
        .from("sessions")
        .delete()
        .eq("id", sessionId)
        .eq("gm_id", gmId);
      if (error) throw new Error(error.message);
    },

    async listSessionInvitesForGm(sessionId: string): Promise<SessionInvite[]> {
      const { data, error } = await supabase
        .from("session_invites")
        .select("*")
        .eq("session_id", sessionId)
        .order("created_at", { ascending: false });

      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => mapInviteRow(row as Record<string, unknown>));
    },

    async sendSessionInvite(
      session: SessionRecord,
      inviteeNickname: string,
    ): Promise<SessionInvite> {
      const cleanNick = validateNickname(inviteeNickname);

      const { data: existingRows } = await supabase
        .from("session_invites")
        .select("id, status")
        .eq("session_id", session.id)
        .eq("invitee_nickname_lower", cleanNick.toLowerCase())
        .in("status", ["pending", "accepted"]);

      const rows = existingRows ?? [];
      if (rows.some((r) => r.status === "pending")) {
        throw new Error(`Já existe um convite pendente para "${cleanNick}" nesta sessão.`);
      }
      if (rows.filter((r) => r.status === "accepted").length >= MAX_SHEETS_PER_SESSION) {
        throw new Error(
          `"${cleanNick}" já atingiu o limite de ${MAX_SHEETS_PER_SESSION} fichas vinculadas nesta missão.`,
        );
      }

      const { data: targetProfile } = await supabase
        .from("profiles")
        .select("id, nickname")
        .eq("nickname_lower", cleanNick.toLowerCase())
        .maybeSingle();

      const { data, error } = await supabase
        .from("session_invites")
        .insert({
          session_id: session.id,
          session_title: session.title,
          session_description: session.description,
          gm_id: session.gmId,
          gm_nickname: session.gmNickname,
          invitee_nickname: targetProfile?.nickname ?? cleanNick,
          invitee_id: targetProfile?.id ?? null,
          status: "pending",
        })
        .select("*")
        .single();

      if (error) {
        if (error.message.toLowerCase().includes("unique") || error.code === "23505") {
          throw new Error(`Já existe um convite pendente para "${cleanNick}" nesta sessão.`);
        }
        throw new Error(error.message);
      }
      return mapInviteRow(data as Record<string, unknown>);
    },

    async cancelSessionInvite(inviteId: string): Promise<void> {
      const { error } = await supabase.from("session_invites").delete().eq("id", inviteId);
      if (error) throw new Error(error.message);
    },

    async listIncomingInvites(_user: UserProfile): Promise<SessionInvite[]> {
      // RLS scopes rows strictly to the authenticated user (by invitee_id or unclaimed nickname_lower)
      const { data, error } = await supabase
        .from("session_invites")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => mapInviteRow(row as Record<string, unknown>));
    },

    async respondToInvite(
      inviteId: string,
      user: UserProfile,
      status: "accepted" | "declined",
      character?: CharacterSheet,
    ): Promise<SessionInvite> {
      if (status === "accepted" && !character) {
        throw new Error("Selecione uma ficha sua para vincular à sessão.");
      }
      const { data, error } = await supabase
        .from("session_invites")
        .update({
          invitee_id: user.id,
          status,
          character_id: status === "accepted" ? character!.id : null,
          character_name: status === "accepted" ? character!.name : null,
        })
        .eq("id", inviteId)
        .select("*")
        .single();

      if (error) throw new Error(error.message);
      return mapInviteRow(data as Record<string, unknown>);
    },

    async listSessionLinkedMembers(sessionId: string): Promise<SessionLinkedMember[]> {
      const { data: invites, error } = await supabase
        .from("session_invites")
        .select("id, invitee_nickname, character_id")
        .eq("session_id", sessionId)
        .eq("status", "accepted")
        .not("character_id", "is", null);

      if (error) throw new Error(error.message);
      if (!invites || invites.length === 0) return [];

      const charIds = Array.from(new Set(invites.map((i) => i.character_id).filter(Boolean)));
      const { data: chars, error: charsErr } = await supabase
        .from("characters")
        .select("id, data, updated_at")
        .in("id", charIds);

      if (charsErr) throw new Error(charsErr.message);

      const charMap = new Map<string, CharacterSheet>();
      for (const row of chars ?? []) {
        charMap.set(String(row.id), {
          ...(row.data as CharacterSheet),
          id: String(row.id),
          updatedAt: String(row.updated_at),
        });
      }

      const members: SessionLinkedMember[] = [];
      for (const inv of invites) {
        const char = charMap.get(String(inv.character_id));
        if (char) {
          members.push({
            inviteId: String(inv.id),
            playerNickname: String(inv.invitee_nickname),
            character: char,
          });
        }
      }
      return members;
    },

    async listSessionRolls(sessionId: string): Promise<RollRecord[]> {
      const { data, error } = await supabase
        .from("session_rolls")
        .select("*")
        .eq("session_id", sessionId)
        .order("created_at", { ascending: false })
        .limit(80);
      if (error) return [];
      return (data ?? []).map((row) => {
        const r = row as Record<string, unknown>;
        return {
          id: String(r.id),
          sessionId: String(r.session_id),
          actor: String(r.actor ?? "Aventureiro"),
          playerId: r.player_id ? String(r.player_id) : undefined,
          visibility: (r.visibility === "mestre" ? "mestre" : "publico") as SanctuaryVisibility,
          label: String(r.label ?? "Rolagem"),
          diceResults: Array.isArray(r.dice_results)
            ? (r.dice_results as SanctuaryDiceTermResult[])
            : [],
          modifier: Number(r.modifier ?? 0),
          mode: String(r.mode ?? "normal"),
          total: Number(r.total ?? 0),
          timestamp: String(r.created_at ?? new Date().toISOString()),
        };
      });
    },

    async saveSessionRoll(roll: RollRecord): Promise<void> {
      const { error } = await supabase.from("session_rolls").upsert(
        {
          id: roll.id,
          session_id: roll.sessionId,
          player_id: roll.playerId ?? null,
          actor: roll.actor,
          visibility: roll.visibility,
          label: roll.label,
          dice_results: roll.diceResults,
          modifier: roll.modifier,
          mode: roll.mode,
          total: roll.total,
          created_at: roll.timestamp,
        },
        { onConflict: "id", ignoreDuplicates: true },
      );
      if (error) {
        // Non-blocking fallback if session_rolls table wasn't applied yet
        console.warn("[SanctuaryDice] saveSessionRoll warning:", error.message);
      }
    },

    async searchNicknames(query: string): Promise<string[]> {
      if (query.trim().length < 2) return [];
      const { data, error } = await supabase.rpc("search_player_nicknames", {
        query_text: query.trim(),
      });
      if (error || !Array.isArray(data)) return [];
      return data.map((row: { nickname?: string }) => String(row.nickname ?? "")).filter(Boolean);
    },

    async joinSessionByCode(
      code: string,
      _user: UserProfile,
      character: CharacterSheet,
    ): Promise<SessionInvite> {
      const { data, error } = await supabase.rpc("join_session_by_code", {
        code_text: code.trim(),
        char_id: character.id,
      });
      if (error || !data) {
        throw new Error(error?.message || "Não foi possível entrar na mesa com este código.");
      }
      return mapInviteRow(data as Record<string, unknown>);
    },

    async linkOwnCharacterToSession(
      session: SessionRecord,
      user: UserProfile,
      character: CharacterSheet,
    ): Promise<SessionInvite> {
      const cleanNick = user.nickname.trim();
      const { data: existingRows, error: listErr } = await supabase
        .from("session_invites")
        .select("id, status, character_id")
        .eq("session_id", session.id)
        .eq("invitee_nickname_lower", cleanNick.toLowerCase())
        .in("status", ["pending", "accepted"]);

      if (listErr) throw new Error(listErr.message);
      const rows = existingRows ?? [];

      if (rows.some((r) => r.status === "accepted" && r.character_id === character.id)) {
        throw new Error("Esta ficha já está vinculada a esta missão.");
      }
      if (rows.filter((r) => r.status === "accepted").length >= MAX_SHEETS_PER_SESSION) {
        throw new Error(
          `Limite de ${MAX_SHEETS_PER_SESSION} fichas por conta nesta missão atingido.`,
        );
      }

      let inviteId = rows.find((r) => r.status === "pending")?.id as string | undefined;

      if (!inviteId) {
        const { data: inserted, error: insErr } = await supabase
          .from("session_invites")
          .insert({
            session_id: session.id,
            session_title: session.title,
            session_description: session.description,
            gm_id: session.gmId,
            gm_nickname: session.gmNickname,
            invitee_nickname: cleanNick,
            invitee_id: user.id,
            status: "pending",
          })
          .select("id")
          .single();

        if (insErr || !inserted) {
          const msg = insErr?.message ?? "Erro ao preparar vínculo do Mestre.";
          if (msg.includes("chk_invite_not_self")) {
            throw new Error(
              "Atualize o supabase/schema.sql no SQL Editor do Supabase para liberar o vínculo de fichas do Mestre.",
            );
          }
          throw new Error(msg);
        }
        inviteId = String(inserted.id);
      }

      const { data: accepted, error: updErr } = await supabase
        .from("session_invites")
        .update({
          invitee_id: user.id,
          status: "accepted",
          character_id: character.id,
          character_name: character.name,
        })
        .eq("id", inviteId)
        .select("*")
        .single();

      if (updErr || !accepted) {
        throw new Error(updErr?.message || "Erro ao vincular ficha do Mestre à sessão.");
      }
      return mapInviteRow(accepted as Record<string, unknown>);
    },

    subscribeRealtime(onChange: () => void): () => void {
      let timer: number | null = null;
      const debounced = () => {
        if (timer) window.clearTimeout(timer);
        timer = window.setTimeout(onChange, 450);
      };

      const channelName = `asas-de-anjo-realtime-${makeUuid()}`;
      const channel = supabase
        .channel(channelName)
        .on("postgres_changes", { event: "*", schema: "public", table: "characters" }, debounced)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "session_invites" },
          debounced,
        )
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "session_rolls" },
          debounced,
        )
        .subscribe();

      return () => {
        if (timer) window.clearTimeout(timer);
        void supabase.removeChannel(channel);
      };
    },

    onAuthStateChange(callback: (signedOut: boolean) => void): () => void {
      const { data } = supabase.auth.onAuthStateChange((event) => {
        if (event === "SIGNED_OUT") {
          callback(true);
        }
      });
      return () => {
        data.subscription.unsubscribe();
      };
    },

    dispose(): void {
      void supabase.removeAllChannels();
    },
  };
}
