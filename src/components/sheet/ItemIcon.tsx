import {
  ArrowUpRight,
  Backpack,
  BookOpen,
  CircleDot,
  CloudFog,
  Cross,
  Eye,
  Flame,
  FlaskConical,
  Gem,
  Glasses,
  KeyRound,
  Link,
  Package,
  Pill,
  Radio,
  Scroll,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Shirt,
  Skull,
  Sparkles,
  Sun,
  Tent,
  Utensils,
  Wrench,
} from "lucide-react";
import type { InventoryItem } from "../../types/rpg";

interface ItemIconProps {
  item: Pick<InventoryItem, "name" | "category" | "iconKey">;
  size?: number;
}

function resolveIconKey(item: Pick<InventoryItem, "name" | "category" | "iconKey">): string {
  if (item.iconKey) return item.iconKey;
  const n = item.name.toLowerCase();
  if (n.includes("poção") || n.includes("antídoto")) return "potion-hp";
  if (n.includes("elixir")) return "elixir";
  if (n.includes("lanterna")) return "lantern";
  if (n.includes("tocha")) return "torch";
  if (n.includes("amuleto") || n.includes("talismã")) return "amulet";
  if (n.includes("colar")) return "necklace";
  if (n.includes("kit-médico") || n.includes("socorro")) return "medkit";
  if (n.includes("capa") || n.includes("manto")) return "cloak";
  if (n.includes("pedra")) return "stone";
  if (n.includes("brinco")) return "earring";
  if (n.includes("pílula")) return "pill";
  if (n.includes("óculos")) return "glasses";
  if (n.includes("livro")) return "book";
  if (n.includes("pó")) return "powder";
  if (n.includes("cristal")) return "crystal";
  if (n.includes("pergaminho")) return "scroll";
  if (n.includes("bracelete")) return "bracer";
  if (n.includes("granada") || n.includes("fumaça")) return "smoke";
  if (n.includes("lente") || n.includes("luneta")) return "lens";
  if (n.includes("anel")) return "ring";
  if (n.includes("bálsamo")) return "balm";
  if (n.includes("mochila")) return "backpack";
  if (n.includes("alquimia")) return "alchemy";
  if (n.includes("ferramenta") || n.includes("engenharia")) return "tools";
  if (n.includes("gazua")) return "lockpick";
  if (n.includes("osso")) return "armor-bone";
  if (n.includes("dragão") || n.includes("escama")) return "armor-dragon";
  if (item.category === "Armadura") return "armor-plate";
  if (n.includes("espinhoso")) return "shield-spiked";
  if (item.category === "Escudo") return "shield-wood";
  if (item.category === "Munição" || n.includes("flecha")) return "arrow-common";
  if (item.category === "Artefato") return "artifact";
  return "default";
}

export function ItemIcon({ item, size = 16 }: ItemIconProps) {
  const key = resolveIconKey(item);
  const wrapClass = "flex h-8 w-8 shrink-0 items-center justify-center rounded-md border";

  let color = "var(--accent)";
  let bg = "var(--accent-soft)";
  let icon = <Package size={size} aria-hidden="true" />;

  switch (key) {
    case "potion-hp":
    case "potion-antidote":
      color = "var(--hp-color)";
      bg = "var(--hp-soft)";
      icon = <FlaskConical size={size} aria-hidden="true" />;
      break;
    case "potion-mn":
    case "elixir":
    case "alchemy":
      color = "var(--mn-color)";
      bg = "var(--mn-soft)";
      icon = <FlaskConical size={size} aria-hidden="true" />;
      break;
    case "lantern":
    case "torch":
      color = "var(--accent-strong)";
      icon =
        key === "lantern" ? (
          <Sun size={size} aria-hidden="true" />
        ) : (
          <Flame size={size} aria-hidden="true" />
        );
      break;
    case "amulet":
    case "necklace":
    case "talisman":
    case "crystal":
      icon = <Gem size={size} aria-hidden="true" />;
      break;
    case "medkit":
    case "balm":
      color = "var(--success)";
      bg = "var(--success-soft)";
      icon = <Cross size={size} aria-hidden="true" />;
      break;
    case "cloak":
      icon = <Shirt size={size} aria-hidden="true" />;
      break;
    case "stone":
      icon = <Radio size={size} aria-hidden="true" />;
      break;
    case "earring":
    case "ring":
    case "bracer":
      icon = <CircleDot size={size} aria-hidden="true" />;
      break;
    case "pill":
      color = "var(--danger)";
      bg = "var(--hp-soft)";
      icon = <Pill size={size} aria-hidden="true" />;
      break;
    case "glasses":
      icon = <Glasses size={size} aria-hidden="true" />;
      break;
    case "lens":
      icon = <Eye size={size} aria-hidden="true" />;
      break;
    case "book":
      icon = <BookOpen size={size} aria-hidden="true" />;
      break;
    case "scroll":
      icon = <Scroll size={size} aria-hidden="true" />;
      break;
    case "powder":
    case "smoke":
      color = "var(--text-secondary)";
      bg = "var(--bg-input)";
      icon = <CloudFog size={size} aria-hidden="true" />;
      break;
    case "backpack":
      icon = <Backpack size={size} aria-hidden="true" />;
      break;
    case "tools":
      icon = <Wrench size={size} aria-hidden="true" />;
      break;
    case "lockpick":
      icon = <KeyRound size={size} aria-hidden="true" />;
      break;
    case "rope":
    case "shackle":
      icon = <Link size={size} aria-hidden="true" />;
      break;
    case "ration":
    case "canteen":
      icon = <Utensils size={size} aria-hidden="true" />;
      break;
    case "bedroll":
      icon = <Tent size={size} aria-hidden="true" />;
      break;
    case "armor-bone":
      icon = <Skull size={size} aria-hidden="true" />;
      break;
    case "armor-dragon":
      color = "var(--hp-color)";
      bg = "var(--hp-soft)";
      icon = <ShieldCheck size={size} aria-hidden="true" />;
      break;
    case "armor-chain":
    case "armor-plate":
      icon = <ShieldCheck size={size} aria-hidden="true" />;
      break;
    case "shield-spiked":
      color = "var(--hp-color)";
      bg = "var(--hp-soft)";
      icon = <ShieldAlert size={size} aria-hidden="true" />;
      break;
    case "shield-wood":
    case "shield-tower":
      icon = <Shield size={size} aria-hidden="true" />;
      break;
    case "arrow-common":
    case "arrow-elven":
    case "arrow-whistling":
      color =
        key === "arrow-elven"
          ? "var(--success)"
          : key === "arrow-whistling"
            ? "var(--mn-color)"
            : "var(--accent)";
      icon = <ArrowUpRight size={size} aria-hidden="true" />;
      break;
    case "artifact":
      icon = <Sparkles size={size} aria-hidden="true" />;
      break;
    default:
      icon = <Package size={size} aria-hidden="true" />;
      break;
  }

  return (
    <span
      className={wrapClass}
      style={{
        borderColor: "var(--border-subtle)",
        backgroundColor: bg,
        color,
      }}
    >
      {icon}
    </span>
  );
}
