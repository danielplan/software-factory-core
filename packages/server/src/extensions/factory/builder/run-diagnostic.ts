import { stripVTControlCharacters } from "node:util";

const NOTE_LIMIT = 400;
// Why a step ended: kept whole, so a person can read all of it.
const REASON_LIMIT = 4_000;
const SECRET_FIELD =
  /(\b[-\w]{0,40}(?:token|authorization|password|secret|api[-_]?key)(?:[-_][-\w]{0,40})?\b["']?[ \t]*[:=])[^\r\n,;]+/gi;

function blanked(text: string): string {
  return stripVTControlCharacters(text)
    .replace(/\bBearer\s+[^\s,;"']+/gi, "Bearer [redacted]")
    .replace(SECRET_FIELD, "$1=[redacted]")
    .replace(/\b(?:gh[pousr]_\w+|github_pat_\w+|sk-[\w-]+|(?:sk|rk)_(?:live|test)_\w+|AKIA[0-9A-Z]{16})\b/g, "[redacted]")
    .replace(/\b(\w+:\/\/)[^\s/@:]+:[^\s/@]+@/g, "$1[redacted]@")
    .trim();
}

// Record a bounded diagnostic rather than commands, shell dumps or replies.
export function runDiagnostic(text: string | null): string | null {
  if (!text) return null;
  return blanked(text.split("\n\n", 1)[0] ?? "").slice(0, NOTE_LIMIT) || null;
}

// A step's reason, with every paragraph.
export function runNote(text: string | null): string | null {
  if (!text) return null;
  return blanked(text).slice(0, REASON_LIMIT) || null;
}
