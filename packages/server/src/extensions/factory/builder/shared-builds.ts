// The packages other products use, made ready before the checks (and before
// the agent's turn): a product's own `prepare` command (its `product.json`),
// else, for a shared package (the TypeScript package kit's products), its
// build script. The products that use one check against its build, not its
// source, so after main brought a change to it in, an old build, or none (a
// copy made again), fails them for nothing and a round of fixing finds
// nothing to fix. It runs once for each version of the product's code: what
// it was last run for is kept beside the copy's packages, so a copy made
// again, whose packages are installed afresh, runs it again. Only the
// product's own code counts: a command that reads another product's code is
// not run again when only that changes.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

import {
  type Available,
  FACTORY_FOLDER,
  loadFactory,
  type KnownProduct,
  run,
} from "@software-factory/core";

import type { CheckResult, Shell } from "./checks.ts";
import { reportOf } from "./check-report.ts";
import { installIfStale, lockHome } from "./install.ts";
import { realShell } from "../../../checks/shell.ts";

const SHARED_KIND = "typescript-package";

// What is kept beside the packages: for each product, the code its command
// last ran for.
const STAMPS = ".factory-prepared";

// A copy on the newest main, before any work: its packages follow main's
// lock file, then the products' commands run (what fails there is a red
// check later, not a stop here).
export async function readyCopy(
  copy: string,
  tools: {
    available: Available;
    shell?: Shell;
    onActivity: (line: string) => void;
  },
) {
  const shell = tools.shell ?? realShell;
  const installed = await installIfStale(copy, copy, shell);
  if (installed.ok)
    await buildShared(copy, tools.available, shell, tools.onActivity);
  return installed;
}

// The products' commands that changed code needs, run; what failed, as a
// failed check's report ("" when none did).
export async function buildShared(
  copy: string,
  available: Available,
  shell: Shell,
  onActivity: (line: string) => void,
): Promise<string> {
  const loaded = loadFactory(join(copy, FACTORY_FOLDER), available);
  if ("problem" in loaded) return "";
  const failed: CheckResult[] = [];
  for (const product of loaded.products) {
    const command = commandOf(product);
    if (command === null) continue;
    const tree = await treeOf(copy, product.folder);
    const stamp = stampOf(copy, product);
    if (tree !== null && readStamp(stamp) === tree) continue;
    let made = await installIfStale(copy, product.folder, shell);
    if (made.ok) {
      onActivity(`Making ${product.name} ready: ${command}`);
      made = await shell(product.folder, command);
    }
    if (made.ok) {
      if (tree !== null) writeStamp(stamp, tree);
    } else
      failed.push({
        name: product.name,
        folder: product.folder,
        command,
        ...made,
      });
  }
  return reportOf(failed);
}

// What makes the product ready: its own command, else a shared package's
// build; null when nothing does.
function commandOf(product: KnownProduct): string | null {
  if (product.commands.prepare) return product.commands.prepare;
  return product.kind === SHARED_KIND && hasBuild(product.folder)
    ? "npm run build"
    : null;
}

// Where the product's stamp is kept: a file beside the packages the copy
// installed for it, so installing them afresh clears it.
function stampOf(copy: string, product: KnownProduct): string {
  const home = lockHome(copy, product.folder) ?? copy;
  const name = relative(home, product.folder).split(sep).join("_");
  return join(home, "node_modules", STAMPS, name || "top");
}

function readStamp(file: string): string | null {
  return existsSync(file) ? readFileSync(file, "utf8") : null;
}

function writeStamp(file: string, tree: string): void {
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, tree);
}

function hasBuild(folder: string): boolean {
  const file = join(folder, "package.json");
  if (!existsSync(file)) return false;
  try {
    const read = JSON.parse(readFileSync(file, "utf8")) as {
      scripts?: Record<string, string>;
    };
    return typeof read.scripts?.build === "string";
  } catch {
    return false;
  }
}

// The folder's committed code (its git tree); null when it has uncommitted
// changes or git cannot tell.
async function treeOf(copy: string, folder: string): Promise<string | null> {
  const path = relative(copy, folder).split(sep).join("/");
  try {
    const head = (
      await run("git", ["-C", copy, "rev-parse", `HEAD:${path}`])
    ).trim();
    const changed = (
      await run("git", ["-C", copy, "status", "--porcelain", "--", path || "."])
    ).trim();
    // Uncommitted changes: built every time, never remembered.
    return changed === "" ? head : null;
  } catch {
    return null;
  }
}
