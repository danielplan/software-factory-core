// A project's docs/ moved from the old folders to the ones by topic, on the
// disk: what moves and what changes is worked out first (the knowledge base's
// by-topic.ts), then it is done whole or not at all. Git's list of files
// moves with them, as `git mv` does, so each page keeps its history.

import { execFileSync } from "node:child_process";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, sep } from "node:path";

import { DOCS_FOLDER } from "@software-factory/core";
import {
  type ByTopic,
  byTopic,
  filesUnder,
  GIT,
  isSortedByKind,
  templateFolder,
} from "@software-factory/knowledge-base";

// What stands for a file whose content is not to be looked at.
const NOT_TEXT = Buffer.from([0]);

export const gitSays = (
  project: string,
  args: string[],
  input?: string,
): string =>
  execFileSync(GIT, ["-C", project, ...args], {
    encoding: "utf8",
    stdio: ["pipe", "pipe", "ignore"],
    maxBuffer: 256 * 1024 * 1024,
    ...(input === undefined ? {} : { input }),
  });

// Every file in docs/, also what git ignores there: it moves along.
function filesInDocs(project: string): string[] {
  const docs = join(project, DOCS_FOLDER);
  if (!existsSync(docs)) return [];
  return readdirSync(docs, { recursive: true, withFileTypes: true })
    .filter((entry) => !entry.isDirectory())
    .map((entry) => relative(project, join(entry.parentPath, entry.name)))
    .map((path) => path.split(sep).join("/"));
}

export function stillByKind(project: string): boolean {
  const inside = filesInDocs(project).map((file) =>
    file.slice(DOCS_FOLDER.length + 1),
  );
  return isSortedByKind(inside);
}

// What the move does in the project. `only`: the files whose text may change,
// besides those in docs/ (none: every file git does not ignore).
export function planned(project: string, only?: Set<string>): ByTopic {
  const kept = filesUnder(project);
  const text = new Set(only ? kept.filter((file) => only.has(file)) : kept);
  const files = [...new Set([...kept, ...filesInDocs(project)])];
  return byTopic({
    files,
    read: (file) =>
      text.has(file) ||
      (file.startsWith(`${DOCS_FOLDER}/`) &&
        lstatSync(join(project, file)).isFile())
        ? readFileSync(join(project, file))
        : NOT_TEXT,
    template: (page) =>
      readFileSync(join(templateFolder, "context", page), "utf8"),
  });
}

// Does it; when something stops it half-way, everything is put back as it
// was and the reason is thrown.
export function moved(project: string, plan: ByTopic): void {
  const undo: (() => void)[] = [];
  const at = (file: string) => join(project, file);
  try {
    for (const [from, to] of plan.moved) {
      mkdirSync(dirname(at(to)), { recursive: true });
      renameSync(at(from), at(to));
      undo.push(() => {
        renameSync(at(to), at(from));
      });
    }
    for (const file of plan.gone) {
      const content = readFileSync(at(file));
      rmSync(at(file));
      undo.push(() => {
        writeFileSync(at(file), content);
      });
    }
    for (const [file, text] of plan.texts) {
      const content = existsSync(at(file)) ? readFileSync(at(file)) : null;
      undo.push(() => {
        if (content === null) rmSync(at(file), { force: true });
        // The one that could not be written is as it was already.
        else if (!readFileSync(at(file)).equals(content))
          writeFileSync(at(file), content);
      });
      writeFileSync(at(file), text);
    }
  } catch (error) {
    throw putBack(undo, error);
  }
  for (const file of [...plan.moved.keys(), ...plan.gone])
    withoutEmpty(project, dirname(file));
  movedInGit(project, plan);
}

// Every step taken back, the last one first. One that cannot be is no reason
// to leave the others; it is said with what went wrong first.
function putBack(undo: (() => void)[], first: unknown): Error {
  const failed: string[] = [];
  for (const back of undo.toReversed())
    try {
      back();
    } catch (error) {
      failed.push(String(error));
    }
  const why = first instanceof Error ? first.message : String(first);
  return new Error(
    failed.length === 0
      ? `${why}; everything was put back as it was`
      : `${why}; and not everything could be put back, see git status: ${failed.join("; ")}`,
  );
}

// The folders the move emptied go, up to docs/.
function withoutEmpty(project: string, folder: string): void {
  for (let at = folder; at.includes("/"); at = dirname(at)) {
    const place = join(project, at);
    if (!existsSync(place)) continue;
    if (readdirSync(place).length > 0) return;
    rmdirSync(place);
  }
}

// The moves in git's list of files, each with the content it had there, so
// `git diff` shows only the words that changed. Without git, or where git
// refuses, the files have moved all the same.
function movedInGit(project: string, { moved: moves }: ByTopic): void {
  try {
    const above = gitSays(project, ["rev-parse", "--show-prefix"]).trim();
    const lines = gitSays(project, ["ls-files", "-s", "-z", DOCS_FOLDER])
      .split("\0")
      .flatMap((entry) => {
        const [, mode, id = "", stage, file = ""] =
          /^(\d+) ([\da-f]+) (\d)\t([\s\S]*)$/.exec(entry) ?? [];
        const to = moves.get(file);
        if (mode === undefined || to === undefined || stage !== "0") return [];
        return [
          `0 ${"0".repeat(id.length)}\t${above}${file}`,
          `${mode} ${id}\t${above}${to}`,
        ];
      });
    if (lines.length === 0) return;
    gitSays(
      project,
      ["update-index", "-z", "--index-info"],
      `${lines.join("\0")}\0`,
    );
  } catch {
    // Git finds a moved file by its content too.
  }
}
