// The shared packages (the TypeScript package kit's products) built again
// before the checks, when their code is not what they were last built from:
// the products that use one check against its build, not its source, so
// after main brought a change to it in, an old build fails them for nothing
// (and a fix-checks round finds nothing to fix). A package is built with
// its own build script, only when it has one.

import { existsSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

import {
  type Available,
  FACTORY_FOLDER,
  loadFactory,
  run,
} from "@software-factory/core";

import type { CheckResult, Shell } from "./checks.ts";
import { reportOf } from "./check-report.ts";
import { installIfStale } from "./install.ts";

const SHARED_KIND = "typescript-package";

// What each package folder was last built from (its code's git tree), so
// it is built again only when that changed.
const builtFrom = new Map<string, string>();

// The shared packages whose code changed since their last build, built;
// what failed, as a failed check's report ("" when none did).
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
    if (product.kind !== SHARED_KIND || !hasBuild(product.folder)) continue;
    const tree = await treeOf(copy, product.folder);
    if (tree !== null && builtFrom.get(product.folder) === tree) continue;
    const command = "npm run build";
    const installed = await installIfStale(copy, product.folder, shell);
    if (!installed.ok) {
      failed.push({
        name: product.name,
        folder: product.folder,
        command,
        ...installed,
      });
      continue;
    }
    onActivity(
      `Building ${product.name}, which other products use: ${command}`,
    );
    const built = await shell(product.folder, command);
    if (built.ok) {
      if (tree !== null) builtFrom.set(product.folder, tree);
    } else
      failed.push({
        name: product.name,
        folder: product.folder,
        command,
        ...built,
      });
  }
  return reportOf(failed);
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
