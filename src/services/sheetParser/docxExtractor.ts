import JSZip from "jszip";
import { cleanCellOrValue, cleanLine } from "./textCleaner";
import type { ExtractedDocument, ParsedTable } from "./types";

function getLocalElements(parent: Element | Document, localName: string): Element[] {
  const result: Element[] = [];
  const all = parent.getElementsByTagName("*");
  for (let i = 0; i < all.length; i++) {
    const el = all[i];
    if (el.localName === localName || el.tagName.endsWith(`:${localName}`)) {
      result.push(el);
    }
  }
  return result;
}

function extractParagraphText(pEl: Element): string {
  const parts: string[] = [];
  const walk = (node: Node) => {
    if (node.nodeType !== 1) return;
    const el = node as Element;
    const local = el.localName || el.tagName.split(":").pop() || "";
    if (local === "t") {
      parts.push(el.textContent ?? "");
      return;
    }
    if (local === "tab") {
      parts.push("  ");
      return;
    }
    if (local === "br") {
      parts.push("\n");
      return;
    }
    for (let i = 0; i < el.childNodes.length; i++) {
      walk(el.childNodes[i]);
    }
  };
  walk(pEl);
  return parts.join("");
}

function extractTable(tblEl: Element): ParsedTable | null {
  const trElements = Array.from(tblEl.children).filter(
    (c) => c.localName === "tr" || c.tagName.endsWith(":tr"),
  );
  const rows: string[][] = [];

  for (const tr of trElements) {
    const tcElements = Array.from(tr.children).filter(
      (c) => c.localName === "tc" || c.tagName.endsWith(":tc"),
    );
    const cells = tcElements.map((tc) => {
      const pEls = getLocalElements(tc, "p");
      const cellText = pEls
        .map((p) => extractParagraphText(p))
        .join("\n")
        .trim();
      return cleanCellOrValue(cellText);
    });
    if (cells.some((c) => c.length > 0)) {
      rows.push(cells);
    }
  }

  if (rows.length === 0) return null;
  return {
    headers: rows[0],
    rows: rows.slice(1),
  };
}

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function extractParagraphTextFromXml(xmlFragment: string): string {
  const tokens =
    xmlFragment.match(
      /<w:t(?:\s[^>]*)?>[\s\S]*?<\/w:t>|<w:tab(?:\s[^>]*)?\/>|<w:br(?:\s[^>]*)?\/>/g,
    ) ?? [];
  return tokens
    .map((tok) => {
      if (tok.startsWith("<w:tab")) return "  ";
      if (tok.startsWith("<w:br")) return "\n";
      return decodeXmlEntities(tok.replace(/<[^>]+>/g, ""));
    })
    .join("");
}

function extractDocxFromXmlFallback(xml: string): { lines: string[]; tables: ParsedTable[] } {
  const lines: string[] = [];
  const tables: ParsedTable[] = [];
  const bodyMatch = xml.match(/<w:body[^>]*>([\s\S]*?)<\/w:body>/i);
  const bodyContent = bodyMatch ? bodyMatch[1] : xml;

  // Split top-level tables vs paragraphs outside tables
  const parts = bodyContent.split(/(<w:tbl\b[\s\S]*?<\/w:tbl>)/gi);
  for (const part of parts) {
    if (!part.trim()) continue;
    if (/^<w:tbl\b/i.test(part)) {
      const trMatches = part.match(/<w:tr\b[\s\S]*?<\/w:tr>/gi) ?? [];
      const rows: string[][] = [];
      for (const tr of trMatches) {
        const tcMatches = tr.match(/<w:tc\b[\s\S]*?<\/w:tc>/gi) ?? [];
        const cells = tcMatches.map((tc) => {
          const pMatches = tc.match(/<w:p\b[\s\S]*?<\/w:p>/gi) ?? [];
          const cellText = pMatches.map(extractParagraphTextFromXml).join("\n").trim();
          return cleanCellOrValue(cellText);
        });
        if (cells.some((c) => c.length > 0)) rows.push(cells);
      }
      if (rows.length > 0) {
        tables.push({ headers: rows[0], rows: rows.slice(1) });
      }
    } else {
      const pMatches = part.match(/<w:p\b[\s\S]*?<\/w:p>/gi) ?? [];
      for (const p of pMatches) {
        const raw = extractParagraphTextFromXml(p);
        for (const sub of raw.split(/\r?\n/)) {
          const cleaned = cleanLine(sub);
          if (cleaned) lines.push(cleaned);
        }
      }
    }
  }
  return { lines, tables };
}

/**
 * Parses a `.docx` file 100% client-side using JSZip + `word/document.xml`,
 * preserving top-level paragraphs and structured Word tables (`<w:tbl>`).
 */
export async function extractDocxDocument(bytes: Uint8Array): Promise<ExtractedDocument> {
  const zip = await JSZip.loadAsync(bytes);
  const docEntry = zip.file("word/document.xml");
  if (!docEntry) {
    throw new Error("Arquivo .docx inválido: word/document.xml não encontrado.");
  }

  const xml = await docEntry.async("string");
  let lines: string[] = [];
  let tables: ParsedTable[] = [];

  if (typeof DOMParser === "undefined") {
    const parsed = extractDocxFromXmlFallback(xml);
    lines = parsed.lines;
    tables = parsed.tables;
  } else {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xml, "application/xml");
    const parserErr = doc.getElementsByTagName("parsererror");
    if (parserErr.length > 0) {
      throw new Error("Falha ao interpretar o XML interno do arquivo .docx.");
    }

    const body = getLocalElements(doc, "body")[0] ?? doc.documentElement;
    for (let i = 0; i < body.children.length; i++) {
      const child = body.children[i];
      const local = child.localName || child.tagName.split(":").pop() || "";

      if (local === "p") {
        const raw = extractParagraphText(child);
        for (const sub of raw.split(/\r?\n/)) {
          const cleaned = cleanLine(sub);
          if (cleaned) lines.push(cleaned);
        }
      } else if (local === "tbl") {
        const table = extractTable(child);
        if (table) {
          tables.push(table);
        }
      }
    }
  }

  const rawText = [
    ...lines,
    ...tables.flatMap((t) => [t.headers.join(" | "), ...t.rows.map((r) => r.join(" | "))]),
  ].join("\n");

  return {
    lines,
    tables,
    rawText,
    sourceFormat: "docx",
  };
}
