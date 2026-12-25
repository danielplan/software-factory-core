// The files an open agent works from (Sieve, Doodle, the Expert): Kobble's
// own (the agent's folder of the skills), and a project's in factory/<agent>/,
// where a file replaces Kobble's file of the same name and a new file is
// added. An upgrade never touches the project's files.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

export type AgentFile = { name: string; text: string; own: boolean };

// Pages, and the example cards beside them.
const READ = /\.(md|html)$/;

function pagesIn(folder: string): string[] {
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((one) => one.isFile() && READ.test(one.name))
    .map((one) =>
      relative(folder, join(one.parentPath, one.name)).split(sep).join("/"),
    );
}

// How the agent works first, then its pages, then its tools.
const rank = (name: string): number => {
  if (name === "SKILL.md") return 0;
  return name === "tools.md" ? 2 : 1;
};

export function agentFiles(shipped: string, theirs: string): AgentFile[] {
  const own = new Set(pagesIn(theirs));
  return [...new Set([...pagesIn(shipped), ...own])]
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
    .map((name) => ({
      name,
      own: own.has(name),
      text: readFileSync(join(own.has(name) ? theirs : shipped, name), "utf8"),
    }));
}

// The files as one text, each under its name.
export const instructionsOf = (files: AgentFile[]): string =>
  files.map((one) => `<!-- ${one.name} -->\n\n${one.text}`).join("\n\n");
