// The files Sieve works from: Kobble's own (the sieve/ folder of the skills),
// and a project's in factory/sieve/, where a file replaces Kobble's file of
// the same name and a new file is added. An upgrade never touches the
// project's files.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

import { sieveFolder } from "@software-factory/skills";

export type SieveFile = { name: string; text: string; own: boolean };

function pagesIn(folder: string): string[] {
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((one) => one.isFile() && one.name.endsWith(".md"))
    .map((one) =>
      relative(folder, join(one.parentPath, one.name)).split(sep).join("/"),
    );
}

// How Sieve works first, then its pages, then its tools.
const rank = (name: string): number => {
  if (name === "SKILL.md") return 0;
  return name === "tools.md" ? 2 : 1;
};

// factory: the project's factory/ folder.
export function sieveFiles(factory: string): SieveFile[] {
  const theirs = join(factory, "sieve");
  const own = new Set(pagesIn(theirs));
  return [...new Set([...pagesIn(sieveFolder), ...own])]
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
    .map((name) => ({
      name,
      own: own.has(name),
      text: readFileSync(
        join(own.has(name) ? theirs : sieveFolder, name),
        "utf8",
      ),
    }));
}

// The files as one text, each under its name.
export const instructionsOf = (files: SieveFile[]): string =>
  files.map((one) => `<!-- ${one.name} -->\n\n${one.text}`).join("\n\n");
