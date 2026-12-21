import { motion } from "framer-motion";
import {
  AlertTriangle,
  Cloud,
  Crown,
  Database,
  Dices,
  FileUp,
  Home,
  LogOut,
  Map as MapIcon,
  Moon,
  ScrollText,
  Sun,
  X,
} from "lucide-react";
import type React from "react";
import { createElement, lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import type { SheetSubTab } from "./components/sheet/CharacterSheetView";
import { MOTION_EASE } from "./components/ui/MotionPrimitives";
import {
  DashboardSkeleton,
  GmSessionsSkeleton,
  MapSkeleton,
  SheetSkeleton,
} from "./components/ui/Skeleton";
import { useAuth } from "./context/AuthContext";
import { useTheme } from "./context/ThemeContext";
import { traceAction } from "./observability";
import type { CharacterSheet, SessionInvite } from "./types/rpg";
import { isInviteForUser } from "./utils/calculations";
import type { DiceRollResult } from "./utils/diceRoller";
import {
  type RollRecord,
  registerSanctuaryDice,
  type SanctuaryDiceElement,
} from "./vendor/sanctuary-dice/sanctuary-dice-entry";

// Lazy-loaded tabs & heavy modals for fast startup and minimal RAM footprint
const AuthScreen = lazy(() =>
  import("./components/home/AuthScreen").then((m) => ({ default: m.AuthScreen })),
);
const HomeDashboard = lazy(() =>
  import("./components/home/HomeDashboard").then((m) => ({ default: m.HomeDashboard })),
);
const CharacterWizard = lazy(() =>
  import("./components/sheet/CharacterWizard").then((m) => ({ default: m.CharacterWizard })),
);
const CharacterSheetView = lazy(() =>
  import("./components/sheet/CharacterSheetView").then((m) => ({ default: m.CharacterSheetView })),
);
const GmSessionsTab = lazy(() =>
  import("./components/gm/GmSessionsTab").then((m) => ({ default: m.GmSessionsTab })),
);
const EvermereMapTab = lazy(() =>
  import("./components/map/EvermereMapTab").then((m) => ({ default: m.EvermereMapTab })),
);
const CloudConfigModal = lazy(() =>
  import("./components/layout/CloudConfigModal").then((m) => ({ default: m.CloudConfigModal })),
);
const SheetImportModal = lazy(() =>
  import("./components/sheet/SheetImportModal").then((m) => ({ default: m.SheetImportModal })),
);

type AppTab = "home" | "sheet" | "gm" | "map";

registerSanctuaryDice();

export default function App() {
  const { user, loading, service, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<AppTab>("home");
  const [sheetSubTab, setSheetSubTab] = useState<SheetSubTab>("geral");
  const [cloudModalOpen, setCloudModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);

  const [characters, setCharacters] = useState<CharacterSheet[]>([]);
  const [incomingInvites, setIncomingInvites] = useState<SessionInvite[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [appError, setAppError] = useState("");

  const [activeSheet, setActiveSheet] = useState<CharacterSheet | null>(null);
  const [creatingCharacter, setCreatingCharacter] = useState(false);
  const [pendingLinkInviteId, setPendingLinkInviteId] = useState<string | null>(null);
  const [selectedGmSessionId, setSelectedGmSessionId] = useState<string | null>(null);
  const [savingSheet, setSavingSheet] = useState(false);

  const pendingTimersRef = useRef<Map<string, number>>(new Map());
  const dirtySheetsRef = useRef<Map<string, CharacterSheet>>(new Map());
  const inFlightSavesRef = useRef<Set<string>>(new Set());
  const refreshSeqRef = useRef(0);
  const sanctuaryRef = useRef<SanctuaryDiceElement | null>(null);

  const linkedSessionInvites = incomingInvites.filter(
    (i) =>
      i.status === "accepted" &&
      (activeSheet ? i.characterId === activeSheet.id : isInviteForUser(i, user)),
  );
  const activeSessionId =
    (activeTab === "gm" && selectedGmSessionId ? selectedGmSessionId : null) ??
    linkedSessionInvites[0]?.sessionId ??
    incomingInvites.find((i) => i.status === "accepted" && i.gmId === user?.id)?.sessionId ??
    "local";
  const isUserGmOfActiveSession =
    activeTab === "gm" ||
    incomingInvites.some((i) => i.sessionId === activeSessionId && i.gmId === user?.id);
  const sanctuaryRole = isUserGmOfActiveSession ? "mestre" : "jogador";
  const sanctuaryPlayerName = activeSheet?.name ?? user?.nickname ?? "Aventureiro";

  const persistSheetNow = useCallback(
    async (sheetToSave: CharacterSheet) => {
      const id = sheetToSave.id;
      const existingTimer = pendingTimersRef.current.get(id);
      if (existingTimer) {
        window.clearTimeout(existingTimer);
        pendingTimersRef.current.delete(id);
      }
      dirtySheetsRef.current.delete(id);
      inFlightSavesRef.current.add(id);
      setSavingSheet(true);
      setAppError("");
      try {
        const saved = await traceAction("sheet.save", async () =>
          service.saveCharacter(sheetToSave),
        );
        setCharacters((prev) => prev.map((c) => (c.id === saved.id ? saved : c)));
      } catch (err) {
        setAppError(
          err instanceof Error
            ? `Falha ao salvar ficha "${sheetToSave.name}": ${err.message}`
            : "Erro inesperado ao salvar ficha.",
        );
      } finally {
        inFlightSavesRef.current.delete(id);
        if (inFlightSavesRef.current.size === 0) {
          setSavingSheet(false);
        }
      }
    },
    [service],
  );

  const flushAllPendingSaves = useCallback(async () => {
    const entries = Array.from(dirtySheetsRef.current.values());
    if (entries.length === 0) return;
    await Promise.all(entries.map((sheet) => persistSheetNow(sheet)));
  }, [persistSheetNow]);

  const cancelPendingSave = useCallback((characterId: string) => {
    const t = pendingTimersRef.current.get(characterId);
    if (t) {
      window.clearTimeout(t);
      pendingTimersRef.current.delete(characterId);
    }
    dirtySheetsRef.current.delete(characterId);
  }, []);

  useEffect(() => {
    const onBeforeUnload = () => {
      for (const sheet of dirtySheetsRef.current.values()) {
        void service.saveCharacter(sheet);
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [service]);

  const refreshUserData = useCallback(async () => {
    const seq = ++refreshSeqRef.current;
    if (!user) {
      setCharacters([]);
      setIncomingInvites([]);
      setActiveSheet(null);
      return;
    }
    setLoadingData(true);
    try {
      const [chars, invs] = await Promise.all([
        service.listMyCharacters(user.id),
        service.listIncomingInvites(user),
      ]);
      if (seq !== refreshSeqRef.current) return;

      const mergedChars = chars.map((c) => dirtySheetsRef.current.get(c.id) ?? c);
      setCharacters(mergedChars);
      setIncomingInvites(invs);

      setActiveSheet((prev) => {
        if (!prev) return mergedChars[0] ?? null;
        if (dirtySheetsRef.current.has(prev.id) || inFlightSavesRef.current.has(prev.id)) {
          return prev;
        }
        return mergedChars.find((c) => c.id === prev.id) ?? mergedChars[0] ?? null;
      });
    } catch (err) {
      if (seq !== refreshSeqRef.current) return;
      setAppError(err instanceof Error ? err.message : "Erro ao atualizar dados.");
    } finally {
      if (seq === refreshSeqRef.current) setLoadingData(false);
    }
  }, [service, user]);

  useEffect(() => {
    void refreshUserData();
  }, [refreshUserData]);

  useEffect(() => {
    if (activeTab === "home" && user) {
      void refreshUserData();
    }
  }, [activeTab, user, refreshUserData]);

  useEffect(() => {
    if (!user || !service.subscribeRealtime) return;
    return service.subscribeRealtime(() => {
      void refreshUserData();
      if (service.listSessionRolls && activeSessionId !== "local") {
        void service.listSessionRolls(activeSessionId).then((records) => {
          sanctuaryRef.current?.setHistory(records);
        });
      }
    });
  }, [service, user, refreshUserData, activeSessionId]);

  // Sync Sanctuary Dice history and status with active session
  useEffect(() => {
    const el = sanctuaryRef.current;
    if (!el || !user) return;
    el.setSyncStatus(service.mode === "supabase" ? "conectado" : "offline");
    if (!service.listSessionRolls || activeSessionId === "local") {
      el.setHistory([]);
      return;
    }
    let cancelled = false;
    el.setSyncStatus("sincronizando");
    void service
      .listSessionRolls(activeSessionId)
      .then((records) => {
        if (!cancelled && sanctuaryRef.current) {
          sanctuaryRef.current.setHistory(records);
          sanctuaryRef.current.setSyncStatus(service.mode === "supabase" ? "conectado" : "offline");
        }
      })
      .catch(() => {
        if (!cancelled && sanctuaryRef.current) {
          sanctuaryRef.current.setSyncStatus("offline");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeSessionId, service, user]);

  // Persist rolls dispatched by <sanctuary-dice>
  useEffect(() => {
    const el = sanctuaryRef.current;
    if (!user || !el || !service.saveSessionRoll) return;
    const onRoll = (evt: Event) => {
      const customEvt = evt as CustomEvent<RollRecord>;
      if (!customEvt.detail?.sessionId || customEvt.detail.sessionId === "local") {
        return;
      }
      void service.saveSessionRoll?.(customEvt.detail).then(() => {
        window.dispatchEvent(new CustomEvent("sanctuary:session-roll-saved"));
      });
    };
    el.addEventListener("sanctuary:roll", onRoll);
    return () => {
      el.removeEventListener("sanctuary:roll", onRoll);
    };
  }, [service, user]);

  const handleSheetRollRecorded = useCallback(
    (res: DiceRollResult) => {
      if (!user) return;
      const targetSessionIds = Array.from(
        new Set(
          incomingInvites
            .filter(
              (i) => i.status === "accepted" && activeSheet && i.characterId === activeSheet.id,
            )
            .map((i) => i.sessionId),
        ),
      );
      if (targetSessionIds.length === 0 && activeSessionId !== "local") {
        targetSessionIds.push(activeSessionId);
      }

      for (const sid of targetSessionIds) {
        const record: RollRecord = {
          id: res.id,
          sessionId: sid,
          actor: activeSheet?.name ?? user.nickname,
          playerId: user.id,
          visibility: "publico",
          label: res.label,
          diceResults: res.terms.map((t) => ({
            sides: t.sides,
            rolls: t.rolls,
            sign: t.sign,
          })),
          modifier: res.flatModifier,
          mode: res.isCrit ? "critico" : "normal",
          total: res.total,
          timestamp: res.timestamp,
        };
        if (sid === activeSessionId) {
          sanctuaryRef.current?.receiveRemoteRoll(record);
        }
        void service.saveSessionRoll?.(record);
      }
    },
    [activeSessionId, activeSheet, incomingInvites, service, user],
  );

  const handleSelectCharacter = async (sheet: CharacterSheet) => {
    await flushAllPendingSaves();
    setActiveSheet(sheet);
    setCreatingCharacter(false);
    setPendingLinkInviteId(null);
    setActiveTab("sheet");
  };

  const handleCreateNewCharacter = (forInviteId?: string) => {
    void flushAllPendingSaves();
    setPendingLinkInviteId(forInviteId ?? null);
    setCreatingCharacter(true);
    setActiveTab("sheet");
  };

  const handleWizardOrImportComplete = async (newSheet: CharacterSheet) => {
    setAppError("");
    const saved = await service.saveCharacter(newSheet);
    setCharacters((prev) => [saved, ...prev.filter((c) => c.id !== saved.id)]);
    setActiveSheet(saved);
    setCreatingCharacter(false);
    setSheetSubTab("geral");

    if (pendingLinkInviteId && user) {
      try {
        await service.respondToInvite(pendingLinkInviteId, user, "accepted", saved);
        await refreshUserData();
      } catch (linkErr) {
        setAppError(
          linkErr instanceof Error
            ? `Ficha criada, mas erro ao vincular ao convite: ${linkErr.message}`
            : "Ficha criada, mas não foi possível vincular automaticamente.",
        );
      } finally {
        setPendingLinkInviteId(null);
      }
    }
    setActiveTab("sheet");
  };

  const handleSheetChange = (updated: CharacterSheet) => {
    setActiveSheet(updated);
    setCharacters((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));

    dirtySheetsRef.current.set(updated.id, updated);
    const existing = pendingTimersRef.current.get(updated.id);
    if (existing) window.clearTimeout(existing);

    const timer = window.setTimeout(() => {
      const latest = dirtySheetsRef.current.get(updated.id);
      if (latest) {
        void persistSheetNow(latest);
      }
    }, 650);
    pendingTimersRef.current.set(updated.id, timer);
  };

  const handleDeleteCharacter = async (sheet: CharacterSheet) => {
    if (!user) return;
    cancelPendingSave(sheet.id);
    setAppError("");
    try {
      await service.deleteCharacter(sheet.id, user.id);
      if (activeSheet?.id === sheet.id) {
        setActiveSheet(null);
      }
      await refreshUserData();
    } catch (err) {
      setAppError(err instanceof Error ? err.message : "Erro ao excluir ficha.");
    }
  };

  const handleRespondInvite = async (
    inviteId: string,
    status: "accepted" | "declined",
    character?: CharacterSheet,
  ) => {
    if (!user) return;
    setAppError("");
    try {
      await service.respondToInvite(inviteId, user, status, character);
      await refreshUserData();
    } catch (err) {
      setAppError(err instanceof Error ? err.message : "Erro ao responder convite.");
      throw err;
    }
  };

  const handleJoinByCode = async (code: string, character: CharacterSheet) => {
    if (!user || !service.joinSessionByCode) return;
    setAppError("");
    try {
      await service.joinSessionByCode(code, user, character);
      await refreshUserData();
    } catch (err) {
      setAppError(err instanceof Error ? err.message : "Erro ao entrar na mesa pelo código.");
      throw err;
    }
  };

  const handleSignOut = async () => {
    await flushAllPendingSaves();
    for (const timer of pendingTimersRef.current.values()) {
      window.clearTimeout(timer);
    }
    pendingTimersRef.current.clear();
    dirtySheetsRef.current.clear();
    await signOut();
    setActiveTab("home");
  };

  const pendingCount = incomingInvites.filter(
    (i) => i.status === "pending" && isInviteForUser(i, user),
  ).length;

  const navItems: {
    id: AppTab;
    label: string;
    mobileLabel: string;
    icon: React.ElementType;
    badge?: number;
  }[] = [
    {
      id: "home",
      label: "Página Inicial",
      mobileLabel: "Início",
      icon: Home,
      badge: pendingCount > 0 ? pendingCount : undefined,
    },
    { id: "sheet", label: "Fichas", mobileLabel: "Fichas", icon: ScrollText },
    { id: "gm", label: "Mestre da Sessão", mobileLabel: "Mestre", icon: Crown },
    { id: "map", label: "Mapa de Evermere", mobileLabel: "Mapa", icon: MapIcon },
  ];

  const fallbackForTab =
    activeTab === "home" ? (
      <DashboardSkeleton />
    ) : activeTab === "sheet" ? (
      <SheetSkeleton />
    ) : activeTab === "gm" ? (
      <GmSessionsSkeleton />
    ) : (
      <MapSkeleton />
    );

  return (
    <div className="flex min-h-screen flex-col">
      {/* Top Navigation Bar */}
      <header
        className="no-print sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: theme === "dark" ? "rgba(10, 9, 13, 0.92)" : "rgba(234, 215, 178, 0.92)",
          borderColor: "var(--border-subtle)",
          paddingTop: "env(safe-area-inset-top)",
        }}
      >
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-3 py-2 sm:px-4">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setActiveTab("home")}
            className="flex min-w-0 shrink items-center gap-2 text-left"
          >
            <img
              src="./assets/logo-wings.png"
              alt="Fichas Asas de Anjo"
              className="h-7 w-7 shrink-0 object-contain sm:h-8 sm:w-8"
            />
            <div className="min-w-0">
              <div
                className="font-display truncate text-xs font-bold leading-none sm:text-base"
                style={{ color: "var(--accent)" }}
              >
                FICHAS ASAS DE ANJO
              </div>
              <div
                className="font-gothic text-[9px] uppercase tracking-widest sm:text-[10px]"
                style={{ color: "var(--text-muted)" }}
              >
                Evermere
              </div>
            </div>
          </button>

          {/* 4 Main Tabs (Desktop) with layoutId Motion Indicator */}
          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (activeTab === "sheet" && item.id !== "sheet") {
                      void flushAllPendingSaves();
                    }
                    setActiveTab(item.id);
                  }}
                  className="font-display relative flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors"
                  style={{
                    color: active ? "var(--accent)" : "var(--text-secondary)",
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="active-nav-pill"
                      transition={{ duration: 0.2, ease: MOTION_EASE }}
                      className="absolute inset-0 rounded-lg"
                      style={{
                        backgroundColor: "var(--accent-soft)",
                        border: "1px solid var(--border-strong)",
                      }}
                    />
                  )}
                  <Icon size={14} className="relative z-10" />
                  <span className="relative z-10">{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className="relative z-10 ml-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold"
                      style={{ backgroundColor: "var(--danger)", color: "#fff" }}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Sanctuary Dice, Import PDF/DOCX, Online/Offline, Theme, Sign Out */}
          <div className="flex shrink-0 items-center gap-1.5">
            {user && (
              <button
                type="button"
                id="sanctuary-dice-trigger"
                onClick={() => sanctuaryRef.current?.toggle()}
                className="rpg-btn-secondary flex items-center gap-1.5 !px-2.5 !py-1.5 text-xs"
                title="Abrir Sanctuary Dice (dados sincronizados com a mesa)"
              >
                <Dices size={14} />
                <span className="hidden sm:inline">Dados</span>
              </button>
            )}
            {user && (
              <button
                type="button"
                onClick={() => setImportModalOpen(true)}
                className="rpg-btn-secondary flex items-center gap-1.5 !px-2.5 !py-1.5 text-xs"
                title="Importar ficha pronta (.pdf ou .docx)"
              >
                <FileUp size={14} style={{ color: "var(--accent)" }} />
                <span className="hidden xl:inline">Importar</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setCloudModalOpen(true)}
              className="rpg-btn-secondary flex items-center gap-1.5 !px-2.5 !py-1.5 text-xs"
              title="Status do servidor online (Supabase) ou modo offline"
            >
              {service.mode === "supabase" ? (
                <>
                  <Cloud size={14} style={{ color: "var(--success)" }} />
                  <span className="hidden sm:inline">Online</span>
                </>
              ) : (
                <>
                  <Database size={14} style={{ color: "var(--accent)" }} />
                  <span className="hidden sm:inline">Offline</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="rpg-btn-secondary flex items-center gap-1.5 !px-2.5 !py-1.5 text-xs"
              title={
                theme === "dark"
                  ? "Mudar para Modo Claro (Pergaminho Desgastado)"
                  : "Mudar para Modo Escuro (Dark Fantasy)"
              }
            >
              {theme === "dark" ? (
                <>
                  <Sun size={14} style={{ color: "var(--accent)" }} />
                  <span className="hidden md:inline">Pergaminho</span>
                </>
              ) : (
                <>
                  <Moon size={14} style={{ color: "var(--accent)" }} />
                  <span className="hidden md:inline">Dark Fantasy</span>
                </>
              )}
            </button>

            {user && (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="rpg-btn-secondary flex items-center gap-1.5 !px-2.5 !py-1.5 text-xs"
                title={`Sair da conta ${user.nickname}`}
              >
                <LogOut size={14} />
                <span className="hidden lg:inline">{user.nickname}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Global Error Banner */}
      {appError && (
        <div className="mx-auto mt-3 w-full max-w-6xl px-4">
          <div
            className="flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-xs font-semibold"
            style={{
              borderColor: "var(--danger)",
              backgroundColor: "var(--hp-soft)",
              color: "var(--danger)",
            }}
          >
            <span className="flex items-center gap-2">
              <AlertTriangle size={15} /> {appError}
            </span>
            <button
              type="button"
              onClick={() => setAppError("")}
              aria-label="Fechar aviso"
              className="rounded p-0.5 hover:opacity-75"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Main Content with Lazy Loading + Skeletons + Smooth Non-Blocking Transition */}
      <main className="flex-1 px-3 py-4 pb-24 sm:px-4 md:py-6 md:pb-6">
        {loading ? (
          <DashboardSkeleton />
        ) : (
          <Suspense fallback={fallbackForTab}>
            <motion.div
              key={
                activeTab === "sheet"
                  ? `sheet-${creatingCharacter ? "wiz" : (activeSheet?.id ?? "none")}`
                  : activeTab
              }
              initial={{ opacity: 0.92, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: MOTION_EASE }}
            >
              {activeTab === "home" &&
                (!user ? (
                  <AuthScreen onOpenCloudConfig={() => setCloudModalOpen(true)} />
                ) : (
                  <HomeDashboard
                    characters={characters}
                    incomingInvites={incomingInvites}
                    loadingData={loadingData}
                    onRefresh={refreshUserData}
                    onSelectCharacter={(s) => void handleSelectCharacter(s)}
                    onCreateNewCharacter={handleCreateNewCharacter}
                    onOpenImportModal={() => setImportModalOpen(true)}
                    onDeleteCharacter={handleDeleteCharacter}
                    onRespondInvite={handleRespondInvite}
                    onJoinByCode={handleJoinByCode}
                  />
                ))}

              {activeTab === "sheet" &&
                (!user ? (
                  <AuthScreen onOpenCloudConfig={() => setCloudModalOpen(true)} />
                ) : creatingCharacter || !activeSheet ? (
                  <CharacterWizard
                    ownerId={user.id}
                    ownerNickname={user.nickname}
                    onCancel={
                      activeSheet
                        ? () => {
                            setCreatingCharacter(false);
                            setPendingLinkInviteId(null);
                          }
                        : () => {
                            setPendingLinkInviteId(null);
                            setActiveTab("home");
                          }
                    }
                    onComplete={handleWizardOrImportComplete}
                  />
                ) : (
                  <CharacterSheetView
                    sheet={activeSheet}
                    allCharacters={characters}
                    subTab={sheetSubTab}
                    onSubTabChange={setSheetSubTab}
                    saving={savingSheet}
                    saveMode={service.mode}
                    onSwitchCharacter={(s) => void handleSelectCharacter(s)}
                    onChange={handleSheetChange}
                    onSaveNow={persistSheetNow}
                    onCreateNew={() => handleCreateNewCharacter()}
                    onRollRecorded={handleSheetRollRecorded}
                  />
                ))}

              {activeTab === "gm" && (
                <GmSessionsTab
                  onOpenCloudConfig={() => setCloudModalOpen(true)}
                  myCharacters={characters}
                  onActiveSessionChange={setSelectedGmSessionId}
                  onSessionLinksChanged={() => void refreshUserData()}
                />
              )}

              {activeTab === "map" && <EvermereMapTab />}
            </motion.div>
          </Suspense>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navegação principal"
        className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t backdrop-blur-md md:hidden"
        style={{
          backgroundColor: theme === "dark" ? "rgba(10, 9, 13, 0.96)" : "rgba(234, 215, 178, 0.96)",
          borderColor: "var(--border-subtle)",
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-label={item.label}
              onClick={() => {
                if (activeTab === "sheet" && item.id !== "sheet") {
                  void flushAllPendingSaves();
                }
                setActiveTab(item.id);
              }}
              className="relative flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-bold transition-colors"
              style={{
                color: active ? "var(--accent)" : "var(--text-secondary)",
                backgroundColor: active ? "var(--accent-soft)" : "transparent",
              }}
            >
              <Icon size={16} />
              <span className="font-display truncate">{item.mobileLabel}</span>
              {item.badge !== undefined && (
                <span
                  className="absolute right-3 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-bold"
                  style={{ backgroundColor: "var(--danger)", color: "#fff" }}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <Suspense fallback={null}>
        <CloudConfigModal
          open={cloudModalOpen}
          onClose={() => setCloudModalOpen(false)}
          onBeforeSwitch={flushAllPendingSaves}
        />
        {user && (
          <SheetImportModal
            open={importModalOpen}
            ownerId={user.id}
            ownerNickname={user.nickname}
            onClose={() => setImportModalOpen(false)}
            onImported={handleWizardOrImportComplete}
          />
        )}
      </Suspense>

      {user &&
        createElement("sanctuary-dice", {
          ref: sanctuaryRef,
          "session-id": activeSessionId,
          "player-id": user.id,
          "player-name": sanctuaryPlayerName,
          role: sanctuaryRole,
          theme: "asas-de-anjo",
        })}
    </div>
  );
}
