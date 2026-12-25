// The files a check looks at: every file under the root, as paths relative
// to it with forward slashes, without the folders that are never checked
// (installed packages, git's own folder, coverage reports). In a git
// repository, git lists them, leaving out what git ignores: build output
// (an app's native builds, say) can hold tens of thousands of files, and
// walking it took minutes on Windows (#217).

import { execFileSync } from "node:child_process";
import { lstatSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";

import { GIT } from "./git.ts";

export const SKIPPED_FOLDERS = ["node_modules", ".git", "coverage"];

export function filesUnder(root: string, skipped = SKIPPED_FOLDERS): string[] {
  const listed = listedByGit(root);
  // Nothing listed: the root is itself a folder git ignores (a project tried
  // in a scratch folder), so its files are walked.
  if (listed?.length)
    return listed
      .filter((file) => !file.split("/").some((part) => skipped.includes(part)))
      .filter((file) => isFileAt(join(root, file)))
      .sort((a, b) => a.localeCompare(b));
  return walked(root, skipped);
}

// The files git keeps or would keep under the root (tracked, and new ones it
// does not ignore); null outside a git repository.
function listedByGit(root: string): string[] | null {
  try {
    const out = execFileSync(
      GIT,
      [
        "-C",
        root,
        "ls-files",
        "-z",
        "--cached",
        "--others",
        "--exclude-standard",
      ],
      {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
        maxBuffer: 256 * 1024 * 1024,
      },
    );
    return [...new Set(out.split("\0").filter(Boolean))];
  } catch {
    return null;
  }
}

// A file still there (git lists a deleted one until it is committed), and
// not a link.
function isFileAt(path: string): boolean {
  try {
    return lstatSync(path).isFile();
  } catch {
    return false;
  }
}

function walked(root: string, skipped: string[]): string[] {
  const found: string[] = [];
  const walk = (folder: string): void => {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const path = join(folder, entry.name);
      if (entry.isDirectory()) {
        if (!skipped.includes(entry.name)) walk(path);
      } else if (entry.isFile()) {
        found.push(relative(root, path).replaceAll("\\", "/"));
      }
    }
  };
  walk(root);
  return found.sort((a, b) => a.localeCompare(b));
}

export const isMarkdown = (file: string): boolean => file.endsWith(".md");

// The paths among these that git ignores (settings files, build output);
// none when the root is not in a git repository.
export function ignoredByGit(root: string, paths: string[]): Set<string> {
  if (paths.length === 0) return new Set();
  try {
    const out = execFileSync(
      GIT,
      ["-C", root, "check-ignore", "--no-index", "--stdin"],
      {
        encoding: "utf8",
        input: paths.join("\n"),
        stdio: ["pipe", "pipe", "ignore"],
      },
    );
    return new Set(out.split("\n").filter(Boolean));
  } catch {
    // Exit code 1: none is ignored; or no git repository here.
    return new Set();
  }
}
