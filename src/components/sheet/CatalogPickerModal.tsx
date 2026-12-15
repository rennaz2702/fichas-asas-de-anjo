import { Check, Plus, Search, Sparkles, X } from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import {
  ARCHETYPE_ABILITIES_CATALOG,
  ITEM_CATALOG,
  SPELL_CATALOG,
  WEAPON_CATALOG,
} from "../../data/catalog";
import { ELEMENT_INFO } from "../../data/rules";
import { makeUuid, normalizeSearchText } from "../../services/dataService";
import type {
  AbilityEntry,
  ArchetypeId,
  CharacterSheet,
  ElementId,
  InventoryItem,
  SpellEntry,
  WeaponEntry,
} from "../../types/rpg";
import {
  type ComputedSkillRow,
  canAddWeaponCategory,
  evaluateAbilityPrerequisite,
  filterAbilitiesByArchetype,
  getWeaponCategoryCounts,
  sanitizeSpellDisplayText,
} from "../../utils/calculations";
import { ItemIcon } from "./ItemIcon";

export type PickerKind = "weapon" | "spell" | "item" | "armor_shield" | "ammo" | "ability";

interface CatalogPickerModalProps {
  kind: PickerKind | null;
  archetypeId: ArchetypeId;
  sheet?: CharacterSheet;
  skillRows?: ComputedSkillRow[];
  onClose: () => void;
  onAddWeapon: (w: WeaponEntry) => void;
  onAddSpell: (s: SpellEntry) => void;
  onAddItem: (i: InventoryItem) => void;
  onAddAbility: (a: AbilityEntry) => void;
}

export function CatalogPickerModal({
  kind,
  archetypeId,
  sheet,
  skillRows,
  onClose,
  onAddWeapon,
  onAddSpell,
  onAddItem,
  onAddAbility,
}: CatalogPickerModalProps) {
  const [tab, setTab] = useState<"catalog" | "custom">("catalog");
  const [search, setSearch] = useState("");
  const [elementFilter, setElementFilter] = useState<ElementId | "all">("all");
  const [gdFilter, setGdFilter] = useState<number | "all">("all");
  const [itemCatFilter, setItemCatFilter] = useState<string>("all");
  const [addedCounts, setAddedCounts] = useState<Record<string, number>>({});

  // Custom Weapon state
  const [cwName, setCwName] = useState("");
  const [cwTest, setCwTest] = useState("Violência");
  const [cwDmg, setCwDmg] = useState("1d8 corte");
  const [cwCrit, setCwCrit] = useState("2x");
  const [cwSlots, setCwSlots] = useState("2");
  const [cwNotes, setCwNotes] = useState("");

  // Custom Spell state
  const [csName, setCsName] = useState("");
  const [csElem, setCsElem] = useState<ElementId>("fogo");
  const [csGd, setCsGd] = useState<15 | 20 | 25 | 30>(15);
  const [csCost, setCsCost] = useState("2 MN");
  const [csDesc, setCsDesc] = useState("");

  // Custom Item state
  const [ciName, setCiName] = useState("");
  const [ciQty, setCiQty] = useState("1");
  const [ciSlots, setCiSlots] = useState("1");
  const [ciNotes, setCiNotes] = useState("");

  // Custom Ability state
  const [caName, setCaName] = useState("");
  const [caKind, setCaKind] = useState<"Ativa" | "Passiva">("Ativa");
  const [caCostMn, setCaCostMn] = useState("");
  const [caPrereq, setCaPrereq] = useState("");
  const [caDesc, setCaDesc] = useState("");

  // Reset all state cleanly whenever modal opens or switches kind
  useEffect(() => {
    if (!kind) return;
    setTab("catalog");
    setSearch("");
    setElementFilter("all");
    setGdFilter("all");
    setItemCatFilter("all");
    setAddedCounts({});
    setCwName("");
    setCwTest("Violência");
    setCwDmg("1d8 corte");
    setCwCrit("2x");
    setCwSlots("2");
    setCwNotes("");
    setCsName("");
    setCsElem("fogo");
    setCsGd(15);
    setCsCost("2 MN");
    setCsDesc("");
    setCiName("");
    setCiQty("1");
    setCaKind("Ativa");
    setCaCostMn("");
    setCaPrereq("");
    setCiSlots("1");
    setCiNotes("");
    setCaName("");
    setCaDesc("");
  }, [kind]);

  const q = normalizeSearchText(search);

  const filteredWeapons = useMemo(
    () =>
      WEAPON_CATALOG.filter(
        (w) =>
          !q ||
          normalizeSearchText(w.name).includes(q) ||
          normalizeSearchText(w.category).includes(q) ||
          normalizeSearchText(w.attackTest).includes(q) ||
          normalizeSearchText(w.damage).includes(q),
      ),
    [q],
  );

  const filteredSpells = useMemo(
    () =>
      SPELL_CATALOG.filter((s) => {
        if (elementFilter !== "all" && s.element !== elementFilter) return false;
        if (gdFilter !== "all" && s.gd !== gdFilter) return false;
        if (
          q &&
          !normalizeSearchText(s.name).includes(q) &&
          !normalizeSearchText(s.description).includes(q) &&
          !normalizeSearchText(ELEMENT_INFO[s.element].name).includes(q)
        ) {
          return false;
        }
        return true;
      }),
    [elementFilter, gdFilter, q],
  );

  const isInventoryKind = kind === "item" || kind === "armor_shield" || kind === "ammo";

  const filteredItems = useMemo(
    () =>
      ITEM_CATALOG.filter((item) => {
        if (kind === "item" && item.category !== "Item" && item.category !== "Artefato") {
          return false;
        }
        if (kind === "armor_shield" && item.category !== "Armadura" && item.category !== "Escudo") {
          return false;
        }
        if (kind === "ammo" && item.category !== "Munição") {
          return false;
        }
        if (itemCatFilter !== "all" && item.category !== itemCatFilter) return false;
        if (
          q &&
          !normalizeSearchText(item.name).includes(q) &&
          !normalizeSearchText(item.notes ?? "").includes(q) &&
          !normalizeSearchText(item.category).includes(q)
        ) {
          return false;
        }
        return true;
      }),
    [kind, itemCatFilter, q],
  );

  const filteredAbilities = useMemo(
    () =>
      filterAbilitiesByArchetype(ARCHETYPE_ABILITIES_CATALOG, archetypeId).filter((ab) => {
        if (
          q &&
          !normalizeSearchText(ab.name).includes(q) &&
          !normalizeSearchText(ab.description).includes(q)
        ) {
          return false;
        }
        return true;
      }),
    [q, archetypeId],
  );

  if (!kind) return null;

  const markAdded = (key: string) => {
    setAddedCounts((prev) => ({ ...prev, [key]: (prev[key] ?? 0) + 1 }));
  };

  const titles: Record<PickerKind, string> = {
    weapon: "Adicionar Arma",
    spell: "Adicionar Feitiço",
    item: "Adicionar Item Comum ou Artefato",
    armor_shield: "Adicionar Armadura ou Escudo",
    ammo: "Adicionar Flechas / Munição",
    ability: "Adicionar Habilidade de Arquétipo ou Personalizada",
  };

  const handleSubmitCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (kind === "weapon" && cwName.trim()) {
      const customSlots = Math.max(0, Number(cwSlots) || 0);
      const check = canAddWeaponCategory(sheet?.weapons ?? [], "Personalizada", customSlots);
      if (!check.allowed) return;
      onAddWeapon({
        id: makeUuid(),
        name: cwName.trim(),
        category: "Personalizada",
        attackTest: cwTest.trim() || "Violência",
        damage: cwDmg.trim() || "1d6",
        crit: cwCrit.trim() || "2x",
        slots: customSlots,
        notes: cwNotes.trim(),
      });
      onClose();
    } else if (kind === "spell" && csName.trim()) {
      onAddSpell({
        id: makeUuid(),
        name: csName.trim(),
        element: csElem,
        gd: csGd,
        costMn: csCost.trim() || "2 MN",
        description: csDesc.trim() || "Feitiço personalizado.",
        custom: true,
      });
      onClose();
    } else if (isInventoryKind && ciName.trim()) {
      const customCategory =
        kind === "armor_shield"
          ? ciName.toLowerCase().includes("escudo")
            ? "Escudo"
            : "Armadura"
          : kind === "ammo"
            ? "Munição"
            : "Personalizado";
      onAddItem({
        id: makeUuid(),
        name: ciName.trim(),
        category: customCategory,
        quantity: Math.max(1, Number(ciQty) || 1),
        slotsEach: Math.max(0, Number(ciSlots) || 0),
        notes: ciNotes.trim(),
        ...(kind === "ammo" ? { ammoPerPack: 10, ammoUsed: 0 } : {}),
      });
      onClose();
    } else if (kind === "ability" && caName.trim()) {
      onAddAbility({
        id: makeUuid(),
        name: caName.trim(),
        source: "Personalizada",
        kind: caKind,
        costMn: caKind === "Ativa" && caCostMn.trim() ? caCostMn.trim() : undefined,
        prerequisite: caPrereq.trim() || undefined,
        description: caDesc.trim() || "Habilidade personalizada.",
      });
      onClose();
    }
  };

  const renderAddBtn = (
    key: string,
    onClick: () => void,
    disabled = false,
    disabledTitle?: string,
  ) => {
    const count = addedCounts[key] ?? 0;
    return (
      <button
        type="button"
        disabled={disabled}
        title={disabled ? disabledTitle : undefined}
        onClick={() => {
          if (disabled) return;
          onClick();
          markAdded(key);
        }}
        className="rpg-btn-primary flex shrink-0 items-center gap-1 !px-2.5 !py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-65"
      >
        {disabled ? (
          <span className="text-[10px]">Bloqueado</span>
        ) : count > 0 ? (
          <>
            <Check size={13} />
            <span>+{count}</span>
          </>
        ) : (
          <Plus size={14} />
        )}
      </button>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div className="rpg-card flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden">
        {/* Header */}
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <h2 className="font-display text-lg font-bold" style={{ color: "var(--accent)" }}>
            {titles[kind]}
          </h2>
          <button type="button" onClick={onClose} className="rpg-btn-secondary !p-1.5">
            <X size={16} />
          </button>
        </div>

        {/* Sub-tabs */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab("catalog")}
              className={
                tab === "catalog" ? "rpg-btn-primary text-xs" : "rpg-btn-secondary text-xs"
              }
            >
              Catálogo Oficial
            </button>
            <button
              type="button"
              onClick={() => setTab("custom")}
              className={tab === "custom" ? "rpg-btn-primary text-xs" : "rpg-btn-secondary text-xs"}
            >
              Criar Personalizado
            </button>
          </div>

          {tab === "catalog" && (
            <div className="relative w-full sm:w-auto sm:flex-1 sm:max-w-xs">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                style={{ color: "var(--text-muted)" }}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar no livro (sem acentos ok)..."
                className="rpg-input w-full !py-1.5 pl-9 text-sm"
              />
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === "catalog" ? (
            <div className="space-y-3">
              {kind === "spell" && (
                <div className="flex flex-wrap items-center gap-2 pb-1">
                  <select
                    value={elementFilter}
                    onChange={(e) => setElementFilter(e.target.value as ElementId | "all")}
                    className="rpg-input !py-1.5 text-xs"
                  >
                    <option value="all">Todos os Elementos (160)</option>
                    {(Object.keys(ELEMENT_INFO) as ElementId[]).map((el) => (
                      <option key={el} value={el}>
                        {ELEMENT_INFO[el].name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={gdFilter}
                    onChange={(e) =>
                      setGdFilter(e.target.value === "all" ? "all" : Number(e.target.value))
                    }
                    className="rpg-input !py-1.5 text-xs"
                  >
                    <option value="all">Todos os GDs</option>
                    <option value="15">GD 15</option>
                    <option value="20">GD 20</option>
                    <option value="25">GD 25</option>
                    <option value="30">GD 30</option>
                  </select>
                  <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                    {filteredSpells.length} feitiços encontrados
                  </span>
                </div>
              )}

              {(kind === "item" || kind === "armor_shield") && (
                <div className="flex flex-wrap gap-1.5 pb-1">
                  {(kind === "item"
                    ? ["all", "Item", "Artefato"]
                    : ["all", "Armadura", "Escudo"]
                  ).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setItemCatFilter(cat)}
                      className="rounded px-2.5 py-1 text-xs font-semibold transition"
                      style={{
                        backgroundColor:
                          itemCatFilter === cat ? "var(--accent-soft)" : "var(--bg-input)",
                        color: itemCatFilter === cat ? "var(--accent)" : "var(--text-secondary)",
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      {cat === "all"
                        ? "Todos"
                        : cat === "Item"
                          ? "Itens Comuns"
                          : cat === "Artefato"
                            ? "Artefatos"
                            : cat === "Armadura"
                              ? "Armaduras"
                              : "Escudos"}
                    </button>
                  ))}
                </div>
              )}

              {/* WEAPONS */}
              {kind === "weapon" &&
                (() => {
                  const currentWeapons = sheet?.weapons ?? [];
                  const counts = getWeaponCategoryCounts(currentWeapons);
                  return (
                    <div className="space-y-3">
                      <div
                        className="rounded-lg border px-3 py-2 text-xs"
                        style={{
                          borderColor: "var(--border-subtle)",
                          backgroundColor: "var(--bg-surface-2)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        <strong style={{ color: "var(--accent)" }}>
                          Armas atuais: {counts.leve} Leve(s) • {counts.media} Média(s) •{" "}
                          {counts.pesada} Pesada(s)
                        </strong>
                        <span className="block text-[11px] sm:ml-2 sm:inline">
                          Limites permitidos: 2L+1M+1P, 3L+1M, 1L+2M, 4L, 3M ou 2P.
                        </span>
                      </div>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {filteredWeapons.map((w) => {
                          const check = canAddWeaponCategory(currentWeapons, w.category, w.slots);
                          return (
                            <div
                              key={w.name}
                              className="rpg-card-elevated flex items-center justify-between gap-3 p-3"
                            >
                              <div className="min-w-0">
                                <div
                                  className={`flex items-center gap-2 ${!check.allowed ? "opacity-75" : ""}`}
                                >
                                  <span className="font-display text-sm font-bold">{w.name}</span>
                                  <span
                                    className="rounded px-1.5 py-0.5 text-[10px]"
                                    style={{
                                      backgroundColor: "var(--accent-soft)",
                                      color: "var(--accent)",
                                    }}
                                  >
                                    {w.category}
                                  </span>
                                </div>
                                <p
                                  className={`mt-0.5 text-xs ${!check.allowed ? "opacity-75" : ""}`}
                                  style={{ color: "var(--text-secondary)" }}
                                >
                                  {w.attackTest} • <strong>{w.damage}</strong> • Crít {w.crit} •{" "}
                                  {w.slots} esp.
                                </p>
                                {!check.allowed && (
                                  <p
                                    className="mt-0.5 text-[10px] font-semibold"
                                    style={{ color: "var(--danger)" }}
                                  >
                                    Limite atingido para porte {w.category}
                                  </p>
                                )}
                              </div>
                              {renderAddBtn(
                                `w-${w.name}`,
                                () => onAddWeapon({ ...w, id: makeUuid() }),
                                !check.allowed,
                                check.reason,
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

              {/* SPELLS */}
              {kind === "spell" && (
                <div className="space-y-2">
                  {filteredSpells.map((s) => {
                    const el = ELEMENT_INFO[s.element];
                    const key = `s-${s.element}-${s.name}`;
                    return (
                      <div
                        key={key}
                        className="rpg-card-elevated flex items-center justify-between gap-3 p-3"
                      >
                        <div className="flex items-start gap-2.5">
                          <img
                            src={el.icon}
                            alt={el.name}
                            className="mt-0.5 h-7 w-7 shrink-0 object-contain"
                          />
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-sm font-bold">
                                {sanitizeSpellDisplayText(s.name)}
                              </span>
                              <span
                                className="rounded px-1.5 py-0.5 text-[10px] font-bold"
                                style={{
                                  backgroundColor: "var(--accent-soft)",
                                  color: "var(--accent)",
                                }}
                              >
                                {el.name} • GD {s.gd}
                              </span>
                              {s.costMn && (
                                <span className="text-[11px]" style={{ color: "var(--mn-color)" }}>
                                  {s.costMn}
                                </span>
                              )}
                            </div>
                            <p
                              className="mt-0.5 text-xs"
                              style={{ color: "var(--text-secondary)" }}
                            >
                              {sanitizeSpellDisplayText(s.description)}
                            </p>
                          </div>
                        </div>
                        {renderAddBtn(key, () => onAddSpell({ ...s, id: makeUuid() }))}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* ITEMS, ARMORS/SHIELDS & AMMO */}
              {isInventoryKind && (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {filteredItems.map((item) => (
                    <div
                      key={item.name}
                      className="rpg-card-elevated flex items-center justify-between gap-3 p-3"
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <ItemIcon item={item} />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-display text-sm font-bold">{item.name}</span>
                            <span
                              className="rounded px-1.5 py-0.5 text-[10px]"
                              style={{
                                backgroundColor: "var(--accent-soft)",
                                color: "var(--accent)",
                              }}
                            >
                              {item.category} • {String(item.slotsEach).replace(".", ",")} esp.
                            </span>
                          </div>
                          {item.notes && (
                            <p
                              className="mt-0.5 text-xs"
                              style={{ color: "var(--text-secondary)" }}
                            >
                              {item.notes}
                            </p>
                          )}
                        </div>
                      </div>
                      {renderAddBtn(`i-${item.name}`, () =>
                        onAddItem({ ...item, id: makeUuid(), quantity: 1 }),
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* ABILITIES */}
              {kind === "ability" && (
                <div className="space-y-2">
                  {filteredAbilities.length === 0 ? (
                    <p className="py-6 text-center text-xs" style={{ color: "var(--text-muted)" }}>
                      Nenhuma habilidade encontrada para o arquétipo{" "}
                      <strong className="uppercase">{archetypeId}</strong>.
                    </p>
                  ) : (
                    filteredAbilities.map((ab) => {
                      const key = `a-${ab.archetype}-${ab.name}`;
                      const prereqCheck = sheet
                        ? evaluateAbilityPrerequisite(sheet, ab.prerequisite, skillRows)
                        : { met: true };
                      return (
                        <div
                          key={key}
                          className="rpg-card-elevated flex items-center justify-between gap-3 p-3"
                        >
                          <div className="min-w-0">
                            <div
                              className={`flex flex-wrap items-center gap-1.5 ${!prereqCheck.met ? "opacity-75" : ""}`}
                            >
                              <span className="font-display text-sm font-bold">{ab.name}</span>
                              <span
                                className="rounded px-1.5 py-0.5 text-[10px] uppercase"
                                style={{
                                  backgroundColor: "var(--accent-soft)",
                                  color: "var(--accent)",
                                }}
                              >
                                {ab.archetype}
                              </span>
                              {ab.kind && (
                                <span
                                  className="rounded px-1.5 py-0.5 text-[10px]"
                                  style={{
                                    backgroundColor:
                                      ab.kind === "Ativa" ? "var(--mn-soft)" : "var(--bg-input)",
                                    color:
                                      ab.kind === "Ativa" ? "var(--mn-color)" : "var(--text-muted)",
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
                                style={{
                                  color: prereqCheck.met ? "var(--success)" : "var(--danger)",
                                }}
                              >
                                {prereqCheck.met
                                  ? `Pré-requisito cumprido: ${ab.prerequisite}`
                                  : `Pré-requisito não cumprido: ${ab.prerequisite}`}
                              </p>
                            )}
                            <p
                              className="mt-0.5 text-xs"
                              style={{ color: "var(--text-secondary)" }}
                            >
                              {ab.description}
                            </p>
                          </div>
                          {renderAddBtn(
                            key,
                            () =>
                              onAddAbility({
                                id: makeUuid(),
                                name: ab.name,
                                source: "Arquétipo",
                                kind: ab.kind,
                                costMn: ab.costMn,
                                prerequisite: ab.prerequisite,
                                description: ab.description,
                              }),
                            !prereqCheck.met,
                            prereqCheck.reason,
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmitCustom} className="space-y-4">
              {kind === "weapon" && (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="font-gothic mb-1 block text-xs uppercase">
                        Nome da Arma
                      </label>
                      <input
                        value={cwName}
                        onChange={(e) => setCwName(e.target.value)}
                        required
                        placeholder="Ex: Lâmina Solar"
                        className="rpg-input w-full"
                      />
                    </div>
                    <div>
                      <label className="font-gothic mb-1 block text-xs uppercase">
                        Teste de Ataque
                      </label>
                      <input
                        value={cwTest}
                        onChange={(e) => setCwTest(e.target.value)}
                        placeholder="Violência / Mira / Feitiço"
                        className="rpg-input w-full"
                      />
                    </div>
                    <div>
                      <label className="font-gothic mb-1 block text-xs uppercase">Dano</label>
                      <input
                        value={cwDmg}
                        onChange={(e) => setCwDmg(e.target.value)}
                        placeholder="2d8 corte"
                        className="rpg-input w-full"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="font-gothic mb-1 block text-xs uppercase">Crítico</label>
                        <input
                          value={cwCrit}
                          onChange={(e) => setCwCrit(e.target.value)}
                          placeholder="3x"
                          className="rpg-input w-full"
                        />
                      </div>
                      <div>
                        <label className="font-gothic mb-1 block text-xs uppercase">Espaços</label>
                        <input
                          type="number"
                          min={0}
                          step={0.5}
                          value={cwSlots}
                          onChange={(e) => setCwSlots(e.target.value)}
                          className="rpg-input w-full"
                        />
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="font-gothic mb-1 block text-xs uppercase">Observações</label>
                    <input
                      value={cwNotes}
                      onChange={(e) => setCwNotes(e.target.value)}
                      placeholder="Efeito especial da arma..."
                      className="rpg-input w-full"
                    />
                  </div>
                  {(() => {
                    const cwCheck = canAddWeaponCategory(
                      sheet?.weapons ?? [],
                      "Personalizada",
                      Math.max(0, Number(cwSlots) || 0),
                    );
                    return !cwCheck.allowed ? (
                      <p className="text-xs font-semibold" style={{ color: "var(--danger)" }}>
                        {cwCheck.reason}
                      </p>
                    ) : null;
                  })()}
                </>
              )}

              {kind === "spell" && (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="font-gothic mb-1 block text-xs uppercase">
                        Nome do Feitiço
                      </label>
                      <input
                        value={csName}
                        onChange={(e) => setCsName(e.target.value)}
                        required
                        placeholder="Ex: Lâmina da Aurora"
                        className="rpg-input w-full"
                      />
                    </div>
                    <div>
                      <label className="font-gothic mb-1 block text-xs uppercase">Elemento</label>
                      <select
                        value={csElem}
                        onChange={(e) => setCsElem(e.target.value as ElementId)}
                        className="rpg-input w-full"
                      >
                        {(Object.keys(ELEMENT_INFO) as ElementId[]).map((el) => (
                          <option key={el} value={el}>
                            {ELEMENT_INFO[el].name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="font-gothic mb-1 block text-xs uppercase">
                        Grau de Dificuldade (GD)
                      </label>
                      <select
                        value={csGd}
                        onChange={(e) => setCsGd(Number(e.target.value) as 15 | 20 | 25 | 30)}
                        className="rpg-input w-full"
                      >
                        <option value={15}>GD 15</option>
                        <option value={20}>GD 20</option>
                        <option value={25}>GD 25</option>
                        <option value={30}>GD 30</option>
                      </select>
                    </div>
                    <div>
                      <label className="font-gothic mb-1 block text-xs uppercase">
                        Custo de MN
                      </label>
                      <input
                        value={csCost}
                        onChange={(e) => setCsCost(e.target.value)}
                        placeholder="4 MN"
                        className="rpg-input w-full"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="font-gothic mb-1 block text-xs uppercase">
                      Descrição / Efeito
                    </label>
                    <textarea
                      rows={3}
                      value={csDesc}
                      onChange={(e) => setCsDesc(e.target.value)}
                      placeholder="Descreva dano, alcance e efeitos..."
                      className="rpg-input w-full"
                    />
                  </div>
                </>
              )}

              {isInventoryKind && (
                <>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-1">
                      <label className="font-gothic mb-1 block text-xs uppercase">
                        Nome do Item
                      </label>
                      <input
                        value={ciName}
                        onChange={(e) => setCiName(e.target.value)}
                        required
                        placeholder="Ex: Mapa Antigo"
                        className="rpg-input w-full"
                      />
                    </div>
                    <div>
                      <label className="font-gothic mb-1 block text-xs uppercase">Quantidade</label>
                      <input
                        type="number"
                        min={1}
                        value={ciQty}
                        onChange={(e) => setCiQty(e.target.value)}
                        className="rpg-input w-full"
                      />
                    </div>
                    <div>
                      <label className="font-gothic mb-1 block text-xs uppercase">
                        Espaços (unidade)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={0.5}
                        value={ciSlots}
                        onChange={(e) => setCiSlots(e.target.value)}
                        className="rpg-input w-full"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="font-gothic mb-1 block text-xs uppercase">
                      Descrição / Notas
                    </label>
                    <input
                      value={ciNotes}
                      onChange={(e) => setCiNotes(e.target.value)}
                      placeholder="Detalhes do item..."
                      className="rpg-input w-full"
                    />
                  </div>
                </>
              )}

              {kind === "ability" && (
                <>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="font-gothic mb-1 block text-xs uppercase">
                        Nome da Habilidade
                      </label>
                      <input
                        value={caName}
                        onChange={(e) => setCaName(e.target.value)}
                        required
                        placeholder="Ex: Bênção da Guilda"
                        className="rpg-input w-full"
                      />
                    </div>
                    <div>
                      <label className="font-gothic mb-1 block text-xs uppercase">Tipo</label>
                      <select
                        value={caKind}
                        onChange={(e) => setCaKind(e.target.value as "Ativa" | "Passiva")}
                        className="rpg-input w-full"
                      >
                        <option value="Ativa">Ativa</option>
                        <option value="Passiva">Passiva</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="font-gothic mb-1 block text-xs uppercase">
                        Gasto de Mana (opcional)
                      </label>
                      <input
                        value={caCostMn}
                        onChange={(e) => setCaCostMn(e.target.value)}
                        placeholder="Ex: 7 MN"
                        disabled={caKind === "Passiva"}
                        className="rpg-input w-full"
                      />
                    </div>
                    <div>
                      <label className="font-gothic mb-1 block text-xs uppercase">
                        Pré-requisito (opcional)
                      </label>
                      <input
                        value={caPrereq}
                        onChange={(e) => setCaPrereq(e.target.value)}
                        placeholder="Ex: 3 em MAG"
                        className="rpg-input w-full"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="font-gothic mb-1 block text-xs uppercase">Descrição</label>
                    <textarea
                      rows={3}
                      value={caDesc}
                      onChange={(e) => setCaDesc(e.target.value)}
                      placeholder="Efeito mecânico..."
                      className="rpg-input w-full"
                    />
                  </div>
                </>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={onClose} className="rpg-btn-secondary text-sm">
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={
                    kind === "weapon" &&
                    !canAddWeaponCategory(
                      sheet?.weapons ?? [],
                      "Personalizada",
                      Math.max(0, Number(cwSlots) || 0),
                    ).allowed
                  }
                  className="rpg-btn-primary flex items-center gap-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Sparkles size={14} />
                  Adicionar à Ficha
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Footer with quick Done button */}
        <div
          className="flex items-center justify-between border-t px-5 py-2.5 text-xs"
          style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
        >
          <span>Clique em + para adicionar quantos itens quiser e feche quando terminar.</span>
          <button type="button" onClick={onClose} className="rpg-btn-secondary !py-1 text-xs">
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
