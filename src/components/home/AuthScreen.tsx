import { Cloud, Database, Eye, EyeOff, LogIn, ShieldCheck, UserPlus } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";

interface AuthScreenProps {
  onOpenCloudConfig: () => void;
}

export function AuthScreen({ onOpenCloudConfig }: AuthScreenProps) {
  const { signIn, signUp, service } = useAuth();
  const [mode, setMode] = useState<"login" | "register">(() =>
    service.mode === "local" && service.hasAnyAccounts && !service.hasAnyAccounts()
      ? "register"
      : "login",
  );
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (service.mode === "local" && service.hasAnyAccounts && !service.hasAnyAccounts()) {
      setMode("register");
    }
  }, [service]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!nickname.trim() || !password) {
      setError("Preencha seu nickname e sua senha.");
      return;
    }
    if (mode === "register" && password !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }
    setSubmitting(true);
    try {
      if (mode === "login") {
        await signIn(nickname, password);
      } else {
        await signUp(nickname, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha na autenticação.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-4xl flex-col items-center justify-center py-6 md:py-10">
      <div className="rpg-card grid w-full overflow-hidden md:grid-cols-12">
        {/* Left Emblem Banner */}
        <div
          className="flex flex-col items-center justify-center p-8 text-center md:col-span-5"
          style={{
            background: "linear-gradient(160deg, var(--accent-soft) 0%, transparent 75%)",
            borderRight: "1px solid var(--border-subtle)",
          }}
        >
          <img
            src="./assets/logo-wings.png"
            alt="Asas de Anjo"
            className="mb-4 h-28 w-28 object-contain drop-shadow-[0_6px_18px_rgba(212,175,55,0.35)]"
          />
          <h1
            className="font-display text-2xl font-bold tracking-wider"
            style={{ color: "var(--accent)" }}
          >
            ASAS DE ANJO
          </h1>
          <p
            className="font-gothic mt-1 text-xs uppercase tracking-[0.22em]"
            style={{ color: "var(--text-secondary)" }}
          >
            Grimório Digital • v.1.4
          </p>
          <div className="rpg-divider my-5 w-36" />
          <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            Crie fichas fiéis ao livro oficial, gerencie seu inventário e feitiços da Septarquia,
            vincule-se a sessões de Mestre e explore o mapa de Evermere.
          </p>

          <button
            type="button"
            onClick={onOpenCloudConfig}
            className="rpg-btn-secondary mt-6 flex items-center gap-2 text-xs"
          >
            {service.mode === "supabase" ? (
              <>
                <Cloud size={14} style={{ color: "var(--success)" }} />
                Mesa Online Conectada
              </>
            ) : (
              <>
                <Database size={14} style={{ color: "var(--accent)" }} />
                Modo Offline (Local) • Conectar Mesa Online
              </>
            )}
          </button>
        </div>

        {/* Right Form */}
        <div className="p-7 md:col-span-7 md:p-9">
          <div
            className="mb-6 flex gap-2 rounded-lg p-1"
            style={{ backgroundColor: "var(--bg-input)", border: "1px solid var(--border-subtle)" }}
          >
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className="font-display flex flex-1 items-center justify-center gap-2 rounded-md py-2 text-sm font-semibold transition-all"
              style={{
                backgroundColor: mode === "login" ? "var(--accent-soft)" : "transparent",
                color: mode === "login" ? "var(--accent)" : "var(--text-secondary)",
                border:
                  mode === "login" ? "1px solid var(--border-strong)" : "1px solid transparent",
              }}
            >
              <LogIn size={15} />
              Entrar
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className="font-display flex flex-1 items-center justify-center gap-2 rounded-md py-2 text-sm font-semibold transition-all"
              style={{
                backgroundColor: mode === "register" ? "var(--accent-soft)" : "transparent",
                color: mode === "register" ? "var(--accent)" : "var(--text-secondary)",
                border:
                  mode === "register" ? "1px solid var(--border-strong)" : "1px solid transparent",
              }}
            >
              <UserPlus size={15} />
              Criar Conta
            </button>
          </div>

          <h2 className="font-display text-xl font-bold">
            {mode === "login" ? "Acesso à Guilda" : "Registro de Aventureiro"}
          </h2>
          <p className="mb-5 text-sm" style={{ color: "var(--text-secondary)" }}>
            {mode === "login"
              ? "Entre com seu nickname e senha para liberar suas fichas e convites de sessão."
              : "Escolha um nickname único (sem espaços ou acentos). Mestres usarão ele para convidar você às sessões."}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                className="font-gothic mb-1 block text-xs uppercase tracking-wider"
                style={{ color: "var(--text-secondary)" }}
              >
                Nickname
              </label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="ex: kaelen_silfiano"
                autoComplete="username"
                className="rpg-input w-full"
              />
            </div>

            <div>
              <label
                className="font-gothic mb-1 block text-xs uppercase tracking-wider"
                style={{ color: "var(--text-secondary)" }}
              >
                Senha
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    service.mode === "supabase" ? "Mínimo 6 caracteres" : "Mínimo 4 caracteres"
                  }
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  className="rpg-input w-full pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1"
                  style={{ color: "var(--text-muted)" }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {mode === "register" && (
              <div>
                <label
                  className="font-gothic mb-1 block text-xs uppercase tracking-wider"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Confirmar Senha
                </label>
                <input
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repita sua senha"
                  autoComplete="new-password"
                  className="rpg-input w-full"
                />
              </div>
            )}

            {error && (
              <div
                className="rounded-md border px-3 py-2 text-sm"
                style={{
                  borderColor: "var(--danger)",
                  backgroundColor: "var(--hp-soft)",
                  color: "var(--danger)",
                }}
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="rpg-btn-primary mt-2 flex w-full items-center justify-center gap-2 py-2.5 text-sm"
            >
              <ShieldCheck size={16} />
              {submitting
                ? "Validando..."
                : mode === "login"
                  ? "Entrar em Evermere"
                  : "Registrar e Acessar"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
