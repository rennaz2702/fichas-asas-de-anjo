export interface Sanctuary3DDieSpec {
  sides: number;
  value: number;
  sign?: 1 | -1;
  isCrit?: boolean;
  isFumble?: boolean;
  delayMs?: number;
}

const CUBE_FACE_ROTATION: Record<number, { x: number; y: number }> = {
  1: { x: 0, y: 0 },
  2: { x: 0, y: -90 },
  3: { x: -90, y: 0 },
  4: { x: 90, y: 0 },
  5: { x: 0, y: 90 },
  6: { x: 0, y: 180 },
};

function escapeAttr(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function getPolyhedronPath(sides: number): string {
  switch (sides) {
    case 4:
      return "M36 6 L66 58 L6 58 Z";
    case 8:
      return "M36 4 L64 36 L36 68 L8 36 Z";
    case 10:
    case 100:
      return "M36 4 L63 26 L54 54 L36 68 L18 54 L9 26 Z";
    case 12:
      return "M36 4 L56 12 L66 32 L58 55 L36 67 L14 55 L6 32 L16 12 Z";
    default:
      return "M36 4 L63 19 L63 51 L36 66 L9 51 L9 19 Z";
  }
}

function getPolyhedronInnerLines(sides: number): string {
  switch (sides) {
    case 4:
      return '<line x1="36" y1="6" x2="36" y2="26" /><line x1="6" y1="58" x2="24" y2="47" /><line x1="66" y1="58" x2="48" y2="47" />';
    case 8:
      return '<line x1="8" y1="36" x2="20" y2="36" /><line x1="52" y1="36" x2="64" y2="36" /><line x1="36" y1="4" x2="36" y2="18" /><line x1="36" y1="54" x2="36" y2="68" />';
    case 10:
    case 100:
      return '<polygon points="36,14 54,30 36,56 18,30" fill="none" /><line x1="36" y1="4" x2="36" y2="14" /><line x1="9" y1="26" x2="18" y2="30" /><line x1="63" y1="26" x2="54" y2="30" />';
    case 12:
      return '<polygon points="36,15 53,27 46,48 26,48 19,27" fill="none" /><line x1="36" y1="4" x2="36" y2="15" /><line x1="66" y1="32" x2="53" y2="27" /><line x1="58" y1="55" x2="46" y2="48" /><line x1="14" y1="55" x2="26" y2="48" /><line x1="6" y1="32" x2="19" y2="27" />';
    default:
      return '<polygon points="36,13 56,26 49,50 23,50 16,26" fill="none" /><line x1="36" y1="4" x2="36" y2="13" /><line x1="63" y1="19" x2="56" y2="26" /><line x1="63" y1="51" x2="49" y2="50" /><line x1="9" y1="51" x2="23" y2="50" /><line x1="9" y1="19" x2="16" y2="26" />';
  }
}

export const SANCTUARY_3D_DICE_CSS = `
.sd3d-tray {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 16px 12px;
  border-radius: 12px;
  border: 1px solid var(--sd-border-subtle, var(--border-subtle, rgba(207,168,74,0.28)));
  background: radial-gradient(circle at 50% 35%, var(--sd-accent-soft, var(--accent-soft, rgba(207,168,74,0.12))), var(--sd-input, var(--bg-input, #121018)) 82%);
  min-height: 112px;
  max-height: 240px;
  overflow-y: auto;
  perspective: 900px;
}
.sd3d-tray.is-compact {
  gap: 10px;
  padding: 12px 10px;
}
.sd3d-tray.is-compact .sd3d-stage {
  transform: scale(0.84);
}
.sd3d-die-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.sd3d-stage {
  width: 68px;
  height: 68px;
  perspective: 520px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}
.sd3d-shadow {
  position: absolute;
  bottom: 1px;
  width: 46px;
  height: 10px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.35);
  filter: blur(4px);
  animation: sd3d-shadow-bounce 2.7s cubic-bezier(0.22, 1, 0.36, 1) var(--sd-delay, 0ms) both;
}
.sd3d-cube {
  width: 50px;
  height: 50px;
  position: relative;
  transform-style: preserve-3d;
  transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg));
  animation: sd3d-cube-roll 2.8s cubic-bezier(0.16, 0.88, 0.28, 1.04) var(--sd-delay, 0ms) both;
}
.sd3d-cube-face {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  border: 2px solid var(--sd-accent, var(--accent, #cfa84a));
  background: linear-gradient(145deg, var(--sd-surface, var(--bg-surface-2, #1d1a24)), var(--sd-bg, var(--bg-surface, #0d0b10)));
  color: var(--sd-accent, var(--accent, #cfa84a));
  font-family: 'Cinzel', Georgia, serif;
  font-size: 20px;
  font-weight: 800;
  box-shadow: inset 0 0 10px rgba(255, 255, 255, 0.06), 0 4px 10px rgba(0, 0, 0, 0.32);
  backface-visibility: hidden;
}
.sd3d-cube-face.f1 { transform: rotateY(0deg) translateZ(25px); }
.sd3d-cube-face.f2 { transform: rotateY(90deg) translateZ(25px); }
.sd3d-cube-face.f3 { transform: rotateX(90deg) translateZ(25px); }
.sd3d-cube-face.f4 { transform: rotateX(-90deg) translateZ(25px); }
.sd3d-cube-face.f5 { transform: rotateY(-90deg) translateZ(25px); }
.sd3d-cube-face.f6 { transform: rotateY(180deg) translateZ(25px); }

.sd3d-poly {
  width: 66px;
  height: 66px;
  position: relative;
  transform-style: preserve-3d;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: sd3d-poly-roll 2.8s cubic-bezier(0.16, 0.88, 0.28, 1.04) var(--sd-delay, 0ms) both;
}
.sd3d-poly-back {
  position: absolute;
  inset: 0;
  transform: translateZ(-8px) scale(0.95);
  opacity: 0.5;
  filter: brightness(0.75);
}
.sd3d-poly-front {
  position: relative;
  width: 66px;
  height: 66px;
  transform: translateZ(10px);
  display: flex;
  align-items: center;
  justify-content: center;
  filter: drop-shadow(0 5px 9px rgba(0,0,0,0.35));
}
.sd3d-poly-val {
  position: relative;
  z-index: 2;
  font-family: 'Cinzel', Georgia, serif;
  font-size: 18px;
  font-weight: 800;
  color: var(--sd-text, var(--text-primary, #f6efe0));
  animation: sd3d-val-reveal 2.8s ease-out var(--sd-delay, 0ms) both;
}
.sd3d-poly-val.is-d4 {
  padding-top: 12px;
  font-size: 16px;
}
.sd3d-poly-val.is-3d {
  font-size: 14px;
}
.sd3d-die-wrap.is-crit .sd3d-cube-face {
  border-color: var(--sd-success, var(--success, #42a366));
  color: var(--sd-success, var(--success, #42a366));
}
.sd3d-die-wrap.is-fumble .sd3d-cube-face {
  border-color: var(--sd-danger, var(--danger, #de4c4c));
  color: var(--sd-danger, var(--danger, #de4c4c));
}
.sd3d-die-wrap.is-crit .sd3d-poly-front svg {
  filter: drop-shadow(0 0 10px var(--sd-success, var(--success, #42a366)));
}
.sd3d-die-wrap.is-crit .sd3d-poly-val {
  color: var(--sd-success, var(--success, #42a366));
}
.sd3d-die-wrap.is-fumble .sd3d-poly-val {
  color: var(--sd-danger, var(--danger, #de4c4c));
}
.sd3d-die-tag {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--sd-muted, var(--text-secondary, #b5aa98));
  text-transform: uppercase;
  animation: sd3d-val-reveal 2.8s ease-out var(--sd-delay, 0ms) both;
}
.sd3d-die-wrap.is-neg .sd3d-die-tag {
  color: var(--sd-danger, var(--danger, #de4c4c));
}

@keyframes sd3d-cube-roll {
  0% {
    transform: translateY(-32px) scale(0.74) rotateX(calc(var(--rx, 0deg) + 1080deg)) rotateY(calc(var(--ry, 0deg) + 1440deg)) rotateZ(360deg);
  }
  45% {
    transform: translateY(5px) scale(1.06) rotateX(calc(var(--rx, 0deg) + 360deg)) rotateY(calc(var(--ry, 0deg) + 540deg)) rotateZ(120deg);
  }
  72% {
    transform: translateY(-8px) scale(0.98) rotateX(calc(var(--rx, 0deg) + 45deg)) rotateY(calc(var(--ry, 0deg) + 60deg)) rotateZ(18deg);
  }
  88% {
    transform: translateY(2px) scale(1.02) rotateX(calc(var(--rx, 0deg) - 6deg)) rotateY(calc(var(--ry, 0deg) - 6deg)) rotateZ(-4deg);
  }
  100% {
    transform: translateY(0) scale(1) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) rotateZ(0deg);
  }
}

@keyframes sd3d-poly-roll {
  0% {
    transform: translateY(-34px) scale(0.72) rotateX(1080deg) rotateY(1440deg) rotateZ(-360deg);
  }
  45% {
    transform: translateY(5px) scale(1.06) rotateX(360deg) rotateY(540deg) rotateZ(-120deg);
  }
  72% {
    transform: translateY(-8px) scale(0.98) rotateX(40deg) rotateY(-45deg) rotateZ(16deg);
  }
  88% {
    transform: translateY(2px) scale(1.02) rotateX(-6deg) rotateY(6deg) rotateZ(-4deg);
  }
  100% {
    transform: translateY(0) scale(1) rotateX(0deg) rotateY(0deg) rotateZ(0deg);
  }
}

@keyframes sd3d-shadow-bounce {
  0% { transform: scale(0.45); opacity: 0.2; }
  45% { transform: scale(1.12); opacity: 0.55; }
  72% { transform: scale(0.78); opacity: 0.3; }
  88% { transform: scale(1.05); opacity: 0.58; }
  100% { transform: scale(1); opacity: 0.5; }
}

@keyframes sd3d-val-reveal {
  0%, 82% { opacity: 0; transform: scale(0.7); }
  93% { opacity: 1; transform: scale(1.12); }
  100% { opacity: 1; transform: scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .sd3d-cube,
  .sd3d-poly,
  .sd3d-shadow,
  .sd3d-poly-val,
  .sd3d-die-tag {
    animation: none !important;
  }
}
`;

export function renderSanctuary3DTrayHtml(dice: Sanctuary3DDieSpec[], rollKey: string): string {
  if (dice.length === 0) return "";
  const safeRollKey = escapeAttr(String(rollKey));
  const compactClass = dice.length > 8 ? "is-compact" : "";

  const cards = dice
    .map((die, idx) => {
      const safeSides = Number.isFinite(die.sides) ? Math.max(2, Math.trunc(die.sides)) : 20;
      const safeValue = Number.isFinite(die.value) ? Math.trunc(die.value) : 1;
      const safeDelay = Number.isFinite(die.delayMs)
        ? Math.max(0, Math.min(180, Math.trunc(die.delayMs ?? 0)))
        : Math.min(idx * 30, 180);
      const negClass = die.sign === -1 ? "is-neg" : "";
      const critClass = die.isCrit ? "is-crit" : die.isFumble ? "is-fumble" : "";
      const label = `${die.sign === -1 ? "-" : ""}d${safeSides}`;

      if (safeSides === 6) {
        const faceVal = Math.max(1, Math.min(6, safeValue));
        const rot = CUBE_FACE_ROTATION[faceVal] ?? CUBE_FACE_ROTATION[1];
        return `
          <div class="sd3d-die-wrap ${negClass} ${critClass}" data-die-key="${safeRollKey}-${idx}">
            <div class="sd3d-stage">
              <div class="sd3d-shadow" style="--sd-delay:${safeDelay}ms"></div>
              <div class="sd3d-cube" style="--rx:${rot.x}deg;--ry:${rot.y}deg;--sd-delay:${safeDelay}ms">
                <div class="sd3d-cube-face f1">1</div>
                <div class="sd3d-cube-face f2">2</div>
                <div class="sd3d-cube-face f3">3</div>
                <div class="sd3d-cube-face f4">4</div>
                <div class="sd3d-cube-face f5">5</div>
                <div class="sd3d-cube-face f6">6</div>
              </div>
            </div>
            <span class="sd3d-die-tag">${label} = ${safeValue}</span>
          </div>
        `;
      }

      const path = getPolyhedronPath(safeSides);
      const inner = getPolyhedronInnerLines(safeSides);
      const valClasses = [
        "sd3d-poly-val",
        safeSides === 4 ? "is-d4" : "",
        safeValue >= 100 ? "is-3d" : "",
      ]
        .filter(Boolean)
        .join(" ");

      return `
        <div class="sd3d-die-wrap ${negClass} ${critClass}" data-die-key="${safeRollKey}-${idx}">
          <div class="sd3d-stage">
            <div class="sd3d-shadow" style="--sd-delay:${safeDelay}ms"></div>
            <div class="sd3d-poly" style="--sd-delay:${safeDelay}ms">
              <svg viewBox="0 0 72 72" class="sd3d-poly-back" aria-hidden="true">
                <path d="${path}" fill="var(--sd-surface, var(--bg-surface-2, #1d1a24))" stroke="var(--sd-accent, var(--accent, #cfa84a))" stroke-width="2" stroke-linejoin="round" />
              </svg>
              <div class="sd3d-poly-front">
                <svg viewBox="0 0 72 72" style="position:absolute;inset:0;width:100%;height:100%;" aria-hidden="true">
                  <path d="${path}" fill="var(--sd-surface, var(--bg-surface-2, #1d1a24))" stroke="var(--sd-accent, var(--accent, #cfa84a))" stroke-width="2.4" stroke-linejoin="round" />
                  <g stroke="var(--sd-accent, var(--accent, #cfa84a))" stroke-opacity="0.22" stroke-width="1.2" stroke-linecap="round">
                    ${inner}
                  </g>
                </svg>
                <span class="${valClasses}">${safeValue}</span>
              </div>
            </div>
          </div>
          <span class="sd3d-die-tag">${label} = ${safeValue}</span>
        </div>
      `;
    })
    .join("");

  return `<div class="sd3d-tray ${compactClass}" data-testid="sanctuary-3d-tray">${cards}</div>`;
}
