import {
  Dices,
  Flame,
  Ghost,
  Heart,
  Minus,
  PawPrint,
  Plus,
  RotateCcw,
  Sparkles,
  Swords,
  Trash2,
} from "lucide-react";
import type React from "react";
import { useState } from "react";
import { DRUID_WILD_SHAPES, FEITICEIRO_CLASS_TESTS } from "../../data/rules";
import { makeUuid } from "../../services/dataService";
import type { CharacterSheet, DruidFormId, NecromancerSoul } from "../../types/rpg";
import type { ComputedSkillRow } from "../../utils/calculations";
import { type DiceRollResult, rollCustomTest } from "../../utils/diceRoller";
import { ConfirmDeleteModal } from "../ui/ConfirmDeleteModal";

interface FeiticeiroClassPanelProps {
  sheet: CharacterSheet;
  skillRows: ComputedSkillRow[];
  onChange: (patch: Partial<CharacterSheet>) => void;
  onRoll: (result: DiceRollResult) => void;
}

function getSpellTestExpression(skillRows: ComputedSkillRow[]): {
  expr: string;
  blocked: boolean;
} {
  const spellRow = skillRows.find((s) => s.id === "feitico");
  if (!spellRow || spellRow.blockedByTraining) {
    return { expr: "1d20", blocked: true };
  }
  const bonus =
    spellRow.displayDice && spellRow.displayDice !== "Sem bônus" ? spellRow.displayDice.trim() : "";
  if (!bonus) return { expr: "1d20", blocked: false };
  return {
    expr: bonus.startsWith("-") ? `1d20 ${bonus}` : `1d20 + ${bonus}`,
    blocked: false,
  };
}

export function FeiticeiroClassPanel({
  sheet,
  skillRows,
  onChange,
  onRoll,
}: FeiticeiroClassPanelProps) {
  const classKey = sheet.classId as keyof typeof FEITICEIRO_CLASS_TESTS;
  const classTest = FEITICEIRO_CLASS_TESTS[classKey];
  if (!classTest) return null;

  const spellTest = getSpellTestExpression(skillRows);
  const activeDruidForm =
    sheet.classId === "druida" && sheet.druidActiveForm
      ? DRUID_WILD_SHAPES.find((f) => f.id === sheet.druidActiveForm?.formId)
      : undefined;

  const handleRollUniqueTest = (extraNote?: string) => {
    const res = rollCustomTest({
      label: classTest.testName,
      expression: spellTest.expr,
      category: "pericia",
      note: [
        `${classTest.gdLabel} • Custo: ${classTest.mnCostLabel}`,
        spellTest.blocked ? "Atenção: perícia Feitiço sem treinamento na ficha." : undefined,
        extraNote,
      ]
        .filter(Boolean)
        .join(" — "),
    });
    onRoll(res);
  };

  const handleActivateDruidForm = (formId: DruidFormId) => {
    const form = DRUID_WILD_SHAPES.find((f) => f.id === formId);
    if (!form) return;
    handleRollUniqueTest(`Forma Selvagem: ${form.name} (${form.mnCost} MN)`);
    onChange({
      druidActiveForm: {
        formId: form.id,
        hpCurrent: form.hp,
      },
    });
  };

  return (
    <div
      className="mb-4 space-y-3 rounded-xl border p-4"
      style={{
        borderColor: "var(--border-strong)",
        backgroundColor: "var(--bg-surface-2)",
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-sm font-bold" style={{ color: "var(--accent)" }}>
              <Sparkles size={14} className="mr-1 inline" />
              {classTest.testName}
            </span>
            <span
              className="rounded px-2 py-0.5 text-[10px] font-bold"
              style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
            >
              {classTest.formulaLabel}
            </span>
            <span
              className="rounded px-2 py-0.5 text-[10px] font-bold"
              style={{ backgroundColor: "var(--bg-input)", color: "var(--text-secondary)" }}
            >
              {classTest.gdLabel}
            </span>
            <span
              className="rounded px-2 py-0.5 text-[10px] font-bold"
              style={{ backgroundColor: "var(--mn-soft)", color: "var(--mn-color)" }}
            >
              {classTest.mnCostLabel}
            </span>
          </div>
          <p className="mt-1 text-xs" style={{ color: "var(--text-secondary)" }}>
            {classTest.description}
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleRollUniqueTest()}
          className="rpg-btn-primary flex shrink-0 items-center gap-1.5 text-xs"
        >
          <Dices size={14} /> Rolar {classTest.testName}
        </button>
      </div>

      {/* Encantador bonuses */}
      {classTest.bonuses && classTest.bonuses.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {classTest.bonuses.map((b) => (
            <span
              key={b}
              className="rounded-md border px-2 py-1 text-[11px] font-semibold"
              style={{
                borderColor: "var(--border-subtle)",
                backgroundColor: "var(--bg-input)",
                color: "var(--text-primary)",
              }}
            >
              {b}
            </span>
          ))}
        </div>
      )}

      {/* Druida Wild Shapes */}
      {sheet.classId === "druida" && (
        <div className="space-y-3 border-t pt-3" style={{ borderColor: "var(--border-subtle)" }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3
              className="font-gothic flex items-center gap-1.5 text-xs uppercase tracking-wider"
              style={{ color: "var(--accent)" }}
            >
              <PawPrint size={14} /> Transformações Animalescas — Druida
            </h3>
            {activeDruidForm && sheet.druidActiveForm && (
              <button
                type="button"
                onClick={() => onChange({ druidActiveForm: null })}
                className="rpg-btn-secondary flex items-center gap-1 !px-2 !py-1 text-[11px]"
              >
                <RotateCcw size={12} /> Reverter Forma
              </button>
            )}
          </div>

          {activeDruidForm && sheet.druidActiveForm && (
            <div
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
              style={{
                borderColor: "var(--success)",
                backgroundColor: "var(--success-soft)",
              }}
            >
              <div>
                <div className="font-display text-sm font-bold" style={{ color: "var(--success)" }}>
                  Forma Ativa: {activeDruidForm.name}
                </div>
                <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
                  Ataque: <strong>{activeDruidForm.attackTest}</strong> • Dano:{" "}
                  <strong>{activeDruidForm.damage}</strong>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div
                  className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold"
                  style={{ backgroundColor: "var(--hp-soft)", color: "var(--hp-color)" }}
                >
                  <Heart size={12} />
                  <button
                    type="button"
                    aria-label="Reduzir HP da forma"
                    onClick={() =>
                      onChange({
                        druidActiveForm: {
                          formId: activeDruidForm.id,
                          hpCurrent: Math.max(0, (sheet.druidActiveForm?.hpCurrent ?? 0) - 5),
                        },
                      })
                    }
                    className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded hover:bg-black/20"
                  >
                    <Minus size={14} />
                  </button>
                  <span>
                    {sheet.druidActiveForm.hpCurrent} / {activeDruidForm.hp} HP
                  </span>
                  <button
                    type="button"
                    aria-label="Aumentar HP da forma"
                    onClick={() =>
                      onChange({
                        druidActiveForm: {
                          formId: activeDruidForm.id,
                          hpCurrent: Math.min(
                            activeDruidForm.hp,
                            (sheet.druidActiveForm?.hpCurrent ?? 0) + 5,
                          ),
                        },
                      })
                    }
                    className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded hover:bg-black/20"
                  >
                    <Plus size={14} />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onRoll(
                      rollCustomTest({
                        label: `Ataque (${activeDruidForm.name})`,
                        expression: activeDruidForm.attackTest,
                        category: "ataque",
                      }),
                    )
                  }
                  className="rpg-btn-secondary flex items-center gap-1 !px-2.5 !py-1 text-xs"
                >
                  <Swords size={12} /> Ataque
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onRoll(
                      rollCustomTest({
                        label: `Dano (${activeDruidForm.name})`,
                        expression: activeDruidForm.damage,
                        category: "dano",
                      }),
                    )
                  }
                  className="rpg-btn-secondary flex items-center gap-1 !px-2.5 !py-1 text-xs"
                >
                  <Flame size={12} /> Dano
                </button>
              </div>
            </div>
          )}

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {DRUID_WILD_SHAPES.map((form) => {
              const isActive = sheet.druidActiveForm?.formId === form.id;
              return (
                <div
                  key={form.id}
                  className="flex flex-col justify-between rounded-lg border p-2.5 text-xs"
                  style={{
                    borderColor: isActive ? "var(--success)" : "var(--border-subtle)",
                    backgroundColor: "var(--bg-input)",
                  }}
                >
                  <div>
                    <div className="font-display font-bold" style={{ color: "var(--accent)" }}>
                      {form.name}
                    </div>
                    <div
                      className="mt-1 space-y-0.5 text-[11px]"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      <div>
                        HP: <strong>{form.hp}</strong> • <strong>{form.mnCost} MN</strong>
                      </div>
                      <div>
                        Atq: <code>{form.attackTest}</code>
                      </div>
                      <div>
                        Dano: <code>{form.damage}</code>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleActivateDruidForm(form.id)}
                    className={
                      isActive
                        ? "rpg-btn-primary mt-2 w-full !py-1 text-[11px]"
                        : "rpg-btn-secondary mt-2 w-full !py-1 text-[11px]"
                    }
                  >
                    {isActive ? "Forma Ativa" : "Transformar"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

interface NecromancerSoulsPanelProps {
  souls: NecromancerSoul[];
  onChangeSouls: (next: NecromancerSoul[]) => void;
}

export function NecromancerSoulsPanel({ souls, onChangeSouls }: NecromancerSoulsPanelProps) {
  const [name, setName] = useState("");
  const [tier, setTier] = useState("Servo Médio");
  const [gd, setGd] = useState("20");
  const [mnCost, setMnCost] = useState("10");
  const [hpMax, setHpMax] = useState("40");
  const [notes, setNotes] = useState("");
  const [soulToDelete, setSoulToDelete] = useState<NecromancerSoul | null>(null);

  const handleAddSoul = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const hp = Math.max(1, Number(hpMax) || 20);
    const nextSoul: NecromancerSoul = {
      id: makeUuid(),
      name: name.trim(),
      tier: tier.trim() || "Servo",
      gd: Math.max(15, Math.min(30, Number(gd) || 15)),
      mnCost: Math.max(5, Math.min(25, Number(mnCost) || 5)),
      hpMax: hp,
      hpCurrent: hp,
      summoned: false,
      notes: notes.trim() || undefined,
    };
    onChangeSouls([nextSoul, ...souls]);
    setName("");
    setNotes("");
  };

  const toggleSummon = (id: string) => {
    onChangeSouls(souls.map((s) => (s.id === id ? { ...s, summoned: !s.summoned } : s)));
  };

  const adjustHp = (id: string, delta: number) => {
    onChangeSouls(
      souls.map((s) =>
        s.id === id ? { ...s, hpCurrent: Math.max(0, Math.min(s.hpMax, s.hpCurrent + delta)) } : s,
      ),
    );
  };

  const removeSoul = (id: string) => {
    onChangeSouls(souls.filter((s) => s.id !== id));
  };

  const summonedCount = souls.filter((s) => s.summoned).length;

  return (
    <section className="rpg-card space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            className="font-display flex items-center gap-2 text-lg font-bold"
            style={{ color: "var(--accent)" }}
          >
            <Ghost size={18} /> Grimório de Almas & Servos ({souls.length})
          </h2>
          <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
            Armazene almas capturadas com o Teste de Necromancia (GD 15–30 • 5–25 MN) e invoque-as
            quando precisar. Invocadas agora: <strong>{summonedCount}</strong>.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleAddSoul}
        className="grid gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-6"
        style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface-2)" }}
      >
        <div className="lg:col-span-2">
          <label className="font-gothic mb-1 block text-[11px] uppercase">
            Nome da Alma / Servo
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Ex: Guerreiro Caído, Lobo Espectral..."
            className="rpg-input w-full text-xs"
          />
        </div>
        <div>
          <label className="font-gothic mb-1 block text-[11px] uppercase">Porte / Tipo</label>
          <input
            value={tier}
            onChange={(e) => setTier(e.target.value)}
            placeholder="Pequeno, Médio, Grande"
            className="rpg-input w-full text-xs"
          />
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <div>
            <label className="font-gothic mb-1 block text-[10px] uppercase">GD</label>
            <input
              type="number"
              min={15}
              max={30}
              value={gd}
              onChange={(e) => setGd(e.target.value)}
              className="rpg-input w-full text-xs"
            />
          </div>
          <div>
            <label className="font-gothic mb-1 block text-[10px] uppercase">MN</label>
            <input
              type="number"
              min={5}
              max={25}
              value={mnCost}
              onChange={(e) => setMnCost(e.target.value)}
              className="rpg-input w-full text-xs"
            />
          </div>
          <div>
            <label className="font-gothic mb-1 block text-[10px] uppercase">HP</label>
            <input
              type="number"
              min={1}
              value={hpMax}
              onChange={(e) => setHpMax(e.target.value)}
              className="rpg-input w-full text-xs"
            />
          </div>
        </div>
        <div>
          <label className="font-gothic mb-1 block text-[11px] uppercase">Notas / Golpes</label>
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ataque, habilidades..."
            className="rpg-input w-full text-xs"
          />
        </div>
        <div className="flex items-end">
          <button type="submit" className="rpg-btn-primary w-full text-xs">
            <Plus size={14} className="mr-1 inline" /> Armazenar Alma
          </button>
        </div>
      </form>

      {souls.length === 0 ? (
        <p className="py-6 text-center text-sm" style={{ color: "var(--text-muted)" }}>
          Nenhuma alma armazenada ainda. Use o formulário acima após vencer um inimigo com o Teste
          de Necromancia.
        </p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {souls.map((soul) => (
            <div
              key={soul.id}
              className="rpg-card-elevated flex flex-col justify-between gap-3 p-4"
              style={{
                borderColor: soul.summoned ? "var(--accent)" : "var(--border-subtle)",
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-bold">{soul.name}</span>
                    <span
                      className="rounded px-2 py-0.5 text-[10px] font-bold"
                      style={{
                        backgroundColor: soul.summoned ? "var(--success-soft)" : "var(--bg-input)",
                        color: soul.summoned ? "var(--success)" : "var(--text-muted)",
                      }}
                    >
                      {soul.summoned ? "Invocada em Cena" : "Armazenada"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs" style={{ color: "var(--text-secondary)" }}>
                    {soul.tier} • GD {soul.gd} • Custo {soul.mnCost} MN
                  </p>
                  {soul.notes && (
                    <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
                      {soul.notes}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setSoulToDelete(soul)}
                  className="rpg-btn-secondary shrink-0 !p-1.5 text-xs"
                  aria-label={`Remover alma ${soul.name}`}
                  style={{ color: "var(--danger)" }}
                >
                  <Trash2 size={13} />
                </button>
              </div>

              <div
                className="flex flex-wrap items-center justify-between gap-2 border-t pt-2.5"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <div
                  className="flex items-center gap-1.5 text-xs font-bold"
                  style={{ color: "var(--hp-color)" }}
                >
                  <Heart size={13} />
                  <button
                    type="button"
                    onClick={() => adjustHp(soul.id, -5)}
                    className="rpg-btn-secondary !px-1.5 !py-0.5 text-xs"
                    aria-label="Reduzir HP do servo"
                  >
                    -5
                  </button>
                  <span>
                    {soul.hpCurrent} / {soul.hpMax} HP
                  </span>
                  <button
                    type="button"
                    onClick={() => adjustHp(soul.id, 5)}
                    className="rpg-btn-secondary !px-1.5 !py-0.5 text-xs"
                    aria-label="Aumentar HP do servo"
                  >
                    +5
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => toggleSummon(soul.id)}
                  className={
                    soul.summoned
                      ? "rpg-btn-secondary !px-3 !py-1 text-xs"
                      : "rpg-btn-primary !px-3 !py-1 text-xs"
                  }
                >
                  {soul.summoned ? "Guardar na Reserva" : "Invocar Servo"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDeleteModal
        open={Boolean(soulToDelete)}
        title="Libertar / Excluir Alma"
        message={`Remover a alma armazenada "${soulToDelete?.name ?? ""}" do seu grimório?`}
        confirmLabel="Remover Alma"
        onCancel={() => setSoulToDelete(null)}
        onConfirm={() => {
          if (soulToDelete) {
            removeSoul(soulToDelete.id);
            setSoulToDelete(null);
          }
        }}
      />
    </section>
  );
}
