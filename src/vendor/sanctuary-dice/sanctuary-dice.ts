import { rollDie } from "../../utils/diceRoller";
import type {
  RollRecord,
  SanctuaryDiceElement,
  SanctuaryDiceTermResult,
  SanctuaryRole,
  SanctuarySyncStatus,
  SanctuaryVisibility,
} from "./index";
import {
  renderSanctuary3DTrayHtml,
  SANCTUARY_3D_DICE_CSS,
  type Sanctuary3DDieSpec,
} from "./sanctuary3dRenderer";

const RETRO_THEMES: Record<
  string,
  {
    bg: string;
    surface: string;
    border: string;
    text: string;
    accent: string;
    muted: string;
    btnFg?: string;
    accentSoft?: string;
  }
> = {
  "1": {
    bg: "#0d0f17",
    surface: "#161a26",
    border: "#3d4663",
    text: "#e6ecff",
    accent: "#f0b44b",
    muted: "#8c96b5",
  },
  "2": {
    bg: "#120c0a",
    surface: "#1f1410",
    border: "#6e3b2e",
    text: "#f5e6dc",
    accent: "#e86a48",
    muted: "#a68579",
  },
  "3": {
    bg: "#091410",
    surface: "#10241c",
    border: "#2b6b50",
    text: "#dcf5ea",
    accent: "#4de3a2",
    muted: "#7fb89e",
  },
  "4": {
    bg: "#14101c",
    surface: "#20192e",
    border: "#594385",
    text: "#eee8ff",
    accent: "#b88cff",
    muted: "#9f8ec4",
  },
  "5": {
    bg: "#1a1712",
    surface: "#262119",
    border: "#736243",
    text: "#f5eedc",
    accent: "#e0b44c",
    muted: "#ab9d82",
  },
  "6": {
    bg: "#0a121a",
    surface: "#12202e",
    border: "#2f577d",
    text: "#e0f0ff",
    accent: "#52b6ff",
    muted: "#82a8cc",
  },
  "7": {
    bg: "#18181b",
    surface: "#242429",
    border: "#52525b",
    text: "#f4f4f5",
    accent: "#f43f5e",
    muted: "#a1a1aa",
  },
  "8": {
    bg: "#f4ecd8",
    surface: "#efe3c6",
    border: "#8c6b3f",
    text: "#261a0c",
    accent: "#7e4714",
    muted: "#6b5335",
    btnFg: "#fbf1dc",
    accentSoft: "rgba(126, 71, 20, 0.14)",
  },
};

function parseFormula(raw: string): {
  terms: Array<{ count: number; sides: number; sign: 1 | -1 }>;
  modifier: number;
  label: string;
} {
  const cleaned = raw.trim() || "1d20";
  const terms: Array<{ count: number; sides: number; sign: 1 | -1 }> = [];
  let modifier = 0;

  const re = /([+-]?)\s*(\d*)\s*d\s*(\d+)|([+-]?)\s*(\d+)(?!\s*d)/gi;
  for (const m of cleaned.matchAll(re)) {
    if (m[3]) {
      const sign: 1 | -1 = m[1] === "-" ? -1 : 1;
      const rawCount = m[2] ? Number.parseInt(m[2], 10) : 1;
      const count = Math.min(50, Math.max(1, rawCount));
      const sides = Math.min(1000, Math.max(2, Number.parseInt(m[3], 10)));
      terms.push({ count, sides, sign });
    } else if (m[5]) {
      const sign = m[4] === "-" ? -1 : 1;
      modifier += sign * Number.parseInt(m[5], 10);
    }
  }

  if (terms.length === 0) {
    terms.push({ count: 1, sides: 20, sign: 1 });
  }

  return { terms, modifier, label: cleaned };
}

class SanctuaryDiceComponent extends HTMLElement implements SanctuaryDiceElement {
  private root: ShadowRoot;
  private isOpen = false;
  private history: RollRecord[] = [];
  private syncStatus: SanctuarySyncStatus = "conectado";
  private hiddenMode = false;
  private rollingRollId: string | null = null;
  private rollTimer: number | null = null;
  private boundTrigger: Element | null = null;
  private boundKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape" && this.isOpen) {
      this.close();
    }
  };
  private boundTriggerClick = () => {
    this.toggle();
  };

  static get observedAttributes() {
    return ["session-id", "player-id", "player-name", "role", "theme", "trigger-selector"];
  }

  constructor() {
    super();
    this.root = this.attachShadow({ mode: "open" });
    this.render();
  }

  connectedCallback() {
    window.addEventListener("keydown", this.boundKeyDown);
    this.attachTrigger();
    this.render();
  }

  disconnectedCallback() {
    window.removeEventListener("keydown", this.boundKeyDown);
    if (this.rollTimer !== null) {
      window.clearTimeout(this.rollTimer);
      this.rollTimer = null;
    }
    this.detachTrigger();
  }

  attributeChangedCallback(name: string) {
    if (name === "trigger-selector") {
      this.attachTrigger();
    }
    if (name === "role" && this.diceRole !== "mestre") {
      this.hiddenMode = false;
    }
    this.render();
  }

  private get sessionId(): string {
    return this.getAttribute("session-id") || "local";
  }

  private get playerId(): string {
    return this.getAttribute("player-id") || "";
  }

  private get playerName(): string {
    return this.getAttribute("player-name") || "Aventureiro";
  }

  private get diceRole(): SanctuaryRole {
    return this.getAttribute("role") === "mestre" ? "mestre" : "jogador";
  }

  private get themeAttr(): string {
    return this.getAttribute("theme") || "asas-de-anjo";
  }

  private detachTrigger() {
    if (this.boundTrigger) {
      this.boundTrigger.removeEventListener("click", this.boundTriggerClick);
      this.boundTrigger = null;
    }
  }

  private attachTrigger() {
    this.detachTrigger();
    const sel = this.getAttribute("trigger-selector");
    if (!sel) return;
    const el = document.querySelector(sel);
    if (el) {
      this.boundTrigger = el;
      el.addEventListener("click", this.boundTriggerClick);
    }
  }

  open(): void {
    this.isOpen = true;
    this.render();
    const input = this.root.querySelector<HTMLInputElement>("#sd-formula");
    if (input) window.setTimeout(() => input.focus(), 20);
  }

  close(): void {
    this.isOpen = false;
    this.render();
    if (this.boundTrigger instanceof HTMLElement) {
      this.boundTrigger.focus();
    }
  }

  toggle(): void {
    if (this.isOpen) this.close();
    else this.open();
  }

  setHistory(records: RollRecord[]): void {
    this.history = Array.isArray(records) ? [...records] : [];
    this.render();
  }

  receiveRemoteRoll(record: RollRecord): void {
    if (record.visibility === "mestre" && this.diceRole !== "mestre") {
      return;
    }
    if (this.history.some((r) => r.id === record.id)) return;
    this.history = [record, ...this.history].slice(0, 60);
    this.render();
  }

  setSyncStatus(status: SanctuarySyncStatus): void {
    this.syncStatus = status;
    this.render();
  }

  private executeRoll(formulaText: string) {
    const { terms, modifier, label } = parseFormula(formulaText);
    const diceResults: SanctuaryDiceTermResult[] = terms.map((t) => {
      const rolls: number[] = [];
      for (let i = 0; i < t.count; i += 1) {
        rolls.push(rollDie(t.sides));
      }
      return { sides: t.sides, rolls, sign: t.sign };
    });

    const total = diceResults.reduce(
      (sum, term) => sum + term.sign * term.rolls.reduce((a, b) => a + b, 0),
      modifier,
    );
    const visibility: SanctuaryVisibility =
      this.diceRole === "mestre" && this.hiddenMode ? "mestre" : "publico";

    const record: RollRecord = {
      id:
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `sd-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      sessionId: this.sessionId,
      actor: this.playerName,
      playerId: this.playerId || undefined,
      visibility,
      label,
      diceResults,
      modifier,
      mode: visibility === "mestre" ? "oculto" : "normal",
      total,
      timestamp: new Date().toISOString(),
    };

    if (this.rollTimer !== null) {
      window.clearTimeout(this.rollTimer);
      this.rollTimer = null;
    }
    this.rollingRollId = record.id;
    this.history = [record, ...this.history].slice(0, 60);
    this.render();

    this.dispatchEvent(
      new CustomEvent<RollRecord>("sanctuary:roll", {
        detail: record,
        bubbles: true,
        composed: true,
      }),
    );

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const finishRoll = () => {
      this.rollingRollId = null;
      this.rollTimer = null;
      const summaryEl = this.root.querySelector<HTMLElement>(".sd3d-summary");
      if (summaryEl && this.history[0]?.id === record.id) {
        const diceSummary = record.diceResults
          .map(
            (t) => `${t.sign < 0 ? "-" : ""}${t.rolls.length}d${t.sides}: [${t.rolls.join(", ")}]`,
          )
          .join(" ");
        const modStr =
          record.modifier !== 0
            ? record.modifier > 0
              ? ` + ${record.modifier}`
              : ` - ${Math.abs(record.modifier)}`
            : "";
        summaryEl.innerHTML = `<span>${this.escapeHtml(diceSummary + modStr)}</span><span>Total: <strong>${record.total}</strong></span>`;
      }
      const histEl = this.root.querySelector<HTMLElement>(".history");
      if (histEl) {
        histEl.innerHTML = this.buildHistoryHtml();
      }
    };

    if (reducedMotion) {
      finishRoll();
    } else {
      this.rollTimer = window.setTimeout(finishRoll, 3000);
    }
  }

  private render() {
    const retro = RETRO_THEMES[this.themeAttr];
    const isAsas = !retro;
    const cssThemeVars = isAsas
      ? `
        --sd-bg: var(--bg-surface, #0a090d);
        --sd-surface: var(--bg-elevated, #181620);
        --sd-input: var(--bg-input, #060608);
        --sd-border: var(--border-strong, rgba(207, 168, 74, 0.42));
        --sd-border-subtle: var(--border-subtle, rgba(207, 168, 74, 0.18));
        --sd-text: var(--text-primary, #efe6d4);
        --sd-muted: var(--text-secondary, #b4a790);
        --sd-accent: var(--accent, #cfa84a);
        --sd-accent-soft: var(--accent-soft, rgba(207, 168, 74, 0.15));
        --sd-btn-fg: var(--btn-primary-fg, #120d05);
      `
      : `
        --sd-bg: ${retro.bg};
        --sd-surface: ${retro.surface};
        --sd-input: ${retro.bg};
        --sd-border: ${retro.border};
        --sd-border-subtle: ${retro.border};
        --sd-text: ${retro.text};
        --sd-muted: ${retro.muted};
        --sd-accent: ${retro.accent};
        --sd-accent-soft: ${retro.accentSoft ?? "rgba(255,255,255,0.08)"};
        --sd-btn-fg: ${retro.btnFg ?? "#111111"};
      `;

    const visibleHistory = this.history.filter(
      (r) => r.visibility !== "mestre" || this.diceRole === "mestre",
    );

    const statusColor = isAsas
      ? this.syncStatus === "conectado"
        ? "var(--success)"
        : this.syncStatus === "sincronizando"
          ? "var(--warning)"
          : "var(--danger)"
      : this.themeAttr === "8"
        ? this.syncStatus === "conectado"
          ? "#1f6f3c"
          : this.syncStatus === "sincronizando"
            ? "#8a4f0a"
            : "#9e1e1e"
        : this.syncStatus === "conectado"
          ? "#42a366"
          : this.syncStatus === "sincronizando"
            ? "#db9437"
            : "#de4c4c";
    const statusLabel =
      this.syncStatus === "conectado"
        ? "Conectado"
        : this.syncStatus === "sincronizando"
          ? "Sincronizando..."
          : "Offline";

    const prevInput = this.root.querySelector<HTMLInputElement>("#sd-formula");
    const prevFormulaVal = prevInput ? prevInput.value : "1d20";
    const hadFormulaFocus = this.root.activeElement === prevInput;
    const prevSelStart = prevInput?.selectionStart ?? null;
    const prevSelEnd = prevInput?.selectionEnd ?? null;

    this.root.innerHTML = `
      <style>
        :host {
          ${cssThemeVars}
          font-family: 'Crimson Pro', Georgia, serif;
        }
        * { box-sizing: border-box; }
        .backdrop {
          position: fixed;
          inset: 0;
          z-index: 9999;
          display: ${this.isOpen ? "flex" : "none"};
          align-items: center;
          justify-content: center;
          padding: 16px;
          background: rgba(0, 0, 0, 0.72);
          backdrop-filter: blur(4px);
          animation: sdFade 0.16s ease-out;
        }
        @keyframes sdFade {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes sdPop {
          from { opacity: 0; transform: translateY(8px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .panel {
          width: 100%;
          max-width: 520px;
          max-height: 88vh;
          display: flex;
          flex-direction: column;
          background: var(--sd-bg);
          color: var(--sd-text);
          border: 1px solid var(--sd-border);
          border-top: 3px solid var(--sd-accent);
          border-radius: 12px;
          box-shadow: 0 22px 50px rgba(0, 0, 0, 0.7);
          overflow: hidden;
          animation: sdPop 0.2s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 12px 16px;
          background: var(--sd-surface);
          border-bottom: 1px solid var(--sd-border-subtle);
        }
        .title-wrap { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .title {
          font-family: 'Cinzel', Georgia, serif;
          font-size: 15px;
          font-weight: 700;
          letter-spacing: 0.04em;
          color: var(--sd-accent);
          margin: 0;
        }
        .badge {
          font-size: 10px;
          font-weight: 700;
          padding: 2px 8px;
          border-radius: 999px;
          border: 1px solid var(--sd-border-subtle);
          background: var(--sd-input);
          color: ${statusColor};
          text-transform: uppercase;
        }
        .close-btn {
          min-width: 44px;
          min-height: 44px;
          border-radius: 6px;
          border: 1px solid var(--sd-border-subtle);
          background: var(--sd-input);
          color: var(--sd-text);
          cursor: pointer;
          font-size: 16px;
          font-weight: 700;
        }
        .body {
          padding: 14px 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          overflow-y: auto;
        }
        .meta {
          font-size: 12px;
          color: var(--sd-muted);
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 6px;
        }
        .form-row { display: flex; gap: 8px; }
        .input {
          flex: 1;
          min-width: 0;
          min-height: 44px;
          padding: 8px 12px;
          border-radius: 8px;
          border: 1px solid var(--sd-border-subtle);
          background: var(--sd-input);
          color: var(--sd-text);
          font-family: monospace;
          font-size: 14px;
        }
        .roll-btn {
          min-height: 44px;
          padding: 8px 16px;
          border-radius: 8px;
          border: 1px solid var(--sd-accent);
          background: var(--sd-accent);
          color: var(--sd-btn-fg);
          font-family: 'Cinzel', Georgia, serif;
          font-weight: 700;
          font-size: 12px;
          text-transform: uppercase;
          cursor: pointer;
        }
        .dice-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 6px;
        }
        .die-btn {
          min-height: 44px;
          border-radius: 6px;
          border: 1px solid var(--sd-border-subtle);
          background: var(--sd-surface);
          color: var(--sd-text);
          font-family: 'Cinzel', Georgia, serif;
          font-weight: 700;
          font-size: 12px;
          cursor: pointer;
        }
        .die-btn:hover { border-color: var(--sd-accent); color: var(--sd-accent); }
        .hidden-btn {
          min-height: 44px;
          padding: 4px 10px;
          border-radius: 6px;
          border: 1px solid ${this.hiddenMode ? "var(--sd-accent)" : "var(--sd-border-subtle)"};
          background: ${this.hiddenMode ? "var(--sd-accent-soft)" : "var(--sd-input)"};
          color: ${this.hiddenMode ? "var(--sd-accent)" : "var(--sd-muted)"};
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
        }
        .history {
          display: flex;
          flex-direction: column;
          gap: 8px;
          max-height: 240px;
          overflow-y: auto;
          border-top: 1px solid var(--sd-border-subtle);
          padding-top: 10px;
        }
        .hist-item {
          padding: 8px 10px;
          border-radius: 8px;
          border: 1px solid var(--sd-border-subtle);
          background: var(--sd-surface);
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
        }
        .hist-actor { font-weight: 700; font-size: 13px; color: var(--sd-accent); }
        .hist-detail { font-size: 11px; color: var(--sd-muted); margin-top: 2px; }
        .hist-total {
          font-family: 'Cinzel', Georgia, serif;
          font-size: 18px;
          font-weight: 700;
          color: var(--sd-text);
          padding: 2px 10px;
          border-radius: 6px;
          background: var(--sd-accent-soft);
          border: 1px solid var(--sd-border-subtle);
        }
        .sd3d-stage-wrap {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .sd3d-summary {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          font-size: 12px;
          color: var(--sd-muted);
          padding: 0 2px;
        }
        .sd3d-summary strong {
          font-family: 'Cinzel', Georgia, serif;
          font-size: 15px;
          color: var(--sd-accent);
        }
        @media (prefers-reduced-motion: reduce) {
          .backdrop, .panel { animation: none !important; }
        }
        ${SANCTUARY_3D_DICE_CSS}
      </style>
      <div class="backdrop" id="sd-backdrop" role="dialog" aria-modal="true" aria-label="Sanctuary Dice">
        <div class="panel" id="sd-panel">
          <div class="header">
            <div class="title-wrap">
              <h3 class="title">Sanctuary Dice</h3>
              <span class="badge">${statusLabel}</span>
            </div>
            <button type="button" class="close-btn" id="sd-close" aria-label="Fechar Sanctuary Dice">✕</button>
          </div>
          <div class="body">
            <div class="meta">
              <span>Personagem: <strong>${this.escapeHtml(this.playerName)}</strong></span>
              ${
                this.diceRole === "mestre"
                  ? `<button type="button" class="hidden-btn" id="sd-hidden-toggle">[OCULTO] ${this.hiddenMode ? "ATIVO" : "DESLIGADO"}</button>`
                  : `<span>Modo: <strong>Jogador</strong></span>`
              }
            </div>
            <form class="form-row" id="sd-form">
              <input id="sd-formula" class="input" type="text" value="1d20" placeholder="Ex: 2d20+3 ou 1d8+4" aria-label="Fórmula de dados" />
              <button type="submit" class="roll-btn">Rolar</button>
            </form>
            <div class="dice-grid">
              ${[4, 6, 8, 10, 12, 20, 100]
                .map(
                  (s) => `<button type="button" class="die-btn" data-sides="${s}">1d${s}</button>`,
                )
                .join("")}
            </div>
            ${(() => {
              const latestRoll = visibleHistory[0];
              if (!latestRoll) return "";
              const specs: Sanctuary3DDieSpec[] = [];
              for (const term of latestRoll.diceResults) {
                for (const val of term.rolls) {
                  specs.push({
                    sides: term.sides,
                    value: val,
                    sign: term.sign,
                    isCrit: term.sides === 20 && val === 20,
                    isFumble: term.sides === 20 && val === 1,
                  });
                }
              }
              const isRollingNow = this.rollingRollId === latestRoll.id;
              const diceSummary = latestRoll.diceResults
                .map(
                  (t) =>
                    `${t.sign < 0 ? "-" : ""}${t.rolls.length}d${t.sides}: [${t.rolls.join(", ")}]`,
                )
                .join(" ");
              const modStr =
                latestRoll.modifier !== 0
                  ? latestRoll.modifier > 0
                    ? ` + ${latestRoll.modifier}`
                    : ` - ${Math.abs(latestRoll.modifier)}`
                  : "";
              return `
                <div class="sd3d-stage-wrap">
                  ${renderSanctuary3DTrayHtml(specs, latestRoll.id)}
                  <div class="sd3d-summary">
                    ${
                      isRollingNow
                        ? `<span>Rolando dados 3D...</span><span>Total: <strong>...</strong></span>`
                        : `<span>${this.escapeHtml(diceSummary + modStr)}</span><span>Total: <strong>${latestRoll.total}</strong></span>`
                    }
                  </div>
                </div>
              `;
            })()}
            <div class="history" aria-live="polite">
              ${this.buildHistoryHtml()}
            </div>
          </div>
        </div>
      </div>
    `;

    this.root.getElementById("sd-backdrop")?.addEventListener("click", (e) => {
      if ((e.target as HTMLElement)?.id === "sd-backdrop") this.close();
    });
    this.root.getElementById("sd-close")?.addEventListener("click", () => this.close());
    this.root.getElementById("sd-hidden-toggle")?.addEventListener("click", () => {
      this.hiddenMode = !this.hiddenMode;
      this.render();
    });
    this.root.getElementById("sd-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = this.root.querySelector<HTMLInputElement>("#sd-formula")?.value ?? "1d20";
      this.executeRoll(val);
    });
    for (const btn of Array.from(this.root.querySelectorAll<HTMLButtonElement>(".die-btn"))) {
      btn.addEventListener("click", () => {
        const sides = btn.getAttribute("data-sides") ?? "20";
        this.executeRoll(`1d${sides}`);
      });
    }

    const nextInput = this.root.querySelector<HTMLInputElement>("#sd-formula");
    if (nextInput) {
      nextInput.value = prevFormulaVal;
      if (hadFormulaFocus && this.isOpen) {
        nextInput.focus();
        if (prevSelStart !== null && prevSelEnd !== null) {
          try {
            nextInput.setSelectionRange(prevSelStart, prevSelEnd);
          } catch {
            // ignore selection errors
          }
        }
      }
    }

    const dialog = this.root.querySelector<HTMLElement>("#sd-panel");
    dialog?.addEventListener("keydown", (e) => {
      if (e.key !== "Tab") return;
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = this.root.activeElement;
      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  private buildHistoryHtml(): string {
    const visibleHistory = this.history.filter(
      (r) =>
        (r.visibility !== "mestre" || this.diceRole === "mestre") && r.id !== this.rollingRollId,
    );
    if (visibleHistory.length === 0) {
      return `<div style="text-align:center;font-size:12px;color:var(--sd-muted);padding:12px 0;">Nenhuma rolagem registrada nesta mesa ainda.</div>`;
    }
    return visibleHistory
      .map((r) => {
        const diceText = r.diceResults
          .map(
            (t) => `${t.sign < 0 ? "-" : ""}${t.rolls.length}d${t.sides}: [${t.rolls.join(", ")}]`,
          )
          .join(" ");
        const modText =
          r.modifier !== 0 ? (r.modifier > 0 ? ` +${r.modifier}` : ` ${r.modifier}`) : "";
        const secretBadge = r.visibility === "mestre" ? " [OCULTO]" : "";
        return `
          <div class="hist-item">
            <div>
              <div class="hist-actor">${this.escapeHtml(r.actor)}${secretBadge} • ${this.escapeHtml(r.label)}</div>
              <div class="hist-detail">${this.escapeHtml(diceText + modText)}</div>
            </div>
            <div class="hist-total">${r.total}</div>
          </div>
        `;
      })
      .join("");
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
}

export function registerSanctuaryDice(): void {
  if (typeof customElements !== "undefined" && !customElements.get("sanctuary-dice")) {
    customElements.define("sanctuary-dice", SanctuaryDiceComponent);
  }
}
