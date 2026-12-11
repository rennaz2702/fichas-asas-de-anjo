import {
  AlertTriangle,
  Backpack,
  BookOpen,
  Check,
  ClipboardPaste,
  Cpu,
  FileJson,
  FileText,
  FileUp,
  Shield,
  Sparkles,
  Swords,
  Upload,
  User,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CLASSES, ELEMENT_INFO, MATRICES, RACES, SKILLS } from "../../data/rules";
import { makeUuid } from "../../services/dataService";
import {
  type AiFallbackConfig,
  buildSheetFromPreview,
  type FieldConfidence,
  type ImportedCharacterPreview,
  parseSheetFile,
  parseSheetText,
} from "../../services/sheetParser";
import type { AttributeKey, CharacterSheet, ElementId, SkillId } from "../../types/rpg";
import { ATTRIBUTE_ABSOLUTE_MAX, computeMovement } from "../../utils/calculations";
import { MotionModalBackdrop, ProgressBar } from "../ui/MotionPrimitives";

interface SheetImportModalProps {
  open: boolean;
  ownerId: string;
  ownerNickname?: string;
  onClose: () => void;
  onImported: (sheet: CharacterSheet) => Promise<void>;
}

type InputMode = "file" | "text" | "json";
type ReviewSection = "geral" | "pericias" | "combate" | "identidade";

function StatusBadge({ status }: { status: FieldConfidence }) {
  if (status === "recognized") {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
        style={{ backgroundColor: "var(--success-soft)", color: "var(--success)" }}
      >
        <Check size={10} /> Reconhecido
      </span>
    );
  }
  if (status === "conflict") {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
        style={{ backgroundColor: "rgba(219, 148, 55, 0.18)", color: "var(--warning)" }}
      >
        <AlertTriangle size={10} /> Revisar / Conflito
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold"
      style={{ backgroundColor: "var(--bg-surface-2)", color: "var(--text-muted)" }}
    >
      Vazio / Não encontrado
    </span>
  );
}

export function SheetImportModal({
  open,
  ownerId,
  ownerNickname,
  onClose,
  onImported,
}: SheetImportModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  const [inputMode, setInputMode] = useState<InputMode>("file");
  const [reviewSection, setReviewSection] = useState<ReviewSection>("geral");
  const [pastedText, setPastedText] = useState("");
  const [pastedJson, setPastedJson] = useState("");

  const [aiOpen, setAiOpen] = useState(false);
  const [aiConfig, setAiConfig] = useState<AiFallbackConfig>({
    enabled: false,
    endpoint: "",
    apiKey: "",
    model: "gpt-4o-mini",
  });

  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<ImportedCharacterPreview | null>(null);

  useEffect(() => {
    if (!open) {
      setPreview(null);
      setError("");
      setProgress(0);
      setParsing(false);
      setReviewSection("geral");
    }
  }, [open]);

  if (!open) return null;

  const processFile = async (file: File) => {
    setError("");
    setPreview(null);
    setParsing(true);
    setProgress(30);
    try {
      const parsed = await parseSheetFile(file, aiConfig);
      setProgress(100);
      setPreview(parsed);
      setReviewSection("geral");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao ler arquivo.");
      setProgress(0);
    } finally {
      setParsing(false);
    }
  };

  const processPastedText = async (raw: string) => {
    setError("");
    setPreview(null);
    setParsing(true);
    setProgress(40);
    try {
      const parsed = await parseSheetText(raw, aiConfig);
      setProgress(100);
      setPreview(parsed);
      setReviewSection("geral");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao analisar texto.");
      setProgress(0);
    } finally {
      setParsing(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!preview) return;
    setSaving(true);
    setError("");
    try {
      const sheet = buildSheetFromPreview({
        id: makeUuid(),
        ownerId,
        ownerNickname,
        preview,
      });
      await onImported(sheet);
      setPreview(null);
      setProgress(0);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar ficha importada.");
    } finally {
      setSaving(false);
    }
  };

  const selectedClass = preview
    ? (CLASSES.find((c) => c.id === preview.classId) ?? CLASSES[0])
    : CLASSES[0];

  const countRecognized = preview
    ? [
        preview.name,
        preview.level,
        preview.raceHint,
        preview.classHint,
        preview.subclassHint,
        preview.age,
        preview.height,
        preview.origin,
        preview.rp,
        ...Object.values(preview.attributes),
      ].filter((f) => f.status === "recognized").length
    : 0;

  const countConflicts = preview ? preview.conflicts.length : 0;

  return (
    <MotionModalBackdrop onBackdropClick={onClose}>
      <div className="rpg-card flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden">
        {/* Header */}
        <div
          className="flex items-center justify-between border-b px-5 py-3.5"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div className="flex items-center gap-2.5">
            <FileUp size={18} style={{ color: "var(--accent)" }} />
            <div>
              <h2 className="font-display text-lg font-bold" style={{ color: "var(--accent)" }}>
                Importação Inteligente de Ficha
              </h2>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                Processamento local no navegador • Reconhece .PDF, .DOCX, Texto Colado e .JSON
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rpg-btn-secondary !p-1.5"
            aria-label="Fechar"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Input Mode Selector */}
          {!preview && (
            <>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: "file", label: "Arquivo (.PDF / .DOCX)", icon: Upload },
                    { id: "text", label: "Colar Texto", icon: ClipboardPaste },
                    { id: "json", label: "Importar .JSON", icon: FileJson },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = inputMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setInputMode(tab.id);
                        setError("");
                      }}
                      className={active ? "rpg-btn-primary text-xs" : "rpg-btn-secondary text-xs"}
                    >
                      <Icon size={14} className="mr-1.5 inline" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {inputMode === "file" && (
                <button
                  type="button"
                  aria-label="Selecionar ou soltar arquivo PDF ou DOCX da ficha"
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) void processFile(file);
                  }}
                  onClick={() => inputRef.current?.click()}
                  className="flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-7 text-center transition"
                  style={{
                    borderColor: dragging ? "var(--accent)" : "var(--border-strong)",
                    backgroundColor: dragging ? "var(--accent-soft)" : "var(--bg-input)",
                  }}
                >
                  <Upload size={30} className="mb-2" style={{ color: "var(--accent)" }} />
                  <p className="font-display text-sm font-bold">
                    Arraste o arquivo .pdf ou .docx da ficha oficial aqui
                  </p>
                  <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
                    Lê tabelas Word, campos AcroForm e layout multi-coluna diretamente no navegador.
                  </p>
                  <input
                    ref={inputRef}
                    type="file"
                    accept=".pdf,.docx,.json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void processFile(f);
                    }}
                  />
                </button>
              )}

              {inputMode === "text" && (
                <div className="space-y-3">
                  <textarea
                    rows={8}
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    placeholder="Cole aqui o texto completo da sua ficha (Asas de Anjo – Ficha de Jogo)..."
                    className="rpg-input w-full font-mono text-xs"
                  />
                  <button
                    type="button"
                    disabled={parsing || !pastedText.trim()}
                    onClick={() => void processPastedText(pastedText)}
                    className="rpg-btn-primary text-xs disabled:opacity-50"
                  >
                    <Sparkles size={14} className="mr-1.5 inline" />
                    Analisar Texto Colado
                  </button>
                </div>
              )}

              {inputMode === "json" && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => jsonInputRef.current?.click()}
                      className="rpg-btn-secondary text-xs"
                    >
                      <FileJson size={14} className="mr-1.5 inline" />
                      Selecionar arquivo .json
                    </button>
                    <input
                      ref={jsonInputRef}
                      type="file"
                      accept=".json"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void processFile(f);
                      }}
                    />
                  </div>
                  <textarea
                    rows={6}
                    value={pastedJson}
                    onChange={(e) => setPastedJson(e.target.value)}
                    placeholder='Ou cole aqui o JSON exportado pelo app ({"app":"fichas-asas-de-anjo",...})'
                    className="rpg-input w-full font-mono text-xs"
                  />
                  <button
                    type="button"
                    disabled={parsing || !pastedJson.trim()}
                    onClick={() => void processPastedText(pastedJson)}
                    className="rpg-btn-primary text-xs disabled:opacity-50"
                  >
                    <FileJson size={14} className="mr-1.5 inline" />
                    Carregar JSON
                  </button>
                </div>
              )}

              {/* Optional AI Fallback Plug-in */}
              <div
                className="rounded-lg border p-3"
                style={{
                  borderColor: "var(--border-subtle)",
                  backgroundColor: "var(--bg-surface-2)",
                }}
              >
                <button
                  type="button"
                  onClick={() => setAiOpen((v) => !v)}
                  className="flex w-full items-center justify-between text-left text-xs font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  <span className="flex items-center gap-1.5">
                    <Cpu size={13} style={{ color: "var(--accent)" }} />
                    Fallback de IA Opcional (desativado por padrão — modo padrão 100% local)
                  </span>
                  <span>{aiOpen ? "Ocultar" : "Configurar"}</span>
                </button>
                {aiOpen && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    <label className="flex items-center gap-2 text-xs sm:col-span-3">
                      <input
                        type="checkbox"
                        checked={aiConfig.enabled}
                        onChange={(e) => setAiConfig((c) => ({ ...c, enabled: e.target.checked }))}
                      />
                      Ativar enriquecimento de campos vazios via endpoint compatível com OpenAI
                    </label>
                    <input
                      type="text"
                      value={aiConfig.endpoint ?? ""}
                      onChange={(e) => setAiConfig((c) => ({ ...c, endpoint: e.target.value }))}
                      placeholder="URL do Endpoint"
                      className="rpg-input text-xs"
                    />
                    <input
                      type="password"
                      value={aiConfig.apiKey ?? ""}
                      onChange={(e) => setAiConfig((c) => ({ ...c, apiKey: e.target.value }))}
                      placeholder="Chave da API"
                      className="rpg-input text-xs"
                    />
                    <input
                      type="text"
                      value={aiConfig.model ?? ""}
                      onChange={(e) => setAiConfig((c) => ({ ...c, model: e.target.value }))}
                      placeholder="Modelo (ex: gpt-4o-mini)"
                      className="rpg-input text-xs"
                    />
                  </div>
                )}
              </div>
            </>
          )}

          {parsing && <ProgressBar progress={progress} label="Analisando estrutura da ficha..." />}

          {error && (
            <div
              className="rounded-lg border p-3 text-xs font-semibold"
              style={{
                borderColor: "var(--danger)",
                backgroundColor: "var(--hp-soft)",
                color: "var(--danger)",
              }}
            >
              {error}
            </div>
          )}

          {/* Step 2: Interactive Preview & Review */}
          {preview && (
            <div className="space-y-4">
              {/* Summary Bar */}
              <div
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3.5"
                style={{
                  borderColor: "var(--border-strong)",
                  backgroundColor: "var(--bg-surface-2)",
                }}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="font-display text-sm font-bold"
                    style={{ color: "var(--accent)" }}
                  >
                    Pré-visualização & Revisão
                  </span>
                  <StatusBadge status="recognized" />
                  <span className="text-xs font-semibold">{countRecognized} campos principais</span>
                  {countConflicts > 0 && (
                    <>
                      <StatusBadge status="conflict" />
                      <span className="text-xs font-semibold" style={{ color: "var(--warning)" }}>
                        {countConflicts} item(ns) para revisar
                      </span>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPreview(null);
                    setProgress(0);
                  }}
                  className="rpg-btn-secondary !px-2.5 !py-1 text-xs"
                >
                  Trocar Arquivo / Texto
                </button>
              </div>

              {/* Section Tabs */}
              <div
                className="flex flex-wrap gap-1.5 border-b pb-2"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                {(
                  [
                    { id: "geral", label: "Geral & Status", icon: Sparkles },
                    { id: "pericias", label: "Perícias & Moedas", icon: BookOpen },
                    { id: "combate", label: "Combate & Inventário", icon: Swords },
                    { id: "identidade", label: "Identidade & Sobras", icon: User },
                  ] as const
                ).map((sec) => {
                  const Icon = sec.icon;
                  const active = reviewSection === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => setReviewSection(sec.id)}
                      className={
                        active
                          ? "rpg-btn-primary !px-3 !py-1.5 text-xs"
                          : "rpg-btn-secondary !px-3 !py-1.5 text-xs"
                      }
                    >
                      <Icon size={13} className="mr-1.5 inline" />
                      {sec.label}
                    </button>
                  );
                })}
              </div>

              {/* SECTION: GERAL & STATUS */}
              {reviewSection === "geral" && (
                <div className="space-y-4">
                  {/* Conflicts Alert */}
                  {preview.conflicts.length > 0 && (
                    <div
                      className="space-y-2.5 rounded-xl border p-3.5"
                      style={{
                        borderColor: "var(--warning)",
                        backgroundColor: "rgba(219, 148, 55, 0.08)",
                      }}
                    >
                      <p
                        className="flex items-center gap-1.5 text-xs font-bold"
                        style={{ color: "var(--warning)" }}
                      >
                        <AlertTriangle size={14} /> Conflitos ou Valores Alternativos Detectados
                      </p>
                      {preview.conflicts.map((conflict) => (
                        <div
                          key={conflict.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2.5 text-xs"
                          style={{
                            borderColor: "var(--border-subtle)",
                            backgroundColor: "var(--bg-surface)",
                          }}
                        >
                          <div>
                            <strong>{conflict.label}:</strong> Principal/Auto{" "}
                            <code>{conflict.autoValue}</code> vs. Importado/Alt{" "}
                            <code>{conflict.importedValue}</code>
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setPreview((prev) =>
                                  prev
                                    ? {
                                        ...prev,
                                        conflicts: prev.conflicts.map((c) =>
                                          c.id === conflict.id ? { ...c, resolution: "auto" } : c,
                                        ),
                                      }
                                    : null,
                                )
                              }
                              className={
                                conflict.resolution === "auto"
                                  ? "rpg-btn-primary !px-2 !py-1 text-[11px]"
                                  : "rpg-btn-secondary !px-2 !py-1 text-[11px]"
                              }
                            >
                              {conflict.field === "movement"
                                ? `Usar cálculo (${conflict.autoValue})`
                                : `Usar principal (${conflict.autoValue})`}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setPreview((prev) =>
                                  prev
                                    ? {
                                        ...prev,
                                        conflicts: prev.conflicts.map((c) =>
                                          c.id === conflict.id
                                            ? { ...c, resolution: "imported" }
                                            : c,
                                        ),
                                      }
                                    : null,
                                )
                              }
                              className={
                                conflict.resolution === "imported"
                                  ? "rpg-btn-primary !px-2 !py-1 text-[11px]"
                                  : "rpg-btn-secondary !px-2 !py-1 text-[11px]"
                              }
                            >
                              {conflict.field === "movement"
                                ? `Manter importado (${conflict.importedValue})`
                                : `Usar alternativo (${conflict.importedValue})`}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Core Header Fields */}
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-[11px] font-bold uppercase">Nome</label>
                        <StatusBadge status={preview.name.status} />
                      </div>
                      <input
                        type="text"
                        value={preview.name.value}
                        onChange={(e) =>
                          setPreview((p) =>
                            p
                              ? { ...p, name: { value: e.target.value, status: "recognized" } }
                              : null,
                          )
                        }
                        className="rpg-input w-full text-xs"
                      />
                    </div>
                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-[11px] font-bold uppercase">Nível</label>
                        <StatusBadge status={preview.level.status} />
                      </div>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={preview.level.value}
                        onChange={(e) =>
                          setPreview((p) =>
                            p
                              ? {
                                  ...p,
                                  level: {
                                    value: Math.max(1, Math.min(100, Number(e.target.value) || 1)),
                                    status: "recognized",
                                  },
                                }
                              : null,
                          )
                        }
                        className="rpg-input w-full text-xs"
                      />
                    </div>
                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-[11px] font-bold uppercase">RP</label>
                        <StatusBadge status={preview.rp.status} />
                      </div>
                      <input
                        type="text"
                        value={preview.rp.value}
                        onChange={(e) =>
                          setPreview((p) =>
                            p
                              ? {
                                  ...p,
                                  rp: {
                                    value: e.target.value,
                                    status: e.target.value ? "recognized" : "empty",
                                  },
                                }
                              : null,
                          )
                        }
                        className="rpg-input w-full text-xs"
                      />
                    </div>
                  </div>

                  {/* Race, Matrix, Class, Subclass, Element */}
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase">Raça</label>
                      <select
                        value={preview.raceId}
                        onChange={(e) =>
                          setPreview((p) => (p ? { ...p, raceId: e.target.value } : null))
                        }
                        className="rpg-input w-full text-xs"
                      >
                        {RACES.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase">Matriz</label>
                      <select
                        value={preview.matrixId}
                        onChange={(e) =>
                          setPreview((p) => (p ? { ...p, matrixId: e.target.value } : null))
                        }
                        className="rpg-input w-full text-xs"
                      >
                        {MATRICES.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase">Classe</label>
                      <select
                        value={preview.classId}
                        onChange={(e) => {
                          const nextCls =
                            CLASSES.find((c) => c.id === e.target.value) ?? CLASSES[0];
                          setPreview((p) =>
                            p
                              ? {
                                  ...p,
                                  classId: nextCls.id,
                                  subclassId: nextCls.subclasses[0].id,
                                }
                              : null,
                          );
                        }}
                        className="rpg-input w-full text-xs"
                      >
                        {CLASSES.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase">
                        Subclasse
                      </label>
                      <select
                        value={preview.subclassId}
                        onChange={(e) =>
                          setPreview((p) => (p ? { ...p, subclassId: e.target.value } : null))
                        }
                        className="rpg-input w-full text-xs"
                      >
                        {selectedClass.subclasses.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase">Elemento</label>
                      <select
                        value={preview.elementId ?? ""}
                        onChange={(e) =>
                          setPreview((p) =>
                            p
                              ? {
                                  ...p,
                                  elementId: (e.target.value || null) as ElementId | null,
                                }
                              : null,
                          )
                        }
                        className="rpg-input w-full text-xs"
                      >
                        <option value="">Sem / Padrão Racial</option>
                        {(Object.keys(ELEMENT_INFO) as ElementId[]).map((el) => (
                          <option key={el} value={el}>
                            {ELEMENT_INFO[el].name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Attributes */}
                  <div>
                    <p
                      className="mb-2 text-xs font-bold uppercase"
                      style={{ color: "var(--accent)" }}
                    >
                      Atributos
                    </p>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                      {(["FOR", "MAG", "INT", "DES", "VIT", "CAR"] as AttributeKey[]).map(
                        (attr) => (
                          <div
                            key={attr}
                            className="rounded-lg border p-2 text-center"
                            style={{
                              borderColor: "var(--border-subtle)",
                              backgroundColor: "var(--bg-input)",
                            }}
                          >
                            <div className="mb-1 flex items-center justify-between text-[10px] font-bold">
                              <span>{attr}</span>
                              <span
                                className="h-2 w-2 rounded-full"
                                title={
                                  preview.attributes[attr].status === "recognized"
                                    ? "Reconhecido"
                                    : "Vazio / Não encontrado"
                                }
                                style={{
                                  backgroundColor:
                                    preview.attributes[attr].status === "recognized"
                                      ? "var(--success)"
                                      : "var(--text-muted)",
                                }}
                              />
                            </div>
                            <input
                              type="number"
                              min={0}
                              max={ATTRIBUTE_ABSOLUTE_MAX}
                              value={preview.attributes[attr].value}
                              onChange={(e) =>
                                setPreview((p) =>
                                  p
                                    ? {
                                        ...p,
                                        attributes: {
                                          ...p.attributes,
                                          [attr]: {
                                            value: Math.max(
                                              0,
                                              Math.min(
                                                ATTRIBUTE_ABSOLUTE_MAX,
                                                Number(e.target.value) || 0,
                                              ),
                                            ),
                                            status: "recognized",
                                          },
                                        },
                                      }
                                    : null,
                                )
                              }
                              className="rpg-input w-full text-center text-sm font-bold"
                            />
                          </div>
                        ),
                      )}
                    </div>
                    <p className="mt-1.5 text-[11px]" style={{ color: "var(--text-muted)" }}>
                      Deslocamento automático calculado:{" "}
                      <strong>
                        {
                          computeMovement(
                            {
                              FOR: preview.attributes.FOR.value,
                              DES: preview.attributes.DES.value,
                              MAG: preview.attributes.MAG.value,
                              VIT: preview.attributes.VIT.value,
                              INT: preview.attributes.INT.value,
                              CAR: preview.attributes.CAR.value,
                            },
                            preview.raceId,
                            false,
                          ).effective
                        }
                        m
                      </strong>
                    </p>
                  </div>
                </div>
              )}

              {/* SECTION: PERÍCIAS & MOEDAS */}
              {reviewSection === "pericias" && (
                <div className="space-y-4">
                  <div>
                    <p
                      className="mb-2 text-xs font-bold uppercase"
                      style={{ color: "var(--accent)" }}
                    >
                      Moedas Reconhecidas
                    </p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {(
                        [
                          { key: "fb", label: "Florim (FB)" },
                          { key: "tp", label: "Tálion (TP)" },
                          { key: "do", label: "Dourin (DO)" },
                          { key: "lc", label: "Lustrium (LC)" },
                        ] as const
                      ).map((c) => (
                        <div key={c.key}>
                          <div className="mb-1 flex items-center justify-between">
                            <label className="text-[11px] font-semibold">{c.label}</label>
                            <StatusBadge status={preview.currencies[c.key].status} />
                          </div>
                          <input
                            type="number"
                            min={0}
                            value={preview.currencies[c.key].value}
                            onChange={(e) =>
                              setPreview((p) =>
                                p
                                  ? {
                                      ...p,
                                      currencies: {
                                        ...p.currencies,
                                        [c.key]: {
                                          value: Math.max(0, Number(e.target.value) || 0),
                                          status: "recognized",
                                        },
                                      },
                                    }
                                  : null,
                              )
                            }
                            className="rpg-input w-full text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p
                      className="mb-2 text-xs font-bold uppercase"
                      style={{ color: "var(--accent)" }}
                    >
                      Perícias (Bônus / Expressão Importada)
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {SKILLS.map((skill) => {
                        const entry = preview.skillBonuses[skill.id];
                        return (
                          <div
                            key={skill.id}
                            className="flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5"
                            style={{
                              borderColor: "var(--border-subtle)",
                              backgroundColor: "var(--bg-input)",
                            }}
                          >
                            <span className="text-xs font-semibold">{skill.name}</span>
                            <input
                              type="text"
                              value={entry?.value ?? ""}
                              placeholder="Auto"
                              onChange={(e) =>
                                setPreview((p) =>
                                  p
                                    ? {
                                        ...p,
                                        skillBonuses: {
                                          ...p.skillBonuses,
                                          [skill.id as SkillId]: {
                                            value: e.target.value,
                                            status: e.target.value.trim() ? "recognized" : "empty",
                                          },
                                        },
                                      }
                                    : null,
                                )
                              }
                              className="rpg-input w-28 !py-1 text-right text-xs"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION: COMBATE & INVENTÁRIO */}
              {reviewSection === "combate" && (
                <div className="space-y-4">
                  {/* Weapons & Defensive Candidates */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase" style={{ color: "var(--accent)" }}>
                      Armas & Itens Defensivos ({preview.weapons.length})
                    </p>
                    {preview.weapons.length === 0 ? (
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                        Nenhuma arma encontrada nas tabelas.
                      </p>
                    ) : (
                      preview.weapons.map((w) => (
                        <div
                          key={w.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2.5 text-xs"
                          style={{
                            borderColor: w.isDefensiveCandidate
                              ? "var(--warning)"
                              : "var(--border-subtle)",
                            backgroundColor: "var(--bg-surface-2)",
                          }}
                        >
                          <div>
                            <strong>{w.name}</strong> ({w.category}) — Teste:{" "}
                            <code>{w.attackTest}</code> • Dano: <code>{w.damage}</code> • Crítico:{" "}
                            <code>{w.crit}</code> (Margem {w.critThreshold})
                          </div>
                          {w.isDefensiveCandidate && (
                            <div className="flex items-center gap-1.5">
                              <Shield size={13} style={{ color: "var(--warning)" }} />
                              <select
                                value={w.destination}
                                onChange={(e) =>
                                  setPreview((p) =>
                                    p
                                      ? {
                                          ...p,
                                          weapons: prevWeaponsToggle(
                                            p.weapons,
                                            w.id,
                                            e.target.value as "weapon" | "shield",
                                          ),
                                        }
                                      : null,
                                  )
                                }
                                className="rpg-input !py-1 text-[11px] font-bold"
                              >
                                <option value="shield">Colocar em Itens/Escudos</option>
                                <option value="weapon">Manter em Armas</option>
                              </select>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  {/* Abilities */}
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold uppercase" style={{ color: "var(--accent)" }}>
                      Habilidades ({preview.abilities.length})
                    </p>
                    {preview.abilities.map((ab) => (
                      <div
                        key={ab.id}
                        className="rounded-lg border p-2 text-xs"
                        style={{
                          borderColor: "var(--border-subtle)",
                          backgroundColor: "var(--bg-input)",
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <strong>
                            {ab.name}{" "}
                            {ab.sourceTag && (
                              <span className="font-normal opacity-75">({ab.sourceTag})</span>
                            )}
                          </strong>
                          <span
                            className="rounded px-1.5 py-0.5 text-[10px] font-bold"
                            style={{
                              backgroundColor: "var(--accent-soft)",
                              color: "var(--accent)",
                            }}
                          >
                            {ab.costMn || ab.kind}
                          </span>
                        </div>
                        {ab.description && (
                          <p
                            className="mt-1 text-[11px]"
                            style={{ color: "var(--text-secondary)" }}
                          >
                            {ab.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Spells */}
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold uppercase" style={{ color: "var(--accent)" }}>
                      Feitiços ({preview.spells.length})
                    </p>
                    {preview.spells.map((sp) => (
                      <div
                        key={sp.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2 text-xs"
                        style={{
                          borderColor: "var(--border-subtle)",
                          backgroundColor: "var(--bg-input)",
                        }}
                      >
                        <div>
                          <strong>{sp.name}</strong> • GD {sp.gd} • {sp.costMn || "Sem custo"}
                        </div>
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                          style={{
                            backgroundColor: sp.matchedCatalogId
                              ? "var(--success-soft)"
                              : "var(--accent-soft)",
                            color: sp.matchedCatalogId ? "var(--success)" : "var(--accent)",
                          }}
                        >
                          {sp.matchedCatalogId ? "Catálogo Oficial (160)" : "Customizado"}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Inventory */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p
                        className="flex items-center gap-1.5 text-xs font-bold uppercase"
                        style={{ color: "var(--accent)" }}
                      >
                        <Backpack size={13} /> Inventário ({preview.inventoryItems.length} itens)
                      </p>
                      <label className="flex items-center gap-1.5 text-xs font-semibold">
                        <input
                          type="checkbox"
                          checked={preview.inventoryLimit.useExpanded}
                          onChange={(e) =>
                            setPreview((p) =>
                              p
                                ? {
                                    ...p,
                                    inventoryLimit: {
                                      ...p.inventoryLimit,
                                      useExpanded: e.target.checked,
                                    },
                                  }
                                : null,
                            )
                          }
                        />
                        Inventário Aumentado (capacidade expandida)
                        {preview.inventoryLimit.suggestExpanded && (
                          <span style={{ color: "var(--success)" }}>(detectado Limite / 20)</span>
                        )}
                      </label>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {preview.inventoryItems.map((item) => (
                        <span
                          key={item.id}
                          className="rounded-md border px-2 py-1 text-xs"
                          style={{
                            borderColor: "var(--border-subtle)",
                            backgroundColor: "var(--bg-surface-2)",
                          }}
                        >
                          {item.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION: IDENTIDADE & SOBRAS */}
              {reviewSection === "identidade" && (
                <div className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-[11px] font-bold uppercase">Idade</label>
                        <StatusBadge status={preview.age.status} />
                      </div>
                      <input
                        type="text"
                        value={preview.age.value}
                        onChange={(e) =>
                          setPreview((p) =>
                            p
                              ? {
                                  ...p,
                                  age: {
                                    value: e.target.value,
                                    status: e.target.value ? "recognized" : "empty",
                                  },
                                }
                              : null,
                          )
                        }
                        className="rpg-input w-full text-xs"
                      />
                    </div>
                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-[11px] font-bold uppercase">Altura</label>
                        <StatusBadge status={preview.height.status} />
                      </div>
                      <input
                        type="text"
                        value={preview.height.value}
                        onChange={(e) =>
                          setPreview((p) =>
                            p
                              ? {
                                  ...p,
                                  height: {
                                    value: e.target.value,
                                    status: e.target.value ? "recognized" : "empty",
                                  },
                                }
                              : null,
                          )
                        }
                        className="rpg-input w-full text-xs"
                      />
                    </div>
                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-[11px] font-bold uppercase">Origem</label>
                        <StatusBadge status={preview.origin.status} />
                      </div>
                      <input
                        type="text"
                        value={preview.origin.value}
                        onChange={(e) =>
                          setPreview((p) =>
                            p
                              ? {
                                  ...p,
                                  origin: {
                                    value: e.target.value,
                                    status: e.target.value ? "recognized" : "empty",
                                  },
                                }
                              : null,
                          )
                        }
                        className="rpg-input w-full text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase">
                        Personalidade
                      </label>
                      <textarea
                        rows={2}
                        value={preview.bio.personality.value}
                        onChange={(e) =>
                          setPreview((p) =>
                            p
                              ? {
                                  ...p,
                                  bio: {
                                    ...p.bio,
                                    personality: { value: e.target.value, status: "recognized" },
                                  },
                                }
                              : null,
                          )
                        }
                        className="rpg-input w-full text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase">
                        Aparência Física
                      </label>
                      <textarea
                        rows={2}
                        value={preview.bio.appearance.value}
                        onChange={(e) =>
                          setPreview((p) =>
                            p
                              ? {
                                  ...p,
                                  bio: {
                                    ...p.bio,
                                    appearance: { value: e.target.value, status: "recognized" },
                                  },
                                }
                              : null,
                          )
                        }
                        className="rpg-input w-full text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase">
                      Passado & Origens (História)
                    </label>
                    <textarea
                      rows={3}
                      value={preview.bio.past.value}
                      onChange={(e) =>
                        setPreview((p) =>
                          p
                            ? {
                                ...p,
                                bio: {
                                  ...p.bio,
                                  past: { value: e.target.value, status: "recognized" },
                                },
                              }
                            : null,
                        )
                      }
                      className="rpg-input w-full text-xs"
                    />
                  </div>

                  {/* Clean Leftover Snippets */}
                  <div
                    className="space-y-2 rounded-xl border p-3"
                    style={{
                      borderColor: "var(--border-subtle)",
                      backgroundColor: "var(--bg-surface-2)",
                    }}
                  >
                    <p
                      className="flex items-center gap-1.5 text-xs font-bold"
                      style={{ color: "var(--accent)" }}
                    >
                      <FileText size={13} /> Trechos Não Mapeados ({preview.unmappedSnippets.length}
                      )
                    </p>
                    {preview.unmappedSnippets.length === 0 ? (
                      <p className="text-xs" style={{ color: "var(--success)" }}>
                        Leitura limpa! Todo o documento foi mapeado sem sobras.
                      </p>
                    ) : (
                      preview.unmappedSnippets.map((snip) => (
                        <div
                          key={snip.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2 text-xs"
                          style={{
                            borderColor: "var(--border-subtle)",
                            backgroundColor: "var(--bg-input)",
                          }}
                        >
                          <span className="max-w-lg truncate" title={snip.text}>
                            {snip.text}
                          </span>
                          <select
                            value={snip.action}
                            onChange={(e) =>
                              setPreview((p) =>
                                p
                                  ? {
                                      ...p,
                                      unmappedSnippets: p.unmappedSnippets.map((u) =>
                                        u.id === snip.id
                                          ? { ...u, action: e.target.value as "notes" | "discard" }
                                          : u,
                                      ),
                                    }
                                  : null,
                              )
                            }
                            className="rpg-input !py-1 text-[11px]"
                          >
                            <option value="discard">Descartar</option>
                            <option value="notes">Enviar para Anotações da Campanha</option>
                          </select>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Confirm Bar */}
              <div
                className="flex justify-end gap-2 border-t pt-3"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <button type="button" onClick={onClose} className="rpg-btn-secondary text-xs">
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleConfirmImport()}
                  className="rpg-btn-primary text-xs"
                >
                  <Check size={14} className="mr-1.5 inline" />
                  {saving ? "Criando Ficha..." : "Confirmar e Criar Ficha"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </MotionModalBackdrop>
  );
}

function prevWeaponsToggle(
  weapons: ImportedCharacterPreview["weapons"],
  id: string,
  destination: "weapon" | "shield",
) {
  return weapons.map((w) => (w.id === id ? { ...w, destination } : w));
}
