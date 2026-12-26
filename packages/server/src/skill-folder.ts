// The folders an agent works from (Sieve's, Doodle's, the Expert's,
// Sprocket's, Build's, Try it's): Kobble's own
// files (the skills package), and a project's in factory/<name>/, where a
// file replaces Kobble's of the same name and a new file is added. So
// docs/our-way.md is the team's as soon as it writes one. An upgrade never
// touches the project's files.

import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, sep } from "node:path";

import {
  buildFolder,
  doodleFolder,
  expertFolder,
  sieveFolder,
  sprocketFolder,
  tryItFolder,
} from "@software-factory/skills";

export const GUIDE_FOLDERS = {
  build: buildFolder,
  "try-it": tryItFolder,
  sieve: sieveFolder,
  doodle: doodleFolder,
  expert: expertFolder,
  sprocket: sprocketFolder,
} as const;
export type GuideName = keyof typeof GUIDE_FOLDERS;

export type GuideFile = { name: string; text: string; own: boolean };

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

// factory: the project's factory/ folder.
export function guideFiles(factory: string, guide: GuideName): GuideFile[] {
  const kobbles = GUIDE_FOLDERS[guide];
  const theirs = join(factory, guide);
  const own = new Set(pagesIn(theirs));
  return [...new Set([...pagesIn(kobbles), ...own])]
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
    .map((name) => ({
      name,
      own: own.has(name),
      text: readFileSync(join(own.has(name) ? theirs : kobbles, name), "utf8"),
    }));
}

// Only the project's own files of a guide, as they are.
export function ownGuideFiles(factory: string, guide: GuideName): GuideFile[] {
  const theirs = join(factory, guide);
  return pagesIn(theirs)
    .sort((a, b) => a.localeCompare(b))
    .map((name) => ({
      name,
      own: true,
      text: readFileSync(join(theirs, name), "utf8"),
    }));
}

// The files as they are, written where an agent can read them (its copy's
// scratch folder, which git ignores): what was there before goes.
export function writeGuide(files: GuideFile[], into: string): void {
  rmSync(into, { recursive: true, force: true });
  mkdirSync(into, { recursive: true });
  // Never committed, also where the factory's .gitignore does not name it.
  writeFileSync(join(into, ".gitignore"), "*\n");
  for (const one of files) {
    const at = join(into, one.name);
    mkdirSync(dirname(at), { recursive: true });
    writeFileSync(at, one.text);
  }
}

// The files as one text, each under its name.
export const instructionsOf = (files: GuideFile[]): string =>
  files.map((one) => `<!-- ${one.name} -->\n\n${one.text}`).join("\n\n");
