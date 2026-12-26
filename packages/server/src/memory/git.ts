// The git the memory needs, without touching the project's files, index or
// branch: reading a commit's files, and making a commit of some files in an
// index of its own (as the pictures branch does).

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { run } from "@software-factory/core";

import type { Files } from "./files.ts";

export class Git {
  private readonly project: string;
  // A blob never changes, so each is read once.
  private readonly blobs = new Map<string, string>();

  constructor(project: string) {
    this.project = project;
  }

  async run(
    args: string[],
    options: { input?: string; index?: string } = {},
  ): Promise<string> {
    return await run(
      "git",
      ["-C", this.project, "-c", "core.hooksPath=/dev/null", ...args],
      {
        ...(options.input === undefined ? {} : { input: options.input }),
        env: {
          GIT_TERMINAL_PROMPT: "0",
          LEFTHOOK: "0",
          ...(options.index ? { GIT_INDEX_FILE: options.index } : {}),
        },
      },
    );
  }

  async tried(...args: string[]): Promise<string | null> {
    try {
      return await this.run(args);
    } catch {
      return null;
    }
  }

  // The commit a name stands for; null when there is none.
  async commit(name: string): Promise<string | null> {
    const found = await this.tried(
      "rev-parse",
      "--verify",
      "--quiet",
      `${name}^{commit}`,
    );
    return found?.trim() ?? null;
  }

  // Path to blob, of a commit's files under these paths.
  async blobsAt(commit: string, paths: string[]): Promise<Files> {
    if (paths.length === 0) return new Map();
    const listed = await this.run([
      "ls-tree",
      "-r",
      "-z",
      "--full-tree",
      commit,
      "--",
      ...paths,
    ]);
    const found: Files = new Map();
    for (const line of listed.split("\0")) {
      const [mode = "", path = ""] = line.split("\t");
      const [kind, , blob = ""] = mode.split(" ");
      // Only there so git keeps an empty folder.
      if (path.endsWith("/.gitkeep")) continue;
      if (kind?.startsWith("100") && path) found.set(path, blob);
    }
    return found;
  }

  // A commit's files under these paths, with their text.
  async filesAt(commit: string | null, paths: string[]): Promise<Files> {
    const files: Files = new Map();
    if (!commit) return files;
    for (const [path, blob] of await this.blobsAt(commit, paths)) {
      let text = this.blobs.get(blob);
      if (text === undefined) {
        text = await this.run(["cat-file", "blob", blob]);
        this.blobs.set(blob, text);
      }
      files.set(path, text);
    }
    return files;
  }

  // Every version a file has had on the way to these commits.
  async versions(path: string, commits: string[]): Promise<Set<string>> {
    const had = new Set<string>();
    if (commits.length === 0) return had;
    const log = await this.run([
      "log",
      "--no-abbrev",
      "--raw",
      "--format=",
      ...commits,
      "--",
      path,
    ]);
    for (const line of log.split("\n")) {
      const blob = line.split(" ")[3];
      if (blob) had.add(blob);
    }
    return had;
  }

  // A commit that holds exactly these files.
  async commitOf(
    files: Files,
    parent: string | null,
    message: string,
  ): Promise<string> {
    const scratch = mkdtempSync(join(tmpdir(), "memory-index-"));
    const index = join(scratch, "index");
    try {
      const entries: string[] = [];
      for (const [path, text] of files) {
        const blob = await this.run(["hash-object", "-w", "--stdin"], {
          input: text,
        });
        entries.push(`100644 ${blob.trim()}\t${path}`);
      }
      await this.run(["update-index", "--add", "--index-info"], {
        input: entries.map((entry) => `${entry}\n`).join(""),
        index,
      });
      const tree = (await this.run(["write-tree"], { index })).trim();
      return (
        await this.run([
          "commit-tree",
          tree,
          ...(parent ? ["-p", parent] : []),
          "-m",
          message,
        ])
      ).trim();
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  }
}

export const sameFiles = (one: Files, other: Files): boolean =>
  one.size === other.size &&
  [...one].every(([path, text]) => other.get(path) === text);
