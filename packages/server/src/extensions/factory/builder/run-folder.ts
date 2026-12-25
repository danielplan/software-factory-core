// Where a card's run files are in its copy. A project may hold both the
// factory's `factory/runs/` and a `runs/` of its own, and an agent may have
// written in either, so the factory looks in both and tells the agents the
// full path (card 756).

import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { FACTORY_FOLDER } from "@software-factory/core";

export const checkFileName = (card: number) =>
  `issue-${String(card)}-feature-check.md`;

// The card's one page (page-file.ts).
export const pageName = (card: number) => `issue-${String(card)}.md`;

// The changed files without the card's own page and its pictures: what was
// built. The page alone is no work.
export function builtFiles(files: string[], card: number): string[] {
  const own = new RegExp(
    `(^|/)runs/issue-${String(card)}(\\.md|-[^/]*\\.(png|jpe?g|webp|gif))$`,
    "i",
  );
  return files.filter((file) => !own.test(file));
}

export const builtFileName = (card: number) => `issue-${String(card)}-built.md`;

// The two places a run's files may be, from the project's top folder, the
// factory's first.
export const RUN_FOLDERS = [`${FACTORY_FOLDER}/runs`, "runs"];

// The run's folder in the copy, by its full path: the factory's own
// (`factory/runs/`), or the project's `runs/` where the factory keeps none.
export function runsFolderOf(copy: string): string {
  const factory = join(copy, FACTORY_FOLDER, "runs");
  const project = join(copy, "runs");
  return existsSync(factory) || !existsSync(project) ? factory : project;
}

// Both of them, by their full paths.
export function runFoldersOf(copy: string): string[] {
  return RUN_FOLDERS.map((folder) => join(copy, folder));
}

// Whether a file's name is one of the card's run files: the factory's own
// files beside them (the check's, and what was built) are not.
export function isRunFile(name: string, card: number): boolean {
  const named = new RegExp(`^issue-${String(card)}(-.*)?\\.md$`);
  const own = [checkFileName(card), builtFileName(card)];
  return named.test(name) && !own.includes(name);
}

export function runFilesOf(copy: string, card: number): string[] {
  return runFoldersOf(copy)
    .filter((folder) => existsSync(folder))
    .flatMap((folder) =>
      readdirSync(folder)
        .filter((name) => isRunFile(name, card))
        .sort((a, b) => a.localeCompare(b))
        .map((name) => join(folder, name)),
    );
}

// What the builder and the check are told of the card's run file.
export function runFileSection(copy: string, card: number): string {
  const files = runFilesOf(copy, card);
  const short = `issue-${String(card)}-short-name.md`;
  const fresh = join(runsFolderOf(copy), short);
  const quoted = files.map((file) => "`" + file + "`").join(" and ");
  const where =
    files.length > 0
      ? `It is ${quoted}: read and write it there.`
      : `There is none yet: it goes to \`${fresh}\`, with a short name of your own.`;
  return `## The run file

${where} A guide that names \`runs/\` means this run's folder.`;
}
