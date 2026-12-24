// Installed packages for a copy without `npm ci`: the project's own folder
// lends them when it was installed from the same lock file, cloned
// copy-on-write (a clone of a gigabyte of packages takes a few megabytes of
// the disk, and seconds), as the prototypes' copies already get theirs. It
// lends only when its lock file is the same and what is really installed in
// it (npm's own record, `node_modules/.package-lock.json`) is what that lock
// file says, not when `node_modules` is merely there. Where the disk cannot
// clone, nothing is lent and `npm ci` runs as before.

import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
} from "node:fs";
import { basename, dirname, join, relative } from "node:path";

import { run } from "@software-factory/core";

import { cloneFolder } from "../../../copy-on-write.ts";
import { CLONING } from "../../../prototypes/packages.ts";

const PACKAGES = "node_modules";
const LOCK = "package-lock.json";
// What the factory keeps inside the packages: only true for the folder it
// was made in.
const PREPARED = ".factory-prepared";
// Removals try again when something still writes in the folder (ENOTEMPTY).
const SWEEP = {
  recursive: true,
  force: true,
  maxRetries: 5,
  retryDelay: 100,
};

export type DonorTools = {
  clone?: (from: string, to: string) => Promise<void>;
};

// Takes the packages of the lock file in `home` (a folder of the copy) from
// the project's own folder. True when the copy has them now; false when it
// could not lend them (nothing was changed).
export async function bringFromProject(
  copy: string,
  home: string,
  lock: string,
  tools: DonorTools = {},
): Promise<boolean> {
  const project = await projectOf(copy);
  if (project === null) return false;
  const donor = join(project, relative(copy, home));
  if (!lends(donor, lock)) return false;
  return await cloneInto(donor, home, tools.clone ?? cloneFolder);
}

// The project's own folder: the first of git's list of its worktrees.
async function projectOf(copy: string): Promise<string | null> {
  const listed = await run("git", [
    "-C",
    copy,
    "worktree",
    "list",
    "--porcelain",
  ]).catch(() => "");
  return /^worktree (.+)$/m.exec(listed)?.[1] ?? null;
}

// Whether the folder has this lock file and what it says is installed.
function lends(donor: string, lock: string): boolean {
  const file = join(donor, LOCK);
  if (!existsSync(file) || hashOf(file) !== lock) return false;
  return reallyInstalled(donor);
}

const hashOf = (file: string) =>
  createHash("sha256").update(readFileSync(file)).digest("hex");

type Entries = Record<
  string,
  { version?: string; optional?: boolean; peerOptional?: boolean }
>;

const entriesOf = (file: string): Entries | undefined =>
  (JSON.parse(readFileSync(file, "utf8")) as { packages?: Entries }).packages;

// npm's record of what is in node_modules says the same as the lock file:
// every package it lists is in the lock file at the same version, and every
// package the lock file lists (but the optional ones, which a system may not
// need) is in it.
function reallyInstalled(folder: string): boolean {
  try {
    const wanted = entriesOf(join(folder, LOCK));
    const got = entriesOf(join(folder, PACKAGES, ".package-lock.json"));
    return wanted !== undefined && got !== undefined && agree(wanted, got);
  } catch {
    return false;
  }
}

const inPackages = (key: string) => key.includes(`${PACKAGES}/`);

function agree(wanted: Entries, got: Entries): boolean {
  const same = Object.entries(got).every(
    ([key, entry]) =>
      !inPackages(key) || wanted[key]?.version === entry.version,
  );
  return (
    same &&
    Object.entries(wanted).every(
      ([key, entry]) =>
        !inPackages(key) ||
        key in got ||
        entry.optional === true ||
        entry.peerOptional === true,
    )
  );
}

// Every `node_modules` in the folder: its own and its workspaces', a few
// folders deep, never inside one. By default not in a folder with a lock
// file of its own (that one's packages are its own); `all` goes into those
// too.
export function packagesOf(home: string, all = false, depth = 0): string[] {
  const found: string[] = [];
  if (!existsSync(home)) return found;
  for (const entry of readdirSync(home, { withFileTypes: true })) {
    // Never the packages being cloned in: their own nested node_modules
    // (ajv-formats' ajv) would be taken for the copy's old ones and removed.
    if (!entry.isDirectory() || entry.name === ".git" || entry.name === CLONING)
      continue;
    const path = join(home, entry.name);
    if (entry.name === PACKAGES) found.push(path);
    else if (depth < 3 && (all || !existsSync(join(path, LOCK))))
      found.push(...packagesOf(path, all, depth + 1));
  }
  return found;
}

// Clones the donor's packages beside the copy's in a
// passing folder, still named `node_modules`, so git ignores them half copied
// too and no `git clean` ever meets them; then
// puts them in place, so no start ever sees half of them. The copy's old
// packages go only once the new ones are whole. The build kept inside them
// (`.factory-prepared`) was made for the donor's code: left out.
async function cloneInto(
  donor: string,
  home: string,
  clone: (from: string, to: string) => Promise<void>,
): Promise<boolean> {
  const before = marker(donor);
  const made: { passing: string; to: string }[] = [];
  const sweep = () => {
    removeWhatItCan(made.map((one) => dirname(one.passing)));
  };
  try {
    for (const from of packagesOf(donor)) {
      const to = join(home, relative(donor, from));
      const passing = join(dirname(to), CLONING, basename(to));
      rmSync(dirname(passing), SWEEP);
      mkdirSync(dirname(passing), { recursive: true });
      made.push({ passing, to });
      await clone(from, passing);
      rmSync(join(passing, PREPARED), { recursive: true, force: true });
    }
    // The donor was whole all along (nothing installed in it meanwhile).
    if (made.length === 0 || marker(donor) !== before)
      throw new Error("changed");
  } catch {
    sweep();
    return false;
  }
  try {
    putInPlace(home, made);
  } catch (error) {
    // What did arrive goes too, the donor's install stamp with it: `npm ci`
    // starts clean.
    removeWhatItCan(made.flatMap((one) => [dirname(one.passing), one.to]));
    process.stderr.write(
      `Borrowed packages could not be put in place in ${home}, installing them instead: ${String(error)}\n`,
    );
    return false;
  }
  sweep();
  return true;
}

function putInPlace(home: string, made: { passing: string; to: string }[]) {
  for (const old of packagesOf(home)) rmSync(old, SWEEP);
  // A `node_modules` that is a link (to the project's, say) is not a folder
  // the walker lists, and a folder cannot be renamed onto a link (ENOTDIR):
  // the link goes, never what it points to.
  for (const one of made) {
    rmSync(one.to, SWEEP);
    renameSync(one.passing, one.to);
  }
}

// A leftover never stops the card: what cannot be removed stays, said in the
// log. A passing folder left there is git-ignored, and the next clone that
// cannot clear it installs with `npm ci` instead.
function removeWhatItCan(paths: string[]): void {
  for (const path of paths) {
    try {
      rmSync(path, SWEEP);
    } catch (error) {
      process.stderr.write(`Left ${path} in place: ${String(error)}\n`);
    }
  }
}

// When npm last recorded the donor's packages.
function marker(donor: string): number {
  try {
    return statSync(join(donor, PACKAGES, ".package-lock.json")).mtimeMs;
  } catch {
    return -1;
  }
}
