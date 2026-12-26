// What an agent is given of the shared memory, made from the folder each
// time: the rules in full (a rule nobody opened does not hold), and the
// other files and the design pages with their first lines, to open those
// that fit the work. So there is no list to keep up to date.

import {
  designPagesOf,
  hasMemory,
  MEMORY_PATH,
  memoryPaths,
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

// inFull: for an agent that cannot open files, the facts and the taste are
// given whole too.
export function memoryBlock(
  project: string,
  { inFull = false }: { inFull?: boolean } = {},
): string | null {
  if (!hasMemory(project)) return null;
  const whole: string[] = [];
  const listed: string[] = [];
  for (const path of memoryPaths(project)) {
    if (path === `${MEMORY_PATH}/README.md`) continue;
    const text = textOf(project, path);
    if (text === null) continue;
    if (inFull || isRule(path)) whole.push(`### ${path}`, text.trim(), "");
    else listed.push(`- ${path}: ${firstLine(text)}`);
  }
  for (const path of designPagesOf(project)) {
    const text = textOf(project, path);
    if (text !== null)
      listed.push(`- ${path} (design page): ${firstLine(text)}`);
  }
  return [
    `## The shared memory (${MEMORY_PATH}/)`,
    "What people here like, what is true and what must hold, as it is now. Work by it; what somebody says now goes before what is written. " +
      `${MEMORY_PATH}/README.md says what goes where.`,
    "",
    ...(whole.length > 0
      ? [inFull ? "In full:" : "The rules, in full:", "", ...whole]
      : []),
    ...(listed.length > 0
      ? ["Open those that fit your work:", ...listed]
      : []),
  ]
    .join("\n")
    .trimEnd();
}
