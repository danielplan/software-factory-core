// A new prototype copy gets the project's installed packages at once:
// every `node_modules` folder of the owner's checkout (the root's and each
// package's in the project) is cloned into the copy, copy-on-write, so it
// takes seconds and no room on the disk until a file changes. The project's
// start command then only brings them up to the copy's own lock file (a
// quick `npm install`), never installs everything from nothing, which took
// minutes per prototype.
//
// A clone is made under a passing name and renamed when it is whole, so a
// start never sees half of it. Where the disk cannot clone (not APFS on a
// Mac, not btrfs/XFS on Linux, Windows) nothing is copied: the project
// installs as before.

import { existsSync, renameSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";

import { run } from "@software-factory/core";
import { GIT } from "@software-factory/knowledge-base";

const PACKAGES = "node_modules";

// The clones still being made, by copy: whoever uses the copy waits for them.
const cloning = new Map<string, Promise<void>>();

// Clones the project's installed packages into a copy that has none yet;
// waits for a clone already under way. Never fails: without packages the
// project's own start installs them.
export async function bringPackages(
  project: string,
  copy: string,
  clone: (from: string, to: string) => Promise<void> = cloneFolder,
): Promise<void> {
  const going = cloning.get(copy);
  if (going) {
    await going;
    return;
  }
  const work = cloneAll(project, copy, clone).finally(() =>
    cloning.delete(copy),
  );
  cloning.set(copy, work);
  await work;
}

async function cloneAll(
  project: string,
  copy: string,
  clone: (from: string, to: string) => Promise<void>,
): Promise<void> {
  await Promise.all(
    (await packageFolders(copy)).map(async (folder) => {
      const from = join(project, folder, PACKAGES);
      const to = join(copy, folder, PACKAGES);
      if (!existsSync(from) || existsSync(to)) return;
      const passing = `${to}.cloning`;
      rmSync(passing, { recursive: true, force: true });
      try {
        await clone(from, passing);
        renameSync(passing, to);
      } catch {
        rmSync(passing, { recursive: true, force: true });
      }
    }),
  );
}

// The copy's folders with a package.json git keeps ("" for the root).
async function packageFolders(copy: string): Promise<string[]> {
  let listed: string;
  try {
    listed = await run(GIT, [
      "-C",
      copy,
      "ls-files",
      "--",
      "package.json",
      "**/package.json",
    ]);
  } catch {
    return existsSync(join(copy, "package.json")) ? [""] : [];
  }
  const folders = listed
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((file) => dirname(file))
    .map((folder) => (folder === "." ? "" : folder));
  return [...new Set(folders)];
}

// Copy-on-write: `cp -c` on a Mac (APFS clonefile), `--reflink=always` on
// Linux. Fails where the disk cannot, instead of a slow full copy.
async function cloneFolder(from: string, to: string): Promise<void> {
  if (process.platform === "darwin") await run("cp", ["-cR", from, to]);
  else if (process.platform === "linux")
    await run("cp", ["-R", "--reflink=always", from, to]);
  else throw new Error("No copy-on-write copies here.");
}
