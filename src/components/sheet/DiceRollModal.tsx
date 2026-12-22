import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Dices, Flame, Sparkles, Swords, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { SpellEntry, WeaponEntry } from "../../types/rpg";
import { sanitizeSpellDisplayText } from "../../utils/calculations";
import {
  type DiceRollResult,
  extractSpellDiceAction,
  isSpellCatalystWeapon,
  parseCritMultiplier,
  type SpellDiceAction,
} from "../../utils/diceRoller";
import {
  renderSanctuary3DTrayHtml,
  SANCTUARY_3D_DICE_CSS,
  type Sanctuary3DDieSpec,
} from "../../vendor/sanctuary-dice/sanctuary3dRenderer";
import { MOTION_EASE } from "../ui/MotionPrimitives";

interface DiceRollModalProps {
  open: boolean;
  rollHistory: DiceRollResult[];
  weapons: WeaponEntry[];
  spells?: SpellEntry[];
  onRollDamage: (weapon: WeaponEntry, isCrit: boolean) => void;
  onRollCatalystSpell?: (
    weapon: WeaponEntry,
    spell: SpellEntry,
    action: SpellDiceAction,
    isCrit: boolean,
  ) => void;
  onClearHistory: () => void;
  onClose: () => void;
}

export function DiceRollModal({
  open,
  rollHistory,
  weapons,
  spells = [],
  onRollDamage,
  onRollCatalystSpell,
  onClearHistory,
  onClose,
}: DiceRollModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const latest = rollHistory[0];
  const [revealedRollId, setRevealedRollId] = useState<string | null>(null);
  const latestId = latest?.id ?? null;
  const latestTermCount = latest?.terms.length ?? 0;

  const isRolling = Boolean(
    open && latestId && !prefersReducedMotion && latestTermCount > 0 && revealedRollId !== latestId,
  );

  const trayHtml = useMemo(() => {
    if (!latest) return "";
    const specs: Sanctuary3DDieSpec[] = [];
    for (const term of latest.terms) {
      for (const val of term.rolls) {
        specs.push({
          sides: term.sides,
          value: val,
          sign: term.sign,
          isCrit: term.sides === 20 && latest.isCrit && val === latest.naturalD20,
          isFumble: term.sides === 20 && latest.isFumble && val === 1,
        });
      }
    }
    return renderSanctuary3DTrayHtml(specs, latest.id);
  }, [latest]);

  useEffect(() => {
    if (!open || !latestId) {
      return;
    }
    if (prefersReducedMotion || latestTermCount === 0) {
      setRevealedRollId(latestId);
      return;
    }

    const timer = window.setTimeout(() => {
      setRevealedRollId(latestId);
    }, 3000);

    return () => {
      window.clearTimeout(timer);
    };
  }, [open, latestId, prefersReducedMotion, latestTermCount]);

  const attackWeapon =
    latest && latest.category === "ataque" && latest.weaponId
      ? weapons.find((w) => w.id === latest.weaponId)
      : undefined;
  const isCatalystAttack = attackWeapon ? isSpellCatalystWeapon(attackWeapon) : false;

  const catalystSpells = useMemo(
    () =>
      spells
        .map((spell) => ({ spell, action: extractSpellDiceAction(spell.description) }))
        .filter((item): item is { spell: SpellEntry; action: SpellDiceAction } =>
          Boolean(item.action),
        ),
    [spells],
  );

  const [selectedCatalystSpellId, setSelectedCatalystSpellId] = useState<string>("");

  useEffect(() => {
    if (!open || !latestId || !attackWeapon || !isCatalystAttack) return;
    const preferred =
      catalystSpells.find((item) => item.spell.id === attackWeapon.linkedSpellId) ??
      catalystSpells[0];
    setSelectedCatalystSpellId(preferred?.spell.id ?? "");
  }, [open, latestId, attackWeapon, isCatalystAttack, catalystSpells]);

  const activeCatalystChoice =
    catalystSpells.find((item) => item.spell.id === selectedCatalystSpellId) ?? catalystSpells[0];

  return (
    <AnimatePresence>
      {open && latest && (
        <motion.div
          key="dice-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Resultado da Rolagem"
          data-testid="dice-roll-panel"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <motion.div
            key="dice-modal-card"
            aria-live="polite"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.2, ease: MOTION_EASE }}
            className="rpg-card max-h-[90dvh] w-full max-w-lg space-y-4 overflow-y-auto p-5 shadow-2xl"
            style={{
              borderColor: isRolling
                ? "var(--accent)"
                : latest.isCrit || latest.category === "cura"
                  ? "var(--success)"
                  : latest.isFumble
                    ? "var(--danger)"
                    : "var(--border-strong)",
              borderTop: "3px solid var(--accent)",
            }}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Dices size={20} style={{ color: "var(--accent)" }} aria-hidden="true" />
                <div>
                  <h3 className="font-display text-base font-bold">{latest.label}</h3>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span
                      className="rounded px-2 py-0.5 text-xs font-semibold"
                      style={{
                        backgroundColor: "var(--bg-input)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {latest.formula}
                    </span>
                    {!isRolling && latest.isCrit && (
                      <span
                        className="rounded px-2 py-0.5 text-xs font-bold"
                        style={{
                          backgroundColor: "var(--success-soft)",
                          color: "var(--success)",
                        }}
                      >
                        CRÍTICO!
                      </span>
                    )}
                    {!isRolling && latest.isFumble && (
                      <span
                        className="rounded px-2 py-0.5 text-xs font-bold"
                        style={{ backgroundColor: "var(--hp-soft)", color: "var(--danger)" }}
                      >
                        FALHA CRÍTICA (1)
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <motion.div
                  initial={false}
                  animate={{
                    opacity: isRolling ? 0.25 : 1,
                    scale: prefersReducedMotion ? 1 : isRolling ? 0.92 : 1,
                  }}
                  transition={{ duration: 0.22, ease: MOTION_EASE }}
                  className="font-display shrink-0 rounded-md border px-3.5 py-1.5 text-2xl font-bold"
                  style={{
                    borderColor:
                      latest.isCrit || latest.category === "cura"
                        ? "var(--success)"
                        : latest.isFumble
                          ? "var(--danger)"
                          : "var(--accent)",
                    backgroundColor:
                      latest.isCrit || latest.category === "cura"
                        ? "var(--success-soft)"
                        : latest.isFumble
                          ? "var(--hp-soft)"
                          : "var(--accent-soft)",
                    color:
                      latest.isCrit || latest.category === "cura"
                        ? "var(--success)"
                        : latest.isFumble
                          ? "var(--danger)"
                          : "var(--accent)",
                  }}
                >
                  {isRolling
                    ? "..."
                    : latest.terms.length === 0 && latest.flatModifier === 0
                      ? "—"
                      : latest.total}
                </motion.div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Fechar pop-up"
                  className="rpg-btn-secondary flex min-h-[44px] min-w-[44px] items-center justify-center !p-0"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* 3D Sanctuary Dice Stage (sempre montado para animação 3D pousar nas faces) */}
            {trayHtml && (
              <div>
                <style>{SANCTUARY_3D_DICE_CSS}</style>
                {/* biome-ignore lint/security/noDangerouslySetInnerHtml: deterministic SVG/CSS 3D dice markup with numeric values only */}
                <div key={latest.id} dangerouslySetInnerHTML={{ __html: trayHtml }} />
              </div>
            )}

            {/* Result Breakdown */}
            {isRolling ? (
              <div className="py-1 text-center">
                <span
                  className="font-gothic text-xs uppercase tracking-widest"
                  style={{ color: "var(--accent)" }}
                >
                  Rolando dados 3D...
                </span>
              </div>
            ) : (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, ease: MOTION_EASE }}
                className="space-y-4"
              >
                <div
                  className="flex flex-wrap items-center gap-1.5 rounded-md border p-2.5 text-xs"
                  style={{
                    borderColor: "var(--border-subtle)",
                    backgroundColor: "var(--bg-surface)",
                    color: "var(--text-secondary)",
                  }}
                >
                  {latest.terms.map((t, idx) => (
                    <span
                      key={`${latest.id}-t-${idx}`}
                      className="rounded px-2 py-0.5 text-xs font-medium"
                      style={{ backgroundColor: "var(--bg-input)" }}
                    >
                      {t.sign < 0 ? "-" : idx > 0 ? "+" : ""}
                      {t.count}d{t.sides}: [{t.rolls.join(", ")}]
                    </span>
                  ))}
                  {latest.flatModifier !== 0 && (
                    <span
                      className="rounded px-2 py-0.5 text-xs font-medium"
                      style={{ backgroundColor: "var(--bg-input)" }}
                    >
                      {latest.flatModifier > 0 ? `+${latest.flatModifier}` : latest.flatModifier}
                    </span>
                  )}
                  {latest.note && (
                    <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                      {latest.terms.length > 0 || latest.flatModifier !== 0 ? "• " : ""}
                      {latest.note}
                    </span>
                  )}
                </div>

                {attackWeapon && !isCatalystAttack && (
                  <div
                    className="space-y-1.5 rounded-md border p-3"
                    style={{
                      borderColor: "var(--border-subtle)",
                      backgroundColor: "var(--bg-elevated)",
                    }}
                  >
                    <p
                      className="text-[11px] font-semibold uppercase"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Rolar Dano da Arma ({attackWeapon.name})
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => onRollDamage(attackWeapon, false)}
                        className="rpg-btn-secondary flex min-h-[44px] items-center justify-center gap-1.5 text-xs"
                      >
                        <Swords size={14} /> Dano Normal
                      </button>
                      <button
                        type="button"
                        onClick={() => onRollDamage(attackWeapon, true)}
                        className="rpg-btn-primary flex min-h-[44px] items-center justify-center gap-1.5 text-xs"
                      >
                        <Flame size={14} /> Dano Crítico ({parseCritMultiplier(attackWeapon.crit)}x)
                      </button>
                    </div>
                  </div>
                )}

                {attackWeapon && isCatalystAttack && (
                  <div
                    className="space-y-2 rounded-md border p-3"
                    style={{
                      borderColor: "var(--border-subtle)",
                      backgroundColor: "var(--bg-elevated)",
                    }}
                    data-testid="catalyst-spell-roll-box"
                  >
                    <p
                      className="flex items-center gap-1.5 text-[11px] font-semibold uppercase"
                      style={{ color: "var(--accent)" }}
                    >
                      <Sparkles size={13} /> Feitiço de Dano / Cura ({attackWeapon.name} •{" "}
                      {attackWeapon.damage})
                    </p>
                    {catalystSpells.length === 0 ? (
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                        Adicione um feitiço de Dano ou Cura no Grimório para rolar com{" "}
                        {attackWeapon.name}.
                      </p>
                    ) : (
                      <>
                        <select
                          value={activeCatalystChoice?.spell.id ?? ""}
                          onChange={(e) => setSelectedCatalystSpellId(e.target.value)}
                          aria-label={`Selecionar feitiço para ${attackWeapon.name}`}
                          className="rpg-input w-full !py-1.5 text-xs"
                        >
                          {catalystSpells.map(({ spell, action }) => (
                            <option key={spell.id} value={spell.id}>
                              [{action.kind === "cura" ? "Cura" : "Dano"}]{" "}
                              {sanitizeSpellDisplayText(spell.name)} ({action.expression})
                            </option>
                          ))}
                        </select>
                        {activeCatalystChoice && onRollCatalystSpell && (
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <button
                              type="button"
                              onClick={() =>
                                onRollCatalystSpell(
                                  attackWeapon,
                                  activeCatalystChoice.spell,
                                  activeCatalystChoice.action,
                                  false,
                                )
                              }
                              className="rpg-btn-secondary flex min-h-[44px] items-center justify-center gap-1.5 text-xs"
                            >
                              <Sparkles size={14} />{" "}
                              {activeCatalystChoice.action.kind === "cura"
                                ? "Cura Normal"
                                : "Dano Normal"}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onRollCatalystSpell(
                                  attackWeapon,
                                  activeCatalystChoice.spell,
                                  activeCatalystChoice.action,
                                  true,
                                )
                              }
                              className="rpg-btn-primary flex min-h-[44px] items-center justify-center gap-1.5 text-xs"
                            >
                              <Flame size={14} />{" "}
                              {activeCatalystChoice.action.kind === "cura"
                                ? `Cura Crítica (${parseCritMultiplier(attackWeapon.crit)}x)`
                                : `Dano Crítico (${parseCritMultiplier(attackWeapon.crit)}x)`}
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {rollHistory.length > 1 && (
                  <div
                    className="max-h-28 space-y-1 overflow-y-auto border-t pt-2 text-[11px]"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <div className="font-semibold uppercase" style={{ color: "var(--text-muted)" }}>
                      Histórico Recente
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {rollHistory.slice(1).map((item) => (
                        <span
                          key={item.id}
                          className="rounded px-2 py-0.5"
                          style={{
                            backgroundColor: "var(--bg-surface)",
                            color: "var(--text-muted)",
                          }}
                        >
                          {item.label}: <strong>{item.total}</strong> ({item.formula})
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* Footer (always visible; closes ONLY on "Fechar") */}
            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              {rollHistory.length > 1 && (
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="rpg-btn-secondary min-h-[44px] !px-3.5 !py-2 text-xs"
                >
                  Limpar Histórico
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="rpg-btn-primary min-h-[44px] !px-5 !py-2 text-xs"
              >
                Fechar
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
