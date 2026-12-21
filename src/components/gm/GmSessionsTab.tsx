import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Cloud,
  Copy,
  Crown,
  Dices,
  Flame,
  Heart,
  Plus,
  RefreshCw,
  Send,
  Shield,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { ATTRIBUTE_LIST, CONDITIONS } from "../../data/rules";
import { MAX_SHEETS_PER_SESSION } from "../../services/dataService";
import type {
  CharacterSheet,
  SessionInvite,
  SessionLinkedMember,
  SessionRecord,
} from "../../types/rpg";
import {
  computeDefenses,
  computeInventoryStats,
  computeSkills,
  getClassById,
  getEffectiveMaxHpMn,
  getRaceById,
  getSubclassById,
  resolveEffectiveMovement,
} from "../../utils/calculations";
import type { RollRecord } from "../../vendor/sanctuary-dice";
import { ConfirmDeleteModal } from "../ui/ConfirmDeleteModal";
import { GmNpcBestiaryPanel } from "./GmNpcBestiaryPanel";

interface GmSessionsTabProps {
  onOpenCloudConfig: () => void;
  myCharacters?: CharacterSheet[];
  onActiveSessionChange?: (sessionId: string | null) => void;
  onSessionLinksChanged?: () => void;
}

export function GmSessionsTab({
  onOpenCloudConfig,
  myCharacters = [],
  onActiveSessionChange,
  onSessionLinksChanged,
}: GmSessionsTabProps) {
  const { user, service } = useAuth();
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [invites, setInvites] = useState<SessionInvite[]>([]);
  const [members, setMembers] = useState<SessionLinkedMember[]>([]);
  const [sessionRolls, setSessionRolls] = useState<RollRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [gmError, setGmError] = useState("");

  // New session form
  const [creating, setCreating] = useState(false);
  const [submittingSession, setSubmittingSession] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");

  // Invite form
  const [inviteNick, setInviteNick] = useState("");
  const [nickSuggestions, setNickSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [sendingInvite, setSendingInvite] = useState(false);
  const [inviteMsg, setInviteMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [selfCharId, setSelfCharId] = useState("");
  const [linkingSelf, setLinkingSelf] = useState(false);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Expanded skills panel per linked player
  const [gmSubTab, setGmSubTab] = useState<"sessions" | "bestiary">("sessions");
  const [expandedSkillsByChar, setExpandedSkillsByChar] = useState<Record<string, boolean>>({});
  const detailReqSeq = useRef(0);

  const selectedSession = sessions.find((s) => s.id === selectedSessionId) ?? null;

  // biome-ignore lint/correctness/useExhaustiveDependencies: reset session state when switching user accounts
  useEffect(() => {
    setSessions([]);
    setSelectedSessionId(null);
    setInvites([]);
    setMembers([]);
    setSessionRolls([]);
    setCreating(false);
    setGmError("");
    setInviteMsg(null);
    setExpandedSkillsByChar({});
  }, [user?.id]);

  const loadSessions = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setGmError("");
    try {
      const list = await service.listGmSessions(user.id);
      setSessions(list);
      setSelectedSessionId((prev) => {
        if (prev && list.some((s) => s.id === prev)) return prev;
        return list[0]?.id ?? null;
      });
    } catch (err) {
      setGmError(err instanceof Error ? err.message : "Erro ao carregar sessões.");
    } finally {
      setLoading(false);
    }
  }, [service, user]);

  const loadSelectedSessionDetails = useCallback(async () => {
    const seq = ++detailReqSeq.current;
    if (!selectedSessionId) {
      setInvites([]);
      setMembers([]);
      setSessionRolls([]);
      return;
    }
    setLoading(true);
    try {
      const [invList, memList, rollList] = await Promise.all([
        service.listSessionInvitesForGm(selectedSessionId),
        service.listSessionLinkedMembers(selectedSessionId),
        service.listSessionRolls
          ? service.listSessionRolls(selectedSessionId)
          : Promise.resolve([]),
      ]);
      if (seq !== detailReqSeq.current) return;
      setInvites(invList);
      setMembers(memList);
      setSessionRolls(rollList);
    } catch (err) {
      if (seq !== detailReqSeq.current) return;
      setGmError(err instanceof Error ? err.message : "Erro ao sincronizar jogadores.");
    } finally {
      if (seq === detailReqSeq.current) setLoading(false);
    }
  }, [selectedSessionId, service]);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  useEffect(() => {
    setInviteMsg(null);
    setNickSuggestions([]);
    void loadSelectedSessionDetails();
  }, [loadSelectedSessionDetails]);

  useEffect(() => {
    onActiveSessionChange?.(selectedSessionId);
  }, [selectedSessionId, onActiveSessionChange]);

  useEffect(() => {
    const onSaved = () => {
      void loadSelectedSessionDetails();
    };
    window.addEventListener("sanctuary:session-roll-saved", onSaved);
    return () => window.removeEventListener("sanctuary:session-roll-saved", onSaved);
  }, [loadSelectedSessionDetails]);

  useEffect(() => {
    const q = inviteNick.trim();
    if (!service.searchNicknames || q.length < 2) {
      setNickSuggestions([]);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void service
        .searchNicknames?.(q)
        .then((list) => {
          if (!cancelled) {
            setNickSuggestions(
              list.filter((n) => n.toLowerCase() !== user?.nickname.toLowerCase()),
            );
          }
        })
        .catch(() => {
          if (!cancelled) setNickSuggestions([]);
        });
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [inviteNick, service, user?.nickname]);

  useEffect(() => {
    onActiveSessionChange?.(selectedSessionId);
  }, [selectedSessionId, onActiveSessionChange]);

  useEffect(() => {
    const onSaved = () => {
      void loadSelectedSessionDetails();
    };
    window.addEventListener("sanctuary:session-roll-saved", onSaved);
    return () => window.removeEventListener("sanctuary:session-roll-saved", onSaved);
  }, [loadSelectedSessionDetails]);

  useEffect(() => {
    if (!service.subscribeRealtime) return;
    return service.subscribeRealtime(() => {
      void loadSelectedSessionDetails();
    });
  }, [service, loadSelectedSessionDetails]);

  if (!user) {
    return (
      <div className="rpg-card mx-auto max-w-xl p-8 text-center">
        <Crown size={32} className="mx-auto mb-3" style={{ color: "var(--accent)" }} />
        <h2 className="font-display text-xl font-bold">Acesso do Mestre</h2>
        <p className="mt-2 text-sm" style={{ color: "var(--text-secondary)" }}>
          Faça login na aba <strong>Página Inicial</strong> para criar sessões e convidar jogadores.
        </p>
      </div>
    );
  }

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || submittingSession) return;
    setGmError("");
    setSubmittingSession(true);
    try {
      const created = await service.createSession(user, newTitle, newDesc);
      setNewTitle("");
      setNewDesc("");
      setCreating(false);
      setSessions((prev) => [created, ...prev]);
      setSelectedSessionId(created.id);
    } catch (err) {
      setGmError(err instanceof Error ? err.message : "Erro ao criar sessão.");
    } finally {
      setSubmittingSession(false);
    }
  };

  const handleDeleteSession = (session: SessionRecord) => {
    setConfirmState({
      title: "Excluir Sessão",
      message: `Excluir a sessão "${session.title}" e todos os convites vinculados?`,
      confirmLabel: "Excluir Sessão",
      onConfirm: async () => {
        setGmError("");
        try {
          await service.deleteSession(session.id, user.id);
          await loadSessions();
        } catch (err) {
          setGmError(err instanceof Error ? err.message : "Erro ao excluir sessão.");
        }
      },
    });
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSession || !inviteNick.trim() || sendingInvite) return;
    setInviteMsg(null);
    setSendingInvite(true);
    try {
      await service.sendSessionInvite(selectedSession, inviteNick.trim());
      setInviteMsg({
        type: "ok",
        text:
          service.mode === "supabase"
            ? `Convite enviado para "@${inviteNick.trim()}" na nuvem!`
            : `Convite registrado localmente para "@${inviteNick.trim()}" (visível ao entrar com essa conta neste computador).`,
      });
      setInviteNick("");
      await loadSelectedSessionDetails();
    } catch (err) {
      setInviteMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Erro ao enviar convite.",
      });
    } finally {
      setSendingInvite(false);
    }
  };

  const handleCancelInvite = (inv: SessionInvite) => {
    const isAccepted = inv.status === "accepted";
    setConfirmState({
      title: isAccepted ? "Remover Ficha da Sessão" : "Cancelar Convite",
      message: isAccepted
        ? `Remover @${inv.inviteeNickname} (${inv.characterName ?? "Ficha"}) desta sessão?`
        : `Cancelar o convite de @${inv.inviteeNickname}?`,
      confirmLabel: isAccepted ? "Remover" : "Cancelar Convite",
      onConfirm: async () => {
        setGmError("");
        try {
          await service.cancelSessionInvite(inv.id, user.id);
          await loadSelectedSessionDetails();
          onSessionLinksChanged?.();
        } catch (err) {
          setGmError(err instanceof Error ? err.message : "Erro ao remover convite.");
        }
      },
    });
  };

  const handleLinkOwnCharacter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !selectedSession ||
      (!service.linkOwnCharacterToSession && !service.joinSessionByCode) ||
      linkingSelf
    ) {
      return;
    }
    const linkedIds = new Set(
      invites
        .filter((i) => i.status === "accepted" && i.characterId)
        .map((i) => i.characterId as string),
    );
    const available = myCharacters.filter((c) => !linkedIds.has(c.id));
    const chosen = available.find((c) => c.id === selfCharId) ?? available[0];
    if (!chosen) return;

    setInviteMsg(null);
    setLinkingSelf(true);
    try {
      if (service.linkOwnCharacterToSession) {
        await service.linkOwnCharacterToSession(selectedSession, user, chosen);
      } else if (service.joinSessionByCode) {
        await service.joinSessionByCode(selectedSession.joinCode ?? "", user, chosen);
      }
      setInviteMsg({
        type: "ok",
        text: `Sua ficha "${chosen.name}" foi vinculada à sessão!`,
      });
      setSelfCharId("");
      await loadSelectedSessionDetails();
      onSessionLinksChanged?.();
    } catch (err) {
      setInviteMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Erro ao vincular ficha do Mestre.",
      });
    } finally {
      setLinkingSelf(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4 pb-12">
      {/* Local-mode multiplayer notice */}
      {service.mode === "local" && (
        <div
          className="rpg-card flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
          style={{ borderColor: "var(--border-strong)", backgroundColor: "var(--accent-soft)" }}
        >
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} style={{ color: "var(--accent)" }} />
            <span>
              <strong>Modo Offline (Local):</strong> Convites enviados aqui funcionam apenas entre
              contas neste mesmo computador. Para convidar amigos em outros PCs pela internet,
              conecte a <strong>Mesa Online (Supabase)</strong>.
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenCloudConfig}
            className="rpg-btn-primary flex shrink-0 items-center gap-1.5 !py-1 text-xs"
          >
            <Cloud size={13} />
            Conectar Mesa Online
          </button>
        </div>
      )}

      {gmError && (
        <div
          className="rounded-lg border px-4 py-2.5 text-xs font-semibold"
          style={{
            borderColor: "var(--danger)",
            backgroundColor: "var(--hp-soft)",
            color: "var(--danger)",
          }}
        >
          {gmError}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setGmSubTab("sessions")}
          className={
            gmSubTab === "sessions"
              ? "rpg-btn-primary flex items-center gap-1.5 text-xs"
              : "rpg-btn-secondary flex items-center gap-1.5 text-xs"
          }
        >
          <Crown size={14} /> Sessões & Jogadores
        </button>
        <button
          type="button"
          onClick={() => setGmSubTab("bestiary")}
          className={
            gmSubTab === "bestiary"
              ? "rpg-btn-primary flex items-center gap-1.5 text-xs"
              : "rpg-btn-secondary flex items-center gap-1.5 text-xs"
          }
        >
          <BookOpen size={14} /> Bestiário & NPCs
        </button>
      </div>

      {gmSubTab === "bestiary" ? (
        <GmNpcBestiaryPanel userId={user?.id ?? "guest"} />
      ) : (
        <div className="grid gap-5 md:grid-cols-12">
          {/* Left Sidebar: GM Sessions List */}
          <aside className="space-y-4 md:col-span-4">
            <div className="rpg-card p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Crown size={18} style={{ color: "var(--accent)" }} />
                  <h1 className="font-display text-lg font-bold">Minhas Sessões</h1>
                </div>
                <button
                  type="button"
                  onClick={() => setCreating((v) => !v)}
                  className="rpg-btn-primary flex items-center gap-1 !px-2.5 !py-1.5 text-xs"
                >
                  <Plus size={14} /> Nova
                </button>
              </div>

              {creating && (
                <form
                  onSubmit={handleCreateSession}
                  className="mt-4 space-y-2.5 border-t pt-3"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    required
                    placeholder="Nome da campanha / sessão..."
                    className="rpg-input w-full text-sm"
                  />
                  <textarea
                    rows={2}
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Breve sinopse ou notas (opcional)..."
                    className="rpg-input w-full text-sm"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setCreating(false)}
                      className="rpg-btn-secondary text-xs"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={submittingSession}
                      className="rpg-btn-primary text-xs"
                    >
                      {submittingSession ? "Criando..." : "Criar Sessão"}
                    </button>
                  </div>
                </form>
              )}

              <div className="mt-4 space-y-2">
                {sessions.length === 0 ? (
                  <p className="py-6 text-center text-sm" style={{ color: "var(--text-muted)" }}>
                    Você ainda não criou nenhuma sessão como Mestre.
                  </p>
                ) : (
                  sessions.map((ses) => {
                    const active = ses.id === selectedSessionId;
                    return (
                      <div
                        key={ses.id}
                        onClick={() => setSelectedSessionId(ses.id)}
                        className="flex cursor-pointer items-start justify-between gap-2 rounded-lg border p-3 transition"
                        style={{
                          borderColor: active ? "var(--accent)" : "var(--border-subtle)",
                          backgroundColor: active ? "var(--accent-soft)" : "var(--bg-input)",
                        }}
                      >
                        <div>
                          <div className="font-display text-sm font-bold">{ses.title}</div>
                          {ses.description && (
                            <p
                              className="mt-0.5 line-clamp-2 text-xs"
                              style={{ color: "var(--text-secondary)" }}
                            >
                              {ses.description}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDeleteSession(ses);
                          }}
                          className="rounded p-1 opacity-60 hover:opacity-100"
                          style={{ color: "var(--danger)" }}
                          title="Excluir sessão"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </aside>

          {/* Right Main Area: Selected Session Dashboard */}
          <main className="space-y-5 md:col-span-8">
            {!selectedSession ? (
              <div className="rpg-card flex flex-col items-center justify-center px-6 py-16 text-center">
                <Users size={34} className="mb-3" style={{ color: "var(--accent)" }} />
                <h2 className="font-display text-xl font-bold">Painel do Mestre da Sessão</h2>
                <p className="mt-2 max-w-md text-sm" style={{ color: "var(--text-secondary)" }}>
                  Crie uma sessão ao lado e convide jogadores pelo <strong>nickname</strong> deles.
                  Assim que aceitarem e selecionarem uma ficha, você acompanha HP, MN, atributos e
                  perícias do grupo aqui.
                </p>
              </div>
            ) : (
              <>
                {/* Session Header + Invite Form */}
                <section className="rpg-card p-5" style={{ borderTop: "3px solid var(--accent)" }}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span
                        className="font-gothic text-[11px] uppercase tracking-widest"
                        style={{ color: "var(--accent)" }}
                      >
                        Sessão Ativa • Mestre {selectedSession.gmNickname}
                      </span>
                      <h2 className="font-display text-2xl font-bold">{selectedSession.title}</h2>
                      {selectedSession.description && (
                        <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
                          {selectedSession.description}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {selectedSession.joinCode && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard?.writeText(selectedSession.joinCode ?? "");
                              setCopiedCode(true);
                              window.setTimeout(() => setCopiedCode(false), 1800);
                            } catch {
                              // clipboard blocked
                            }
                          }}
                          className="rpg-btn-secondary flex items-center gap-1.5 text-xs"
                          title="Copiar código da mesa para compartilhar com jogadores"
                        >
                          {copiedCode ? <Check size={14} /> : <Copy size={14} />}
                          <span>Código: {selectedSession.joinCode}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void loadSelectedSessionDetails()}
                        disabled={loading}
                        className="rpg-btn-secondary flex items-center gap-1.5 text-xs"
                      >
                        <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
                        Sincronizar
                      </button>
                    </div>
                  </div>

                  <div className="rpg-divider my-4" />

                  <form onSubmit={handleSendInvite} className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                      <UserPlus
                        size={15}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                        style={{ color: "var(--text-muted)" }}
                      />
                      <input
                        type="text"
                        value={inviteNick}
                        onFocus={() => setShowSuggestions(true)}
                        onBlur={() => window.setTimeout(() => setShowSuggestions(false), 160)}
                        onChange={(e) => {
                          setInviteNick(e.target.value);
                          setShowSuggestions(true);
                        }}
                        placeholder="Nickname do jogador para convidar..."
                        className="rpg-input w-full pl-9 text-sm"
                      />
                      {showSuggestions && nickSuggestions.length > 0 && (
                        <div
                          className="absolute left-0 right-0 top-full z-20 mt-1 max-h-44 overflow-y-auto rounded-lg border shadow-lg"
                          style={{
                            borderColor: "var(--border-subtle)",
                            backgroundColor: "var(--bg-card)",
                          }}
                        >
                          {nickSuggestions.map((nick) => (
                            <button
                              key={nick}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                setInviteNick(nick);
                                setShowSuggestions(false);
                              }}
                              className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs transition hover:opacity-80"
                              style={{ color: "var(--text-primary)" }}
                            >
                              <UserPlus size={12} style={{ color: "var(--accent)" }} />
                              <span>@{nick}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={sendingInvite}
                      className="rpg-btn-primary flex items-center justify-center gap-2 text-xs"
                    >
                      <Send size={14} /> {sendingInvite ? "Enviando..." : "Enviar Convite"}
                    </button>
                  </form>

                  {inviteMsg && (
                    <p
                      className="mt-2 text-xs font-semibold"
                      style={{
                        color: inviteMsg.type === "ok" ? "var(--success)" : "var(--danger)",
                      }}
                    >
                      {inviteMsg.text}
                    </p>
                  )}

                  {(service.linkOwnCharacterToSession || service.joinSessionByCode) &&
                    (() => {
                      const gmLinkedCount = invites.filter(
                        (i) =>
                          i.status === "accepted" &&
                          (i.inviteeId === user.id ||
                            i.inviteeNickname.trim().toLowerCase() ===
                              user.nickname.trim().toLowerCase()),
                      ).length;
                      const linkedIds = new Set(
                        invites
                          .filter((i) => i.status === "accepted" && i.characterId)
                          .map((i) => i.characterId as string),
                      );
                      const availableOwn = myCharacters.filter((c) => !linkedIds.has(c.id));
                      const atLimit = gmLinkedCount >= MAX_SHEETS_PER_SESSION;
                      return (
                        <form
                          onSubmit={handleLinkOwnCharacter}
                          className="mt-3 flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center"
                          style={{
                            borderColor: "var(--border-subtle)",
                            backgroundColor: "var(--bg-elevated)",
                          }}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold" style={{ color: "var(--accent)" }}>
                              Vincular Ficha da Minha Conta ({gmLinkedCount}/
                              {MAX_SHEETS_PER_SESSION})
                            </p>
                            <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                              O Mestre também pode vincular até {MAX_SHEETS_PER_SESSION} fichas
                              próprias na missão.
                            </p>
                          </div>
                          {availableOwn.length > 0 && !atLimit ? (
                            <div className="flex flex-wrap items-center gap-2">
                              <select
                                value={selfCharId || availableOwn[0]?.id || ""}
                                onChange={(e) => setSelfCharId(e.target.value)}
                                aria-label="Selecionar ficha do Mestre para vincular"
                                className="rpg-input w-full min-w-0 max-w-full !py-1.5 text-xs sm:w-auto"
                              >
                                {availableOwn.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.name} (Nv. {c.level} • {getClassById(c.classId).name})
                                  </option>
                                ))}
                              </select>
                              <button
                                type="submit"
                                disabled={linkingSelf}
                                className="rpg-btn-secondary flex items-center gap-1.5 text-xs"
                              >
                                <Plus size={13} />
                                {linkingSelf ? "Vinculando..." : "Vincular Minha Ficha"}
                              </button>
                            </div>
                          ) : (
                            <span
                              className="text-xs font-semibold"
                              style={{ color: "var(--text-muted)" }}
                            >
                              {myCharacters.length === 0
                                ? "Nenhuma ficha criada na sua conta ainda."
                                : atLimit
                                  ? `Limite de ${MAX_SHEETS_PER_SESSION} fichas atingido`
                                  : "Todas as suas fichas já estão vinculadas"}
                            </span>
                          )}
                        </form>
                      );
                    })()}

                  {invites.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {invites.map((inv) => {
                        const color =
                          inv.status === "accepted"
                            ? "var(--success)"
                            : inv.status === "declined"
                              ? "var(--danger)"
                              : "var(--warning)";
                        const label =
                          inv.status === "accepted"
                            ? `Vinculado (${inv.characterName ?? "Ficha"})`
                            : inv.status === "declined"
                              ? "Recusado"
                              : "Pendente";
                        return (
                          <div
                            key={inv.id}
                            className="flex items-center gap-2 rounded-full border px-3 py-1 text-xs"
                            style={{
                              borderColor: "var(--border-subtle)",
                              backgroundColor: "var(--bg-input)",
                            }}
                          >
                            <strong>@{inv.inviteeNickname}</strong>
                            <span style={{ color }}>• {label}</span>
                            <button
                              type="button"
                              onClick={() => void handleCancelInvite(inv)}
                              title="Remover convite / jogador"
                              className="ml-1 opacity-60 hover:opacity-100"
                              style={{ color: "var(--danger)" }}
                            >
                              ×
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Linked Players Sheets Overview + Lateral Real-Time Rolls Panel */}
                <div className="grid gap-4 lg:grid-cols-12">
                  <section className="space-y-4 lg:col-span-7">
                    <h3 className="font-display flex items-center gap-2 text-lg font-bold">
                      <Users size={18} style={{ color: "var(--accent)" }} />
                      Aventureiros Vinculados ({members.length})
                    </h3>

                    {members.length === 0 ? (
                      <div
                        className="rpg-card p-8 text-center text-sm"
                        style={{ color: "var(--text-muted)" }}
                      >
                        Nenhum jogador vinculou uma ficha a esta sessão ainda. Envie um convite pelo
                        nickname acima e aguarde o jogador escolher sua ficha na Página Inicial.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-4">
                        {members.map(({ inviteId, playerNickname, character }) => {
                          const race = getRaceById(character.raceId);
                          const cls = getClassById(character.classId);
                          const sub = getSubclassById(character.classId, character.subclassId);
                          const { hpMax, mnMax } = getEffectiveMaxHpMn(character);
                          const defs = computeDefenses(character.attributes, character.raceId);
                          const inv = computeInventoryStats(character);
                          const mov = resolveEffectiveMovement(character, inv.isOverloaded);
                          const skills = computeSkills(character, inv.isOverloaded);
                          const expanded = !!expandedSkillsByChar[character.id];
                          const lowHp = character.hpCurrent <= Math.ceil(hpMax * 0.25);

                          return (
                            <article
                              key={inviteId}
                              className="rpg-card space-y-4 p-5"
                              style={{
                                borderColor: lowHp ? "var(--danger)" : undefined,
                              }}
                            >
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span
                                      className="rounded px-2 py-0.5 text-[11px] font-bold"
                                      style={{
                                        backgroundColor: "var(--accent-soft)",
                                        color: "var(--accent)",
                                      }}
                                    >
                                      @{playerNickname} • Nv. {character.level}
                                    </span>
                                    {inv.isOverloaded && (
                                      <span
                                        className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold"
                                        style={{
                                          backgroundColor: "var(--hp-soft)",
                                          color: "var(--danger)",
                                        }}
                                      >
                                        <AlertTriangle size={11} /> Sobrecarga
                                      </span>
                                    )}
                                  </div>
                                  <h4 className="font-display mt-1.5 text-lg font-bold">
                                    {character.name}
                                  </h4>
                                  <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                                    {race.name} • {cls.name} ({sub.name})
                                  </p>
                                </div>

                                <div className="flex flex-wrap gap-1.5 text-[11px]">
                                  <span
                                    className="rounded px-2 py-1 font-semibold"
                                    style={{ backgroundColor: "var(--bg-input)" }}
                                  >
                                    <Shield
                                      size={11}
                                      className="mr-1 inline"
                                      style={{ color: "var(--accent)" }}
                                    />
                                    {defs.padrao}/{defs.esquiva}/{defs.bloqueio}
                                  </span>
                                  <span
                                    className="rounded px-2 py-1 font-semibold"
                                    style={{ backgroundColor: "var(--bg-input)" }}
                                  >
                                    {mov.displayText}
                                  </span>
                                </div>
                              </div>

                              {/* HP & MN */}
                              <div className="grid gap-2.5 sm:grid-cols-2">
                                <div
                                  className="rounded-lg p-2.5"
                                  style={{ backgroundColor: "var(--hp-soft)" }}
                                >
                                  <div className="flex items-center justify-between text-xs font-bold">
                                    <span
                                      className="flex items-center gap-1"
                                      style={{ color: "var(--hp-color)" }}
                                    >
                                      <Heart size={13} /> HP
                                    </span>
                                    <span>
                                      {character.hpCurrent} / {hpMax}
                                    </span>
                                  </div>
                                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-black/25">
                                    <div
                                      className="h-full rounded-full"
                                      style={{
                                        width: `${Math.min(100, (character.hpCurrent / Math.max(1, hpMax)) * 100)}%`,
                                        backgroundColor: "var(--hp-color)",
                                      }}
                                    />
                                  </div>
                                </div>

                                <div
                                  className="rounded-lg p-2.5"
                                  style={{ backgroundColor: "var(--mn-soft)" }}
                                >
                                  <div className="flex items-center justify-between text-xs font-bold">
                                    <span
                                      className="flex items-center gap-1"
                                      style={{ color: "var(--mn-color)" }}
                                    >
                                      <Flame size={13} /> MN
                                    </span>
                                    <span>
                                      {character.mnCurrent} / {mnMax}
                                    </span>
                                  </div>
                                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-black/25">
                                    <div
                                      className="h-full rounded-full"
                                      style={{
                                        width: `${Math.min(100, (character.mnCurrent / Math.max(1, mnMax)) * 100)}%`,
                                        backgroundColor: "var(--mn-color)",
                                      }}
                                    />
                                  </div>
                                </div>
                              </div>

                              {/* Active Conditions */}
                              {character.activeConditions.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                                  <span
                                    className="font-semibold"
                                    style={{ color: "var(--danger)" }}
                                  >
                                    Condições:
                                  </span>
                                  {CONDITIONS.filter((c) =>
                                    character.activeConditions.includes(c.id),
                                  ).map((c) => (
                                    <span
                                      key={c.id}
                                      className="rounded px-2 py-0.5 font-semibold"
                                      style={{
                                        backgroundColor: "var(--hp-soft)",
                                        color: "var(--danger)",
                                      }}
                                      title={c.effect}
                                    >
                                      {c.name}
                                    </span>
                                  ))}
                                </div>
                              )}

                              {/* Attributes Grid */}
                              <div className="grid grid-cols-6 gap-1.5">
                                {ATTRIBUTE_LIST.map((attr) => (
                                  <div
                                    key={attr.key}
                                    className="rounded-lg p-1.5 text-center"
                                    style={{
                                      backgroundColor: "var(--bg-input)",
                                      border: "1px solid var(--border-subtle)",
                                    }}
                                  >
                                    <div
                                      className="text-[10px] font-bold"
                                      style={{ color: "var(--text-muted)" }}
                                    >
                                      {attr.key}
                                    </div>
                                    <div
                                      className="font-display text-base font-bold"
                                      style={{ color: "var(--accent)" }}
                                    >
                                      {character.attributes[attr.key]}
                                    </div>
                                  </div>
                                ))}
                              </div>

                              {/* Perícias Accordion */}
                              <div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedSkillsByChar((prev) => ({
                                      ...prev,
                                      [character.id]: !prev[character.id],
                                    }))
                                  }
                                  className="rpg-btn-secondary flex w-full items-center justify-between text-xs"
                                >
                                  <span>Ver Todas as Perícias ({skills.length})</span>
                                  {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                                </button>

                                {expanded && (
                                  <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
                                    {skills.map((s) => (
                                      <div
                                        key={s.id}
                                        className="flex items-center justify-between rounded px-2 py-1 text-xs"
                                        style={{ backgroundColor: "var(--bg-input)" }}
                                      >
                                        <span className="truncate">
                                          <strong style={{ color: "var(--accent)" }}>
                                            {s.attribute}
                                          </strong>{" "}
                                          {s.name}
                                          {s.requiresTraining ? "*" : ""}
                                        </span>
                                        <span
                                          className="font-display ml-2 shrink-0 font-bold"
                                          style={{
                                            color: s.blockedByTraining
                                              ? "var(--danger)"
                                              : s.manualOverride
                                                ? "var(--accent)"
                                                : undefined,
                                          }}
                                        >
                                          {s.displayDice}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  {/* Listagem Lateral: Rolagens em Tempo Real */}
                  <aside className="space-y-3 lg:col-span-5" data-testid="gm-rolls-sidebar">
                    <h3 className="font-display flex items-center gap-2 text-lg font-bold">
                      <Dices size={18} style={{ color: "var(--accent)" }} />
                      Rolagens da Sessão ({sessionRolls.length})
                    </h3>
                    <div className="rpg-card max-h-[680px] space-y-2.5 overflow-y-auto p-3.5">
                      {sessionRolls.length === 0 ? (
                        <p
                          className="py-6 text-center text-xs"
                          style={{ color: "var(--text-muted)" }}
                        >
                          Nenhuma rolagem sincronizada ainda. Os testes feitos nas fichas vinculadas
                          ou no Sanctuary Dice aparecerão aqui em tempo real.
                        </p>
                      ) : (
                        sessionRolls.map((roll) => (
                          <div
                            key={roll.id}
                            className="rpg-card-elevated flex items-start justify-between gap-2.5 p-2.5"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className="font-display text-xs font-bold"
                                  style={{ color: "var(--accent)" }}
                                >
                                  {roll.actor}
                                </span>
                                {roll.visibility === "mestre" && (
                                  <span
                                    className="rounded px-1.5 py-0.5 text-[10px] font-bold"
                                    style={{
                                      backgroundColor: "var(--hp-soft)",
                                      color: "var(--danger)",
                                    }}
                                  >
                                    OCULTO
                                  </span>
                                )}
                              </div>
                              <p
                                className="text-[11px] font-semibold"
                                style={{ color: "var(--text-primary)" }}
                              >
                                {roll.label}
                              </p>
                              <div className="mt-1 flex flex-wrap gap-1 text-[10px]">
                                {roll.diceResults.map((t, idx) => (
                                  <span
                                    key={`${roll.id}-d-${idx}`}
                                    className="rounded px-1.5 py-0.5"
                                    style={{
                                      backgroundColor: "var(--bg-input)",
                                      color: "var(--text-secondary)",
                                    }}
                                  >
                                    {t.sign < 0 ? "-" : ""}
                                    {t.rolls.length}d{t.sides}: [{t.rolls.join(", ")}]
                                  </span>
                                ))}
                                {roll.modifier !== 0 && (
                                  <span
                                    className="rounded px-1.5 py-0.5"
                                    style={{
                                      backgroundColor: "var(--bg-input)",
                                      color: "var(--text-secondary)",
                                    }}
                                  >
                                    {roll.modifier > 0 ? `+${roll.modifier}` : roll.modifier}
                                  </span>
                                )}
                              </div>
                            </div>
                            <span
                              className="font-display shrink-0 rounded border px-2 py-1 text-base font-bold"
                              style={{
                                borderColor: "var(--border-subtle)",
                                backgroundColor: "var(--accent-soft)",
                                color: "var(--accent)",
                              }}
                            >
                              {roll.total}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </aside>
                </div>
              </>
            )}
          </main>
        </div>
      )}
      <ConfirmDeleteModal
        open={Boolean(confirmState)}
        title={confirmState?.title}
        message={confirmState?.message ?? ""}
        confirmLabel={confirmState?.confirmLabel}
        busy={confirmBusy}
        onCancel={() => {
          if (!confirmBusy) setConfirmState(null);
        }}
        onConfirm={async () => {
          if (!confirmState) return;
          setConfirmBusy(true);
          try {
            await confirmState.onConfirm();
            setConfirmState(null);
          } finally {
            setConfirmBusy(false);
          }
        }}
      />
    </div>
  );
}
