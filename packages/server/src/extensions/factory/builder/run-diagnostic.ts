import { stripVTControlCharacters } from "node:util";

const NOTE_LIMIT = 400;
const SECRET_FIELD =
  /(\b[-\w]{0,40}(?:token|authorization|password|secret|api[-_]?key)\b["']?[ \t]*[:=])[^\r\n,;]+/gi;

// Record a bounded diagnostic rather than commands, shell dumps or replies.
export function runDiagnostic(text: string | null): string | null {
  if (!text) return null;
  const line = stripVTControlCharacters(text.split("\n\n", 1)[0] ?? "")
    .replace(/\bBearer\s+[^\s,;"']+/gi, "Bearer [redacted]")
    .replace(SECRET_FIELD, "$1=[redacted]")
    .replace(/\b(?:gh[pousr]_\w+|github_pat_\w+|sk-[\w-]+)\b/g, "[redacted]")
    .replace(/\b(\w+:\/\/)[^\s/@:]+:[^\s/@]+@/g, "$1[redacted]@")
    .trim();
  return line.slice(0, NOTE_LIMIT) || null;
}
