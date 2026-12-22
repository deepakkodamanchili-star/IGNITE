import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GoogleGenAI } from "@google/genai";

// Ordered by verified availability & speed; falls through on 404/429/503.
const MODEL_CANDIDATES = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.5-flash",
  "gemini-flash-latest",
  "gemini-flash-lite-latest",
];

let cachedContext: string | null = null;

function getWorkspaceContext(): string {
  if (cachedContext !== null) return cachedContext;
  const parts: string[] = [];
  for (const filename of ["skills.md", "agents.md"]) {
    try {
      const content = readFileSync(join(process.cwd(), filename), "utf8").trim();
      if (content) parts.push(`--- ${filename} ---\n${content}`);
    } catch {
      // Skip if file is unavailable in the runtime bundle.
    }
  }
  cachedContext = parts.join("\n\n");
  return cachedContext;
}

function isRetryableModelError(error: unknown): boolean {
  const message =
    error instanceof Error ? error.message : String(error ?? "");
  return /404|429|503|NOT_FOUND|RESOURCE_EXHAUSTED|UNAVAILABLE|overloaded|no longer available/i.test(
    message
  );
}

export async function generateStructuredJson(params: {
  apiKey: string;
  systemInstruction: string;
  contents: string;
}): Promise<{ text: string; model: string }> {
  const ai = new GoogleGenAI({ apiKey: params.apiKey });
  const workspaceContext = getWorkspaceContext();
  const fullInstruction = workspaceContext
    ? `${params.systemInstruction}\n\nUse the following project context (skills.md and agents.md) to match ScholarIDE's academic voice, integrity rules, and student-researcher context. Still return ONLY the requested JSON.\n\n${workspaceContext}`
    : params.systemInstruction;

  let lastError: unknown;
  for (const model of MODEL_CANDIDATES) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: params.contents,
        config: {
          systemInstruction: fullInstruction,
          responseMimeType: "application/json",
        },
      });
      if (response.text) {
        return { text: response.text, model };
      }
      lastError = new Error(`Model ${model} returned an empty response`);
    } catch (error) {
      lastError = error;
      if (!isRetryableModelError(error)) {
        throw error;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("All Gemini models are currently unavailable");
}
