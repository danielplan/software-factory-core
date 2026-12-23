// The shared pictures branch: where a card's picture goes when GitHub would
// not take it as an attachment. A branch of its own that holds only
// pictures, added to one commit at a time without touching the project's
// files, index or branch.

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { run } from "@software-factory/core";

import { githubOriginProblem } from "./code-host.ts";
import { fileLink } from "./file-link.ts";

export const PICTURES_BRANCH = "factory/pictures";

// Each file's address on the branch, pinned to the commit that holds it;
// none when the branch could not be shared.
export async function pushPictures(
  on: { repository: string; project: string },
  paths: string[],
): Promise<Map<string, string>> {
  if (paths.length === 0) return new Map();
  if (await githubOriginProblem(on.project, on.repository)) return new Map();
  // Another computer may push in between: tried again from its commit.
  for (let attempt = 1; attempt <= 2; attempt++) {
    const commit = await pushed(on.project, paths).catch(() => null);
    if (commit)
      return new Map(
        paths.map((path) => [path, fileLink(on.repository, commit, path)]),
      );
  }
  return new Map();
}

async function pushed(project: string, paths: string[]): Promise<string> {
  const scratch = mkdtempSync(join(tmpdir(), "pictures-index-"));
  const git = async (...args: string[]) =>
    (
      await run(
        "git",
        ["-C", project, "-c", "core.hooksPath=/dev/null", ...args],
        {
          env: { GIT_INDEX_FILE: join(scratch, "index") },
        },
      )
    ).trim();
  try {
    const there = await git(
      "ls-remote",
      "origin",
      `refs/heads/${PICTURES_BRANCH}`,
    );
    const parent = there.split(/\s/)[0] ?? "";
    if (parent) {
      await git("fetch", "--quiet", "origin", PICTURES_BRANCH);
      await git("read-tree", parent);
    }
    for (const path of paths) {
      const blob = await git("hash-object", "-w", "--", path);
      await git(
        "update-index",
        "--add",
        "--cacheinfo",
        `100644,${blob},${path}`,
      );
    }
    const tree = await git("write-tree");
    const commit = await git(
      "commit-tree",
      tree,
      ...(parent ? ["-p", parent] : []),
      "-m",
      "Card pictures",
    );
    await git(
      "push",
      "--quiet",
      "origin",
      `${commit}:refs/heads/${PICTURES_BRANCH}`,
    );
    return commit;
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}
