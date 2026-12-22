import * as XLSX from "xlsx";

export interface ImportedPaperRow {
  url: string;
  title: string;
  abstract: string;
  separation: string; // Domain / Category / Subtopic / Group label from the spreadsheet
}

function findColumn(headers: string[], patterns: RegExp[]): string | undefined {
  for (const pat of patterns) {
    const match = headers.find((h) => pat.test(h.toLowerCase()));
    if (match) return match;
  }
  return undefined;
}

export async function parseSpreadsheetLinks(
  file: File
): Promise<ImportedPaperRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const rows: ImportedPaperRow[] = [];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;

    const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: "",
    });
    if (jsonRows.length === 0) continue;

    const headers = Object.keys(jsonRows[0]);
    const urlCol = findColumn(headers, [
      /url|link|href|website/,
      /doi/,
    ]);
    const titleCol = findColumn(headers, [
      /title|paper\s*name|article/,
      /topic|name/,
    ]);
    const sepCol = findColumn(headers, [
      /separation|sub\s*domain|sub\s*topic|category|domain|group|section|cluster/,
    ]);
    const absCol = findColumn(headers, [
      /abstract|summary|notes|description|collection/,
    ]);

    for (const row of jsonRows) {
      const rawUrl = urlCol ? String(row[urlCol] ?? "").trim() : "";
      const rawTitle = titleCol ? String(row[titleCol] ?? "").trim() : "";
      const rawSep = sepCol ? String(row[sepCol] ?? "").trim() : sheetName;
      const rawAbs = absCol ? String(row[absCol] ?? "").trim() : "";

      // Extract URL if a cell contains extra text or DOI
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
  }

  return rows;
}
