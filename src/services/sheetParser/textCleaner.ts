const PLACEHOLDER_EXACT = new Set([
  "(a escolha do jogador)",
  "(à escolha do jogador)",
  "a escolha do jogador",
  "à escolha do jogador",
  "—",
  "–",
  "-",
  "--",
  "---",
  "n/a",
  "nenhum",
  "nenhuma",
  "...",
]);

/**
 * Strips literal placeholders like `(à escolha do jogador)`, dashes, and empty cells.
 */
export function cleanCellOrValue(raw: string): string {
  const normalized = raw
    .replace(/\u00a0/g, " ")
    .replace(/\t+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();

  if (!normalized) return "";
  if (/^[\s_\-–—=|│┌┐└┘├┤┬┴┼·•*]+$/.test(normalized)) return "";

  const withoutPlaceholder = normalized
    .replace(/\(\s*[aà]\s+escolha\s+do\s+jogador\s*\)/gi, "")
    .trim();

  const lower = withoutPlaceholder.toLowerCase();
  if (!withoutPlaceholder || PLACEHOLDER_EXACT.has(lower)) return "";
  return withoutPlaceholder;
}

/**
 * Cleans an entire document line: normalizes tabs/spaces, drops decorative
 * underscore/border lines, and preserves multi-field spacing.
 */
export function cleanLine(raw: string): string {
  const line = raw
    .replace(/\u00a0/g, " ")
    .replace(/\r/g, "")
    .replace(/\t+/g, "  ")
    .replace(/ {2,}/g, " ")
    .trim();

  if (!line) return "";
  if (/^[\s_\-–—=|│┌┐└┘├┤┬┴┼·•*]{2,}$/.test(line)) return "";

  // Strip standalone placeholders inside lines without breaking surrounding labels
  const cleaned = line
    .replace(/\(\s*[aà]\s+escolha\s+do\s+jogador\s*\)/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  if (!cleaned || /^[\s_\-–—=|]+$/.test(cleaned)) return "";
  return cleaned;
}

export function cleanLines(rawText: string): string[] {
  return rawText
    .split(/\r?\n/)
    .map(cleanLine)
    .filter((line) => line.length > 0);
}

export function normalizeLookup(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
