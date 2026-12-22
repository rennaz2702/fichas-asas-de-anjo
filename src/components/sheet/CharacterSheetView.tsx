import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  ArrowUpCircle,
  ArrowUpRight,
  Backpack,
  BookOpen,
  Check,
  Coins,
  Dices,
  Download,
  Edit3,
  Flame,
  Ghost,
  Heart,
  Minus,
  Music,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  User,
} from "lucide-react";
import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import {
  ADVENTURER_RANKS,
  ATTRIBUTE_LIST,
  CLASSES,
  CONDITIONS,
  DICE_MERGE_REFERENCE,
  DRAGORIANO_WING_COLORS,
  ELEMENT_INFO,
  EVERMERE_MONTHS,
  GUILDS,
  MATRICES,
  NOBLE_HOUSES,
  RACES,
} from "../../data/rules";
import { serializeSheetToJson } from "../../services/sheetParser";
import type {
  AbilityEntry,
  AttributeKey,
  CharacterSheet,
  ElementId,
  InventoryItem,
  SkillId,
  WeaponEntry,
} from "../../types/rpg";
import {
  ATTRIBUTE_ABSOLUTE_MAX,
  applyEcoInerteMana,
  buildCoreAbilities,
  canAddWeaponCategory,
  computeAutoMaxHpMn,
  computeDefenses,
  computeInventoryStats,
  computeLevelVitalsDelta,
  computeSkills,
  getArchetypeById,
  getAttributeBonusDie,
  getClassById,
  getDefaultCritThreshold,
  getEffectiveMaxHpMn,
  getInnateRacialElement,
  getMatrixById,
  getRaceById,
  getSubclassById,
  resolveEffectiveMovement,
  resolveSheetElementDisplay,
  sanitizeSpellDisplayText,
  syncComputedVitals,
} from "../../utils/calculations";
import {
  type DiceRollResult,
  extractSpellDiceAction,
  isSpellCatalystWeapon,
  parseCritMultiplier,
  rollAttributeTest,
  rollCatalystSpellEffect,
  rollSkillTest,
  rollSpellEffect,
  rollWeaponAttack,
  rollWeaponDamage,
  type SpellDiceAction,
} from "../../utils/diceRoller";
import { ConfirmDeleteModal } from "../ui/ConfirmDeleteModal";
import { MOTION_EASE } from "../ui/MotionPrimitives";
import { BardTechniqueModal } from "./BardTechniqueModal";
import { CatalogPickerModal, type PickerKind } from "./CatalogPickerModal";
import { DiceRollModal } from "./DiceRollModal";
import { FeiticeiroClassPanel, NecromancerSoulsPanel } from "./FeiticeiroClassPanel";
import { ItemIcon } from "./ItemIcon";

export type SheetSubTab = "geral" | "combate" | "inventario" | "historia" | "almas";

interface NumericInputProps {
  value: number;
  min?: number;
  max?: number;
  onCommit: (val: number) => void;
  className?: string;
  title?: string;
  ariaLabel?: string;
  commitOnChange?: boolean;
}

/**
 * Unblocked numeric input: allows clearing/typing multi-digit numbers freely
 * without snapping back to `min` mid-keystroke; clamps cleanly on blur/Enter.
 */
function NumericInput({
  value,
  min = 0,
  max,
  onCommit,
  className,
  title,
  ariaLabel,
  commitOnChange = true,
}: NumericInputProps) {
  const [draft, setDraft] = useState(String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setDraft(String(value));
  }, [value, focused]);

  const commit = (raw: string) => {
    const parsed = Number(raw);
    if (raw.trim() === "" || Number.isNaN(parsed)) {
      setDraft(String(value));
      return;
    }
    let clamped = Math.floor(parsed);
    if (clamped < min) clamped = min;
    if (max !== undefined && clamped > max) clamped = max;
    setDraft(String(clamped));
    if (clamped !== value) onCommit(clamped);
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      value={draft}
      title={title}
      aria-label={ariaLabel}
      onFocus={(e) => {
        setFocused(true);
        e.target.select();
      }}
      onChange={(e) => {
        const cleaned = e.target.value.replace(/[^0-9]/g, "");
        setDraft(cleaned);
        if (commitOnChange && cleaned !== "") {
          const num = Number(cleaned);
          if (!Number.isNaN(num) && num >= min && (max === undefined || num <= max)) {
            onCommit(num);
          }
        }
      }}
      onBlur={() => {
        setFocused(false);
        commit(draft);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          (e.target as HTMLInputElement).blur();
        }
      }}
      className={className}
    />
  );
}

interface CharacterSheetViewProps {
  sheet: CharacterSheet;
  allCharacters: CharacterSheet[];
  subTab: SheetSubTab;
  onSubTabChange: (tab: SheetSubTab) => void;
  saving: boolean;
  saveMode?: "supabase" | "local";
  onSwitchCharacter: (sheet: CharacterSheet) => void;
  onChange: (updated: CharacterSheet) => void;
  onSaveNow: (updated: CharacterSheet) => Promise<void>;
  onCreateNew: () => void;
  onRollRecorded?: (res: DiceRollResult) => void;
}

export function CharacterSheetView({
  sheet,
  allCharacters,
  subTab,
  onSubTabChange,
  saving,
  saveMode = "local",
  onSwitchCharacter,
  onChange,
  onSaveNow,
  onCreateNew,
  onRollRecorded,
}: CharacterSheetViewProps) {
  const [editMode, setEditMode] = useState(false);
  const [pickerKind, setPickerKind] = useState<PickerKind | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);
  const [editingWeaponId, setEditingWeaponId] = useState<string | null>(null);
  const [weaponDraft, setWeaponDraft] = useState<WeaponEntry | null>(null);
  const [editingAbilityId, setEditingAbilityId] = useState<string | null>(null);
  const [abilityDraft, setAbilityDraft] = useState<AbilityEntry | null>(null);
  const [rollHistory, setRollHistory] = useState<DiceRollResult[]>([]);
  const [rollModalOpen, setRollModalOpen] = useState(false);
  const [bardModalOpen, setBardModalOpen] = useState(false);
  const [insufficientManaAlert, setInsufficientManaAlert] = useState<{
    spellName: string;
    required: number;
    current: number;
  } | null>(null);
  const insufficientManaBtnRef = useRef<HTMLButtonElement | null>(null);
  const insufficientManaReturnFocusRef = useRef<HTMLElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!insufficientManaAlert) {
      if (insufficientManaReturnFocusRef.current) {
        insufficientManaReturnFocusRef.current.focus();
        insufficientManaReturnFocusRef.current = null;
      }
      return;
    }
    insufficientManaReturnFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const frame = requestAnimationFrame(() => {
      insufficientManaBtnRef.current?.focus();
    });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setInsufficientManaAlert(null);
      } else if (e.key === "Tab") {
        e.preventDefault();
        insufficientManaBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [insufficientManaAlert]);
  const defaultCritThreshold = getDefaultCritThreshold(sheet.level);

  const pushRoll = (res: DiceRollResult) => {
    setRollHistory((prev) => [res, ...prev].slice(0, 10));
    setRollModalOpen(true);
    onRollRecorded?.(res);
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: reset inline editors whenever switching character sheets
  useEffect(() => {
    setEditingWeaponId(null);
    setWeaponDraft(null);
    setEditingAbilityId(null);
    setAbilityDraft(null);
    setRollHistory([]);
    setRollModalOpen(false);
    if (subTab === "almas" && sheet.classId !== "necromante") {
      onSubTabChange("geral");
    }
  }, [sheet.id, sheet.classId]);
  const [skillFilter, setSkillFilter] = useState<AttributeKey | "ALL">("ALL");
  const [savedToast, setSavedToast] = useState(false);

  const race = getRaceById(sheet.raceId);
  const matrix = getMatrixById(sheet.matrixId);
  const cls = getClassById(sheet.classId);
  const sub = getSubclassById(sheet.classId, sheet.subclassId);
  const arch = getArchetypeById(sheet.archetypeId);
  const innateElement = getInnateRacialElement(sheet.raceId, sheet.bio.wingColor);
  const elementDisplay = resolveSheetElementDisplay(sheet);

  const autoMax = useMemo(
    () => computeAutoMaxHpMn(sheet.archetypeId, sheet.level, sheet.attributes),
    [sheet.archetypeId, sheet.level, sheet.attributes],
  );
  const { hpMax, mnMax } = getEffectiveMaxHpMn(sheet);
  const defenses = useMemo(
    () => computeDefenses(sheet.attributes, sheet.raceId),
    [sheet.attributes, sheet.raceId],
  );
  const invStats = useMemo(() => computeInventoryStats(sheet), [sheet]);
  const movement = useMemo(
    () => resolveEffectiveMovement(sheet, invStats.isOverloaded),
    [sheet, invStats.isOverloaded],
  );
  const skillRows = useMemo(
    () => computeSkills(sheet, invStats.isOverloaded),
    [sheet, invStats.isOverloaded],
  );

  const updateSheet = (patch: Partial<CharacterSheet>) => {
    const merged: CharacterSheet = syncComputedVitals({
      ...sheet,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
    onChange(merged);
  };

  const handleManualSave = async () => {
    await onSaveNow(syncComputedVitals(sheet));
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const handleExportJson = () => {
    const json = serializeSheetToJson(syncComputedVitals(sheet));
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = sheet.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    a.href = url;
    a.download = `${slug || "ficha-asas-de-anjo"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const adjustHp = (delta: number) => {
    const next = Math.max(0, Math.min(hpMax + 50, sheet.hpCurrent + delta));
    updateSheet({ hpCurrent: next });
  };

  const adjustMn = (delta: number) => {
    const next = Math.max(0, Math.min(mnMax + 50, sheet.mnCurrent + delta));
    updateSheet({ mnCurrent: next });
  };

  const handleChangeLevel = (nextLevel: number) => {
    const clamped = Math.max(1, Math.min(100, nextLevel));
    const { hpDelta, mnDelta } = computeLevelVitalsDelta(
      sheet.archetypeId,
      sheet.level,
      clamped,
      sheet.attributes,
    );
    const nextHpMax =
      sheet.hpMaxOverride === null ? Math.max(1, sheet.hpMax + hpDelta) : sheet.hpMax;
    const droppingBelowEco =
      clamped < 50 && sheet.element === "ruptura" && sheet.mnMaxOverride === 1;
    const restoredMnMax = droppingBelowEco
      ? computeAutoMaxHpMn(sheet.archetypeId, clamped, sheet.attributes).mnMax
      : sheet.mnMax;
    const nextMnMax = droppingBelowEco
      ? restoredMnMax
      : sheet.mnMaxOverride === null
        ? Math.max(0, sheet.mnMax + mnDelta)
        : sheet.mnMax;
    const appliedHpDelta = sheet.hpMaxOverride === null ? nextHpMax - sheet.hpMax : 0;
    const appliedMnDelta = droppingBelowEco
      ? 0
      : sheet.mnMaxOverride === null
        ? nextMnMax - sheet.mnMax
        : 0;

    updateSheet({
      level: clamped,
      hpMax: nextHpMax,
      mnMax: nextMnMax,
      mnMaxOverride: droppingBelowEco ? null : sheet.mnMaxOverride,
      hpCurrent: Math.max(0, sheet.hpCurrent + appliedHpDelta),
      mnCurrent: droppingBelowEco ? restoredMnMax : Math.max(0, sheet.mnCurrent + appliedMnDelta),
    });
  };

  const syncAbilitiesOnIdentityChange = (
    nextRaceId: string,
    nextClassId: string,
    nextSubclassId: string,
  ) => {
    setEditingAbilityId(null);
    setAbilityDraft(null);
    const customAndArch = sheet.abilities.filter(
      (a) => a.source !== "Raça" && a.source !== "Classe" && a.source !== "Subclasse",
    );
    return [...buildCoreAbilities(nextRaceId, nextClassId, nextSubclassId), ...customAndArch];
  };

  const handleChangeRace = (newRaceId: string) => {
    const nextRace = getRaceById(newRaceId);
    const nextWingColor = nextRace.hasWingColor
      ? sheet.bio.wingColor || DRAGORIANO_WING_COLORS[0]
      : "";
    const nextInnate = getInnateRacialElement(nextRace.id, nextWingColor);
    updateSheet({
      raceId: nextRace.id,
      element: nextInnate
        ? nextInnate.elementId
        : sheet.level >= 50
          ? (sheet.element ?? null)
          : null,
      abilities: syncAbilitiesOnIdentityChange(nextRace.id, sheet.classId, sheet.subclassId),
      bio: {
        ...sheet.bio,
        wingColor: nextWingColor,
      },
    });
  };

  const handleChangeClass = (newClassId: string) => {
    const nextCls = getClassById(newClassId);
    const nextSubId = nextCls.subclasses[0].id;
    updateSheet({
      classId: nextCls.id,
      archetypeId: nextCls.archetype,
      subclassId: nextSubId,
      abilities: syncAbilitiesOnIdentityChange(sheet.raceId, nextCls.id, nextSubId),
    });
  };

  const handleChangeSubclass = (newSubclassId: string) => {
    updateSheet({
      subclassId: newSubclassId,
      abilities: syncAbilitiesOnIdentityChange(sheet.raceId, sheet.classId, newSubclassId),
    });
  };

  const updateAttribute = (key: AttributeKey, val: number) => {
    const clamped = Math.max(0, Math.min(ATTRIBUTE_ABSOLUTE_MAX, val));
    updateSheet({
      attributes: { ...sheet.attributes, [key]: clamped },
    });
  };

  const toggleCondition = (condId: string) => {
    const exists = sheet.activeConditions.includes(condId);
    const next = exists
      ? sheet.activeConditions.filter((c) => c !== condId)
      : [...sheet.activeConditions, condId];
    updateSheet({ activeConditions: next });
  };

  const updateSkillOverride = (skillId: SkillId, value: string) => {
    const nextOverrides = { ...sheet.skillOverrides };
    if (!value.trim()) {
      delete nextOverrides[skillId];
    } else {
      nextOverrides[skillId] = value;
    }
    updateSheet({ skillOverrides: nextOverrides });
  };

  const handleAddItem = (item: InventoryItem) => {
    const shouldExpand =
      !sheet.inventoryExpanded && item.name.toLowerCase().includes("mochila de aventureiro");
    updateSheet({
      inventory: [...sheet.inventory, item],
      ...(shouldExpand ? { inventoryExpanded: true } : {}),
    });
  };

  const filteredSkills =
    skillFilter === "ALL" ? skillRows : skillRows.filter((r) => r.attribute === skillFilter);

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-12">
      {/* Top Character Identity Banner */}
      <section
        className="rpg-card relative overflow-hidden p-5"
        data-testid="sheet-identity-banner"
        data-element={elementDisplay?.elementId ?? undefined}
        style={{
          borderTop: `3px solid ${elementDisplay ? elementDisplay.color : "var(--accent)"}`,
        }}
      >
        {elementDisplay && (
          <div
            className="element-banner-layer no-print"
            aria-hidden="true"
            style={
              elementDisplay.elementId === null && /^#[0-9a-fA-F]{6}$/.test(elementDisplay.color)
                ? ({
                    "--elem-rgb": `${Number.parseInt(elementDisplay.color.slice(1, 3), 16)}, ${Number.parseInt(elementDisplay.color.slice(3, 5), 16)}, ${Number.parseInt(elementDisplay.color.slice(5, 7), 16)}`,
                    "--elem-rgb-2": `${Number.parseInt(elementDisplay.color.slice(1, 3), 16)}, ${Number.parseInt(elementDisplay.color.slice(3, 5), 16)}, ${Number.parseInt(elementDisplay.color.slice(5, 7), 16)}`,
                  } as CSSProperties)
                : undefined
            }
          >
            <div className="element-banner-sheen" />
          </div>
        )}
        <div className="relative z-10">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                {editMode ? (
                  <input
                    value={sheet.name}
                    onChange={(e) => updateSheet({ name: e.target.value })}
                    className="rpg-input font-display text-xl font-bold"
                  />
                ) : (
                  <h1 className="font-display text-2xl font-bold">{sheet.name}</h1>
                )}
                <span
                  className="font-gothic rounded px-2.5 py-0.5 text-xs font-bold"
                  style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                >
                  Nível {sheet.level} • {arch.name}
                </span>
                {elementDisplay && (
                  <span
                    title={elementDisplay.tooltip}
                    className="font-gothic inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 text-xs font-bold"
                    style={{
                      borderColor: elementDisplay.color,
                      color: "var(--text-primary)",
                      backgroundColor: "var(--bg-surface)",
                    }}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: elementDisplay.color }}
                      aria-hidden="true"
                    />
                    {elementDisplay.label === "Eco Inerte (Ruptura Absoluta)"
                      ? elementDisplay.label
                      : `Elemento: ${elementDisplay.label}`}
                  </span>
                )}
                {allCharacters.length > 1 && (
                  <select
                    value={sheet.id}
                    onChange={(e) => {
                      const target = allCharacters.find((c) => c.id === e.target.value);
                      if (target) onSwitchCharacter(target);
                    }}
                    aria-label="Trocar de ficha"
                    className="no-print rpg-input !py-0.5 text-xs"
                  >
                    {allCharacters.map((c) => (
                      <option key={c.id} value={c.id}>
                        Trocar: {c.name} (Nv. {c.level})
                      </option>
                    ))}
                  </select>
                )}
                <span
                  className="no-print inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                  style={{
                    backgroundColor: saving ? "var(--accent-soft)" : "var(--success-soft)",
                    color: saving ? "var(--accent)" : "var(--success)",
                  }}
                >
                  {saving
                    ? "Salvando..."
                    : saveMode === "supabase"
                      ? "Salvo na nuvem"
                      : "Salvo localmente"}
                </span>
                {invStats.isOverloaded && (
                  <span
                    className="flex items-center gap-1 rounded px-2 py-0.5 text-xs font-bold"
                    style={{ backgroundColor: "var(--hp-soft)", color: "var(--danger)" }}
                  >
                    <AlertTriangle size={12} /> Sobrecarga (-50% Desl., -1d DES)
                  </span>
                )}
              </div>

              {editMode ? (
                <div
                  className={
                    sheet.level >= 50 || innateElement !== null
                      ? "mt-2 grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6"
                      : "mt-2 grid gap-2 sm:grid-cols-2 md:grid-cols-5"
                  }
                >
                  <div>
                    <label
                      className="block text-[10px] uppercase"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Nível (1–100)
                    </label>
                    <div className="flex items-center gap-1">
                      <NumericInput
                        value={sheet.level}
                        min={1}
                        max={100}
                        commitOnChange={false}
                        onCommit={handleChangeLevel}
                        className="rpg-input w-full !py-1 text-xs font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => handleChangeLevel(sheet.level + 5)}
                        disabled={sheet.level >= 100}
                        title="Subir +5 níveis (ganho de HP/MN automático)"
                        className="rpg-btn-secondary flex shrink-0 items-center gap-0.5 !px-1.5 !py-1 text-[10px]"
                      >
                        <ArrowUpCircle size={12} /> +5
                      </button>
                    </div>
                  </div>
                  <div>
                    <label
                      className="block text-[10px] uppercase"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Raça
                    </label>
                    <select
                      value={sheet.raceId}
                      onChange={(e) => handleChangeRace(e.target.value)}
                      className="rpg-input w-full !py-1 text-xs"
                    >
                      {RACES.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      className="block text-[10px] uppercase"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Matriz
                    </label>
                    <select
                      value={sheet.matrixId}
                      onChange={(e) => updateSheet({ matrixId: e.target.value })}
                      className="rpg-input w-full !py-1 text-xs"
                    >
                      {MATRICES.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      className="block text-[10px] uppercase"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Classe
                    </label>
                    <select
                      value={sheet.classId}
                      onChange={(e) => handleChangeClass(e.target.value)}
                      className="rpg-input w-full !py-1 text-xs"
                    >
                      {CLASSES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      className="block text-[10px] uppercase"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Subclasse
                    </label>
                    <select
                      value={sheet.subclassId}
                      onChange={(e) => handleChangeSubclass(e.target.value)}
                      className="rpg-input w-full !py-1 text-xs"
                    >
                      {cls.subclasses.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  {(sheet.level >= 50 || innateElement !== null) && (
                    <div>
                      <label
                        htmlFor="sheet-element-select"
                        className="block text-[10px] uppercase"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {sheet.level >= 50 ? "Elemento (Nível 50+)" : "Elemento (Inato da Raça)"}
                      </label>
                      {sheet.raceId === "dragoriano" && sheet.level < 50 ? (
                        <input
                          id="sheet-element-select"
                          aria-label="Elemento"
                          type="text"
                          readOnly
                          value={innateElement?.label ?? "Água"}
                          title="Definido pela cor das asas do Dragoriano (sem vantagem/desvantagem c/ Septarquia)"
                          className="rpg-input w-full !py-1 text-xs opacity-90"
                        />
                      ) : (
                        <select
                          id="sheet-element-select"
                          aria-label="Elemento"
                          disabled={sheet.level < 50 && innateElement !== null}
                          value={sheet.element ?? innateElement?.elementId ?? ""}
                          onChange={(e) => {
                            const nextElement = (e.target.value || null) as ElementId | null;
                            if (
                              sheet.element === "ruptura" &&
                              nextElement !== "ruptura" &&
                              sheet.mnMaxOverride === 1
                            ) {
                              updateSheet({
                                element: nextElement,
                                mnMaxOverride: null,
                                mnMax: autoMax.mnMax,
                                mnCurrent: autoMax.mnMax,
                              });
                            } else {
                              updateSheet({ element: nextElement });
                            }
                          }}
                          className="rpg-input w-full !py-1 text-xs disabled:opacity-90"
                        >
                          {!innateElement && <option value="">Não desperto</option>}
                          {sheet.raceId === "dragoriano" && innateElement?.isMetallicOrNeutral && (
                            <option value="">{innateElement.label} (Cor da Asa)</option>
                          )}
                          <optgroup label="Septarquia Elemental">
                            <option value="agua">Água</option>
                            <option value="fogo">Fogo</option>
                            <option value="gelo">Gelo</option>
                            <option value="metal">Metal</option>
                            <option value="natureza">Natureza</option>
                            <option value="raio">Raio</option>
                            <option value="vento">Vento</option>
                          </optgroup>
                          <optgroup label="Proibido / Condição">
                            <option value="indizivel">Indizível</option>
                            <option value="ruptura">Eco Inerte (Ruptura Absoluta)</option>
                          </optgroup>
                        </select>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                  <strong>{race.name}</strong> • Matriz <strong>{matrix.name}</strong> •{" "}
                  <strong>
                    {cls.name} ({sub.name})
                  </strong>
                  {race.hasWingColor && sheet.bio.wingColor
                    ? ` • Asas: ${sheet.bio.wingColor}`
                    : ""}
                </p>
              )}
            </div>

            {/* Action Buttons including prominent EDITAR toggle */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (editMode) {
                    const next = applyEcoInerteMana(sheet);
                    if (next !== sheet) {
                      onChange(syncComputedVitals(next));
                    }
                  }
                  setEditMode((v) => !v);
                }}
                className={
                  editMode
                    ? "no-print rpg-btn-primary flex items-center gap-1.5 text-xs"
                    : "no-print rpg-btn-secondary flex items-center gap-1.5 text-xs"
                }
              >
                <Edit3 size={14} />
                {editMode ? "Concluir Edição" : "Editar"}
              </button>

              <button
                type="button"
                onClick={() => void handleManualSave()}
                disabled={saving}
                className="no-print rpg-btn-secondary flex items-center gap-1.5 text-xs"
              >
                {savedToast ? (
                  <Check size={14} style={{ color: "var(--success)" }} />
                ) : (
                  <Save size={14} />
                )}
                {saving ? "Salvando..." : savedToast ? "Salvo!" : "Salvar"}
              </button>

              <button
                type="button"
                onClick={handleExportJson}
                className="no-print rpg-btn-secondary flex items-center gap-1.5 text-xs"
                title="Exportar ficha em arquivo .JSON (compatível com reimportação)"
              >
                <Download size={14} />
                <span className="hidden sm:inline">Exportar .JSON</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="no-print rpg-btn-secondary flex items-center gap-1.5 text-xs"
                title="Imprimir ou salvar ficha em PDF"
              >
                <Printer size={14} />
                <span className="hidden sm:inline">Imprimir</span>
              </button>

              <button
                type="button"
                onClick={onCreateNew}
                className="no-print rpg-btn-secondary flex items-center gap-1.5 text-xs"
              >
                <Plus size={14} />
                Nova Ficha
              </button>
            </div>
          </div>

          {editMode ? (
            <div
              className="no-print mt-3 rounded-md border px-3 py-2 text-xs"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--accent-soft)",
                color: "var(--text-primary)",
              }}
            >
              <strong>Modo de Edição Estrutural Ativo:</strong> Altere diretamente os{" "}
              <strong>dados de bônus das perícias</strong>, ajuste <strong>HP e MN máximos</strong>,
              suba de nível (+5 atualiza HP/MN automaticamente) ou modifique atributos, raça e
              classe.
            </div>
          ) : (
            <div
              className="no-print mt-3 flex items-center justify-between text-[11px]"
              style={{ color: "var(--text-muted)" }}
            >
              <span className="font-gothic uppercase tracking-wider">
                Controles Rápidos de Sessão (HP, Mana, Condições & Dados)
              </span>
            </div>
          )}

          {/* Vitals, Defenses & RP Strip */}
          <div className="mt-4 grid gap-2.5 md:grid-cols-12">
            {/* HP Box */}
            <div
              className="rounded-lg border p-2.5 md:col-span-3"
              style={{ backgroundColor: "var(--hp-soft)", borderColor: "rgba(201,59,68,0.35)" }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="font-display flex items-center gap-1.5 text-sm font-bold"
                  style={{ color: "var(--hp-color)" }}
                >
                  <Heart size={15} /> Pontos de Vida (HP)
                </span>
                <div className="flex items-center gap-1 text-sm font-bold">
                  <NumericInput
                    value={sheet.hpCurrent}
                    min={0}
                    onCommit={(val) => updateSheet({ hpCurrent: val })}
                    className="rpg-input w-14 !px-1.5 !py-0.5 text-center text-sm font-bold"
                  />
                  <span>/</span>
                  {editMode ? (
                    <NumericInput
                      value={hpMax}
                      min={1}
                      onCommit={(val) => updateSheet({ hpMaxOverride: val })}
                      className="rpg-input w-16 !px-1.5 !py-0.5 text-center text-sm font-bold"
                      title="Editar HP Máximo manualmente"
                    />
                  ) : (
                    <span
                      className="font-display text-base"
                      title={
                        sheet.hpMaxOverride !== null
                          ? `Valor manual (automático seria ${autoMax.hpMax})`
                          : "Calculado automaticamente pelo arquétipo e nível"
                      }
                    >
                      {hpMax}
                      {sheet.hpMaxOverride !== null && (
                        <span className="ml-0.5 text-[10px]" style={{ color: "var(--accent)" }}>
                          *
                        </span>
                      )}
                    </span>
                  )}
                </div>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/30">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.min(100, Math.max(0, (sheet.hpCurrent / Math.max(1, hpMax)) * 100))}%`,
                    backgroundColor: "var(--hp-color)",
                  }}
                />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-1">
                <div className="flex gap-1">
                  {[-5, -1, +1, +5].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => adjustHp(d)}
                      className="rounded px-2 py-0.5 text-xs font-bold transition hover:brightness-110"
                      style={{ backgroundColor: "var(--bg-surface)", color: "var(--text-primary)" }}
                    >
                      {d > 0 ? `+${d}` : d}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  {editMode && sheet.hpMaxOverride !== null && (
                    <button
                      type="button"
                      onClick={() => updateSheet({ hpMaxOverride: null, hpMax: autoMax.hpMax })}
                      title={`Restaurar automático (${autoMax.hpMax})`}
                      className="rounded px-1.5 py-0.5 text-[10px]"
                      style={{ backgroundColor: "var(--bg-surface)", color: "var(--accent)" }}
                    >
                      Auto ({autoMax.hpMax})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => updateSheet({ hpCurrent: hpMax })}
                    className="rounded px-2 py-0.5 text-[11px]"
                    style={{ backgroundColor: "var(--bg-surface)", color: "var(--text-secondary)" }}
                  >
                    Cheio
                  </button>
                </div>
              </div>
            </div>

            {/* MN Box */}
            <div
              className="rounded-lg border p-2.5 md:col-span-3"
              style={{ backgroundColor: "var(--mn-soft)", borderColor: "rgba(61,126,224,0.35)" }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="font-display flex items-center gap-1.5 text-sm font-bold"
                  style={{ color: "var(--mn-color)" }}
                >
                  <Flame size={15} /> Pontos de Mana (MN)
                </span>
                <div className="flex items-center gap-1 text-sm font-bold">
                  <NumericInput
                    value={sheet.mnCurrent}
                    min={0}
                    onCommit={(val) => updateSheet({ mnCurrent: val })}
                    className="rpg-input w-14 !px-1.5 !py-0.5 text-center text-sm font-bold"
                    ariaLabel="MN Atual"
                  />
                  <span>/</span>
                  {editMode ? (
                    <NumericInput
                      value={mnMax}
                      min={0}
                      onCommit={(val) => updateSheet({ mnMaxOverride: val })}
                      className="rpg-input w-16 !px-1.5 !py-0.5 text-center text-sm font-bold"
                      title="Editar MN Máximo manualmente"
                      ariaLabel="MN Máximo"
                    />
                  ) : (
                    <span
                      data-testid="mn-max-display"
                      className="font-display text-base"
                      title={
                        sheet.mnMaxOverride !== null
                          ? `Valor manual (automático seria ${autoMax.mnMax})`
                          : "Calculado automaticamente pelo arquétipo e nível"
                      }
                    >
                      {mnMax}
                      {sheet.mnMaxOverride !== null && (
                        <span className="ml-0.5 text-[10px]" style={{ color: "var(--accent)" }}>
                          *
                        </span>
                      )}
                    </span>
                  )}
                </div>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/30">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.min(100, Math.max(0, (sheet.mnCurrent / Math.max(1, mnMax)) * 100))}%`,
                    backgroundColor: "var(--mn-color)",
                  }}
                />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-1">
                <div className="flex gap-1">
                  {[-5, -1, +1, +5].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => adjustMn(d)}
                      className="rounded px-2 py-0.5 text-xs font-bold transition hover:brightness-110"
                      style={{ backgroundColor: "var(--bg-surface)", color: "var(--text-primary)" }}
                    >
                      {d > 0 ? `+${d}` : d}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  {editMode && sheet.mnMaxOverride !== null && (
                    <button
                      type="button"
                      onClick={() => updateSheet({ mnMaxOverride: null, mnMax: autoMax.mnMax })}
                      title={`Restaurar automático (${autoMax.mnMax})`}
                      className="rounded px-1.5 py-0.5 text-[10px]"
                      style={{ backgroundColor: "var(--bg-surface)", color: "var(--accent)" }}
                    >
                      Auto ({autoMax.mnMax})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => updateSheet({ mnCurrent: mnMax })}
                    className="rounded px-2 py-0.5 text-[11px]"
                    style={{ backgroundColor: "var(--bg-surface)", color: "var(--text-secondary)" }}
                  >
                    Cheio
                  </button>
                </div>
              </div>
            </div>

            {/* Defenses & Movement Box */}
            <div className="rpg-card-elevated grid grid-cols-2 gap-1.5 p-2.5 sm:grid-cols-4 md:col-span-4 md:grid-cols-2">
              <div
                className="rounded p-1.5 text-center"
                style={{ backgroundColor: "var(--bg-input)" }}
                title="10 + INT"
              >
                <div className="text-[10px] uppercase" style={{ color: "var(--text-muted)" }}>
                  Defesa Padrão
                </div>
                <div className="font-display text-lg font-bold" style={{ color: "var(--accent)" }}>
                  {defenses.padrao}
                </div>
              </div>
              <div
                className="rounded p-1.5 text-center"
                style={{ backgroundColor: "var(--bg-input)" }}
                title="Defesa Padrão + DES (+ metade de INT se Elfo com INT > 6)"
              >
                <div className="text-[10px] uppercase" style={{ color: "var(--text-muted)" }}>
                  Esquiva {defenses.elfoBonus > 0 ? `(+${defenses.elfoBonus})` : ""}
                </div>
                <div className="font-display text-lg font-bold">{defenses.esquiva}</div>
              </div>
              <div
                className="rounded p-1.5 text-center"
                style={{ backgroundColor: "var(--bg-input)" }}
                title="Defesa Padrão + VIT (+ metade de INT se Elfo com INT > 6)"
              >
                <div className="text-[10px] uppercase" style={{ color: "var(--text-muted)" }}>
                  Bloqueio {defenses.elfoBonus > 0 ? `(+${defenses.elfoBonus})` : ""}
                </div>
                <div className="font-display text-lg font-bold">{defenses.bloqueio}</div>
              </div>
              <div
                className="rounded p-1.5 text-center"
                style={{ backgroundColor: "var(--bg-input)" }}
                title={`Base ${movement.baseRace}m + floor((DES+VIT)/2)${movement.isOverloaded ? " (metade por Sobrecarga)" : ""}`}
              >
                <div className="text-[10px] uppercase" style={{ color: "var(--text-muted)" }}>
                  Deslocamento
                </div>
                <div
                  className="font-display text-lg font-bold"
                  style={{ color: movement.isOverloaded ? "var(--danger)" : "var(--text-primary)" }}
                >
                  {movement.displayText}
                  {movement.isOverridden && (
                    <span
                      className="ml-1 text-[10px] font-normal"
                      style={{ color: "var(--accent)" }}
                    >
                      (manual)
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* RP (Ranque de Proteção) Box */}
            <div
              className="flex flex-col justify-between rounded-lg border p-2.5 md:col-span-2"
              style={{
                backgroundColor: "var(--success-soft)",
                borderColor: "rgba(46, 160, 67, 0.4)",
              }}
              title="Ranque de Proteção (RP) — edite no Modo de Edição ao equipar novas armaduras"
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className="font-display flex items-center gap-1 text-xs font-bold uppercase"
                  style={{ color: "var(--success)" }}
                >
                  <Shield size={13} aria-hidden="true" /> RP
                </span>
                <span className="text-[10px] uppercase" style={{ color: "var(--text-muted)" }}>
                  Proteção
                </span>
              </div>
              {editMode ? (
                <input
                  type="text"
                  value={sheet.rp ?? ""}
                  onChange={(e) => updateSheet({ rp: e.target.value })}
                  placeholder="0"
                  aria-label="Ranque de Proteção (RP)"
                  className="rpg-input mt-2 w-full !px-2 !py-1 text-center text-sm font-bold"
                />
              ) : (
                <div
                  className="font-display my-auto py-1 text-center text-2xl font-bold"
                  data-testid="rp-hud-display"
                  style={{ color: "var(--success)" }}
                >
                  {sheet.rp?.trim() || "0"}
                </div>
              )}
              <p className="text-center text-[10px]" style={{ color: "var(--text-muted)" }}>
                {editMode ? "Editável (armadura)" : "Ranque de Proteção"}
              </p>
            </div>
          </div>

          {/* Técnica de Bardo Quick Toggle */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              data-testid="bard-technique-btn"
              onClick={() => {
                if (sheet.bardTechnique) {
                  updateSheet({ bardTechnique: null });
                } else {
                  setBardModalOpen(true);
                }
              }}
              className={
                sheet.bardTechnique
                  ? "rpg-btn-primary flex items-center gap-1.5 text-xs"
                  : "rpg-btn-secondary flex items-center gap-1.5 text-xs"
              }
            >
              <Music size={14} aria-hidden="true" />
              {sheet.bardTechnique === "attack"
                ? "Técnica de Bardo: +2d Ataque (Clique para desativar)"
                : sheet.bardTechnique === "damage"
                  ? "Técnica de Bardo: +2d Dano (Clique para desativar)"
                  : "Técnica de Bardo"}
            </button>
          </div>
        </div>
      </section>

      {/* Insufficient Mana Modal (lightweight smooth transition) */}
      <AnimatePresence>
        {insufficientManaAlert && (
          <motion.div
            key="insufficient-mana-backdrop"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="insufficient-mana-title"
            aria-describedby="insufficient-mana-desc"
            data-testid="insufficient-mana-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: "easeOut" }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setInsufficientManaAlert(null);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          >
            <motion.div
              key="insufficient-mana-card"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: MOTION_EASE }}
              className="rpg-card w-full max-w-sm space-y-3 p-5 shadow-2xl"
              style={{
                borderColor: "var(--danger)",
                borderTop: "3px solid var(--danger)",
              }}
            >
              <div className="flex items-center gap-2">
                <AlertTriangle size={18} style={{ color: "var(--danger)" }} aria-hidden="true" />
                <h3
                  id="insufficient-mana-title"
                  className="font-display text-base font-bold"
                  style={{ color: "var(--danger)" }}
                >
                  Não é possível fazer a ação
                </h3>
              </div>
              <p
                id="insufficient-mana-desc"
                className="text-xs leading-relaxed"
                style={{ color: "var(--text-secondary)" }}
              >
                O feitiço <strong>{insufficientManaAlert.spellName}</strong> exige{" "}
                <strong style={{ color: "var(--mn-color)" }}>
                  {insufficientManaAlert.required} MN
                </strong>
                , mas a ficha possui apenas{" "}
                <strong style={{ color: "var(--mn-color)" }}>
                  {insufficientManaAlert.current} MN
                </strong>{" "}
                no momento.
              </p>
              <div className="flex justify-end pt-1">
                <button
                  ref={insufficientManaBtnRef}
                  type="button"
                  onClick={() => setInsufficientManaAlert(null)}
                  className="rpg-btn-primary min-h-[44px] !px-4 !py-1.5 text-xs"
                >
                  Entendi
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bard Technique Modal */}
      <BardTechniqueModal
        open={bardModalOpen}
        onSelect={(mode) => {
          updateSheet({ bardTechnique: mode });
          setBardModalOpen(false);
        }}
        onClose={() => setBardModalOpen(false)}
      />

      {/* Virtual Dice Roll Pop-up Modal (closes only via "Fechar") */}
      <DiceRollModal
        open={rollModalOpen}
        rollHistory={rollHistory}
        weapons={sheet.weapons}
        spells={sheet.spells}
        onRollDamage={(weapon, isCrit) =>
          pushRoll(rollWeaponDamage(weapon, isCrit, undefined, sheet.bardTechnique))
        }
        onRollCatalystSpell={(weapon, spell, action, isCrit) =>
          pushRoll(
            rollCatalystSpellEffect(weapon, spell, action, isCrit, undefined, sheet.bardTechnique),
          )
        }
        onClearHistory={() => setRollHistory((prev) => prev.slice(0, 1))}
        onClose={() => setRollModalOpen(false)}
      />

      {/* Sub-Navigation inside Sheet */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "geral", label: "Atributos & Perícias", icon: Shield },
            {
              id: "combate",
              label: `Combate & Feitiços (${sheet.weapons.length + sheet.spells.length})`,
              icon: Swords,
            },
            {
              id: "inventario",
              label: `Inventário (${invStats.usedSlots}/${invStats.maxSlots})`,
              icon: Backpack,
            },
            ...(sheet.classId === "necromante"
              ? [
                  {
                    id: "almas" as const,
                    label: `Almas & Servos (${(sheet.necromancerSouls ?? []).length})`,
                    icon: Ghost,
                  },
                ]
              : []),
            { id: "historia", label: "Identidade & História", icon: User },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSubTabChange(item.id)}
              className={
                active
                  ? "rpg-btn-primary flex items-center gap-2 text-xs"
                  : "rpg-btn-secondary flex items-center gap-2 text-xs"
              }
            >
              <Icon size={14} />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* ================= SUB-TAB 1: ATRIBUTOS & PERÍCIAS ================= */}
      {subTab === "geral" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="rpg-card p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-base font-bold" style={{ color: "var(--accent)" }}>
                  Atributos Principais
                </h2>
                <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                  {editMode ? "Editável (0–16)" : 'Ative "Editar" p/ alterar'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {ATTRIBUTE_LIST.map((attr) => {
                  const val = sheet.attributes[attr.key];
                  return (
                    <div
                      key={attr.key}
                      title={attr.shortDesc}
                      className="rpg-card-elevated flex flex-col items-center p-3 text-center"
                    >
                      <img src={attr.icon} alt={attr.name} className="h-9 w-9 object-contain" />
                      <div className="font-display mt-1 text-xs font-bold tracking-wider">
                        {attr.key} • {attr.name}
                      </div>

                      {editMode ? (
                        <div className="mt-1.5 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateAttribute(attr.key, val - 1)}
                            className="rpg-btn-secondary !p-1"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="font-display w-7 text-xl font-bold">{val}</span>
                          <button
                            type="button"
                            onClick={() => updateAttribute(attr.key, val + 1)}
                            className="rpg-btn-secondary !p-1"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      ) : (
                        <div
                          className="font-display mt-1 text-2xl font-bold"
                          style={{ color: "var(--accent)" }}
                        >
                          {val}
                        </div>
                      )}

                      <div
                        className="mt-1 rounded px-2 py-0.5 text-[11px]"
                        style={{
                          backgroundColor: "var(--bg-input)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        Bônus: <strong>{getAttributeBonusDie(val)}</strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => pushRoll(rollAttributeTest(attr.key, attr.name, val))}
                        aria-label={`Rolar ${attr.key}`}
                        className="rpg-btn-secondary mt-2 flex w-full items-center justify-center gap-1 !py-1 text-[11px]"
                      >
                        <Dices size={12} /> 1d20{val >= 0 ? `+${val}` : val}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 11 Conditions */}
            <div className="rpg-card p-5">
              <h2
                className="font-display mb-2 text-base font-bold"
                style={{ color: "var(--accent)" }}
              >
                Condições Ativas ({sheet.activeConditions.length})
              </h2>
              <p className="mb-3 text-xs" style={{ color: "var(--text-secondary)" }}>
                Clique para ativar ou remover condições da ficha (sincronizado com o Mestre).
              </p>
              <div className="flex flex-wrap gap-1.5">
                {CONDITIONS.map((cond) => {
                  const active = sheet.activeConditions.includes(cond.id);
                  return (
                    <button
                      key={cond.id}
                      type="button"
                      onClick={() => toggleCondition(cond.id)}
                      title={cond.effect}
                      className="rounded-md border px-2.5 py-1 text-xs font-semibold transition"
                      style={{
                        borderColor: active ? "var(--danger)" : "var(--border-subtle)",
                        backgroundColor: active ? "var(--hp-soft)" : "var(--bg-input)",
                        color: active ? "var(--danger)" : "var(--text-secondary)",
                      }}
                    >
                      {cond.name}
                    </button>
                  );
                })}
              </div>

              {sheet.activeConditions.length > 0 && (
                <div
                  className="mt-3 space-y-1.5 border-t pt-3 text-xs"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  {CONDITIONS.filter((c) => sheet.activeConditions.includes(c.id)).map((c) => (
                    <div key={c.id}>
                      <strong style={{ color: "var(--danger)" }}>{c.name}:</strong>{" "}
                      <span style={{ color: "var(--text-secondary)" }}>{c.effect}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Perícias Table */}
          <div className="rpg-card p-5 lg:col-span-7">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold" style={{ color: "var(--accent)" }}>
                  Perícias & Dados de Bônus
                </h2>
                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                  Perícias com <strong>*</strong> exigem treinamento (mínimo 1d4).{" "}
                  {editMode
                    ? "Edite diretamente o dado de bônus abaixo (deixe vazio para automático)."
                    : 'Clique em "Editar" no topo para customizar os dados de bônus.'}
                </p>
              </div>

              <div className="flex flex-wrap gap-1">
                {(["ALL", "FOR", "DES", "MAG", "VIT", "INT", "CAR"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setSkillFilter(f)}
                    className="rounded px-2 py-0.5 text-[11px] font-bold"
                    style={{
                      backgroundColor: skillFilter === f ? "var(--accent-soft)" : "var(--bg-input)",
                      color: skillFilter === f ? "var(--accent)" : "var(--text-secondary)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    {f === "ALL" ? "Todas" : f}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
              {filteredSkills.map((row) => (
                <div
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="font-display w-10 rounded py-0.5 text-center text-[11px] font-bold"
                      style={{ backgroundColor: "var(--bg-input)", color: "var(--accent)" }}
                    >
                      {row.attribute}
                    </span>
                    <div>
                      <span className="font-semibold">
                        {row.name}
                        {row.requiresTraining && (
                          <span style={{ color: "var(--accent)" }} title="Requer mínimo 1d4">
                            *
                          </span>
                        )}
                      </span>
                      {!row.manualOverride && row.autoExtras.length > 0 && (
                        <span className="ml-2 text-[11px]" style={{ color: "var(--text-muted)" }}>
                          {row.autoExtras.join(" • ")}
                        </span>
                      )}
                      {row.manualOverride && (
                        <span className="ml-2 text-[11px]" style={{ color: "var(--accent)" }}>
                          (Manual)
                        </span>
                      )}
                      {row.isPenalizedByOverload && (
                        <span
                          className="ml-2 rounded px-1.5 py-0.5 text-[10px] font-bold"
                          style={{ backgroundColor: "var(--hp-soft)", color: "var(--danger)" }}
                        >
                          -1d Sobrecarga
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {editMode ? (
                      <>
                        <input
                          type="text"
                          value={sheet.skillOverrides[row.id] ?? ""}
                          onChange={(e) => updateSkillOverride(row.id, e.target.value)}
                          placeholder={row.displayDice}
                          className="rpg-input w-36 !py-1 text-right text-xs font-bold"
                        />
                        {sheet.skillOverrides[row.id] && (
                          <button
                            type="button"
                            onClick={() => updateSkillOverride(row.id, "")}
                            title="Restaurar cálculo automático"
                            className="rpg-btn-secondary !p-1"
                          >
                            <RotateCcw size={12} />
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        <span
                          className="font-display rounded px-2.5 py-0.5 text-xs font-bold"
                          title={
                            row.blockedByTraining
                              ? "Bloqueada: requer ao menos 1d4 para realizar o teste"
                              : undefined
                          }
                          style={{
                            backgroundColor: row.blockedByTraining
                              ? "var(--hp-soft)"
                              : row.manualOverride
                                ? "var(--accent-soft)"
                                : "var(--bg-input)",
                            color: row.blockedByTraining
                              ? "var(--danger)"
                              : row.manualOverride
                                ? "var(--accent)"
                                : "var(--text-primary)",
                          }}
                        >
                          {row.displayDice}
                        </span>
                        <button
                          type="button"
                          disabled={row.blockedByTraining}
                          onClick={() => pushRoll(rollSkillTest(row))}
                          aria-label={`Rolar ${row.name}`}
                          title={
                            row.blockedByTraining
                              ? "Requer mínimo 1d4 para testar esta perícia"
                              : `Rolar teste de ${row.name}`
                          }
                          className="rpg-btn-secondary flex items-center gap-1 !px-2 !py-0.5 text-[11px] disabled:opacity-40"
                        >
                          <Dices size={12} /> Rolar
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Dice Merge Reference */}
            <div
              className="mt-4 rounded-lg p-3 text-xs"
              style={{ backgroundColor: "var(--bg-input)" }}
            >
              <span className="font-gothic font-bold" style={{ color: "var(--accent)" }}>
                Fusão de Dados:
              </span>{" "}
              {DICE_MERGE_REFERENCE.map((r) => `Nv.${r.level}: ${r.rule}`).join("  |  ")}
            </div>
          </div>
        </div>
      )}

      {/* ================= SUB-TAB 2: COMBATE, FEITIÇOS & HABILIDADES ================= */}
      {subTab === "combate" && (
        <div className="space-y-5">
          {/* Weapons */}
          <section className="rpg-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2
                className="font-display flex items-center gap-2 text-lg font-bold"
                style={{ color: "var(--accent)" }}
              >
                <Swords size={18} /> Armas ({sheet.weapons.length})
              </h2>
              <button
                type="button"
                onClick={() => setPickerKind("weapon")}
                className="rpg-btn-primary flex items-center gap-1.5 text-xs"
              >
                <Plus size={14} /> Adicionar Arma
              </button>
            </div>

            {sheet.raceId === "dragoriano" && (
              <div
                className="rpg-card-elevated mb-3 flex flex-wrap items-center justify-between gap-2.5 p-3.5"
                style={{ borderColor: "var(--accent)" }}
                data-testid="dragoriano-golpe-elemental"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Flame size={15} style={{ color: "var(--accent)" }} aria-hidden="true" />
                    <span className="font-display text-sm font-bold">
                      Golpe Elemental (Dragoriano)
                    </span>
                    <span className="rpg-badge">Racial</span>
                    <span className="rpg-badge">0 MN</span>
                  </div>
                  <p className="mt-1 text-xs" style={{ color: "var(--text-secondary)" }}>
                    Teste de Ataque: <strong className="font-mono">Mira</strong> • Dano:{" "}
                    <strong className="font-mono">1d10+2</strong> elemental (conforme asas)
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const golpeWeapon: WeaponEntry = {
                        id: "dragoriano-golpe-elemental",
                        name: "Golpe Elemental",
                        category: "Personalizada",
                        attackTest: "Mira",
                        damage: "1d10+2",
                        crit: "2x",
                        critThreshold: defaultCritThreshold,
                        slots: 0,
                      };
                      pushRoll(
                        rollWeaponAttack(
                          golpeWeapon,
                          skillRows,
                          defaultCritThreshold,
                          undefined,
                          sheet.bardTechnique,
                        ),
                      );
                    }}
                    className="rpg-btn-primary flex items-center gap-1 !px-2.5 !py-1 text-[11px]"
                  >
                    <Dices size={12} aria-hidden="true" /> Rolar Mira
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const golpeWeapon: WeaponEntry = {
                        id: "dragoriano-golpe-elemental",
                        name: "Golpe Elemental",
                        category: "Personalizada",
                        attackTest: "Mira",
                        damage: "1d10+2",
                        crit: "2x",
                        critThreshold: defaultCritThreshold,
                        slots: 0,
                      };
                      pushRoll(
                        rollWeaponDamage(golpeWeapon, false, undefined, sheet.bardTechnique),
                      );
                    }}
                    className="rpg-btn-secondary flex items-center gap-1 !px-2.5 !py-1 text-[11px]"
                  >
                    <Dices size={12} aria-hidden="true" /> Rolar Dano (1d10+2)
                  </button>
                </div>
              </div>
            )}

            {sheet.weapons.length === 0 ? (
              <p className="py-4 text-center text-sm" style={{ color: "var(--text-muted)" }}>
                Nenhuma arma equipada. Adicione do catálogo oficial (21 armas) ou crie uma arma
                personalizada.
              </p>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {sheet.weapons.map((w) => {
                  const isEditing = editingWeaponId === w.id && weaponDraft !== null;
                  const effectiveCrit = w.critThreshold ?? defaultCritThreshold;

                  if (isEditing && weaponDraft) {
                    return (
                      <div
                        key={w.id}
                        className="rpg-card-elevated space-y-2.5 p-3.5"
                        style={{ borderColor: "var(--accent)" }}
                      >
                        <div className="grid gap-2 sm:grid-cols-2">
                          <div>
                            <label className="font-gothic mb-0.5 block text-[10px] uppercase">
                              Nome da Arma
                            </label>
                            <input
                              value={weaponDraft.name}
                              onChange={(e) =>
                                setWeaponDraft({ ...weaponDraft, name: e.target.value })
                              }
                              className="rpg-input w-full !py-1 text-xs"
                            />
                          </div>
                          <div>
                            <label className="font-gothic mb-0.5 block text-[10px] uppercase">
                              Teste de Ataque
                            </label>
                            <input
                              value={weaponDraft.attackTest}
                              onChange={(e) =>
                                setWeaponDraft({ ...weaponDraft, attackTest: e.target.value })
                              }
                              className="rpg-input w-full !py-1 text-xs"
                            />
                          </div>
                          <div>
                            <label className="font-gothic mb-0.5 block text-[10px] uppercase">
                              Dano
                            </label>
                            <input
                              value={weaponDraft.damage}
                              onChange={(e) =>
                                setWeaponDraft({ ...weaponDraft, damage: e.target.value })
                              }
                              className="rpg-input w-full !py-1 text-xs"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="font-gothic mb-0.5 block text-[10px] uppercase">
                                Margem CRIT
                              </label>
                              <input
                                type="number"
                                min={10}
                                max={20}
                                value={weaponDraft.critThreshold ?? defaultCritThreshold}
                                onChange={(e) =>
                                  setWeaponDraft({
                                    ...weaponDraft,
                                    critThreshold: Math.max(
                                      10,
                                      Math.min(20, Number(e.target.value) || defaultCritThreshold),
                                    ),
                                  })
                                }
                                className="rpg-input w-full !py-1 text-xs"
                              />
                            </div>
                            <div>
                              <label className="font-gothic mb-0.5 block text-[10px] uppercase">
                                Multiplicador
                              </label>
                              <input
                                value={weaponDraft.crit}
                                onChange={(e) =>
                                  setWeaponDraft({ ...weaponDraft, crit: e.target.value })
                                }
                                placeholder="2x"
                                className="rpg-input w-full !py-1 text-xs"
                              />
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <button
                            type="button"
                            onClick={() =>
                              setWeaponDraft({
                                ...weaponDraft,
                                critThreshold: defaultCritThreshold,
                              })
                            }
                            className="underline opacity-80 hover:opacity-100"
                            style={{ color: "var(--accent)" }}
                          >
                            Usar padrão Nv.{sheet.level} (CRIT {defaultCritThreshold})
                          </button>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingWeaponId(null);
                                setWeaponDraft(null);
                              }}
                              className="rpg-btn-secondary !px-2.5 !py-1 text-xs"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!weaponDraft.name.trim()) return;
                                updateSheet({
                                  weapons: sheet.weapons.map((x) =>
                                    x.id === w.id
                                      ? {
                                          ...weaponDraft,
                                          name: weaponDraft.name.trim(),
                                          attackTest: weaponDraft.attackTest.trim() || "Violência",
                                          damage: weaponDraft.damage.trim() || "1d6",
                                          crit: weaponDraft.crit.trim() || "2x",
                                        }
                                      : x,
                                  ),
                                });
                                setEditingWeaponId(null);
                                setWeaponDraft(null);
                              }}
                              className="rpg-btn-primary flex items-center gap-1 !px-2.5 !py-1 text-xs"
                            >
                              <Check size={12} /> Salvar
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  const isCatalyst = isSpellCatalystWeapon(w);
                  const rollableSpells = isCatalyst
                    ? sheet.spells
                        .map((sp) => ({ sp, action: extractSpellDiceAction(sp.description) }))
                        .filter(
                          (
                            item,
                          ): item is {
                            sp: (typeof sheet.spells)[number];
                            action: SpellDiceAction;
                          } => Boolean(item.action),
                        )
                    : [];
                  const linkedSpell = isCatalyst
                    ? (rollableSpells.find((item) => item.sp.id === w.linkedSpellId) ??
                      rollableSpells[0])
                    : undefined;

                  return (
                    <div
                      key={w.id}
                      className="rpg-card-elevated flex items-start justify-between gap-3 p-3.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-base font-bold">{w.name}</span>
                          <span
                            className="rounded px-1.5 py-0.5 text-[10px]"
                            style={{
                              backgroundColor: "var(--accent-soft)",
                              color: "var(--accent)",
                            }}
                          >
                            {w.category} • {w.slots} esp.
                          </span>
                        </div>
                        <p className="mt-1 text-xs" style={{ color: "var(--text-secondary)" }}>
                          Teste: <strong>{w.attackTest}</strong> • Dano: <strong>{w.damage}</strong>{" "}
                          • Margem CRIT: <strong>{effectiveCrit}</strong> ({w.crit})
                        </p>
                        {w.notes && (
                          <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
                            {w.notes}
                          </p>
                        )}
                        {isCatalyst && (
                          <div className="mt-2">
                            {rollableSpells.length === 0 ? (
                              <button
                                type="button"
                                onClick={() => setPickerKind("spell")}
                                className="text-[11px] font-semibold underline"
                                style={{ color: "var(--accent)" }}
                              >
                                + Adicionar feitiço de Dano ou Cura para vincular
                              </button>
                            ) : (
                              <select
                                value={linkedSpell?.sp.id ?? ""}
                                onChange={(e) =>
                                  updateSheet({
                                    weapons: sheet.weapons.map((x) =>
                                      x.id === w.id ? { ...x, linkedSpellId: e.target.value } : x,
                                    ),
                                  })
                                }
                                aria-label={`Feitiço vinculado a ${w.name}`}
                                className="rpg-input w-full max-w-xs !py-1 text-[11px]"
                              >
                                {rollableSpells.map(({ sp, action }) => (
                                  <option key={sp.id} value={sp.id}>
                                    [{action.kind === "cura" ? "Cura" : "Dano"}]{" "}
                                    {sanitizeSpellDisplayText(sp.name)} ({action.expression})
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        )}
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              pushRoll(
                                rollWeaponAttack(
                                  w,
                                  skillRows,
                                  defaultCritThreshold,
                                  undefined,
                                  sheet.bardTechnique,
                                ),
                              )
                            }
                            aria-label={`Rolar ataque ${w.name}`}
                            className="rpg-btn-secondary flex items-center gap-1 !px-2.5 !py-1 text-[11px]"
                          >
                            <Dices size={12} /> Ataque
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (isCatalyst) {
                                if (!linkedSpell) {
                                  setPickerKind("spell");
                                  return;
                                }
                                pushRoll(
                                  rollCatalystSpellEffect(
                                    w,
                                    linkedSpell.sp,
                                    linkedSpell.action,
                                    false,
                                    undefined,
                                    sheet.bardTechnique,
                                  ),
                                );
                                return;
                              }
                              pushRoll(rollWeaponDamage(w, false, undefined, sheet.bardTechnique));
                            }}
                            aria-label={
                              isCatalyst && linkedSpell?.action.kind === "cura"
                                ? `Rolar cura ${w.name}`
                                : `Rolar dano ${w.name}`
                            }
                            className="rpg-btn-secondary flex items-center gap-1 !px-2.5 !py-1 text-[11px]"
                          >
                            <Swords size={12} />{" "}
                            {isCatalyst && linkedSpell?.action.kind === "cura" ? "Cura" : "Dano"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (isCatalyst) {
                                if (!linkedSpell) {
                                  setPickerKind("spell");
                                  return;
                                }
                                pushRoll(
                                  rollCatalystSpellEffect(
                                    w,
                                    linkedSpell.sp,
                                    linkedSpell.action,
                                    true,
                                    undefined,
                                    sheet.bardTechnique,
                                  ),
                                );
                                return;
                              }
                              pushRoll(rollWeaponDamage(w, true, undefined, sheet.bardTechnique));
                            }}
                            aria-label={
                              isCatalyst && linkedSpell?.action.kind === "cura"
                                ? `Rolar cura crítica ${w.name}`
                                : `Rolar dano crítico ${w.name}`
                            }
                            className="rpg-btn-secondary flex items-center gap-1 !px-2.5 !py-1 text-[11px]"
                            style={{ color: "var(--accent)" }}
                          >
                            <Flame size={12} /> Crítico ({parseCritMultiplier(w.crit)}x)
                          </button>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingWeaponId(w.id);
                            setWeaponDraft({
                              ...w,
                              critThreshold: w.critThreshold ?? defaultCritThreshold,
                            });
                          }}
                          title="Editar arma"
                          className="rounded p-1 opacity-75 hover:opacity-100"
                          style={{ color: "var(--accent)" }}
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({
                              title: "Excluir Arma",
                              message: `Remover a arma "${w.name}" da ficha?`,
                              onConfirm: () =>
                                updateSheet({
                                  weapons: sheet.weapons.filter((x) => x.id !== w.id),
                                }),
                            })
                          }
                          title="Remover arma"
                          className="rounded p-1 opacity-70 hover:opacity-100"
                          style={{ color: "var(--danger)" }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Spells grouped by GD */}
          <section className="rpg-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2
                className="font-display flex items-center gap-2 text-lg font-bold"
                style={{ color: "var(--accent)" }}
              >
                <Sparkles size={18} /> Grimório de Feitiços ({sheet.spells.length})
              </h2>
              <button
                type="button"
                onClick={() => setPickerKind("spell")}
                className="rpg-btn-primary flex items-center gap-1.5 text-xs"
              >
                <Plus size={14} /> Adicionar Feitiço
              </button>
            </div>

            <FeiticeiroClassPanel
              sheet={sheet}
              skillRows={skillRows}
              onChange={updateSheet}
              onRoll={pushRoll}
            />

            {sheet.spells.length === 0 ? (
              <p className="py-4 text-center text-sm" style={{ color: "var(--text-muted)" }}>
                Nenhum feitiço memorizado. Explore os 160 feitiços oficiais no catálogo.
              </p>
            ) : (
              <div className="space-y-4">
                {([15, 20, 25, 30] as const).map((gd) => {
                  const group = sheet.spells.filter((s) => s.gd === gd);
                  if (group.length === 0) return null;
                  return (
                    <div key={gd} className="space-y-2">
                      <h3
                        className="font-gothic text-xs uppercase tracking-widest"
                        style={{ color: "var(--accent)" }}
                      >
                        Grau de Dificuldade (GD {gd})
                      </h3>
                      <div className="grid gap-2.5 md:grid-cols-2">
                        {group.map((s) => {
                          const el = ELEMENT_INFO[s.element];
                          const spellAction = extractSpellDiceAction(s.description);
                          const spellMnMatch = /\d+/.exec(s.costMn ?? "");
                          const spellMnCost = spellMnMatch
                            ? Number.parseInt(spellMnMatch[0], 10)
                            : 0;
                          const displaySpellName = sanitizeSpellDisplayText(s.name);
                          return (
                            <div
                              key={s.id}
                              className="rpg-card-elevated flex items-start justify-between gap-2.5 p-3"
                            >
                              <div className="flex items-start gap-2.5">
                                <img
                                  src={el.icon}
                                  alt={el.name}
                                  className="mt-0.5 h-7 w-7 shrink-0 object-contain"
                                />
                                <div>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-display text-sm font-bold">
                                      {sanitizeSpellDisplayText(s.name)}
                                    </span>
                                    <span
                                      className="text-[11px] font-semibold"
                                      style={{ color: "var(--mn-color)" }}
                                    >
                                      {s.costMn}
                                    </span>
                                  </div>
                                  <p
                                    className="mt-0.5 text-xs"
                                    style={{ color: "var(--text-secondary)" }}
                                  >
                                    {sanitizeSpellDisplayText(s.description)}
                                  </p>
                                  {spellAction && (
                                    <div className="mt-2 flex flex-wrap gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          pushRoll(
                                            rollSpellEffect(
                                              s,
                                              spellAction,
                                              undefined,
                                              sheet.bardTechnique,
                                            ),
                                          )
                                        }
                                        aria-label={`Rolar ${spellAction.kind} de ${s.name}`}
                                        className="rpg-btn-secondary flex items-center gap-1 !px-2.5 !py-1 text-[11px]"
                                        style={{
                                          color:
                                            spellAction.kind === "cura"
                                              ? "var(--success)"
                                              : "var(--accent)",
                                        }}
                                      >
                                        <Dices size={12} aria-hidden="true" />
                                        {spellAction.kind === "cura" ? "Rolar Cura" : "Rolar Dano"}{" "}
                                        ({spellAction.expression})
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-1">
                                {spellMnCost > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (sheet.mnCurrent < spellMnCost) {
                                        setInsufficientManaAlert({
                                          spellName: displaySpellName,
                                          required: spellMnCost,
                                          current: sheet.mnCurrent,
                                        });
                                        return;
                                      }
                                      updateSheet({
                                        mnCurrent: Math.max(0, sheet.mnCurrent - spellMnCost),
                                      });
                                    }}
                                    title={`Gastar ${spellMnCost} MN`}
                                    aria-label={`Gastar ${spellMnCost} MN de ${displaySpellName}`}
                                    className="rpg-btn-secondary !px-2 !py-0.5 text-[10px]"
                                    style={{ color: "var(--mn-color)" }}
                                  >
                                    -{spellMnCost} MN
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmDelete({
                                      title: "Excluir Feitiço",
                                      message: `Remover o feitiço "${s.name}" da ficha?`,
                                      onConfirm: () =>
                                        updateSheet({
                                          spells: sheet.spells.filter((x) => x.id !== s.id),
                                        }),
                                    })
                                  }
                                  title="Remover feitiço"
                                  aria-label={`Remover feitiço ${displaySpellName}`}
                                  className="rounded p-1 opacity-70 hover:opacity-100"
                                  style={{ color: "var(--danger)" }}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Abilities */}
          <section className="rpg-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2
                className="font-display flex items-center gap-2 text-lg font-bold"
                style={{ color: "var(--accent)" }}
              >
                <BookOpen size={18} /> Habilidades & Traços ({sheet.abilities.length})
              </h2>
              <button
                type="button"
                onClick={() => setPickerKind("ability")}
                className="rpg-btn-secondary flex items-center gap-1.5 text-xs"
              >
                <Plus size={14} /> Adicionar Habilidade
              </button>
            </div>
            <div className="grid gap-2.5 md:grid-cols-2">
              {sheet.abilities.map((ab) => {
                const mnCostNum = ab.costMn ? Number.parseInt(ab.costMn.replace(/\D/g, ""), 10) : 0;
                const isEditingAb = editingAbilityId === ab.id && abilityDraft !== null;
                if (isEditingAb && abilityDraft) {
                  return (
                    <div
                      key={ab.id}
                      className="rpg-card-elevated space-y-2.5 p-3"
                      style={{ borderColor: "var(--accent)" }}
                    >
                      <div className="grid gap-2 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label
                            htmlFor={`ab-name-${ab.id}`}
                            className="mb-1 block text-[10px] font-semibold uppercase"
                            style={{ color: "var(--text-muted)" }}
                          >
                            Nome da Habilidade
                          </label>
                          <input
                            id={`ab-name-${ab.id}`}
                            type="text"
                            value={abilityDraft.name}
                            onChange={(e) =>
                              setAbilityDraft({ ...abilityDraft, name: e.target.value })
                            }
                            className="rpg-input w-full !py-1 text-xs"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`ab-source-${ab.id}`}
                            className="mb-1 block text-[10px] font-semibold uppercase"
                            style={{ color: "var(--text-muted)" }}
                          >
                            Origem
                          </label>
                          <select
                            id={`ab-source-${ab.id}`}
                            value={abilityDraft.source}
                            onChange={(e) =>
                              setAbilityDraft({
                                ...abilityDraft,
                                source: e.target.value as AbilityEntry["source"],
                              })
                            }
                            className="rpg-input w-full !py-1 text-xs"
                          >
                            <option value="Raça">Raça</option>
                            <option value="Classe">Classe</option>
                            <option value="Subclasse">Subclasse</option>
                            <option value="Arquétipo">Arquétipo</option>
                            <option value="Personalizada">Personalizada</option>
                          </select>
                        </div>
                        <div>
                          <label
                            htmlFor={`ab-kind-${ab.id}`}
                            className="mb-1 block text-[10px] font-semibold uppercase"
                            style={{ color: "var(--text-muted)" }}
                          >
                            Tipo
                          </label>
                          <select
                            id={`ab-kind-${ab.id}`}
                            value={abilityDraft.kind ?? "Passiva"}
                            onChange={(e) => {
                              const nextKind = e.target.value as "Ativa" | "Passiva";
                              setAbilityDraft({
                                ...abilityDraft,
                                kind: nextKind,
                                costMn: nextKind === "Passiva" ? undefined : abilityDraft.costMn,
                              });
                            }}
                            className="rpg-input w-full !py-1 text-xs"
                          >
                            <option value="Passiva">Passiva</option>
                            <option value="Ativa">Ativa</option>
                          </select>
                        </div>
                        <div>
                          <label
                            htmlFor={`ab-cost-${ab.id}`}
                            className="mb-1 block text-[10px] font-semibold uppercase"
                            style={{ color: "var(--text-muted)" }}
                          >
                            Custo de MN
                          </label>
                          <input
                            id={`ab-cost-${ab.id}`}
                            type="text"
                            disabled={(abilityDraft.kind ?? "Passiva") === "Passiva"}
                            value={abilityDraft.costMn ?? ""}
                            placeholder="Ex: 2 MN"
                            onChange={(e) =>
                              setAbilityDraft({
                                ...abilityDraft,
                                costMn: e.target.value || undefined,
                              })
                            }
                            className="rpg-input w-full !py-1 text-xs disabled:opacity-50"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`ab-prereq-${ab.id}`}
                            className="mb-1 block text-[10px] font-semibold uppercase"
                            style={{ color: "var(--text-muted)" }}
                          >
                            Pré-requisito
                          </label>
                          <input
                            id={`ab-prereq-${ab.id}`}
                            type="text"
                            value={abilityDraft.prerequisite ?? ""}
                            placeholder="Opcional"
                            onChange={(e) =>
                              setAbilityDraft({
                                ...abilityDraft,
                                prerequisite: e.target.value || undefined,
                              })
                            }
                            className="rpg-input w-full !py-1 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label
                            htmlFor={`ab-desc-${ab.id}`}
                            className="mb-1 block text-[10px] font-semibold uppercase"
                            style={{ color: "var(--text-muted)" }}
                          >
                            Descrição
                          </label>
                          <textarea
                            id={`ab-desc-${ab.id}`}
                            rows={3}
                            value={abilityDraft.description}
                            onChange={(e) =>
                              setAbilityDraft({ ...abilityDraft, description: e.target.value })
                            }
                            className="rpg-input w-full !py-1 text-xs"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAbilityId(null);
                            setAbilityDraft(null);
                          }}
                          className="rpg-btn-secondary !px-3 !py-1 text-xs"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const trimmedName = abilityDraft.name.trim() || ab.name;
                            const trimmedDesc = abilityDraft.description.trim() || ab.description;
                            const normalizedKind = abilityDraft.kind ?? "Passiva";
                            const nextAbility: AbilityEntry = {
                              ...abilityDraft,
                              name: trimmedName,
                              description: trimmedDesc,
                              kind: normalizedKind,
                              costMn:
                                normalizedKind === "Ativa"
                                  ? abilityDraft.costMn?.trim() || undefined
                                  : undefined,
                              prerequisite: abilityDraft.prerequisite?.trim() || undefined,
                            };
                            updateSheet({
                              abilities: sheet.abilities.map((x) =>
                                x.id === ab.id ? nextAbility : x,
                              ),
                            });
                            setEditingAbilityId(null);
                            setAbilityDraft(null);
                          }}
                          className="rpg-btn-primary !px-3 !py-1 text-xs"
                        >
                          <Check size={12} className="mr-1 inline" /> Salvar
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={ab.id}
                    className="rpg-card-elevated flex items-start justify-between gap-3 p-3"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-display text-sm font-bold">{ab.name}</span>
                        <span
                          className="rounded px-1.5 py-0.5 text-[10px]"
                          style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                        >
                          {ab.source}
                        </span>
                        {ab.kind && (
                          <span
                            className="rounded px-1.5 py-0.5 text-[10px]"
                            style={{
                              backgroundColor:
                                ab.kind === "Ativa" ? "var(--mn-soft)" : "var(--bg-input)",
                              color: ab.kind === "Ativa" ? "var(--mn-color)" : "var(--text-muted)",
                            }}
                          >
                            {ab.kind}
                            {ab.costMn ? ` • ${ab.costMn}` : ""}
                          </span>
                        )}
                      </div>
                      {ab.prerequisite && (
                        <p
                          className="mt-0.5 text-[11px] font-semibold"
                          style={{ color: "var(--warning)" }}
                        >
                          Pré-requisito: {ab.prerequisite}
                        </p>
                      )}
                      <p className="mt-0.5 text-xs" style={{ color: "var(--text-secondary)" }}>
                        {ab.description}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {mnCostNum > 0 && (
                        <button
                          type="button"
                          disabled={sheet.mnCurrent < mnCostNum}
                          onClick={() =>
                            updateSheet({
                              mnCurrent: Math.max(0, sheet.mnCurrent - mnCostNum),
                            })
                          }
                          title={`Gastar ${mnCostNum} MN`}
                          className="rpg-btn-secondary !px-2 !py-0.5 text-[10px]"
                          style={{ color: "var(--mn-color)" }}
                        >
                          -{mnCostNum} MN
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAbilityId(ab.id);
                          setAbilityDraft({ ...ab });
                        }}
                        title="Editar habilidade"
                        aria-label={`Editar ${ab.name}`}
                        className="rounded p-1 opacity-70 hover:opacity-100"
                        style={{ color: "var(--accent)" }}
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({
                            title: "Excluir Habilidade",
                            message: `Remover a habilidade "${ab.name}" da ficha?`,
                            onConfirm: () =>
                              updateSheet({
                                abilities: sheet.abilities.filter((x) => x.id !== ab.id),
                              }),
                          })
                        }
                        title="Remover habilidade"
                        aria-label={`Remover ${ab.name}`}
                        className="rounded p-1 opacity-60 hover:opacity-100"
                        style={{ color: "var(--danger)" }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ================= SUB-TAB 3: INVENTÁRIO & MOEDAS ================= */}
      {subTab === "inventario" && (
        <div className="space-y-5">
          {/* Slot Limit & Archetype Bar */}
          <section className="rpg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2
                  className="font-display flex items-center gap-2 text-lg font-bold"
                  style={{ color: "var(--accent)" }}
                >
                  <Backpack size={18} /> Limite de Espaço — Arquétipo {arch.name}
                </h2>
                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                  Padrão Comum: <strong>{arch.slotsCommon} espaços</strong> | Aumentado (Mochila):{" "}
                  <strong>{arch.slotsExpanded} espaços</strong>. Armas:{" "}
                  <strong>{invStats.weaponSlots}</strong> esp. • Itens:{" "}
                  <strong>{invStats.itemSlots}</strong> esp.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateSheet({ inventoryExpanded: !sheet.inventoryExpanded })}
                  className={
                    sheet.inventoryExpanded
                      ? "rpg-btn-primary text-xs"
                      : "rpg-btn-secondary text-xs"
                  }
                >
                  {sheet.inventoryExpanded
                    ? "Inventário Aumentado Ativo"
                    : "Ativar Inventário Aumentado"}
                </button>
                <button
                  type="button"
                  onClick={() => setPickerKind("item")}
                  className="rpg-btn-primary flex items-center gap-1.5 text-xs"
                >
                  <Plus size={14} /> Adicionar Item
                </button>
                <button
                  type="button"
                  onClick={() => setPickerKind("armor_shield")}
                  className="rpg-btn-secondary flex items-center gap-1.5 text-xs"
                >
                  <Shield size={14} /> Armaduras & Escudos
                </button>
                <button
                  type="button"
                  onClick={() => setPickerKind("ammo")}
                  className="rpg-btn-secondary flex items-center gap-1.5 text-xs"
                >
                  <Plus size={14} /> Flechas
                </button>
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <span>
                  Ocupado: {invStats.usedSlots} / {invStats.maxSlots} espaços
                </span>
                <span style={{ color: invStats.isOverloaded ? "var(--danger)" : "var(--success)" }}>
                  {invStats.isOverloaded
                    ? `SOBRECARGA (+${invStats.overloadAmount} esp.) — Deslocamento pela metade e -1d em DES!`
                    : `${Math.max(0, Math.round((invStats.maxSlots - invStats.usedSlots) * 100) / 100)} espaços livres`}
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-black/25">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.min(100, (invStats.usedSlots / Math.max(1, invStats.maxSlots)) * 100)}%`,
                    backgroundColor: invStats.isOverloaded ? "var(--danger)" : "var(--accent)",
                  }}
                />
              </div>
            </div>
          </section>

          {(() => {
            const commonItems = sheet.inventory.filter(
              (i) =>
                i.category === "Item" ||
                i.category === "Artefato" ||
                i.category === "Personalizado",
            );
            const armorAndShields = sheet.inventory.filter(
              (i) => i.category === "Armadura" || i.category === "Escudo",
            );
            const ammoItems = sheet.inventory.filter((i) => i.category === "Munição");

            const renderItemRow = (item: InventoryItem) => {
              const totalItemSlots = Math.round(item.slotsEach * item.quantity * 100) / 100;
              const isAmmo = item.category === "Munição";
              const packSize = item.ammoPerPack ?? (item.name.includes("(20)") ? 20 : 10);
              const totalArrows = item.quantity * packSize;
              const usedArrows = Math.min(totalArrows, Math.max(0, item.ammoUsed ?? 0));
              const remainingArrows = totalArrows - usedArrows;

              const updateUsedArrows = (nextUsed: number) => {
                const clamped = Math.min(totalArrows, Math.max(0, Math.round(nextUsed)));
                updateSheet({
                  inventory: sheet.inventory.map((x) =>
                    x.id === item.id ? { ...x, ammoUsed: clamped } : x,
                  ),
                });
              };

              return (
                <div
                  key={item.id}
                  className="rpg-card-elevated flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <ItemIcon item={item} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-bold">{item.name}</span>
                        <span
                          className="rounded px-1.5 py-0.5 text-[10px]"
                          style={{
                            backgroundColor: "var(--accent-soft)",
                            color: "var(--accent)",
                          }}
                        >
                          {item.category} • {String(totalItemSlots).replace(".", ",")} esp. total
                        </span>
                        {isAmmo && (
                          <span
                            className="rounded px-1.5 py-0.5 text-[10px] font-bold"
                            style={{
                              backgroundColor:
                                remainingArrows > 0 ? "var(--success-soft)" : "var(--hp-soft)",
                              color: remainingArrows > 0 ? "var(--success)" : "var(--danger)",
                            }}
                          >
                            Restantes: {remainingArrows} / {totalArrows}
                          </span>
                        )}
                      </div>
                      {item.notes && (
                        <p className="mt-0.5 text-xs" style={{ color: "var(--text-secondary)" }}>
                          {item.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isAmmo && (
                      <div
                        className="flex items-center gap-1.5 rounded border px-2 py-1 text-xs"
                        style={{
                          borderColor: "var(--border-subtle)",
                          backgroundColor: "var(--bg-surface)",
                        }}
                      >
                        <span style={{ color: "var(--text-muted)" }}>Usadas:</span>
                        <button
                          type="button"
                          onClick={() => updateUsedArrows(usedArrows - 1)}
                          title="Recuperar 1 flecha"
                          aria-label={`Recuperar 1 flecha de ${item.name}`}
                          className="rpg-btn-secondary !px-1.5 !py-0.5 text-[11px]"
                        >
                          -1
                        </button>
                        <NumericInput
                          min={0}
                          max={totalArrows}
                          value={usedArrows}
                          aria-label={`Flechas usadas (${item.name})`}
                          onCommit={(val) => updateUsedArrows(val)}
                          className="rpg-input w-14 !px-1.5 !py-0.5 text-center text-xs font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => updateUsedArrows(usedArrows + 1)}
                          title="Usar 1 flecha"
                          aria-label={`Usar 1 flecha de ${item.name}`}
                          className="rpg-btn-secondary !px-1.5 !py-0.5 text-[11px]"
                        >
                          +1
                        </button>
                      </div>
                    )}

                    <div className="flex items-center gap-1.5">
                      {isAmmo && (
                        <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                          Pct:
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          updateSheet({
                            inventory: sheet.inventory.map((x) => {
                              if (x.id !== item.id) return x;
                              const nextQty = Math.max(1, x.quantity - 1);
                              const nextMax = nextQty * packSize;
                              return {
                                ...x,
                                quantity: nextQty,
                                ...(isAmmo ? { ammoUsed: Math.min(x.ammoUsed ?? 0, nextMax) } : {}),
                              };
                            }),
                          })
                        }
                        className="rpg-btn-secondary !p-1"
                        title={isAmmo ? "Remover 1 pacote de flechas" : "Diminuir quantidade"}
                      >
                        <Minus size={12} />
                      </button>
                      <span className="font-display w-7 text-center text-sm font-bold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateSheet({
                            inventory: sheet.inventory.map((x) =>
                              x.id === item.id ? { ...x, quantity: x.quantity + 1 } : x,
                            ),
                          })
                        }
                        className="rpg-btn-secondary !p-1"
                        title={isAmmo ? "Adicionar 1 pacote de flechas" : "Aumentar quantidade"}
                      >
                        <Plus size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({
                            title: "Excluir Item do Inventário",
                            message: `Remover "${item.name}" do inventário?`,
                            onConfirm: () =>
                              updateSheet({
                                inventory: sheet.inventory.filter((x) => x.id !== item.id),
                              }),
                          })
                        }
                        title="Remover item"
                        aria-label={`Remover ${item.name}`}
                        className="ml-1 flex min-h-[36px] min-w-[36px] items-center justify-center rounded p-1.5"
                        style={{ color: "var(--danger)" }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            };

            return (
              <div className="space-y-5">
                {/* 1. Itens Comuns & Artefatos */}
                <section className="rpg-card p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3
                      className="font-display flex items-center gap-2 text-base font-bold"
                      style={{ color: "var(--accent)" }}
                    >
                      <Backpack size={17} /> Itens Comuns & Artefatos ({commonItems.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setPickerKind("item")}
                      className="rpg-btn-secondary flex items-center gap-1 !px-2.5 !py-1 text-xs"
                    >
                      <Plus size={12} /> Selecionar Item
                    </button>
                  </div>
                  {commonItems.length === 0 ? (
                    <p className="py-3 text-center text-sm" style={{ color: "var(--text-muted)" }}>
                      {invStats.weaponSlots > 0 &&
                      armorAndShields.length === 0 &&
                      ammoItems.length === 0
                        ? `Nenhum item comum na mochila (suas armas equipadas já ocupam ${invStats.weaponSlots} espaços).`
                        : "Nenhum item comum ou artefato adicionado."}
                    </p>
                  ) : (
                    <div className="space-y-2">{commonItems.map(renderItemRow)}</div>
                  )}
                </section>

                {/* 2. Armaduras & Escudos */}
                <section className="rpg-card p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3
                      className="font-display flex items-center gap-2 text-base font-bold"
                      style={{ color: "var(--accent)" }}
                    >
                      <Shield size={17} /> Armaduras & Escudos ({armorAndShields.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setPickerKind("armor_shield")}
                      className="rpg-btn-secondary flex items-center gap-1 !px-2.5 !py-1 text-xs"
                    >
                      <Plus size={12} /> Selecionar Armadura / Escudo
                    </button>
                  </div>
                  {armorAndShields.length === 0 ? (
                    <p className="py-3 text-center text-sm" style={{ color: "var(--text-muted)" }}>
                      Nenhuma armadura ou escudo selecionado. Use o botão acima para equipar sem
                      misturar com os itens comuns.
                    </p>
                  ) : (
                    <div className="space-y-2">{armorAndShields.map(renderItemRow)}</div>
                  )}
                </section>

                {/* 3. Flechas & Munições */}
                <section className="rpg-card p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3
                      className="font-display flex items-center gap-2 text-base font-bold"
                      style={{ color: "var(--accent)" }}
                    >
                      <ArrowUpRight size={17} /> Flechas & Munições ({ammoItems.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setPickerKind("ammo")}
                      className="rpg-btn-secondary flex items-center gap-1 !px-2.5 !py-1 text-xs"
                    >
                      <Plus size={12} /> Selecionar Flechas
                    </button>
                  </div>
                  {ammoItems.length === 0 ? (
                    <p className="py-3 text-center text-sm" style={{ color: "var(--text-muted)" }}>
                      Nenhuma aljava ou flecha adicionada. Adicione flechas para controlar as
                      unidades usadas em combate.
                    </p>
                  ) : (
                    <div className="space-y-2">{ammoItems.map(renderItemRow)}</div>
                  )}
                </section>
              </div>
            );
          })()}

          {/* 4 Evermere Currencies */}
          <section className="rpg-card p-5">
            <h3
              className="font-display mb-3 flex items-center gap-2 text-base font-bold"
              style={{ color: "var(--accent)" }}
            >
              <Coins size={17} /> Moedas de Evermere
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(
                [
                  { key: "fb", label: "Florim de Bronze (FB)", colorVar: "var(--currency-fb)" },
                  { key: "tp", label: "Tálion de Prata (TP)", colorVar: "var(--currency-tp)" },
                  { key: "do", label: "Dourin de Ouro (DO)", colorVar: "var(--currency-do)" },
                  { key: "lc", label: "Lustrium de Cristal (LC)", colorVar: "var(--currency-lc)" },
                ] as const
              ).map((c) => (
                <div key={c.key} className="rpg-card-elevated p-3">
                  <label
                    className="font-gothic mb-1 block text-xs font-bold"
                    style={{ color: c.colorVar }}
                  >
                    {c.label}
                  </label>
                  <NumericInput
                    value={sheet.currencies[c.key]}
                    min={0}
                    onCommit={(val) =>
                      updateSheet({
                        currencies: { ...sheet.currencies, [c.key]: val },
                      })
                    }
                    className="rpg-input font-display w-full text-lg font-bold"
                  />
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ================= SUB-TAB 4: IDENTIDADE & HISTÓRIA (PÁG. 3) ================= */}
      {subTab === "historia" && (
        <section className="rpg-card space-y-5 p-6">
          <h2 className="font-display text-lg font-bold" style={{ color: "var(--accent)" }}>
            Identidade, Linhagem & Personalidade
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="font-gothic mb-1 block text-xs uppercase">Idade</label>
              <input
                type="text"
                value={sheet.bio.age ?? ""}
                onChange={(e) => updateSheet({ bio: { ...sheet.bio, age: e.target.value } })}
                placeholder="Ex: 24 anos"
                className="rpg-input w-full text-sm"
              />
            </div>
            <div>
              <label className="font-gothic mb-1 block text-xs uppercase">Altura</label>
              <input
                type="text"
                value={sheet.bio.height ?? ""}
                onChange={(e) => updateSheet({ bio: { ...sheet.bio, height: e.target.value } })}
                placeholder="Ex: 1,78m"
                className="rpg-input w-full text-sm"
              />
            </div>
            <div>
              <label className="font-gothic mb-1 block text-xs uppercase">Origem / Província</label>
              <input
                type="text"
                value={sheet.bio.origin ?? ""}
                onChange={(e) => updateSheet({ bio: { ...sheet.bio, origin: e.target.value } })}
                placeholder="Ex: Arvandor, Lynmare..."
                className="rpg-input w-full text-sm"
              />
            </div>
            <div>
              <label className="font-gothic mb-1 block text-xs uppercase">Elemento</label>
              <input
                type="text"
                readOnly
                value={elementDisplay?.label ?? "Desperta no Nível 50"}
                className="rpg-input w-full text-sm opacity-80"
                title="Definido pela raça inata ou no Modo de Edição ao atingir Nível 50+"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="font-gothic mb-1 block text-xs uppercase">Casa / Clã</label>
              <select
                value={sheet.bio.houseOrClan}
                onChange={(e) =>
                  updateSheet({ bio: { ...sheet.bio, houseOrClan: e.target.value } })
                }
                className="rpg-input w-full text-sm"
              >
                {NOBLE_HOUSES.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-gothic mb-1 block text-xs uppercase">Guilda / Ordem</label>
              <select
                value={sheet.bio.guild}
                onChange={(e) => updateSheet({ bio: { ...sheet.bio, guild: e.target.value } })}
                className="rpg-input w-full text-sm"
              >
                {GUILDS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-gothic mb-1 block text-xs uppercase">
                Grau de Aventureiro
              </label>
              <select
                value={sheet.bio.adventurerRank}
                onChange={(e) =>
                  updateSheet({ bio: { ...sheet.bio, adventurerRank: e.target.value } })
                }
                className="rpg-input w-full text-sm"
              >
                {ADVENTURER_RANKS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="font-gothic mb-1 block text-xs uppercase">Mês Nasc.</label>
                <select
                  value={sheet.bio.birthMonth}
                  onChange={(e) =>
                    updateSheet({ bio: { ...sheet.bio, birthMonth: e.target.value } })
                  }
                  className="rpg-input w-full text-xs"
                >
                  {EVERMERE_MONTHS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-gothic mb-1 block text-xs uppercase">Dia</label>
                <NumericInput
                  value={typeof sheet.bio.birthDay === "number" ? sheet.bio.birthDay : 1}
                  min={1}
                  max={25}
                  onCommit={(val) => updateSheet({ bio: { ...sheet.bio, birthDay: val } })}
                  className="rpg-input w-full text-xs"
                />
              </div>
            </div>
          </div>

          {race.hasWingColor && (
            <div className="max-w-sm">
              <label className="font-gothic mb-1 block text-xs uppercase">
                Cor da Asa (Dragoriano)
              </label>
              <select
                value={sheet.bio.wingColor || DRAGORIANO_WING_COLORS[0]}
                onChange={(e) => {
                  const nextWing = e.target.value;
                  const nextDragElement = getInnateRacialElement("dragoriano", nextWing);
                  const keepAwakenedProhibited =
                    sheet.level >= 50 &&
                    (sheet.element === "indizivel" || sheet.element === "ruptura");
                  updateSheet({
                    bio: { ...sheet.bio, wingColor: nextWing },
                    ...(keepAwakenedProhibited
                      ? {}
                      : { element: nextDragElement?.elementId ?? null }),
                  });
                }}
                className="rpg-input w-full text-sm"
              >
                {DRAGORIANO_WING_COLORS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
              {innateElement && (
                <p className="mt-1.5 text-xs" style={{ color: "var(--text-secondary)" }}>
                  Elemento atual:{" "}
                  <strong style={{ color: "var(--accent)" }}>{innateElement.label}</strong> —
                  definido pela cor das asas (inclusive cores metálicas, sem vantagem ou desvantagem
                  contra elementos da Septarquia).
                </p>
              )}
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {(
              [
                { key: "appearance", label: "Aparência Física" },
                { key: "personality", label: "Personalidade" },
                { key: "past", label: "Passado & Origens" },
                { key: "goal", label: "Objetivo Principal" },
                { key: "fear", label: "Medo / Fraqueza" },
                { key: "quirk", label: "Mania / Costume" },
              ] as const
            ).map((field) => (
              <div key={field.key}>
                <label
                  className="font-gothic mb-1 block text-xs uppercase"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {field.label}
                </label>
                <textarea
                  rows={3}
                  value={sheet.bio[field.key]}
                  onChange={(e) =>
                    updateSheet({ bio: { ...sheet.bio, [field.key]: e.target.value } })
                  }
                  className="rpg-input w-full text-sm"
                />
              </div>
            ))}
          </div>

          <div>
            <label
              className="font-gothic mb-1 block text-xs uppercase"
              style={{ color: "var(--text-secondary)" }}
            >
              Anotações da Campanha
            </label>
            <textarea
              rows={4}
              value={sheet.bio.notes}
              onChange={(e) => updateSheet({ bio: { ...sheet.bio, notes: e.target.value } })}
              placeholder="Contatos, pistas, dívidas, diário de viagem..."
              className="rpg-input w-full text-sm"
            />
          </div>
        </section>
      )}

      {/* ================= SUB-TAB 5: ALMAS & SERVOS (NECROMANTE) ================= */}
      {subTab === "almas" && sheet.classId === "necromante" && (
        <NecromancerSoulsPanel
          souls={sheet.necromancerSouls ?? []}
          allCharacters={allCharacters}
          onRoll={pushRoll}
          onChangeSouls={(next) => updateSheet({ necromancerSouls: next })}
        />
      )}

      {/* Catalog Modal */}
      <CatalogPickerModal
        kind={pickerKind}
        archetypeId={sheet.archetypeId}
        sheet={sheet}
        skillRows={skillRows}
        onClose={() => setPickerKind(null)}
        onAddWeapon={(w) => {
          if (!canAddWeaponCategory(sheet.weapons, w.category, w.slots).allowed) return;
          updateSheet({ weapons: [...sheet.weapons, w] });
        }}
        onAddSpell={(s) => updateSheet({ spells: [...sheet.spells, s] })}
        onAddItem={handleAddItem}
        onAddAbility={(ab) => updateSheet({ abilities: [...sheet.abilities, ab] })}
      />

      <ConfirmDeleteModal
        open={Boolean(confirmDelete)}
        title={confirmDelete?.title}
        message={confirmDelete?.message ?? ""}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          confirmDelete?.onConfirm();
          setConfirmDelete(null);
        }}
      />
    </div>
  );
}
