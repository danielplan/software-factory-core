// What an agent is given of the shared memory, made from the folder each
// time: the rules in full (a rule nobody opened does not hold), and the
// other files and the design pages with their first lines, to open those
// that fit the work. So there is no list to keep up to date.

import {
  designPagesOf,
  hasMemory,
  MEMORY_PATH,
  memoryPaths,
  README_PATH,
  textOf,
} from "./files.ts";

// The most one first line says.
const LINE = 160;

const firstLine = (text: string): string => {
  const line = text
    .split("\n")
    .map((one) => one.replace(/^#+\s*/, "").trim())
    .find((one) => one !== "");
  return (line ?? "(empty)").slice(0, LINE);
};

const isRule = (path: string): boolean =>
  path.startsWith(`${MEMORY_PATH}/rules/`);

type Sorted = { whole: string[]; listed: string[] };

// The memory's files, but its README: the rules (or everything) whole, the
// others by their first line.
function sorted(project: string, inFull: boolean): Sorted {
  const whole: string[] = [];
  const listed: string[] = [];
  for (const path of memoryPaths(project)) {
    const text = path === README_PATH ? null : textOf(project, path);
    if (text === null) continue;
    if (inFull || isRule(path)) whole.push(`### ${path}`, text.trim(), "");
    else listed.push(`- ${path}: ${firstLine(text)}`);
  }
  for (const path of designPagesOf(project)) {
    const text = textOf(project, path);
    if (text !== null)
      listed.push(`- ${path} (design page): ${firstLine(text)}`);
  }
  return { whole, listed };
}

// inFull: for an agent that cannot open files, the facts and the taste are
// given whole too.
export function memoryBlock(
  project: string,
  { inFull = false }: { inFull?: boolean } = {},
): string | null {
  if (!hasMemory(project)) return null;
  const { whole, listed } = sorted(project, inFull);
  const lines = [
    `## The shared memory (${MEMORY_PATH}/)`,
    "What people here like, what is true and what must hold, as it is now. Work by it; what somebody says now goes before what is written. " +
      `${README_PATH} says what goes where.`,
    "",
  ];
  if (whole.length > 0)
    lines.push(inFull ? "In full:" : "The rules, in full:", "", ...whole);
  if (listed.length > 0)
    lines.push("Open those that fit your work:", ...listed);
  return lines.join("\n").trimEnd();
}

// The memory's files, as Kobble shows them next to Doodle's.
export function memoryShown(
  project: string,
): { name: string; text: string; own: boolean }[] {
  return memoryPaths(project).flatMap((path) => {
    const text = textOf(project, path);
    const name = path.slice(path.indexOf("/") + 1);
    return text === null ? [] : [{ name, text, own: true }];
  });
}
