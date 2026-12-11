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

import type { Shell } from "./checks.ts";

// What was installed, kept beside the packages: the lock file's hash.
const INSTALLED = ".factory-installed";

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
export async function installIfStale(
  copy: string,
  folder: string,
  shell: Shell,
) {
  const home = [folder, copy].find((f) =>
    existsSync(join(f, "package-lock.json")),
  );
  if (!home) return { ok: true, output: "" };
  const lock = lockHash(home);
  const stamp = join(home, "node_modules", INSTALLED);
  if (
    existsSync(join(home, "node_modules")) &&
    existsSync(stamp) &&
    readFileSync(stamp, "utf8") === lock
  )
    return { ok: true, output: "" };
  let installed = await shell(home, "npm ci");
  // A package folder that links back into itself stops every install in
  // the copy the same way: the copy's packages go, and it installs afresh.
  if (!installed.ok && LOOP.test(installed.output)) {
    removePackages(home);
    installed = await shell(home, "npm ci");
  }
  if (installed.ok) {
    mkdirSync(join(home, "node_modules"), { recursive: true });
    writeFileSync(stamp, lock);
  }
  return installed;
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
