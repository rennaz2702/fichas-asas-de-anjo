import { BookOpen, Edit3, Flame, Heart, Plus, Shield, Swords, Trash2 } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { BESTIARY_PRESETS } from "../../data/bestiary";
import { ATTRIBUTE_LIST } from "../../data/rules";
import type { AttributeKey, GmNpcAttack, GmNpcEntry } from "../../types/rpg";
import { ConfirmDeleteModal } from "../ui/ConfirmDeleteModal";

interface GmNpcBestiaryPanelProps {
  userId: string;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function createEmptyAttributes(): Record<AttributeKey, number> {
  return { FOR: 0, DES: 0, MAG: 0, VIT: 0, INT: 0, CAR: 0 };
}

function createEmptyAttack(): GmNpcAttack {
  return {
    id: makeId("atk"),
    name: "",
    attackTest: "1d20 + Violência",
    damage: "1d6",
  };
}

export function GmNpcBestiaryPanel({ userId }: GmNpcBestiaryPanelProps) {
  const storageKey = `asas_gm_npcs_${userId}`;

  const [entries, setEntries] = useState<GmNpcEntry[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as GmNpcEntry[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      setEntries(raw ? (JSON.parse(raw) as GmNpcEntry[]) : []);
    } catch {
      setEntries([]);
    }
    setEditingId(null);
    setSelectedPresetId("");
    setName("");
    setKind("NPC");
    setEpText("");
    setHpMax(50);
    setMnMax(30);
    setAttributes(createEmptyAttributes());
    setAttacks([createEmptyAttack()]);
  }, [storageKey]);

  const persistEntries = (next: GmNpcEntry[]) => {
    setEntries(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  };

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedPresetId, setSelectedPresetId] = useState<string>("");
  const [name, setName] = useState("");
  const [kind, setKind] = useState<GmNpcEntry["kind"]>("NPC");
  const [epText, setEpText] = useState("");
  const [hpMax, setHpMax] = useState(50);
  const [mnMax, setMnMax] = useState(30);
  const [attributes, setAttributes] = useState<Record<AttributeKey, number>>(createEmptyAttributes);
  const [attacks, setAttacks] = useState<GmNpcAttack[]>([createEmptyAttack()]);
  const [confirmDelete, setConfirmDelete] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setSelectedPresetId("");
    setName("");
    setKind("NPC");
    setEpText("");
    setHpMax(50);
    setMnMax(30);
    setAttributes(createEmptyAttributes());
    setAttacks([createEmptyAttack()]);
  };

  const handleApplyPreset = (presetId: string) => {
    setSelectedPresetId(presetId);
    if (!presetId) {
      if (!editingId) resetForm();
      return;
    }
    const preset = BESTIARY_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setName(preset.name);
    setKind("Criatura");
    setEpText(String(preset.ep));
    setHpMax(preset.hpMax);
    setMnMax(preset.mnMax);
    setAttributes({ ...preset.attributes });
    setAttacks(
      preset.attacks.map((a) => ({
        id: makeId("atk"),
        name: a.name,
        attackTest: a.attackTest,
        damage: a.damage,
      })),
    );
  };

  const handleSaveEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;
    const parsedEp = epText.trim() !== "" ? Math.max(0, Number.parseInt(epText, 10) || 0) : null;
    const cleanHpMax = Math.max(1, Math.floor(hpMax) || 1);
    const cleanMnMax = Math.max(0, Math.floor(mnMax) || 0);
    const cleanAttacks = attacks
      .filter((a) => a.name.trim().length > 0)
      .map((a) => ({
        ...a,
        name: a.name.trim(),
        attackTest: a.attackTest.trim() || "1d20 + Violência",
        damage: a.damage.trim() || "1d6",
      }));

    if (editingId) {
      const updated = entries.map((item) =>
        item.id === editingId
          ? {
              ...item,
              name: trimmedName,
              kind,
              ep: parsedEp,
              hpMax: cleanHpMax,
              hpCurrent: Math.min(item.hpCurrent, cleanHpMax),
              mnMax: cleanMnMax,
              mnCurrent: Math.min(item.mnCurrent, cleanMnMax),
              attributes: { ...attributes },
              attacks: cleanAttacks,
              updatedAt: new Date().toISOString(),
            }
          : item,
      );
      persistEntries(updated);
    } else {
      const created: GmNpcEntry = {
        id: makeId("npc"),
        name: trimmedName,
        kind,
        ep: parsedEp,
        hpCurrent: cleanHpMax,
        hpMax: cleanHpMax,
        mnCurrent: cleanMnMax,
        mnMax: cleanMnMax,
        attributes: { ...attributes },
        attacks: cleanAttacks,
        updatedAt: new Date().toISOString(),
      };
      persistEntries([created, ...entries]);
    }
    resetForm();
  };

  const handleEditEntry = (entry: GmNpcEntry) => {
    setEditingId(entry.id);
    setSelectedPresetId("");
    setName(entry.name);
    setKind(entry.kind);
    setEpText(entry.ep !== null ? String(entry.ep) : "");
    setHpMax(entry.hpMax);
    setMnMax(entry.mnMax);
    setAttributes({ ...entry.attributes });
    setAttacks(
      entry.attacks.length > 0 ? entry.attacks.map((a) => ({ ...a })) : [createEmptyAttack()],
    );
  };

  const adjustNpcVital = (id: string, field: "hpCurrent" | "mnCurrent", delta: number) => {
    persistEntries(
      entries.map((entry) => {
        if (entry.id !== id) return entry;
        const maxVal = field === "hpCurrent" ? entry.hpMax : entry.mnMax;
        return {
          ...entry,
          [field]: Math.max(0, Math.min(maxVal + 50, entry[field] + delta)),
        };
      }),
    );
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Left: Summary Sheet Creator / Bestiary Loader */}
      <section className="rpg-card space-y-4 p-5 lg:col-span-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen size={18} style={{ color: "var(--accent)" }} />
            <h2 className="font-display text-lg font-bold">
              {editingId ? "Editar Ficha Resumida" : "Nova Ficha Resumida"}
            </h2>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rpg-btn-secondary !px-2.5 !py-1 text-xs"
            >
              Cancelar
            </button>
          )}
        </div>

        <div>
          <label
            htmlFor="bestiary-preset-select"
            className="font-gothic mb-1 block text-xs uppercase"
            style={{ color: "var(--accent)" }}
          >
            Importar do Bestiário Oficial ({BESTIARY_PRESETS.length} criaturas)
          </label>
          <select
            id="bestiary-preset-select"
            aria-label="Criatura do Bestiário"
            value={selectedPresetId}
            onChange={(e) => handleApplyPreset(e.target.value)}
            className="rpg-input w-full text-xs"
          >
            <option value="">-- Criar NPC / Inimigo personalizado --</option>
            {BESTIARY_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (EP {p.ep} • HP {p.hpMax} • MN {p.mnMax})
              </option>
            ))}
          </select>
        </div>

        <form onSubmit={handleSaveEntry} className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="npc-name-input"
                className="mb-1 block text-[10px] font-semibold uppercase"
                style={{ color: "var(--text-muted)" }}
              >
                Nome
              </label>
              <input
                id="npc-name-input"
                aria-label="Nome do Ser"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Nereth, Capitão da Guarda..."
                className="rpg-input w-full !py-1.5 text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="npc-kind-select"
                className="mb-1 block text-[10px] font-semibold uppercase"
                style={{ color: "var(--text-muted)" }}
              >
                Tipo
              </label>
              <select
                id="npc-kind-select"
                aria-label="Tipo do Ser"
                value={kind}
                onChange={(e) => setKind(e.target.value as GmNpcEntry["kind"])}
                className="rpg-input w-full !py-1.5 text-xs"
              >
                <option value="NPC">NPC</option>
                <option value="Criatura">Criatura</option>
                <option value="Inimigo">Inimigo</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label
                htmlFor="npc-ep-input"
                className="mb-1 block text-[10px] font-semibold uppercase"
                style={{ color: "var(--text-muted)" }}
              >
                EP (Opcional)
              </label>
              <input
                id="npc-ep-input"
                aria-label="EP"
                type="number"
                min={0}
                value={epText}
                onChange={(e) => setEpText(e.target.value)}
                placeholder="Ex: 60"
                className="rpg-input w-full !py-1.5 text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="npc-hp-input"
                className="mb-1 block text-[10px] font-semibold uppercase"
                style={{ color: "var(--hp-color)" }}
              >
                HP Máximo
              </label>
              <input
                id="npc-hp-input"
                aria-label="HP Máximo NPC"
                type="number"
                min={1}
                required
                value={hpMax}
                onChange={(e) => setHpMax(Number(e.target.value))}
                className="rpg-input w-full !py-1.5 text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="npc-mn-input"
                className="mb-1 block text-[10px] font-semibold uppercase"
                style={{ color: "var(--mn-color)" }}
              >
                MN Máxima
              </label>
              <input
                id="npc-mn-input"
                aria-label="MN Máxima NPC"
                type="number"
                min={0}
                required
                value={mnMax}
                onChange={(e) => setMnMax(Number(e.target.value))}
                className="rpg-input w-full !py-1.5 text-xs"
              />
            </div>
          </div>

          <div>
            <span
              className="mb-1 block text-[10px] font-semibold uppercase"
              style={{ color: "var(--text-muted)" }}
            >
              Atributos
            </span>
            <div className="grid grid-cols-6 gap-1.5">
              {ATTRIBUTE_LIST.map((attr) => (
                <div key={attr.key} className="text-center">
                  <label
                    htmlFor={`npc-attr-${attr.key}`}
                    className="block text-[10px] font-bold"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {attr.key}
                  </label>
                  <input
                    id={`npc-attr-${attr.key}`}
                    aria-label={`Atributo ${attr.key}`}
                    type="number"
                    value={attributes[attr.key]}
                    onChange={(e) =>
                      setAttributes({
                        ...attributes,
                        [attr.key]: Number.parseInt(e.target.value, 10) || 0,
                      })
                    }
                    className="rpg-input w-full !px-1 !py-1 text-center text-xs font-bold"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span
                className="text-[10px] font-semibold uppercase"
                style={{ color: "var(--text-muted)" }}
              >
                Golpes & Ataques
              </span>
              <button
                type="button"
                onClick={() => setAttacks((prev) => [...prev, createEmptyAttack()])}
                className="rpg-btn-secondary flex items-center gap-1 !px-2 !py-0.5 text-[11px]"
              >
                <Plus size={12} /> Golpe
              </button>
            </div>
            {attacks.map((atk, idx) => (
              <div key={atk.id} className="rpg-card-elevated grid gap-1.5 p-2 sm:grid-cols-12">
                <input
                  type="text"
                  aria-label={`Nome do golpe ${idx + 1}`}
                  placeholder="Nome do golpe"
                  value={atk.name}
                  onChange={(e) =>
                    setAttacks((prev) =>
                      prev.map((x) => (x.id === atk.id ? { ...x, name: e.target.value } : x)),
                    )
                  }
                  className="rpg-input !py-1 text-xs sm:col-span-4"
                />
                <input
                  type="text"
                  aria-label={`Teste do golpe ${idx + 1}`}
                  placeholder="1d20 + Violência"
                  value={atk.attackTest}
                  onChange={(e) =>
                    setAttacks((prev) =>
                      prev.map((x) => (x.id === atk.id ? { ...x, attackTest: e.target.value } : x)),
                    )
                  }
                  className="rpg-input !py-1 text-xs sm:col-span-4"
                />
                <div className="flex items-center gap-1 sm:col-span-4">
                  <input
                    type="text"
                    aria-label={`Dano do golpe ${idx + 1}`}
                    placeholder="Dano (ex: 1d8+2)"
                    value={atk.damage}
                    onChange={(e) =>
                      setAttacks((prev) =>
                        prev.map((x) => (x.id === atk.id ? { ...x, damage: e.target.value } : x)),
                      )
                    }
                    className="rpg-input w-full !py-1 text-xs"
                  />
                  {attacks.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete({
                          title: "Excluir Golpe",
                          message: `Remover o golpe "${atk.name || `#${idx + 1}`}" desta criatura?`,
                          onConfirm: () =>
                            setAttacks((prev) => prev.filter((x) => x.id !== atk.id)),
                        })
                      }
                      aria-label={`Remover golpe ${idx + 1}`}
                      className="rounded p-1 opacity-70 hover:opacity-100"
                      style={{ color: "var(--danger)" }}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <button type="submit" className="rpg-btn-primary w-full text-xs">
            {editingId ? "Atualizar Ficha Resumida" : "Salvar na Lista do Mestre"}
          </button>
        </form>
      </section>

      {/* Right: Saved NPCs & Bestiary Creatures */}
      <section className="space-y-3 lg:col-span-7">
        <div className="rpg-card flex items-center justify-between px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Shield size={18} style={{ color: "var(--accent)" }} />
            <h2 className="font-display text-lg font-bold">
              Fichas Resumidas na Mesa ({entries.length})
            </h2>
          </div>
        </div>

        {entries.length === 0 ? (
          <div className="rpg-card p-8 text-center text-sm" style={{ color: "var(--text-muted)" }}>
            Nenhuma criatura ou NPC salvo ainda. Escolha uma criatura do Bestiário Oficial ao lado
            ou crie um NPC personalizado.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {entries.map((entry) => (
              <article key={entry.id} className="rpg-card space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="font-display text-base font-bold">{entry.name}</h3>
                      <span
                        className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
                        style={{
                          backgroundColor: "var(--accent-soft)",
                          color: "var(--accent)",
                        }}
                      >
                        {entry.kind}
                      </span>
                      {entry.ep != null && (
                        <span
                          className="rounded px-1.5 py-0.5 text-[10px] font-bold"
                          style={{
                            backgroundColor: "var(--hp-soft)",
                            color: "var(--warning)",
                          }}
                        >
                          EP {entry.ep}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleEditEntry(entry)}
                      title="Editar ficha resumida"
                      aria-label={`Editar ${entry.name}`}
                      className="rounded p-1 opacity-75 hover:opacity-100"
                      style={{ color: "var(--accent)" }}
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDelete({
                          title: "Excluir Criatura / NPC",
                          message: `Remover "${entry.name}" da lista do Mestre?`,
                          onConfirm: () => {
                            persistEntries(entries.filter((x) => x.id !== entry.id));
                            if (editingId === entry.id) resetForm();
                          },
                        });
                      }}
                      title="Remover ficha resumida"
                      aria-label={`Remover ${entry.name}`}
                      className="rounded p-1 opacity-75 hover:opacity-100"
                      style={{ color: "var(--danger)" }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* HP & MN Quick Combat Trackers */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div
                    className="rounded border p-2"
                    style={{
                      backgroundColor: "var(--hp-soft)",
                      borderColor: "rgba(201,59,68,0.3)",
                    }}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span
                        className="flex items-center gap-1"
                        style={{ color: "var(--hp-color)" }}
                      >
                        <Heart size={12} /> HP
                      </span>
                      <span>
                        {entry.hpCurrent} / {entry.hpMax}
                      </span>
                    </div>
                    <div className="mt-1.5 flex gap-1">
                      {[-5, -1, +1, +5].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => adjustNpcVital(entry.id, "hpCurrent", d)}
                          className="flex-1 rounded py-0.5 text-[10px] font-bold"
                          style={{ backgroundColor: "var(--bg-surface)" }}
                        >
                          {d > 0 ? `+${d}` : d}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div
                    className="rounded border p-2"
                    style={{
                      backgroundColor: "var(--mn-soft)",
                      borderColor: "rgba(74,144,226,0.3)",
                    }}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span
                        className="flex items-center gap-1"
                        style={{ color: "var(--mn-color)" }}
                      >
                        <Flame size={12} /> MN
                      </span>
                      <span>
                        {entry.mnCurrent} / {entry.mnMax}
                      </span>
                    </div>
                    <div className="mt-1.5 flex gap-1">
                      {[-5, -1, +1, +5].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => adjustNpcVital(entry.id, "mnCurrent", d)}
                          className="flex-1 rounded py-0.5 text-[10px] font-bold"
                          style={{ backgroundColor: "var(--bg-surface)" }}
                        >
                          {d > 0 ? `+${d}` : d}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Attributes */}
                <div className="grid grid-cols-6 gap-1 text-center text-[11px]">
                  {ATTRIBUTE_LIST.map((attr) => (
                    <div
                      key={attr.key}
                      className="rounded py-1"
                      style={{ backgroundColor: "var(--bg-input)" }}
                    >
                      <div className="text-[9px] font-bold" style={{ color: "var(--text-muted)" }}>
                        {attr.key}
                      </div>
                      <div className="font-display font-bold">{entry.attributes[attr.key]}</div>
                    </div>
                  ))}
                </div>

                {/* Attacks */}
                {entry.attacks.length > 0 && (
                  <div className="space-y-1">
                    <div
                      className="flex items-center gap-1 text-[10px] font-semibold uppercase"
                      style={{ color: "var(--text-muted)" }}
                    >
                      <Swords size={11} /> Golpes
                    </div>
                    {entry.attacks.map((atk) => (
                      <div
                        key={atk.id}
                        className="rounded px-2 py-1 text-xs"
                        style={{ backgroundColor: "var(--bg-elevated)" }}
                      >
                        <span className="font-semibold">{atk.name}</span>{" "}
                        <span style={{ color: "var(--text-secondary)" }}>
                          • {atk.attackTest} •{" "}
                        </span>
                        <span className="font-semibold" style={{ color: "var(--accent)" }}>
                          {atk.damage}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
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
