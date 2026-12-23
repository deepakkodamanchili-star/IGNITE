import { NextRequest, NextResponse } from "next/server";
import { deduplicatePapers } from "@/lib/deduplicate";
import type { Paper } from "@/types/project";

export const runtime = "nodejs";

function extractSectionExcerpt(
  fullText: string,
  headingPattern: RegExp,
  maxLen = 1200
): string {
  const match = fullText.match(headingPattern);
  if (!match || match.index === undefined) return "";
  const start = match.index + match[0].length;
  return fullText
    .slice(start, start + maxLen)
    .replace(/\s+/g, " ")
    .trim();
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("multipart/form-data")) {
    return NextResponse.json(
      { error: "Send PDFs as multipart/form-data under the 'files' field." },
      { status: 400 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart/form-data payload." },
      { status: 400 }
    );
  }

  try {
    const files = formData
      .getAll("files")
      .filter((entry): entry is File => entry instanceof File);

    if (files.length === 0) {
      return NextResponse.json(
        { error: "Upload at least one PDF file under the 'files' field." },
        { status: 400 }
      );
    }

    // Use pdf-parse/lib/pdf-parse.js to avoid the package's debug self-test file read in bundlers.
    const pdfParseModule = await import("pdf-parse/lib/pdf-parse.js");
    const pdfParse = pdfParseModule.default ?? pdfParseModule;

    const extracted: Paper[] = [];
    const errors: Array<{ file: string; error: string }> = [];

    for (const file of files) {
      try {
        const buffer = Buffer.from(await file.arrayBuffer());
        const parsed = (await pdfParse(buffer)) as {
          text?: string;
          numpages?: number;
          info?: { Title?: string; Author?: string };
        };
        const rawText = (parsed.text ?? "").replace(/\r/g, "\n").trim();
        if (!rawText) {
          errors.push({ file: file.name, error: "No extractable text found in PDF." });
          continue;
        }

        const compact = rawText.replace(/\s+/g, " ").trim();
        const abstract =
          extractSectionExcerpt(rawText, /\babstract\b[:\s]*/i, 1600) ||
          compact.slice(0, 1400);
        const methodology = extractSectionExcerpt(
          rawText,
          /\b(methodology|methods|materials and methods)\b[:\s]*/i,
          1200
        );
        const results = extractSectionExcerpt(
          rawText,
          /\b(results|findings|experiments)\b[:\s]*/i,
          1200
        );
        const conclusion = extractSectionExcerpt(
          rawText,
          /\b(conclusion|conclusions|discussion)\b[:\s]*/i,
          1200
        );

        const title =
          parsed.info?.Title?.trim() ||
          file.name.replace(/\.pdf$/i, "").replace(/[-_]+/g, " ").trim();
        const author = parsed.info?.Author?.trim();
        const yearMatch = compact.match(/\b(19|20)\d{2}\b/);

        extracted.push({
          id: `pdf:${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          title,
          authors: author ? [author] : ["Uploaded PDF"],
          year: yearMatch ? Number(yearMatch[0]) : new Date().getFullYear(),
          abstract: [
            abstract,
            methodology ? `\n\n[Methods Excerpt] ${methodology}` : "",
            results ? `\n\n[Results Excerpt] ${results}` : "",
            conclusion ? `\n\n[Conclusion Excerpt] ${conclusion}` : "",
          ]
            .join("")
            .slice(0, 5000),
          source: "upload",
        });
      } catch (err) {
        errors.push({
          file: file.name,
          error: err instanceof Error ? err.message : "Failed to parse PDF",
        });
      }
    }

    const { unique, duplicates } = deduplicatePapers(extracted, 0.5);

    return NextResponse.json({
      papers: unique,
      duplicatesRemoved: duplicates.length,
      duplicates,
      errors,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "PDF parsing failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
