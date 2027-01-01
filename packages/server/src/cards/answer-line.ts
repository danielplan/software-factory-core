// The last line of a readiness check's answer (readiness.ts), and the hidden
// marks of the question a held card carries.

// What the line says after its word; null when it does not start with it.
export function after(line: string, word: string): string | null {
  return line.toUpperCase().startsWith(word)
    ? line.slice(word.length).trim()
    : null;
}

// The named words of the JSON after the line's word; empty ones where the
// answer gives none.
export function jsonAfter(
  line: string,
  word: string,
  names: string[],
): string[] {
  const json = after(line, word);
  if (!json) return [];
  try {
    const read = JSON.parse(json) as Record<string, unknown>;
    return names.map((name) => {
      const one = read[name];
      return typeof one === "string" ? one.trim() : "";
    });
  } catch {
    // Not JSON after all: the answer is unclear, and the card goes on.
    return [];
  }
}

// The marks of a factory's question, which the Factory page reads.
export function askedMarks(ask: object): string[] {
  return [
    `<!-- software-factory:ask\n${JSON.stringify(ask).replaceAll(">", "\\u003e")}\n-->`,
    "",
    "<!-- software-factory:question -->",
  ];
}
