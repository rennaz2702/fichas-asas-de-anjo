import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Minus,
  Plus,
  Shield,
  Sparkles,
  Swords,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  ARCHETYPES,
  ATTRIBUTE_LIST,
  CLASSES,
  DRAGORIANO_WING_COLORS,
  MATRICES,
  RACES,
  SKILLS,
} from "../../data/rules";
import { makeUuid } from "../../services/dataService";
import type { ArchetypeId, AttributeKey, CharacterSheet } from "../../types/rpg";
import {
  ATTRIBUTE_START_MAX,
  computeDefenses,
  computeMovement,
  createNewCharacterSheet,
  createZeroAttributes,
  getAttributeBonusDie,
  getClassById,
  getInnateRacialElement,
  getRaceById,
  getStartingBonuses,
  getSubclassById,
} from "../../utils/calculations";

interface CharacterWizardProps {
  ownerId: string;
  ownerNickname?: string;
  onCancel?: () => void;
  onComplete: (sheet: CharacterSheet) => Promise<void>;
}

const STEPS = [
  { id: 1, title: "Nome" },
  { id: 2, title: "Raça" },
  { id: 3, title: "Matriz" },
  { id: 4, title: "Classe" },
  { id: 5, title: "Atributos" },
];

export function CharacterWizard({
  ownerId,
  ownerNickname,
  onCancel,
  onComplete,
}: CharacterWizardProps) {
  const [step, setStep] = useState(1);
  const [maxVisitedStep, setMaxVisitedStep] = useState(1);
  const [name, setName] = useState("");
  const [raceId, setRaceId] = useState(RACES[0].id);
  const [wingColor, setWingColor] = useState(DRAGORIANO_WING_COLORS[0]);
  const [matrixId, setMatrixId] = useState(MATRICES[0].id);
  const [archetypeFilter, setArchetypeFilter] = useState<ArchetypeId>("pugnadores");
  const [classId, setClassId] = useState("guerreiro");
  const [subclassId, setSubclassId] = useState("campeao");
  const [freeAlloc, setFreeAlloc] = useState<Record<AttributeKey, number>>(createZeroAttributes);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const selectedRace = useMemo(() => getRaceById(raceId), [raceId]);
  const selectedClass = useMemo(() => getClassById(classId), [classId]);
  const selectedSubclass = useMemo(
    () => getSubclassById(classId, subclassId),
    [classId, subclassId],
  );
  const selectedArchetype = ARCHETYPES[selectedClass.archetype];

  const baseBonusInfo = useMemo(
    () => getStartingBonuses(raceId, classId, subclassId),
    [raceId, classId, subclassId],
  );

  // Clamp freeAlloc safely so changing Race/Class/Subclass never exceeds ATTRIBUTE_START_MAX
  const clampedFreeAlloc = useMemo(() => {
    const out = createZeroAttributes();
    for (const a of ATTRIBUTE_LIST) {
      const maxAllowed = Math.max(0, ATTRIBUTE_START_MAX - baseBonusInfo.base[a.key]);
      out[a.key] = Math.min(Math.max(0, freeAlloc[a.key]), maxAllowed);
    }
    return out;
  }, [baseBonusInfo, freeAlloc]);

  const combinedAttributes = useMemo(() => {
    const out = createZeroAttributes();
    for (const a of ATTRIBUTE_LIST) {
      out[a.key] = baseBonusInfo.base[a.key] + clampedFreeAlloc[a.key];
    }
    return out;
  }, [baseBonusInfo, clampedFreeAlloc]);

  const finalBonusInfo = useMemo(
    () => getStartingBonuses(raceId, classId, subclassId, combinedAttributes),
    [raceId, classId, subclassId, combinedAttributes],
  );

  const spentFreePoints = useMemo(
    () => Object.values(clampedFreeAlloc).reduce((sum, n) => sum + n, 0),
    [clampedFreeAlloc],
  );
  const remainingFreePoints = finalBonusInfo.totalFreePoints - spentFreePoints;
  const hasOverMaxAttr = Object.values(combinedAttributes).some((v) => v > ATTRIBUTE_START_MAX);
  const isBuildValid = name.trim().length > 0 && remainingFreePoints === 0 && !hasOverMaxAttr;

  const defenses = useMemo(
    () => computeDefenses(combinedAttributes, raceId),
    [combinedAttributes, raceId],
  );
  const movement = useMemo(
    () => computeMovement(combinedAttributes, raceId, false),
    [combinedAttributes, raceId],
  );

  const goToStep = (nextStep: number) => {
    setStep(nextStep);
    setMaxVisitedStep((prev) => Math.max(prev, nextStep));
  };

  const handleSelectRace = (newRaceId: string) => {
    setRaceId(newRaceId);
    setFreeAlloc(createZeroAttributes());
  };

  const handleSelectArchetype = (arch: ArchetypeId) => {
    setArchetypeFilter(arch);
    const firstClass = CLASSES.find((c) => c.archetype === arch);
    if (firstClass) {
      setClassId(firstClass.id);
      setSubclassId(firstClass.subclasses[0].id);
      setFreeAlloc(createZeroAttributes());
    }
  };

  const handleSelectClass = (newClassId: string) => {
    setClassId(newClassId);
    const cls = getClassById(newClassId);
    setArchetypeFilter(cls.archetype);
    setSubclassId(cls.subclasses[0].id);
    setFreeAlloc(createZeroAttributes());
  };

  const handleSelectSubclass = (newSubId: string) => {
    setSubclassId(newSubId);
    setFreeAlloc(createZeroAttributes());
  };

  const adjustFreeAttr = (key: AttributeKey, delta: number) => {
    setFreeAlloc((prev) => {
      const currentClamped = clampedFreeAlloc[key];
      const nextVal = currentClamped + delta;
      if (nextVal < 0) return prev;
      const totalForAttr = baseBonusInfo.base[key] + nextVal;
      if (totalForAttr > ATTRIBUTE_START_MAX) return prev;

      const candidateAlloc = { ...clampedFreeAlloc, [key]: nextVal };
      const candidateAttrs = createZeroAttributes();
      for (const a of ATTRIBUTE_LIST) {
        candidateAttrs[a.key] = baseBonusInfo.base[a.key] + candidateAlloc[a.key];
      }
      const candidateBonus = getStartingBonuses(raceId, classId, subclassId, candidateAttrs);
      const candidateSpent = Object.values(candidateAlloc).reduce((sum, n) => sum + n, 0);
      if (delta > 0 && candidateSpent > candidateBonus.totalFreePoints) {
        return prev;
      }
      return candidateAlloc;
    });
  };

  const handleFinish = async () => {
    if (!isBuildValid) return;
    setError("");
    setSaving(true);
    try {
      const sheet = createNewCharacterSheet({
        id: makeUuid(),
        ownerId,
        ownerNickname,
        name: name.trim(),
        raceId,
        matrixId,
        classId,
        subclassId,
        attributes: combinedAttributes,
        wingColor: selectedRace.hasWingColor ? wingColor : "",
      });
      await onComplete(sheet);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar nova ficha.");
    } finally {
      setSaving(false);
    }
  };

  const canProceed = step === 1 ? name.trim().length > 0 : true;

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-10">
      {/* Header & Stepper */}
      <div className="rpg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p
              className="font-gothic text-xs uppercase tracking-widest"
              style={{ color: "var(--accent)" }}
            >
              Criação de Personagem
            </p>
            <h1 className="font-display text-2xl font-bold">Forjar Nova Ficha</h1>
          </div>
          {onCancel && (
            <button type="button" onClick={onCancel} className="rpg-btn-secondary text-xs">
              Cancelar
            </button>
          )}
        </div>

        <div className="mt-4 grid grid-cols-5 gap-2">
          {STEPS.map((s) => {
            const active = s.id === step;
            const done = s.id < step;
            const unlocked = s.id <= maxVisitedStep || (s.id === 2 && name.trim().length > 0);
            return (
              <button
                key={s.id}
                type="button"
                disabled={!unlocked}
                onClick={() => {
                  if (unlocked) goToStep(s.id);
                }}
                className="flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition disabled:cursor-not-allowed disabled:opacity-55"
                style={{
                  borderColor: active
                    ? "var(--accent)"
                    : done
                      ? "var(--border-strong)"
                      : "var(--border-subtle)",
                  backgroundColor: active ? "var(--accent-soft)" : "var(--bg-input)",
                  color: active ? "var(--accent)" : "var(--text-secondary)",
                }}
              >
                <span
                  className="font-display flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                  style={{
                    backgroundColor: active || done ? "var(--accent)" : "var(--bg-surface-2)",
                    color: active || done ? "var(--btn-primary-fg)" : "var(--text-muted)",
                  }}
                >
                  {done ? <Check size={12} /> : s.id}
                </span>
                <span className="font-gothic truncate font-semibold">{s.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* STEP 1: NOME */}
      {step === 1 && (
        <div className="rpg-card p-7">
          <h2 className="font-display text-xl font-bold" style={{ color: "var(--accent)" }}>
            1. Nome do Personagem
          </h2>
          <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
            Como seu aventureiro será conhecido nas tavernas de Hereforge e pelos reinos de
            Evermere?
          </p>

          <div className="mt-6 max-w-lg space-y-4">
            <div>
              <label
                className="font-gothic mb-1.5 block text-xs uppercase tracking-wider"
                style={{ color: "var(--text-secondary)" }}
              >
                Nome Completo do Personagem
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && name.trim()) goToStep(2);
                }}
                placeholder="Ex: Kaelen Aurivell"
                className="rpg-input w-full text-lg"
              />
            </div>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Você poderá preencher casa nobre, guilda, calendário de nascimento, passado e
              aparência diretamente na ficha após finalizar este assistente.
            </p>
          </div>
        </div>
      )}

      {/* STEP 2: RAÇA */}
      {step === 2 && (
        <div className="rpg-card space-y-4 p-6">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold" style={{ color: "var(--accent)" }}>
                2. Escolha a Raça (18 Raças Oficiais)
              </h2>
              <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                A raça concede +1 ponto gratuito em um atributo, define o deslocamento base e libera
                traços exclusivos.
              </p>
            </div>
            <span
              className="rounded px-2.5 py-1 text-xs font-semibold"
              style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
            >
              Selecionada: {selectedRace.name} (+1 {selectedRace.bonusAttr} • Desl.{" "}
              {selectedRace.baseMovement}m)
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {RACES.map((r) => {
              const selected = r.id === raceId;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleSelectRace(r.id)}
                  className="rounded-lg border p-3.5 text-left transition"
                  style={{
                    borderColor: selected ? "var(--accent)" : "var(--border-subtle)",
                    backgroundColor: selected ? "var(--accent-soft)" : "var(--bg-input)",
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-base font-bold">{r.name}</span>
                    <span
                      className="rounded px-1.5 py-0.5 text-[11px] font-bold"
                      style={{ backgroundColor: "var(--bg-surface-2)", color: "var(--accent)" }}
                    >
                      +1 {r.bonusAttr} • {r.baseMovement}m
                    </span>
                  </div>
                  <p
                    className="mt-1.5 text-xs leading-snug"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {r.summary}
                  </p>
                  <p className="mt-1.5 text-[11px]" style={{ color: "var(--text-muted)" }}>
                    {r.traits[1] ?? r.traits[0]}
                  </p>
                </button>
              );
            })}
          </div>

          {selectedRace.hasWingColor && (
            <div className="rpg-card-elevated mt-3 p-4">
              <label
                className="font-gothic mb-1.5 block text-xs uppercase tracking-wider"
                style={{ color: "var(--accent)" }}
              >
                Cor das Asas (Afinidade Elemental do Dragoriano)
              </label>
              <select
                value={wingColor}
                onChange={(e) => setWingColor(e.target.value)}
                className="rpg-input w-full max-w-md"
              >
                {DRAGORIANO_WING_COLORS.map((color) => (
                  <option key={color} value={color}>
                    {color}
                  </option>
                ))}
              </select>
              {(() => {
                const dragElem = getInnateRacialElement("dragoriano", wingColor);
                if (!dragElem) return null;
                return (
                  <p className="mt-2 text-xs" style={{ color: "var(--text-secondary)" }}>
                    Elemento inicial:{" "}
                    <strong style={{ color: "var(--accent)" }}>{dragElem.label}</strong> — definido
                    pela cor das asas (inclusive cores metálicas, sem vantagem ou desvantagem contra
                    elementos da Septarquia).
                  </p>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {/* STEP 3: MATRIZ */}
      {step === 3 && (
        <div className="rpg-card space-y-4 p-6">
          <div>
            <h2 className="font-display text-xl font-bold" style={{ color: "var(--accent)" }}>
              3. Escolha a Matriz (Origem)
            </h2>
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              Sua matriz representa seu passado antes das aventuras e concede <strong>+1d6</strong>{" "}
              permanente na perícia indicada.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {MATRICES.map((m) => {
              const selected = m.id === matrixId;
              const skillName = SKILLS.find((s) => s.id === m.bonusSkill)?.name ?? m.bonusSkill;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMatrixId(m.id)}
                  className="rounded-lg border p-3.5 text-left transition"
                  style={{
                    borderColor: selected ? "var(--accent)" : "var(--border-subtle)",
                    backgroundColor: selected ? "var(--accent-soft)" : "var(--bg-input)",
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-bold">{m.name}</span>
                    <span
                      className="rounded px-1.5 py-0.5 text-[11px] font-bold"
                      style={{ backgroundColor: "var(--bg-surface-2)", color: "var(--accent)" }}
                    >
                      {m.bonusDice} {skillName}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs" style={{ color: "var(--text-secondary)" }}>
                    {m.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* STEP 4: ARQUÉTIPO, CLASSE & SUBCLASSE */}
      {step === 4 && (
        <div className="rpg-card space-y-5 p-6">
          <div>
            <h2 className="font-display text-xl font-bold" style={{ color: "var(--accent)" }}>
              4. Arquétipo, Classe e Subclasse
            </h2>
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              O Arquétipo define HP/MN iniciais e limite de inventário; Classe e Subclasse somam +1
              ponto gratuito de atributo cada.
            </p>
          </div>

          {/* Archetype Tabs */}
          <div className="grid gap-3 md:grid-cols-3">
            {(Object.keys(ARCHETYPES) as ArchetypeId[]).map((archId) => {
              const arch = ARCHETYPES[archId];
              const active = archetypeFilter === archId;
              return (
                <button
                  key={archId}
                  type="button"
                  onClick={() => handleSelectArchetype(archId)}
                  className="rounded-lg border p-4 text-left transition"
                  style={{
                    borderColor: active ? "var(--accent)" : "var(--border-subtle)",
                    backgroundColor: active ? "var(--accent-soft)" : "var(--bg-input)",
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-base font-bold">{arch.name}</span>
                    <span className="text-xs font-semibold" style={{ color: "var(--accent)" }}>
                      {arch.baseHp} HP / {arch.baseMn} MN
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs" style={{ color: "var(--text-secondary)" }}>
                    {arch.description}
                  </p>
                  <p className="mt-2 text-[11px]" style={{ color: "var(--text-muted)" }}>
                    Inventário: {arch.slotsCommon} espaços ({arch.slotsExpanded} aumentado)
                  </p>
                </button>
              );
            })}
          </div>

          {/* Classes & Subclasses */}
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-7">
              <h3
                className="font-gothic text-xs uppercase tracking-wider"
                style={{ color: "var(--text-secondary)" }}
              >
                Classes de {ARCHETYPES[archetypeFilter].name}
              </h3>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {CLASSES.filter((c) => c.archetype === archetypeFilter).map((cls) => {
                  const selected = cls.id === classId;
                  return (
                    <button
                      key={cls.id}
                      type="button"
                      onClick={() => handleSelectClass(cls.id)}
                      className="rounded-lg border p-3 text-left transition"
                      style={{
                        borderColor: selected ? "var(--accent)" : "var(--border-subtle)",
                        backgroundColor: selected ? "var(--accent-soft)" : "var(--bg-input)",
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display text-sm font-bold">{cls.name}</span>
                        <span
                          className="rounded px-1.5 py-0.5 text-[11px] font-bold"
                          style={{ backgroundColor: "var(--bg-surface-2)", color: "var(--accent)" }}
                        >
                          +1 {cls.bonusAttr}
                        </span>
                      </div>
                      <p className="mt-1 text-xs" style={{ color: "var(--text-secondary)" }}>
                        {cls.description}
                      </p>
                      <p
                        className="mt-1.5 text-[11px] font-semibold"
                        style={{ color: "var(--accent)" }}
                      >
                        {cls.features[0]}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 lg:col-span-5">
              <h3
                className="font-gothic text-xs uppercase tracking-wider"
                style={{ color: "var(--text-secondary)" }}
              >
                Subclasses de {selectedClass.name}
              </h3>
              <div className="space-y-2.5">
                {selectedClass.subclasses.map((sub) => {
                  const selected = sub.id === subclassId;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => handleSelectSubclass(sub.id)}
                      className="w-full rounded-lg border p-4 text-left transition"
                      style={{
                        borderColor: selected ? "var(--accent)" : "var(--border-subtle)",
                        backgroundColor: selected ? "var(--accent-soft)" : "var(--bg-input)",
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display text-base font-bold">{sub.name}</span>
                        <span
                          className="rounded px-2 py-0.5 text-xs font-bold"
                          style={{ backgroundColor: "var(--bg-surface-2)", color: "var(--accent)" }}
                        >
                          +1 {sub.bonusAttr}
                        </span>
                      </div>
                      <p className="mt-1 text-xs" style={{ color: "var(--text-secondary)" }}>
                        {sub.description}
                      </p>
                      <p className="mt-2 text-xs font-semibold" style={{ color: "var(--accent)" }}>
                        Habilidade: {sub.features.join(", ")}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 5: ATRIBUTOS */}
      {step === 5 && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="rpg-card space-y-4 p-6 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold" style={{ color: "var(--accent)" }}>
                  5. Distribuir Atributos
                </h2>
                <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                  Bônus gratuitos de <strong>{selectedRace.name}</strong>,{" "}
                  <strong>{selectedClass.name}</strong> e <strong>{selectedSubclass.name}</strong>{" "}
                  já aplicados. Distribua seus pontos livres (teto inicial: 6).
                </p>
              </div>
              <div
                className="rounded-lg border px-4 py-2 text-center"
                style={{
                  borderColor:
                    remainingFreePoints < 0
                      ? "var(--danger)"
                      : remainingFreePoints === 0
                        ? "var(--success)"
                        : "var(--accent)",
                  backgroundColor: "var(--accent-soft)",
                }}
              >
                <div
                  className="font-display text-xl font-bold"
                  style={{ color: remainingFreePoints < 0 ? "var(--danger)" : "var(--accent)" }}
                >
                  {remainingFreePoints}
                </div>
                <div className="font-gothic text-[10px] uppercase tracking-wider">
                  Pontos Livres
                </div>
              </div>
            </div>

            {finalBonusInfo.extraHumanFreePoint && (
              <div
                className="rounded-md border px-3 py-2 text-xs font-semibold"
                style={{ borderColor: "var(--success)", color: "var(--success)" }}
              >
                Passiva Humana ativa! Como 3 atributos acima de zero possuem o mesmo valor, você
                ganhou +1 ponto livre extra (total 4).
              </div>
            )}

            {remainingFreePoints > 0 && (
              <div
                className="flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-semibold"
                style={{ borderColor: "var(--warning)", color: "var(--warning)" }}
              >
                <AlertTriangle size={14} />
                Distribua todos os <strong>{remainingFreePoints}</strong> ponto(s) livre(s)
                restante(s) para liberar a conclusão da ficha.
              </div>
            )}

            {remainingFreePoints < 0 && (
              <div
                className="flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-semibold"
                style={{ borderColor: "var(--danger)", color: "var(--danger)" }}
              >
                <AlertTriangle size={14} />
                Distribuição excedeu o limite disponível. Remova {Math.abs(remainingFreePoints)}{" "}
                ponto(s) para continuar.
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              {ATTRIBUTE_LIST.map((attr) => {
                const added = clampedFreeAlloc[attr.key];
                const total = combinedAttributes[attr.key];
                const sources = baseBonusInfo.sources[attr.key];
                return (
                  <div key={attr.key} className="rpg-card-elevated p-3.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <img src={attr.icon} alt={attr.name} className="h-9 w-9 object-contain" />
                        <div>
                          <div className="font-display text-sm font-bold">
                            {attr.key} — {attr.name}
                          </div>
                          <div className="text-[11px]" style={{ color: "var(--accent)" }}>
                            Dado Perícia: {getAttributeBonusDie(total)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => adjustFreeAttr(attr.key, -1)}
                          disabled={added <= 0}
                          className="rpg-btn-secondary !p-1.5"
                          aria-label={`Diminuir ${attr.key}`}
                        >
                          <Minus size={14} />
                        </button>
                        <span className="font-display w-8 text-center text-xl font-bold">
                          {total}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustFreeAttr(attr.key, 1)}
                          disabled={remainingFreePoints <= 0 || total >= ATTRIBUTE_START_MAX}
                          className="rpg-btn-secondary !p-1.5"
                          aria-label={`Aumentar ${attr.key}`}
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>

                    <p className="mt-1.5 text-[11px]" style={{ color: "var(--text-muted)" }}>
                      {attr.shortDesc}
                    </p>

                    <div
                      className="mt-2 flex flex-wrap items-center gap-1 text-[11px]"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {sources.length > 0 ? (
                        sources.map((src) => (
                          <span
                            key={src}
                            className="rounded px-1.5 py-0.5 font-semibold"
                            style={{
                              backgroundColor: "var(--accent-soft)",
                              color: "var(--accent)",
                            }}
                          >
                            +1 {src}
                          </span>
                        ))
                      ) : (
                        <span style={{ color: "var(--text-muted)" }}>Base: 0</span>
                      )}
                      {added > 0 && (
                        <span
                          className="rounded px-1.5 py-0.5 font-semibold"
                          style={{
                            backgroundColor: "var(--success-soft)",
                            color: "var(--success)",
                          }}
                        >
                          +{added} livre
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Calculated Summary */}
          <div className="rpg-card flex flex-col justify-between p-5 lg:col-span-4">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles size={17} style={{ color: "var(--accent)" }} />
                <h3 className="font-display text-base font-bold">Resumo Automático</h3>
              </div>

              <div>
                <div className="font-display text-lg font-bold">{name || "Sem Nome"}</div>
                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                  {selectedRace.name} • {selectedClass.name} ({selectedSubclass.name})
                </p>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  Arquétipo {selectedArchetype.name}
                </p>
              </div>

              <div className="rpg-divider" />

              <div className="grid grid-cols-2 gap-2.5 text-center">
                <div className="rounded-lg p-2.5" style={{ backgroundColor: "var(--hp-soft)" }}>
                  <div className="text-[11px] font-semibold" style={{ color: "var(--hp-color)" }}>
                    HP Inicial
                  </div>
                  <div className="font-display text-xl font-bold">{selectedArchetype.baseHp}</div>
                </div>
                <div className="rounded-lg p-2.5" style={{ backgroundColor: "var(--mn-soft)" }}>
                  <div className="text-[11px] font-semibold" style={{ color: "var(--mn-color)" }}>
                    MN Inicial
                  </div>
                  <div className="font-display text-xl font-bold">{selectedArchetype.baseMn}</div>
                </div>
              </div>

              <div
                className="space-y-2 rounded-lg p-3 text-sm"
                style={{ backgroundColor: "var(--bg-input)" }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="flex items-center gap-1.5"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    <Shield size={14} style={{ color: "var(--accent)" }} /> Defesa Padrão
                  </span>
                  <strong className="font-display">{defenses.padrao}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span style={{ color: "var(--text-secondary)" }}>Esquiva (Padrão + DES)</span>
                  <strong className="font-display">{defenses.esquiva}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span style={{ color: "var(--text-secondary)" }}>Bloqueio (Padrão + VIT)</span>
                  <strong className="font-display">{defenses.bloqueio}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span style={{ color: "var(--text-secondary)" }}>Deslocamento</span>
                  <strong className="font-display">{movement.effective}m</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span style={{ color: "var(--text-secondary)" }}>Espaços de Inventário</span>
                  <strong className="font-display">
                    {selectedArchetype.slotsCommon} ({selectedArchetype.slotsExpanded} aum.)
                  </strong>
                </div>
              </div>

              {error && (
                <div
                  className="rounded border px-3 py-2 text-xs"
                  style={{ borderColor: "var(--danger)", color: "var(--danger)" }}
                >
                  {error}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={saving || !isBuildValid}
              onClick={() => void handleFinish()}
              className="rpg-btn-primary mt-5 flex w-full items-center justify-center gap-2 py-2.5 text-sm"
            >
              <Swords size={16} />
              {saving ? "Salvando Ficha..." : "Concluir e Abrir Ficha"}
            </button>
          </div>
        </div>
      )}

      {/* Footer Navigation */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => goToStep(Math.max(1, step - 1))}
          disabled={step === 1}
          className="rpg-btn-secondary flex items-center gap-2 text-sm"
        >
          <ArrowLeft size={15} />
          Voltar
        </button>

        {step < 5 && (
          <button
            type="button"
            onClick={() => goToStep(Math.min(5, step + 1))}
            disabled={!canProceed}
            className="rpg-btn-primary flex items-center gap-2 text-sm"
          >
            Próximo Passo
            <ArrowRight size={15} />
          </button>
        )}
      </div>
    </div>
  );
}
