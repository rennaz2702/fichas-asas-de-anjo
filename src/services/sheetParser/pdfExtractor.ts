import { PDFDocument } from "pdf-lib";
import * as pdfjsLib from "pdfjs-dist";
import { cleanLine } from "./textCleaner";
import type { ExtractedDocument } from "./types";

let workerConfigured = false;

function ensurePdfWorker() {
  if (workerConfigured) return;
  workerConfigured = true;
  if (typeof window !== "undefined") {
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url,
    ).toString();
  }
}

async function extractAcroFormLines(bytes: Uint8Array): Promise<string[]> {
  try {
    const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const form = pdfDoc.getForm();
    const fields = form.getFields();
    if (!fields || fields.length === 0) return [];

    const lines: string[] = [];
    for (const field of fields) {
      const name = field.getName().trim();
      let val = "";
      if ("getText" in field && typeof field.getText === "function") {
        val = String(field.getText() ?? "").trim();
      } else if ("getSelected" in field && typeof field.getSelected === "function") {
        const sel = field.getSelected();
        val = Array.isArray(sel) ? sel.join(", ") : String(sel ?? "");
      } else if ("isChecked" in field && typeof field.isChecked === "function") {
        val = field.isChecked() ? "Sim" : "";
      }
      if (name && val) {
        const cleaned = cleanLine(`${name}: ${val}`);
        if (cleaned) lines.push(cleaned);
      }
    }
    return lines;
  } catch {
    return [];
  }
}

interface PositionedItem {
  str: string;
  x: number;
  y: number;
}

async function extractPositionalPdfLines(bytes: Uint8Array): Promise<string[]> {
  ensurePdfWorker();
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(bytes),
    useSystemFonts: true,
    disableFontFace: true,
  });
  const pdf = await loadingTask.promise;
  const allLines: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const items: PositionedItem[] = [];

    for (const rawItem of content.items) {
      if (!("str" in rawItem)) continue;
      const str = String(rawItem.str ?? "").trim();
      if (!str) continue;
      const transform = Array.isArray(rawItem.transform) ? rawItem.transform : [1, 0, 0, 1, 0, 0];
      items.push({
        str,
        x: Number(transform[4] ?? 0),
        y: Number(transform[5] ?? 0),
      });
    }

    // Group items by Y coordinate (within 3.5pt tolerance) top-to-bottom
    items.sort((a, b) => b.y - a.y || a.x - b.x);
    const rows: PositionedItem[][] = [];
    for (const item of items) {
      const lastRow = rows[rows.length - 1];
      if (!lastRow || Math.abs(lastRow[0].y - item.y) > 3.5) {
        rows.push([item]);
      } else {
        lastRow.push(item);
      }
    }

    for (const row of rows) {
      row.sort((a, b) => a.x - b.x);
      // Preserve column gaps (>= 18pt) with double space / separator hint
      let line = "";
      let prevEndX: number | null = null;
      for (const cell of row) {
        if (prevEndX !== null) {
          const gap = cell.x - prevEndX;
          line += gap > 18 ? "  " : " ";
        }
        line += cell.str;
        prevEndX = cell.x + cell.str.length * 4.2;
      }
      const cleaned = cleanLine(line);
      if (cleaned) allLines.push(cleaned);
    }
  }

  return allLines;
}

/**
 * Extracts AcroForm fields (via `pdf-lib`) and positional text lines (via `pdfjs-dist`)
 * 100% client-side.
 */
export async function extractPdfDocument(bytes: Uint8Array): Promise<ExtractedDocument> {
  const [acroLines, layoutLines] = await Promise.all([
    extractAcroFormLines(bytes),
    extractPositionalPdfLines(bytes),
  ]);

  const combined = [...acroLines, ...layoutLines];
  if (combined.length === 0) {
    throw new Error(
      "Não foi possível extrair texto deste PDF (pode ser um PDF digitalizado como imagem). Tente colar o texto ou enviar em .DOCX.",
    );
  }

  return {
    lines: combined,
    tables: [],
    rawText: combined.join("\n"),
    sourceFormat: "pdf",
  };
}
