// A result the factory keeps in a file beside a card's run, as a hidden block
// under words for people: the block is the only part that is read back.

import { existsSync, readFileSync } from "node:fs";

import type { z } from "zod";

const END = "-->";
const startOf = (name: string) => `<!-- software-factory:${name}`;

export function keptBlock(name: string, value: unknown): string {
  // JSON that cannot close the comment it sits in.
  const json = JSON.stringify(value)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e");
  return `${startOf(name)} ${json} ${END}`;
}

// What the file keeps; null when there is none, or it is not whole.
export function readKept<T>(
  file: string,
  name: string,
  schema: z.ZodType<T>,
): T | null {
  if (!existsSync(file)) return null;
  const text = readFileSync(file, "utf8");
  const from = text.lastIndexOf(startOf(name));
  const to = text.indexOf(END, from);
  if (from === -1 || to === -1) return null;
  try {
    const read = schema.safeParse(
      JSON.parse(text.slice(from + startOf(name).length, to)),
    );
    return read.success ? read.data : null;
  } catch {
    return null;
  }
}
