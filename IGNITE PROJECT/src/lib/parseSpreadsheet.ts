import readXlsxFile from "read-excel-file/browser";

export interface ImportedPaperRow {
  url: string;
  title: string;
  abstract: string;
  separation: string; // Domain / Category / Subtopic / Group label from the spreadsheet
}

function findColumn(headers: string[], patterns: RegExp[]): number {
  for (const pat of patterns) {
    const idx = headers.findIndex((h) => pat.test(h.toLowerCase()));
    if (idx !== -1) return idx;
  }
  return -1;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function extractRowsFromGrid(
  grid: string[][],
  sheetName: string
): ImportedPaperRow[] {
  if (grid.length < 2) return [];
  const headers = grid[0];
  const urlCol = findColumn(headers, [/url|link|href|website/, /doi/]);
  const titleCol = findColumn(headers, [/title|paper\s*name|article/, /topic|name/]);
  const sepCol = findColumn(headers, [
    /separation|sub\s*domain|sub\s*topic|category|domain|group|section|cluster/,
  ]);
  const absCol = findColumn(headers, [
    /abstract|summary|notes|description|collection/,
  ]);

  const rows: ImportedPaperRow[] = [];
  for (let r = 1; r < grid.length; r++) {
    const line = grid[r];
    const rawUrl = urlCol >= 0 ? (line[urlCol] ?? "").trim() : "";
    const rawTitle = titleCol >= 0 ? (line[titleCol] ?? "").trim() : "";
    const rawSep = sepCol >= 0 ? (line[sepCol] ?? "").trim() : sheetName;
    const rawAbs = absCol >= 0 ? (line[absCol] ?? "").trim() : "";

    const urlMatch = rawUrl.match(/https?:\/\/[^\s]+|10\.\d{4,9}\/[^\s]+/i);
    const url = urlMatch ? urlMatch[0] : "";

    if (!url && !rawTitle) continue;
    rows.push({
      url,
      title: rawTitle || url,
      abstract: rawAbs,
      separation: rawSep || sheetName,
    });
  }
  return rows;
}

export async function parseSpreadsheetLinks(
  file: File
): Promise<ImportedPaperRow[]> {
  const baseName = file.name.replace(/\.[^.]+$/, "");
  if (file.name.toLowerCase().endsWith(".csv")) {
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const grid = lines.map(parseCsvLine);
    return extractRowsFromGrid(grid, baseName);
  }

  const sheets = await readXlsxFile(file);
  const rows: ImportedPaperRow[] = [];
  for (const sheet of sheets) {
    const grid = sheet.data.map((row) =>
      row.map((cell) =>
        cell === null || cell === undefined ? "" : String(cell).trim()
      )
    );
    rows.push(...extractRowsFromGrid(grid, sheet.sheet || baseName));
  }
  return rows;
}
