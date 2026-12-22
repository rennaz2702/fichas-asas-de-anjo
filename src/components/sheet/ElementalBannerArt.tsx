import type { CSSProperties } from "react";
import { ELEMENT_INFO } from "../../data/rules";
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

function MedievalCornerOrnaments() {
  const cornerPath = (
    <>
      <path d="M 4 22 L 4 4 L 22 4" />
      <path d="M 8 17 C 8 10, 12 8, 19 8" strokeWidth="0.95" />
      <circle cx="4" cy="4" r="2" fill="currentColor" />
      <path d="M 25 4 L 30 4 M 4 25 L 4 30" strokeWidth="0.85" />
    </>
  );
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
          viewBox="0 0 34 34"
          className={`elem-banner-corner ${c.className}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={c.transform ? { transform: c.transform } : undefined}
        >
          {cornerPath}
        </svg>
      ))}
    </>
  );
}

function renderElementScene(visualKey: ElementalVisualKey) {
  switch (visualKey) {
    case "fogo":
      // Inspirado no print 1: línguas de fogo medievais subindo da base + brasas
      return (
        <g>
          <g className="elem-rise" opacity="0.28">
            <path
              d="M 0 240 L 0 202 C 38 175, 56 196, 86 156 C 108 188, 134 168, 166 192 C 204 165, 224 142, 248 186 C 282 150, 314 178, 344 196 C 378 164, 412 138, 434 182 C 470 156, 512 174, 542 198 C 578 164, 610 144, 640 185 C 680 152, 718 174, 750 198 C 785 160, 816 135, 845 182 C 884 148, 922 172, 956 194 C 992 162, 1024 140, 1054 184 C 1094 156, 1134 176, 1200 195 L 1200 240 Z"
              fill="currentColor"
              opacity="0.32"
            />
            <path
              d="M 0 240 L 0 218 C 50 196, 88 214, 132 182 C 170 210, 218 192, 260 215 C 310 184, 355 204, 405 180 C 446 212, 495 194, 548 216 C 602 186, 650 202, 704 178 C 756 208, 804 192, 858 214 C 912 182, 962 204, 1014 180 C 1068 208, 1128 192, 1200 214 L 1200 240 Z"
              fill="currentColor"
              opacity="0.45"
            />
          </g>
          <g className="elem-pulse" fill="currentColor" opacity="0.42">
            <circle cx="145" cy="128" r="2.2" />
            <circle cx="318" cy="112" r="1.8" />
            <circle cx="515" cy="134" r="2.5" />
            <circle cx="742" cy="118" r="2" />
            <circle cx="928" cy="105" r="2.4" />
            <circle cx="1085" cy="130" r="1.9" />
          </g>
        </g>
      );

    case "agua":
      // Inspirado no print 2: cáusticas aquáticas translúcidas e brilhos estelares
      return (
        <g>
          <g
            className="elem-sway"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            opacity="0.26"
          >
            <path d="M 40 60 Q 130 22, 230 65 T 430 60 T 640 66 T 860 58 T 1080 68 T 1220 58" />
            <path d="M -20 124 Q 90 88, 210 126 T 450 122 T 690 130 T 930 118 T 1180 128" />
            <path d="M 30 185 Q 160 152, 290 188 T 550 182 T 810 190 T 1060 180 T 1230 188" />
            <ellipse cx="220" cy="95" rx="74" ry="28" opacity="0.5" />
            <ellipse cx="560" cy="145" rx="92" ry="34" opacity="0.45" />
            <ellipse cx="940" cy="92" rx="82" ry="30" opacity="0.5" />
          </g>
          <g className="elem-pulse" fill="currentColor" opacity="0.45">
            <path d="M 190 48 L 192 55 L 199 57 L 192 59 L 190 66 L 188 59 L 181 57 L 188 55 Z" />
            <path d="M 620 82 L 622 88 L 628 90 L 622 92 L 620 98 L 618 92 L 612 90 L 618 88 Z" />
            <path d="M 985 44 L 987 52 L 995 54 L 987 56 L 985 64 L 983 56 L 975 54 L 983 52 Z" />
            <path d="M 1095 162 L 1097 168 L 1103 170 L 1097 172 L 1095 178 L 1093 172 L 1087 170 L 1093 168 Z" />
          </g>
        </g>
      );

    case "natureza":
      // Inspirado no print 3: copa de floresta e feixes diagonais de luz solar
      return (
        <g>
          <g className="elem-sway" opacity="0.18">
            <polygon points="180,0 265,0 445,240 315,240" fill="currentColor" />
            <polygon points="410,0 475,0 645,240 540,240" fill="currentColor" opacity="0.7" />
            <polygon points="820,0 905,0 1085,240 960,240" fill="currentColor" opacity="0.65" />
          </g>
          <g fill="currentColor" opacity="0.24">
            <path d="M 0 0 L 210 0 C 175 34, 130 42, 95 74 C 60 88, 30 116, 0 138 Z" />
            <path d="M 1200 0 L 975 0 C 1015 36, 1068 48, 1110 84 C 1142 98, 1172 122, 1200 144 Z" />
            <ellipse cx="62" cy="195" rx="22" ry="9" transform="rotate(-24 62 195)" />
            <ellipse cx="96" cy="212" rx="18" ry="8" transform="rotate(14 96 212)" />
            <ellipse cx="1125" cy="202" rx="24" ry="9" transform="rotate(22 1125 202)" />
          </g>
        </g>
      );

    case "vento":
      // Inspirado no print 4: vórtices espirais e correntes de ar medievais
      return (
        <g
          className="elem-sway"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          opacity="0.3"
        >
          <path
            d="M 40 72 C 190 42, 340 95, 510 64 C 620 44, 675 78, 635 102 C 605 118, 565 104, 578 84"
            strokeWidth="1.7"
          />
          <path
            d="M 180 156 C 340 124, 510 176, 710 144 C 830 125, 900 158, 860 182 C 830 198, 795 184, 808 164"
            strokeWidth="1.5"
          />
          <path d="M 650 58 C 810 34, 960 82, 1140 52" strokeWidth="1.2" />
          <path d="M 20 192 C 150 172, 260 208, 410 188" strokeWidth="1.1" />
          <g transform="translate(1035, 132)" opacity="0.75">
            <ellipse cx="0" cy="0" rx="68" ry="18" strokeWidth="1.3" />
            <ellipse cx="0" cy="14" rx="48" ry="13" strokeWidth="1.2" />
            <ellipse cx="0" cy="27" rx="28" ry="8" strokeWidth="1.1" />
          </g>
        </g>
      );

    case "metal":
      // Inspirado no print 5: engrenagens medievais de relojoaria e arco de astrolábio
      return (
        <g fill="none" stroke="currentColor" opacity="0.24">
          <g transform="translate(1065, 115)">
            <g className="elem-slow-spin">
              <circle cx="0" cy="0" r="64" strokeWidth="2.2" strokeDasharray="10 8" />
              <circle cx="0" cy="0" r="48" strokeWidth="1.5" />
              <circle cx="0" cy="0" r="18" strokeWidth="2" />
              <path
                d="M -48 0 L 48 0 M 0 -48 L 0 48 M -34 -34 L 34 34 M -34 34 L 34 -34"
                strokeWidth="1.1"
              />
            </g>
          </g>
          <g transform="translate(955, 178)">
            <g className="elem-slow-spin-reverse">
              <circle cx="0" cy="0" r="36" strokeWidth="2" strokeDasharray="7 6" />
              <circle cx="0" cy="0" r="24" strokeWidth="1.3" />
              <circle cx="0" cy="0" r="8" strokeWidth="1.5" />
            </g>
          </g>
          <g transform="translate(115, 175)">
            <g className="elem-slow-spin-reverse">
              <circle cx="0" cy="0" r="42" strokeWidth="1.8" strokeDasharray="8 6" />
              <circle cx="0" cy="0" r="28" strokeWidth="1.2" />
            </g>
          </g>
        </g>
      );

    case "raio":
      // Inspirado no print 6: nuvens de tempestade e arcos elétricos ramificados
      return (
        <g>
          <g fill="currentColor" opacity="0.14">
            <ellipse cx="220" cy="18" rx="180" ry="38" />
            <ellipse cx="640" cy="12" rx="220" ry="42" />
            <ellipse cx="1010" cy="20" rx="190" ry="36" />
          </g>
          <g
            className="elem-pulse"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.34"
          >
            <path d="M 240 0 L 218 46 L 238 52 L 204 114 L 224 120 L 188 184" strokeWidth="1.9" />
            <path d="M 218 46 L 252 78 L 244 102" strokeWidth="1.1" />
            <path d="M 760 0 L 742 38 L 764 44 L 732 104 L 750 112 L 716 172" strokeWidth="1.7" />
            <path d="M 1030 0 L 1012 48 L 1034 55 L 998 122 L 1018 128 L 986 196" strokeWidth="2" />
            <path d="M 998 122 L 964 148" strokeWidth="1.1" />
          </g>
        </g>
      );

    case "gelo":
      // Inspirado no print 7: arcos góticos/colunata gelada e flocos cristalinos
      return (
        <g>
          <g fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.22">
            <path d="M 60 240 L 60 95 A 65 75 0 0 1 190 95 L 190 240" />
            <path d="M 230 240 L 230 95 A 65 75 0 0 1 360 95 L 360 240" />
            <path d="M 840 240 L 840 95 A 65 75 0 0 1 970 95 L 970 240" />
            <path d="M 1010 240 L 1010 95 A 65 75 0 0 1 1140 95 L 1140 240" />
            <line x1="20" y1="212" x2="1180" y2="212" strokeWidth="1" opacity="0.6" />
          </g>
          <g className="elem-pulse" stroke="currentColor" strokeWidth="1.2" opacity="0.38">
            <path d="M 480 62 L 480 82 M 471 67 L 489 77 M 489 67 L 471 77" />
            <path d="M 730 132 L 730 148 M 723 136 L 737 144 M 737 136 L 723 144" />
            <circle cx="155" cy="148" r="2.2" fill="currentColor" />
            <circle cx="620" cy="48" r="2" fill="currentColor" />
            <circle cx="910" cy="158" r="2.3" fill="currentColor" />
          </g>
        </g>
      );

    case "indizivel":
      // Baseado em elem-indizivel.png: selo arcano abissal e anéis rúnicos girando
      return (
        <g fill="none" stroke="currentColor" opacity="0.26">
          <g transform="translate(1035, 120)">
            <g className="elem-slow-spin">
              <circle cx="0" cy="0" r="76" strokeWidth="1.5" strokeDasharray="4 6" />
              <circle cx="0" cy="0" r="58" strokeWidth="1.2" />
              <polygon points="0,-54 47,27 -47,27" strokeWidth="1.2" />
              <polygon points="0,54 47,-27 -47,-27" strokeWidth="1.2" />
            </g>
            <g className="elem-slow-spin-reverse">
              <circle cx="0" cy="0" r="32" strokeWidth="1.4" strokeDasharray="12 5" />
            </g>
          </g>
          <g className="elem-pulse" opacity="0.5">
            <path d="M 0 180 Q 150 140, 320 185 T 640 175" strokeWidth="1.1" />
          </g>
        </g>
      );

    case "ruptura":
      // Eco Inerte / Ruptura Absoluta (baseado em elem-ruptura.png): fissuras dimensionais
      return (
        <g>
          <g
            className="elem-pulse"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.3"
          >
            <path d="M 960 0 L 945 48 L 972 86 L 936 138 L 964 192 L 946 240" strokeWidth="1.8" />
            <path d="M 972 86 L 1038 112 L 1076 96" strokeWidth="1.2" />
            <path d="M 936 138 L 880 156 L 852 188" strokeWidth="1.1" />
            <path d="M 165 0 L 182 42 L 154 78 L 178 124" strokeWidth="1.3" opacity="0.7" />
          </g>
          <g className="elem-sway" fill="currentColor" opacity="0.28">
            <polygon points="910,72 918,64 924,74 914,80" />
            <polygon points="1028,154 1036,146 1042,158 1032,162" />
            <polygon points="212,142 220,136 224,146 216,150" />
          </g>
        </g>
      );

    case "acido":
      // Dragoriano Cobre/Latão (Ácido): bolhas alquímicas e vapores corrosivos
      return (
        <g className="elem-rise" fill="none" stroke="currentColor" opacity="0.3">
          <circle cx="180" cy="188" r="10" strokeWidth="1.4" />
          <circle cx="206" cy="162" r="5" strokeWidth="1.2" />
          <circle cx="480" cy="196" r="12" strokeWidth="1.4" />
          <circle cx="890" cy="176" r="14" strokeWidth="1.5" />
          <circle cx="924" cy="142" r="7" strokeWidth="1.3" />
          <circle cx="1055" cy="192" r="9" strokeWidth="1.4" />
          <path
            d="M 850 240 C 865 205, 845 175, 868 140 M 1020 240 C 1035 205, 1015 170, 1040 135"
            strokeWidth="1.2"
          />
        </g>
      );

    case "magma":
      // Dragoriano Dourado (Magma): fissuras vulcânicas incandescentes
      return (
        <g className="elem-pulse" fill="none" stroke="currentColor" opacity="0.32">
          <path
            d="M 0 220 L 120 185 L 210 205 L 340 170 L 460 212 L 590 182 L 730 215 L 880 174 L 1010 206 L 1200 184"
            strokeWidth="2"
          />
          <path d="M 340 170 L 385 135 M 880 174 L 925 130 M 590 182 L 620 148" strokeWidth="1.3" />
          <circle cx="385" cy="122" r="2.2" fill="currentColor" />
          <circle cx="925" cy="116" r="2.5" fill="currentColor" />
        </g>
      );

    case "prata-fervente":
      // Dragoriano Prateado (Prata Fervente): mercúrio líquido e fios de vapor
      return (
        <g className="elem-sway" fill="none" stroke="currentColor" opacity="0.3">
          <path
            d="M 0 198 C 120 172, 240 216, 380 190 C 520 164, 660 216, 820 188 C 960 162, 1080 210, 1200 188"
            strokeWidth="1.8"
          />
          <path
            d="M 920 176 C 905 135, 938 102, 916 62 M 1010 180 C 995 140, 1028 105, 1006 66"
            strokeWidth="1.2"
          />
          <ellipse cx="965" cy="196" rx="44" ry="10" strokeWidth="1.2" />
        </g>
      );

    case "veneno":
      // Dragoriano Esmeralda (Veneno): ramos espinhosos e esporos de miasma
      return (
        <g>
          <g fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.28">
            <path d="M 0 220 C 75 182, 130 198, 210 158 C 255 138, 290 150, 340 128" />
            <path d="M 1200 215 C 1110 175, 1045 194, 965 152 C 920 132, 885 146, 835 124" />
          </g>
          <g className="elem-pulse" fill="currentColor" opacity="0.36">
            <circle cx="245" cy="120" r="3" />
            <circle cx="285" cy="102" r="2" />
            <circle cx="945" cy="115" r="3.2" />
            <circle cx="905" cy="96" r="2.2" />
            <circle cx="600" cy="182" r="2.4" />
          </g>
        </g>
      );

    case "plasma":
      // Dragoriano Ametista (Plasma): arcos ionizados e anéis estelares
      return (
        <g fill="none" stroke="currentColor" opacity="0.28">
          <g transform="translate(1035, 120)">
            <g className="elem-slow-spin">
              <ellipse cx="0" cy="0" rx="74" ry="26" strokeWidth="1.4" transform="rotate(24)" />
              <ellipse cx="0" cy="0" rx="74" ry="26" strokeWidth="1.4" transform="rotate(-24)" />
            </g>
            <circle
              cx="0"
              cy="0"
              r="14"
              fill="currentColor"
              opacity="0.35"
              className="elem-pulse"
            />
          </g>
          <path d="M 140 82 Q 260 44, 380 88" strokeWidth="1.2" className="elem-pulse" />
        </g>
      );
  }
}

export function ElementalBannerArt({ elementDisplay }: { elementDisplay: SheetElementDisplay }) {
  const visualKey = resolveVisualKey(elementDisplay);
  const rgbTriplet =
    elementDisplay.elementId === null ? hexToRgbTriplet(elementDisplay.color) : null;
  const hasRightFocalEmblem =
    visualKey === "metal" ||
    visualKey === "indizivel" ||
    visualKey === "plasma" ||
    visualKey === "vento";
  const crestIcon =
    elementDisplay.elementId && !hasRightFocalEmblem
      ? ELEMENT_INFO[elementDisplay.elementId].icon
      : null;

  return (
    <div
      className="element-banner-layer no-print"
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
      <div className="element-banner-sheen" />
      <MedievalCornerOrnaments />
      <svg
        data-testid="elemental-banner-svg"
        data-element-visual={visualKey}
        viewBox="0 0 1200 240"
        preserveAspectRatio="xMaxYMid slice"
        className="elem-banner-svg"
      >
        {renderElementScene(visualKey)}
      </svg>
      {crestIcon && (
        <img src={crestIcon} alt="" className="elem-banner-crest" loading="lazy" decoding="async" />
      )}
    </div>
  );
}
