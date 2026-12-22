import type { CSSProperties } from "react";
import type { SheetElementDisplay } from "../../utils/calculations";

type ElementalVisualKey =
  | "agua"
  | "fogo"
  | "gelo"
  | "metal"
  | "natureza"
  | "raio"
  | "vento"
  | "indizivel"
  | "ruptura"
  | "acido"
  | "magma"
  | "prata-fervente"
  | "veneno"
  | "plasma";

function resolveVisualKey(elementDisplay: SheetElementDisplay): ElementalVisualKey {
  if (elementDisplay.elementId) {
    return elementDisplay.elementId;
  }
  const normalized = elementDisplay.label
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (normalized.includes("acido")) return "acido";
  if (normalized.includes("magma")) return "magma";
  if (normalized.includes("prata")) return "prata-fervente";
  if (normalized.includes("veneno")) return "veneno";
  if (normalized.includes("plasma")) return "plasma";
  return "metal";
}

function hexToRgbTriplet(hex: string): string | null {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return null;
  const r = Number.parseInt(hex.slice(1, 3), 16);
  const g = Number.parseInt(hex.slice(3, 5), 16);
  const b = Number.parseInt(hex.slice(5, 7), 16);
  return `${r}, ${g}, ${b}`;
}

function PixelMedievalCorners() {
  const corners = [
    { key: "tl", className: "top-1.5 left-1.5", transform: undefined },
    { key: "tr", className: "top-1.5 right-1.5", transform: "scale(-1, 1)" },
    { key: "bl", className: "bottom-1.5 left-1.5", transform: "scale(1, -1)" },
    { key: "br", className: "bottom-1.5 right-1.5", transform: "scale(-1, -1)" },
  ];
  return (
    <>
      {corners.map((c) => (
        <svg
          key={c.key}
          aria-hidden="true"
          viewBox="0 0 24 24"
          shapeRendering="crispEdges"
          className={`elem-banner-corner ${c.className}`}
          fill="currentColor"
          style={c.transform ? { transform: c.transform } : undefined}
        >
          {/* 16-bit stepped medieval corner bracket */}
          <rect x="2" y="2" width="14" height="2" />
          <rect x="2" y="4" width="2" height="12" />
          <rect x="4" y="4" width="4" height="4" />
          <rect x="10" y="4" width="2" height="2" />
          <rect x="4" y="10" width="2" height="2" />
          <rect x="18" y="2" width="2" height="2" />
          <rect x="2" y="18" width="2" height="2" />
        </svg>
      ))}
    </>
  );
}

export function ElementalBannerArt({ elementDisplay }: { elementDisplay: SheetElementDisplay }) {
  const visualKey = resolveVisualKey(elementDisplay);
  const rgbTriplet =
    elementDisplay.elementId === null ? hexToRgbTriplet(elementDisplay.color) : null;

  return (
    <div
      className="element-banner-layer no-print"
      data-element-visual={visualKey}
      aria-hidden="true"
      style={
        rgbTriplet
          ? ({
              "--elem-rgb": rgbTriplet,
              "--elem-rgb-2": rgbTriplet,
              color: `var(--elem-svg-color, ${elementDisplay.color})`,
            } as CSSProperties)
          : { color: `var(--elem-svg-color, ${elementDisplay.color})` }
      }
    >
      <img
        src={`./assets/banners/elem-${visualKey}.png`}
        alt=""
        data-testid="elemental-banner-pixel-art"
        data-element-visual={visualKey}
        className="elem-banner-pixel-art"
        loading="eager"
        decoding="async"
      />
      <div className="elem-banner-scrim" />
      <PixelMedievalCorners />
      <svg
        data-testid="elemental-banner-svg"
        data-element-visual={visualKey}
        viewBox="0 0 400 100"
        preserveAspectRatio="xMaxYMid meet"
        shapeRendering="crispEdges"
        className="elem-banner-svg"
      >
        {/* Subtle 16-bit animated pixel motes concentrated on the right scenic zone */}
        <g className="elem-rise" fill="currentColor" opacity="0.55">
          <rect x="256" y="72" width="2" height="2" />
          <rect x="292" y="54" width="2" height="2" />
          <rect x="334" y="68" width="2" height="2" />
          <rect x="368" y="42" width="2" height="2" />
        </g>
        <g className="elem-pulse" fill="currentColor" opacity="0.45">
          <rect x="274" y="28" width="2" height="2" />
          <rect x="318" y="22" width="2" height="2" />
          <rect x="352" y="80" width="2" height="2" />
          <rect x="382" y="60" width="2" height="2" />
        </g>
      </svg>
    </div>
  );
}
