import { Cloud, CloudOff, Database, X } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { isSupabaseServiceRoleKey } from "../../services/dataService";

interface CloudConfigModalProps {
  open: boolean;
  onClose: () => void;
  onBeforeSwitch?: () => Promise<void>;
}

export function CloudConfigModal({ open, onClose, onBeforeSwitch }: CloudConfigModalProps) {
  const { cloudConfig, updateCloudConfig, service } = useAuth();
  const [url, setUrl] = useState(cloudConfig?.url ?? "");
  const [anonKey, setAnonKey] = useState(cloudConfig?.anonKey ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setUrl(cloudConfig?.url ?? "");
      setAnonKey(cloudConfig?.anonKey ?? "");
      setError("");
    }
  }, [open, cloudConfig]);

  if (!open) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const cleanUrl = url.trim();
    const cleanKey = anonKey.trim();

    if (!cleanUrl || !cleanKey) {
      setError(
        "Preencha o endereço (URL) e a chave pública fornecidos pelo Mestre ou pelo Supabase.",
      );
      return;
    }
    if (!cleanUrl.startsWith("https://")) {
      setError("A URL do servidor precisa começar com https://");
      return;
    }
    if (isSupabaseServiceRoleKey(cleanKey)) {
      setError(
        'Chave bloqueada por segurança: você colou uma chave privada "service_role". Use apenas a chave pública "anon".',
      );
      return;
    }

    setSaving(true);
    try {
      await onBeforeSwitch?.();
      await updateCloudConfig({ url: cleanUrl, anonKey: cleanKey });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao conectar à mesa online.");
    } finally {
      setSaving(false);
    }
  };

  const handleSwitchLocal = async () => {
    setSaving(true);
    try {
      await onBeforeSwitch?.();
      await updateCloudConfig(null);
      setUrl("");
      setAnonKey("");
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
      <div className="rpg-card w-full max-w-lg p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-lg"
              style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
            >
              {service.mode === "supabase" ? <Cloud size={20} /> : <Database size={20} />}
            </div>
            <div>
              <h2 className="font-display text-lg font-bold" style={{ color: "var(--accent)" }}>
                Mesa Online (Nuvem) vs Offline (Local)
              </h2>
              <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                Modo atual:{" "}
                <strong>
                  {service.mode === "supabase"
                    ? "Mesa Online (Nuvem Ativa)"
                    : "Offline (Apenas neste PC)"}
                </strong>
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

        <div className="rpg-divider my-4" />

        <div
          className="mb-4 space-y-2 text-xs leading-relaxed"
          style={{ color: "var(--text-secondary)" }}
        >
          <p>
            <strong>Para Jogadores:</strong> peça ao seu Mestre o <em>Endereço da Mesa (URL)</em> e
            a <em>Chave Pública (Anon)</em> e cole abaixo para sincronizar fichas e receber
            convites.
          </p>
          <p>
            <strong>Para Mestres:</strong> crie um projeto gratuito em <strong>supabase.com</strong>
            , aplique o script SQL do projeto (<code>supabase/schema.sql</code>), desative{" "}
            <em>Confirm email</em> em Authentication → Email e compartilhe apenas a URL + chave{" "}
            <strong>anon public</strong> com seu grupo.
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label
              className="font-gothic mb-1 block text-xs uppercase tracking-wider"
              style={{ color: "var(--text-secondary)" }}
            >
              Endereço da Mesa (Project URL)
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://seu-projeto.supabase.co"
              className="rpg-input w-full"
            />
          </div>

          <div>
            <label
              className="font-gothic mb-1 block text-xs uppercase tracking-wider"
              style={{ color: "var(--text-secondary)" }}
            >
              Chave Pública (Anon Public Key)
            </label>
            <input
              type="password"
              value={anonKey}
              onChange={(e) => setAnonKey(e.target.value)}
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
              className="rpg-input w-full"
            />
          </div>

          {error && (
            <div
              className="rounded-md border px-3 py-2 text-xs font-semibold"
              style={{ borderColor: "var(--danger)", color: "var(--danger)" }}
            >
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            {service.mode === "supabase" ? (
              <button
                type="button"
                onClick={handleSwitchLocal}
                disabled={saving}
                className="rpg-btn-secondary flex items-center gap-2 text-xs"
              >
                <CloudOff size={15} />
                Voltar para Offline (Local)
              </button>
            ) : (
              <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                No modo Offline tudo fica salvo apenas neste computador.
              </span>
            )}

            <div className="flex items-center gap-2">
              <button type="button" onClick={onClose} className="rpg-btn-secondary text-xs">
                Cancelar
              </button>
              <button type="submit" disabled={saving} className="rpg-btn-primary text-xs">
                {saving ? "Conectando..." : "Conectar Mesa Online"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
