import { stripVTControlCharacters } from "node:util";

const NOTE_LIMIT = 400;
const SECRET = /token|authorization|password|secret|api[-_]?key/i;

function cleanField(field: string): string {
  const key = field.split(/[:=]/, 1)[0] ?? "";
  return SECRET.test(key) ? key.trim() + "=[redacted]" : field;
}

// Record a bounded diagnostic rather than commands, shell dumps or replies.
export function runDiagnostic(text: string | null): string | null {
  if (!text) return null;
  const line = stripVTControlCharacters(text.split("\n\n", 1)[0] ?? "")
    .replace(/\bBearer\s+[^\s,;"']+/gi, "Bearer [redacted]")
    .replace(/\b[-\w]+"?\s*[:=]\s*(?:"[^"]*"|'[^']*'|[^\s,;]+)/g, cleanField)
    .replace(/\b(?:gh[pousr]_\w+|github_pat_\w+|sk-[\w-]+)\b/g, "[redacted]")
    .replace(/\b(\w+:\/\/)[^\s/@:]+:[^\s/@]+@/g, "$1[redacted]@")
    .trim();
  return line.slice(0, NOTE_LIMIT) || null;
}
