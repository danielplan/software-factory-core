// Everything a copy holds now, uncommitted changes too, as one commit that
// touches nothing: not the branch, not the copy's index, no git hooks. Its
// parent is the commit the copy is on, so the branch's own commits come with
// it. What git ignores, settings files and installed packages are left out.

import { copyFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { run } from "../processes.ts";
import { stageAllButSettings } from "./settings-files.ts";

// The commit is Kobble's own, also where git knows no person.
export const KOBBLE_COMMITS = {
  GIT_AUTHOR_NAME: "Kobble",
  GIT_AUTHOR_EMAIL: "kobble@localhost",
  GIT_COMMITTER_NAME: "Kobble",
  GIT_COMMITTER_EMAIL: "kobble@localhost",
};

export async function snapshotOf(
  copy: string,
  message: string,
): Promise<string> {
  const git = (args: string[], env: NodeJS.ProcessEnv = {}) =>
    run("git", ["-C", copy, ...args], { env }).then((out) => out.trim());
  const folder = mkdtempSync(join(tmpdir(), "kobble-index-"));
  try {
    const index = { GIT_INDEX_FILE: join(folder, "index") };
    // From the copy's own index, so git reads only the files that changed.
    const own = await git([
      "rev-parse",
      "--path-format=absolute",
      "--git-path",
      "index",
    ]);
    if (existsSync(own)) copyFileSync(own, index.GIT_INDEX_FILE);
    await stageAllButSettings(copy, index);
    const tree = await git(["write-tree"], index);
    return await git(
      ["commit-tree", tree, "-p", "HEAD", "-m", message],
      KOBBLE_COMMITS,
    );
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

// Puts a snapshot back: the copy on `branch` at the commit it was made on,
// its changes uncommitted again.
export async function putBack(
  copy: string,
  snapshot: string,
  branch: string,
): Promise<void> {
  const git = (...args: string[]) => run("git", ["-C", copy, ...args]);
  await git("checkout", "--quiet", "--force", "-B", branch, `${snapshot}^`);
  await git("read-tree", "--reset", "-u", snapshot);
  await git("reset", "--quiet", "--mixed");
}
