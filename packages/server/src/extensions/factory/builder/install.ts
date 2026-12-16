// A copy's packages, kept in step with its lock file. Before a step works
// in the copy, and before its checks run, `npm ci` runs where the packages
// are missing or were installed from another lock file: main moved on (a
// new Kobble pinned, say) and node_modules still hold the old packages.

import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

import type { Check, Shell } from "./checks.ts";
import {
  bringFromDonor,
  type DonorTools,
  installingHere,
} from "./package-donors.ts";

export type InstallTools = DonorTools;

// What was installed, kept beside the packages: the lock file's hash.
const INSTALLED = ".factory-installed";

// The folder with the lock file nearest to the product: its own, else the
// copy's top; undefined when there is none.
export const lockHome = (copy: string, folder: string) =>
  [folder, copy].find((f) => existsSync(join(f, "package-lock.json")));

const lockHash = (home: string) =>
  createHash("sha256")
    .update(readFileSync(join(home, "package-lock.json")))
    .digest("hex");

// `npm ci` in the folder with the lock file nearest to the product
// (its own, else the copy's top), when its packages are missing or were
// installed from another lock file: main moved on (a new Kobble pinned,
// say) and the copy's node_modules still hold the old packages. What was
// installed is kept beside the packages (INSTALLED), as the lock file's
// hash.
// Before it runs, the packages come from another folder of the project
// that was installed from the same lock file, when there is one
// (package-donors.ts): clones that take almost no room on the disk. With
// `again`, it installs whatever the stamp says: a check found a command of
// the packages missing.
export async function installIfStale(
  copy: string,
  folder: string,
  shell: Shell,
  again = false,
  tools: InstallTools = {},
) {
  const home = lockHome(copy, folder);
  if (!home) return { ok: true, output: "" };
  const lock = lockHash(home);
  const stamp = join(home, "node_modules", INSTALLED);
  if (
    !again &&
    existsSync(join(home, "node_modules")) &&
    existsSync(stamp) &&
    readFileSync(stamp, "utf8") === lock
  )
    return { ok: true, output: "" };
  const installed =
    !again && (await bringFromDonor(copy, home, lock, tools))
      ? { ok: true, output: "" }
      : await install(home, shell);
  if (installed.ok) {
    mkdirSync(join(home, "node_modules"), { recursive: true });
    writeFileSync(stamp, lock);
  }
  return installed;
}

// `npm ci` in the folder; this process is known to install there meanwhile,
// so no copy clones from it half done.
async function install(home: string, shell: Shell) {
  installingHere.add(home);
  try {
    let installed = await shell(home, "npm ci");
    // A package folder that links back into itself stops every install in
    // the copy the same way: the copy's packages go, and it installs afresh.
    if (!installed.ok && LOOP.test(installed.output)) {
      removePackages(home);
      installed = await shell(home, "npm ci");
    }
    return installed;
  } finally {
    installingHere.delete(home);
  }
}

// npm's words (and the system's) for links that lead round in a circle.
const LOOP = /ELOOP|too many (levels of )?symbolic links/i;

// Every node_modules folder of the project (its own and its workspaces'),
// a few folders deep, never inside one.
function removePackages(folder: string, depth = 0): void {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === ".git") continue;
    const path = join(folder, entry.name);
    if (entry.name === "node_modules")
      rmSync(path, { recursive: true, force: true });
    else if (depth < 3) removePackages(path, depth + 1);
  }
}

// What a failed install says, for the card: npm's own reason first. npm
// ends a refused \`npm ci\` with its whole usage text, so the end alone hid
// why ("Missing: content-type@1.0.5 from lock file").
export function installProblem(output: string): string {
  const lines = output.trim().split("\n");
  const usage = lines.findIndex((line) =>
    /^npm error (Usage:|Clean install)/.test(line),
  );
  const reason = (usage > 0 ? lines.slice(0, usage) : lines).filter(
    (line) => !/^npm warn/.test(line),
  );
  return reason.join("\n").slice(-2000);
}

// A shell's words for a command it could not find (exit 127): a package
// whose program it is was missing from the copy.
const NOT_FOUND = /command not found|: not found\b|is not recognized as/i;

// The check's command; when a command of its packages is missing, the
// copy's packages are installed afresh and it runs once more (#353).
export async function runOnce(copy: string, check: Check, shell: Shell) {
  const first = await shell(check.folder, check.command, check.env);
  if (first.ok || !NOT_FOUND.test(first.output)) return first;
  const installed = await installIfStale(copy, check.folder, shell, true);
  return installed.ok
    ? await shell(check.folder, check.command, check.env)
    : first;
}
