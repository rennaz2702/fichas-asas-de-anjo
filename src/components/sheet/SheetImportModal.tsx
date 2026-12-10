import { Check, FileText, FileUp, Sparkles, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CLASSES, MATRICES, RACES } from "../../data/rules";
import { makeUuid } from "../../services/dataService";
import {
  buildSheetFromImportDraft,
  type ImportedCharacterDraft,
  matchCatalogIdsFromDraft,
  parseCharacterFile,
} from "../../services/sheetImporter";
import type { CharacterSheet } from "../../types/rpg";
import { MotionModalBackdrop, ProgressBar } from "../ui/MotionPrimitives";

interface SheetImportModalProps {
  open: boolean;
  ownerId: string;
  ownerNickname?: string;
  onClose: () => void;
  onImported: (sheet: CharacterSheet) => Promise<void>;
}

export function SheetImportModal({
  open,
  ownerId,
  ownerNickname,
  onClose,
  onImported,
}: SheetImportModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<ImportedCharacterDraft | null>(null);

  const [raceId, setRaceId] = useState(RACES[0].id);
  const [matrixId, setMatrixId] = useState(MATRICES[0].id);
  const [classId, setClassId] = useState(CLASSES[0].id);
  const [subclassId, setSubclassId] = useState(CLASSES[0].subclasses[0].id);

  useEffect(() => {
    if (!open) {
      setDraft(null);
      setError("");
      setProgress(0);
      setParsing(false);
    }
  }, [open]);

  if (!open) return null;

  const processFile = async (file: File) => {
    setError("");
    setDraft(null);
    setParsing(true);
    setProgress(25);
    try {
      const parsed = await parseCharacterFile(file);
      setProgress(80);
      const matched = matchCatalogIdsFromDraft(parsed);
      setRaceId(matched.raceId);
      setMatrixId(matched.matrixId);
      setClassId(matched.classId);
      setSubclassId(matched.subclassId);
      setDraft(parsed);
      setProgress(100);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao ler arquivo.");
      setProgress(0);
    } finally {
      setParsing(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!draft) return;
    setSaving(true);
    setError("");
    try {
      const sheet = buildSheetFromImportDraft({
        id: makeUuid(),
        ownerId,
        ownerNickname,
        draft,
        raceId,
        matrixId,
        classId,
        subclassId,
      });
      await onImported(sheet);
      setDraft(null);
      setProgress(0);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar ficha importada.");
    } finally {
      setSaving(false);
    }
  };

  const selectedClass = CLASSES.find((c) => c.id === classId) ?? CLASSES[0];

  return (
    <MotionModalBackdrop onBackdropClick={onClose}>
      <div className="rpg-card flex max-h-[88vh] flex-col overflow-hidden">
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div className="flex items-center gap-2.5">
            <FileUp size={18} style={{ color: "var(--accent)" }} />
            <h2 className="font-display text-lg font-bold" style={{ color: "var(--accent)" }}>
              Importar Ficha Pronta (.PDF ou .DOCX)
            </h2>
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
          {/* Dropzone */}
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
            className="flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition"
            style={{
              borderColor: dragging ? "var(--accent)" : "var(--border-strong)",
              backgroundColor: dragging ? "var(--accent-soft)" : "var(--bg-input)",
            }}
          >
            <Upload size={28} className="mb-2" style={{ color: "var(--accent)" }} />
            <p className="font-display text-sm font-bold">
              Arraste sua ficha em PDF ou DOCX aqui, ou clique para selecionar
            </p>
            <p className="mt-1 text-xs" style={{ color: "var(--text-secondary)" }}>
              Compatível com a ficha oficial em <em>.pdf</em> preenchida ou arquivos <em>.docx</em>.
            </p>
          </button>
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void processFile(file);
            }}
          />

          {(parsing || progress > 0) && (
            <ProgressBar
              progress={progress}
              label={parsing ? "Lendo dados da ficha..." : "Leitura concluída!"}
            />
          )}

          {error && (
            <div
              className="rounded-md border px-3 py-2 text-xs font-semibold"
              style={{
                borderColor: "var(--danger)",
                backgroundColor: "var(--hp-soft)",
                color: "var(--danger)",
              }}
            >
              {error}
            </div>
          )}

          {/* Extracted Draft Review */}
          {draft && (
            <div className="rpg-card-elevated space-y-4 p-4">
              <div className="flex items-center gap-2">
                <Sparkles size={16} style={{ color: "var(--accent)" }} />
                <h3 className="font-display text-sm font-bold">
                  Dados Extraídos (confira antes de importar)
                </h3>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="font-gothic mb-1 block text-xs uppercase">Nome</label>
                  <input
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    className="rpg-input w-full text-sm"
                  />
                </div>
                <div>
                  <label className="font-gothic mb-1 block text-xs uppercase">Nível</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={draft.level}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        level: Math.max(1, Math.min(100, Number(e.target.value) || 1)),
                      })
                    }
                    className="rpg-input w-full text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-gothic mb-1 block text-xs uppercase">
                    Raça {draft.raceHint ? `(detectado: ${draft.raceHint})` : ""}
                  </label>
                  <select
                    value={raceId}
                    onChange={(e) => setRaceId(e.target.value)}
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
                  <label className="font-gothic mb-1 block text-xs uppercase">
                    Matriz {draft.matrixHint ? `(detectado: ${draft.matrixHint})` : ""}
                  </label>
                  <select
                    value={matrixId}
                    onChange={(e) => setMatrixId(e.target.value)}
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
                  <label className="font-gothic mb-1 block text-xs uppercase">
                    Classe {draft.classHint ? `(detectado: ${draft.classHint})` : ""}
                  </label>
                  <select
                    value={classId}
                    onChange={(e) => {
                      const nextCls = CLASSES.find((c) => c.id === e.target.value) ?? CLASSES[0];
                      setClassId(nextCls.id);
                      setSubclassId(nextCls.subclasses[0].id);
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
                  <label className="font-gothic mb-1 block text-xs uppercase">
                    Subclasse {draft.subclassHint ? `(detectado: ${draft.subclassHint})` : ""}
                  </label>
                  <select
                    value={subclassId}
                    onChange={(e) => setSubclassId(e.target.value)}
                    className="rpg-input w-full text-xs"
                  >
                    {selectedClass.subclasses.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-6 gap-2 text-center">
                {(["FOR", "DES", "MAG", "VIT", "INT", "CAR"] as const).map((k) => (
                  <div
                    key={k}
                    className="rounded p-1.5"
                    style={{ backgroundColor: "var(--bg-input)" }}
                  >
                    <div className="text-[10px] font-bold" style={{ color: "var(--text-muted)" }}>
                      {k}
                    </div>
                    <input
                      type="number"
                      min={0}
                      max={16}
                      value={draft.attributes[k]}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          attributes: {
                            ...draft.attributes,
                            [k]: Math.max(0, Math.min(16, Number(e.target.value) || 0)),
                          },
                        })
                      }
                      className="rpg-input mt-0.5 w-full !px-1 !py-0.5 text-center text-sm font-bold"
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5 text-[11px]">
                <span
                  className="rounded border px-2 py-0.5"
                  style={{
                    borderColor: "var(--border-subtle)",
                    backgroundColor: "var(--bg-input)",
                  }}
                >
                  Perícias: <strong>{Object.keys(draft.skills ?? {}).length}</strong>
                </span>
                <span
                  className="rounded border px-2 py-0.5"
                  style={{
                    borderColor: "var(--border-subtle)",
                    backgroundColor: "var(--bg-input)",
                  }}
                >
                  Armas: <strong>{draft.weapons?.length ?? 0}</strong>
                </span>
                <span
                  className="rounded border px-2 py-0.5"
                  style={{
                    borderColor: "var(--border-subtle)",
                    backgroundColor: "var(--bg-input)",
                  }}
                >
                  Feitiços: <strong>{draft.spells?.length ?? 0}</strong>
                </span>
                <span
                  className="rounded border px-2 py-0.5"
                  style={{
                    borderColor: "var(--border-subtle)",
                    backgroundColor: "var(--bg-input)",
                  }}
                >
                  Habilidades: <strong>{draft.abilities?.length ?? 0}</strong>
                </span>
                <span
                  className="rounded border px-2 py-0.5"
                  style={{
                    borderColor: "var(--border-subtle)",
                    backgroundColor: "var(--bg-input)",
                  }}
                >
                  Itens: <strong>{draft.inventory?.length ?? 0}</strong>
                </span>
                {draft.currencies &&
                  (draft.currencies.fb > 0 ||
                    draft.currencies.tp > 0 ||
                    draft.currencies.do > 0 ||
                    draft.currencies.lc > 0) && (
                    <span
                      className="rounded border px-2 py-0.5"
                      style={{
                        borderColor: "var(--border-subtle)",
                        backgroundColor: "var(--bg-input)",
                      }}
                    >
                      Moedas:{" "}
                      <strong>
                        {draft.currencies.fb}fb / {draft.currencies.tp}tp / {draft.currencies.do}do
                        / {draft.currencies.lc}lc
                      </strong>
                    </span>
                  )}
              </div>

              {((draft.weapons?.length ?? 0) > 0 || (draft.inventory?.length ?? 0) > 0) && (
                <div
                  className="grid gap-2 rounded-lg border p-2.5 text-xs sm:grid-cols-2"
                  style={{
                    borderColor: "var(--border-subtle)",
                    backgroundColor: "var(--bg-input)",
                  }}
                >
                  {(draft.weapons?.length ?? 0) > 0 && (
                    <div>
                      <div
                        className="font-gothic mb-1 text-[10px] uppercase"
                        style={{ color: "var(--accent)" }}
                      >
                        Armas detectadas
                      </div>
                      <ul className="space-y-0.5" style={{ color: "var(--text-secondary)" }}>
                        {draft.weapons?.map((w, i) => (
                          <li key={`${w.name}-${i}`}>
                            • <strong>{w.name}</strong> ({w.damage})
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {(draft.inventory?.length ?? 0) > 0 && (
                    <div>
                      <div
                        className="font-gothic mb-1 text-[10px] uppercase"
                        style={{ color: "var(--accent)" }}
                      >
                        Inventário detectado
                      </div>
                      <ul className="space-y-0.5" style={{ color: "var(--text-secondary)" }}>
                        {draft.inventory?.map((item, i) => (
                          <li key={`${item.name}-${i}`}>
                            • <strong>{item.name}</strong> ({item.slots} sl)
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {draft.rawPreview && (
                <details className="text-xs">
                  <summary
                    className="cursor-pointer font-semibold"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    <FileText size={12} className="mr-1 inline" />
                    Ver trecho extraído do documento
                  </summary>
                  <pre
                    className="mt-2 max-h-32 overflow-auto rounded p-2 text-[11px] whitespace-pre-wrap"
                    style={{ backgroundColor: "var(--bg-input)", color: "var(--text-muted)" }}
                  >
                    {draft.rawPreview}
                  </pre>
                </details>
              )}
            </div>
          )}
        </div>

        <div
          className="flex items-center justify-end gap-2 border-t px-5 py-3"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <button type="button" onClick={onClose} className="rpg-btn-secondary text-xs">
            Cancelar
          </button>
          <button
            type="button"
            disabled={!draft || saving}
            onClick={() => void handleConfirmImport()}
            className="rpg-btn-primary flex items-center gap-1.5 text-xs"
          >
            <Check size={14} />
            {saving ? "Importando..." : "Criar Ficha Importada"}
          </button>
        </div>
      </div>
    </MotionModalBackdrop>
  );
}
