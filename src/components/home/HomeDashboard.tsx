import {
  Check,
  Crown,
  FileUp,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  ScrollText,
  Shield,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { MAX_SHEETS_PER_SESSION } from "../../services/dataService";
import type { CharacterSheet, SessionInvite } from "../../types/rpg";
import {
  computeDefenses,
  getArchetypeById,
  getClassById,
  getEffectiveMaxHpMn,
  getRaceById,
  getSubclassById,
  groupAcceptedInvitesBySession,
  isInviteForUser,
} from "../../utils/calculations";
import { ConfirmDeleteModal } from "../ui/ConfirmDeleteModal";

interface HomeDashboardProps {
  characters: CharacterSheet[];
  incomingInvites: SessionInvite[];
  loadingData: boolean;
  onRefresh: () => Promise<void>;
  onSelectCharacter: (sheet: CharacterSheet) => void;
  onCreateNewCharacter: (forInviteId?: string) => void;
  onOpenImportModal: () => void;
  onDeleteCharacter: (sheet: CharacterSheet) => Promise<void>;
  onRespondInvite: (
    inviteId: string,
    status: "accepted" | "declined",
    character?: CharacterSheet,
  ) => Promise<void>;
  onJoinByCode?: (code: string, character: CharacterSheet) => Promise<void>;
}

export function HomeDashboard({
  characters,
  incomingInvites,
  loadingData,
  onRefresh,
  onSelectCharacter,
  onCreateNewCharacter,
  onOpenImportModal,
  onDeleteCharacter,
  onRespondInvite,
  onJoinByCode,
}: HomeDashboardProps) {
  const { user, service } = useAuth();
  const [selectedCharByInvite, setSelectedCharByInvite] = useState<Record<string, string>>({});
  const [busyInviteId, setBusyInviteId] = useState<string | null>(null);
  const [inviteError, setInviteError] = useState("");
  const [joinCodeInput, setJoinCodeInput] = useState("");
  const [joinCharId, setJoinCharId] = useState("");
  const [joiningByCode, setJoiningByCode] = useState(false);
  const [joinCodeFeedback, setJoinCodeFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => Promise<void> | void;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const pendingInvites = incomingInvites.filter(
    (i) => i.status === "pending" && isInviteForUser(i, user),
  );
  const groupedSessions = groupAcceptedInvitesBySession(incomingInvites, user);

  const resolveSelectedChar = (inviteId: string) => {
    const preferred = selectedCharByInvite[inviteId];
    return characters.find((c) => c.id === preferred) ?? characters[0];
  };

  const handleAccept = async (inv: SessionInvite) => {
    setInviteError("");
    const chosenChar = resolveSelectedChar(inv.id);
    if (!chosenChar) {
      setInviteError("Crie ao menos uma ficha antes de aceitar um convite de sessão.");
      return;
    }
    setBusyInviteId(inv.id);
    try {
      await onRespondInvite(inv.id, "accepted", chosenChar);
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : "Erro ao aceitar convite.");
    } finally {
      setBusyInviteId(null);
    }
  };

  const handleDecline = async (inv: SessionInvite) => {
    setInviteError("");
    setBusyInviteId(inv.id);
    try {
      await onRespondInvite(inv.id, "declined");
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : "Erro ao atualizar convite.");
    } finally {
      setBusyInviteId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      {/* Welcome Banner */}
      <section className="rpg-card flex flex-col justify-between gap-4 p-6 md:flex-row md:items-center">
        <div className="flex items-center gap-4">
          <img
            src="./assets/logo-wings.png"
            alt="Asas de Anjo"
            className="h-14 w-14 object-contain"
          />
          <div>
            <p
              className="font-gothic text-xs uppercase tracking-widest"
              style={{ color: "var(--accent)" }}
            >
              Salão da Guilda •{" "}
              {service.mode === "supabase" ? "Mesa Online (Nuvem)" : "Offline (Este PC)"}
            </p>
            <h1 className="font-display text-2xl font-bold">Bem-vindo, {user?.nickname}</h1>
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              Selecione uma de suas fichas abaixo para jogar ou inicie um novo aventureiro.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void onRefresh()}
            disabled={loadingData}
            className="rpg-btn-secondary flex items-center gap-2 text-sm"
          >
            <RefreshCw size={15} className={loadingData ? "animate-spin" : ""} />
            Atualizar
          </button>
          <button
            type="button"
            onClick={onOpenImportModal}
            className="rpg-btn-secondary flex items-center gap-2 text-sm"
          >
            <FileUp size={15} />
            Importar PDF / DOCX
          </button>
          <button
            type="button"
            onClick={() => onCreateNewCharacter()}
            className="rpg-btn-primary flex items-center gap-2 text-sm"
          >
            <Plus size={16} />
            Criar Nova Ficha
          </button>
        </div>
      </section>

      {/* Pending GM Session Invites */}
      {pendingInvites.length > 0 && (
        <section className="rpg-card p-5" style={{ borderColor: "var(--border-strong)" }}>
          <div className="mb-3 flex items-center gap-2">
            <Mail size={18} style={{ color: "var(--accent)" }} />
            <h2 className="font-display text-lg font-bold" style={{ color: "var(--accent)" }}>
              Convites de Sessão Pendentes ({pendingInvites.length})
            </h2>
          </div>

          {inviteError && (
            <div
              className="mb-3 rounded-md border px-3 py-2 text-sm"
              style={{ borderColor: "var(--danger)", color: "var(--danger)" }}
            >
              {inviteError}
            </div>
          )}

          <div className="space-y-3">
            {pendingInvites.map((inv) => {
              const selectedChar = resolveSelectedChar(inv.id);
              return (
                <div
                  key={inv.id}
                  className="rpg-card-elevated flex flex-col justify-between gap-3 p-4 lg:flex-row lg:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Crown size={15} style={{ color: "var(--accent)" }} />
                      <span className="font-display text-base font-bold">{inv.sessionTitle}</span>
                      <span
                        className="rounded px-2 py-0.5 text-xs"
                        style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                      >
                        Mestre: {inv.gmNickname}
                      </span>
                    </div>
                    {inv.sessionDescription && (
                      <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
                        {inv.sessionDescription}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {characters.length > 0 ? (
                      <select
                        value={selectedChar?.id ?? ""}
                        onChange={(e) =>
                          setSelectedCharByInvite((prev) => ({
                            ...prev,
                            [inv.id]: e.target.value,
                          }))
                        }
                        className="rpg-input min-w-[200px] text-sm"
                      >
                        {characters.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} (Nv. {c.level} • {getClassById(c.classId).name})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onCreateNewCharacter(inv.id)}
                        className="rpg-btn-primary text-xs"
                      >
                        Criar ficha e vincular
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busyInviteId === inv.id || characters.length === 0}
                      onClick={() => void handleAccept(inv)}
                      className="rpg-btn-primary flex items-center gap-1.5 text-xs"
                    >
                      <Check size={14} />
                      Vincular Ficha
                    </button>
                    <button
                      type="button"
                      disabled={busyInviteId === inv.id}
                      onClick={() => void handleDecline(inv)}
                      className="rpg-btn-secondary flex items-center gap-1 text-xs"
                    >
                      <X size={14} />
                      Recusar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Join Session by Code */}
      {onJoinByCode && service.joinSessionByCode && (
        <section className="rpg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold">Entrar em Mesa por Código</h2>
              <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                Recebeu um código do Mestre (ex: ANJO-4F9A)? Vincule sua ficha na hora.
              </p>
            </div>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setJoinCodeFeedback(null);
              const chosen = characters.find((c) => c.id === joinCharId) ?? characters[0];
              if (!chosen) {
                setJoinCodeFeedback({
                  type: "err",
                  text: "Crie ao menos uma ficha antes de entrar em uma mesa.",
                });
                return;
              }
              if (!joinCodeInput.trim()) return;
              setJoiningByCode(true);
              try {
                await onJoinByCode(joinCodeInput.trim().toUpperCase(), chosen);
                setJoinCodeInput("");
                setJoinCodeFeedback({
                  type: "ok",
                  text: `Ficha "${chosen.name}" vinculada à mesa com sucesso!`,
                });
              } catch (err) {
                setJoinCodeFeedback({
                  type: "err",
                  text: err instanceof Error ? err.message : "Código de mesa inválido.",
                });
              } finally {
                setJoiningByCode(false);
              }
            }}
            className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center"
          >
            <input
              type="text"
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
              placeholder="ANJO-XXXX"
              className="rpg-input sm:w-44 font-mono text-sm uppercase"
            />
            {characters.length > 0 ? (
              <select
                value={joinCharId || characters[0]?.id || ""}
                onChange={(e) => setJoinCharId(e.target.value)}
                className="rpg-input flex-1 text-sm"
              >
                {characters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (Nv. {c.level} • {getClassById(c.classId).name})
                  </option>
                ))}
              </select>
            ) : (
              <span className="flex-1 text-xs" style={{ color: "var(--text-muted)" }}>
                Crie uma ficha primeiro para poder entrar em uma mesa por código.
              </span>
            )}
            <button
              type="submit"
              disabled={joiningByCode || !joinCodeInput.trim() || characters.length === 0}
              className="rpg-btn-primary text-xs"
            >
              {joiningByCode ? "Entrando..." : "Entrar na Mesa"}
            </button>
          </form>

          {joinCodeFeedback && (
            <p
              className="mt-2 text-xs font-semibold"
              style={{
                color: joinCodeFeedback.type === "ok" ? "var(--success)" : "var(--danger)",
              }}
            >
              {joinCodeFeedback.text}
            </p>
          )}
        </section>
      )}

      {/* Saved Characters Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ScrollText size={18} style={{ color: "var(--accent)" }} />
            <h2 className="font-display text-lg font-bold">Minhas Fichas ({characters.length})</h2>
          </div>
        </div>

        {characters.length === 0 ? (
          <div className="rpg-card flex flex-col items-center justify-center px-6 py-14 text-center">
            <Sparkles size={34} className="mb-3" style={{ color: "var(--accent)" }} />
            <h3 className="font-display text-lg font-bold">Nenhuma ficha criada ainda</h3>
            <p className="mt-1 max-w-md text-sm" style={{ color: "var(--text-secondary)" }}>
              Monte seu primeiro personagem escolhendo Raça, Matriz, Classe, Subclasse e Atributos.
            </p>
            <button
              type="button"
              onClick={() => onCreateNewCharacter()}
              className="rpg-btn-primary mt-5 flex items-center gap-2 text-sm"
            >
              <Plus size={16} />
              Criar Primeira Ficha
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {characters.map((sheet) => {
              const race = getRaceById(sheet.raceId);
              const cls = getClassById(sheet.classId);
              const sub = getSubclassById(sheet.classId, sheet.subclassId);
              const arch = getArchetypeById(sheet.archetypeId);
              const { hpMax, mnMax } = getEffectiveMaxHpMn(sheet);
              const defs = computeDefenses(sheet.attributes, sheet.raceId);

              return (
                <div
                  key={sheet.id}
                  onClick={() => onSelectCharacter(sheet)}
                  className="rpg-card group relative flex cursor-pointer flex-col justify-between p-5 hover:-translate-y-0.5"
                  style={{ borderTop: "2px solid var(--accent)" }}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className="font-gothic rounded px-2 py-0.5 text-[11px] uppercase tracking-wider"
                          style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                        >
                          Nv. {sheet.level} • {arch.name}
                        </span>
                        <h3 className="font-display mt-2 text-xl font-bold group-hover:underline">
                          {sheet.name}
                        </h3>
                        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                          {race.name} • {cls.name} ({sub.name})
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmState({
                            title: "Excluir Ficha",
                            message: `Excluir permanentemente a ficha "${sheet.name}"? Esta ação não pode ser desfeita.`,
                            confirmLabel: "Excluir Ficha",
                            onConfirm: () => onDeleteCharacter(sheet),
                          });
                        }}
                        title="Excluir ficha"
                        className="rounded p-1.5 opacity-60 transition hover:opacity-100"
                        style={{ color: "var(--danger)" }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    {/* HP / MN Bars */}
                    <div className="mt-4 grid grid-cols-2 gap-2.5">
                      <div
                        className="rounded-md px-2.5 py-1.5"
                        style={{ backgroundColor: "var(--hp-soft)" }}
                      >
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span style={{ color: "var(--hp-color)" }}>HP</span>
                          <span>
                            {sheet.hpCurrent} / {hpMax}
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/25">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.min(100, Math.max(0, (sheet.hpCurrent / Math.max(1, hpMax)) * 100))}%`,
                              backgroundColor: "var(--hp-color)",
                            }}
                          />
                        </div>
                      </div>

                      <div
                        className="rounded-md px-2.5 py-1.5"
                        style={{ backgroundColor: "var(--mn-soft)" }}
                      >
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span style={{ color: "var(--mn-color)" }}>MN</span>
                          <span>
                            {sheet.mnCurrent} / {mnMax}
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/25">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.min(100, Math.max(0, (sheet.mnCurrent / Math.max(1, mnMax)) * 100))}%`,
                              backgroundColor: "var(--mn-color)",
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Quick Footer */}
                  <div
                    className="mt-4 flex items-center justify-between border-t pt-3 text-xs"
                    style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
                  >
                    <span className="flex items-center gap-1">
                      <Shield size={13} style={{ color: "var(--accent)" }} />
                      Def {defs.padrao} / Esq {defs.esquiva} / Bloq {defs.bloqueio}
                    </span>
                    <span className="font-display font-semibold" style={{ color: "var(--accent)" }}>
                      Abrir Ficha →
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Active Linked Sessions */}
      {groupedSessions.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Crown size={18} style={{ color: "var(--accent)" }} />
            <h2 className="font-display text-lg font-bold">
              Sessões em que Participo ({groupedSessions.length})
            </h2>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {groupedSessions.map((group) => (
              <div
                key={group.sessionId}
                className="rpg-card flex flex-col justify-between gap-3 p-4"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-bold">{group.sessionTitle}</h3>
                    {group.isGm ? (
                      <span
                        className="rounded px-1.5 py-0.5 text-[10px] font-bold"
                        style={{
                          backgroundColor: "var(--accent-soft)",
                          color: "var(--accent)",
                        }}
                      >
                        Mestre • {group.allCharacterNames.length}{" "}
                        {group.allCharacterNames.length === 1 ? "ficha" : "fichas"}
                      </span>
                    ) : (
                      <span
                        className="rounded px-1.5 py-0.5 text-[10px] font-bold"
                        style={{
                          backgroundColor: "var(--accent-soft)",
                          color: "var(--accent)",
                        }}
                      >
                        {group.myLinks.length}/{MAX_SHEETS_PER_SESSION} fichas
                      </span>
                    )}
                    {group.isGm && group.myLinks.length > 0 && (
                      <span
                        className="rounded px-1.5 py-0.5 text-[10px] font-bold"
                        style={{
                          backgroundColor: "var(--success-soft)",
                          color: "var(--success)",
                        }}
                      >
                        {group.myLinks.length}/{MAX_SHEETS_PER_SESSION} minhas
                      </span>
                    )}
                  </div>

                  <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                    Mestre: <strong>{group.gmNickname}</strong>
                  </p>

                  <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                    Fichas vinculadas:{" "}
                    <strong style={{ color: "var(--accent)" }}>
                      {group.allCharacterNames.length > 0
                        ? group.allCharacterNames.join(", ")
                        : "Nenhuma ficha vinculada"}
                    </strong>
                  </p>
                </div>

                {group.myLinks.length > 0 && (
                  <div
                    className="space-y-1.5 border-t pt-2.5"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    {group.myLinks.map((inv) => {
                      const linked = characters.find((c) => c.id === inv.characterId);
                      const charLabel = linked?.name ?? inv.characterName ?? "Ficha";
                      return (
                        <div
                          key={inv.id}
                          className="flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <span className="font-semibold" style={{ color: "var(--text-primary)" }}>
                            {charLabel}
                          </span>
                          <div className="flex items-center gap-2">
                            {linked && (
                              <button
                                type="button"
                                onClick={() => onSelectCharacter(linked)}
                                className="rpg-btn-secondary !px-2.5 !py-1 text-xs"
                              >
                                Abrir Ficha
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busyInviteId === inv.id}
                              onClick={() => {
                                setConfirmState({
                                  title: "Sair da Sessão",
                                  message: `Desvincular "${charLabel}" da sessão "${group.sessionTitle}"?`,
                                  confirmLabel: "Desvincular",
                                  onConfirm: () => handleDecline(inv),
                                });
                              }}
                              title={`Desvincular ${charLabel}`}
                              className="rpg-btn-secondary flex items-center gap-1 !px-2.5 !py-1 text-xs"
                              style={{ color: "var(--danger)" }}
                            >
                              <LogOut size={13} />
                              Sair
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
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
