// A copy's settings files (.env, .env.test …): never the owner's, never
// committed; the examples the project keeps (.env.example …) are.

import { existsSync, readdirSync } from "node:fs";
import { basename, join, sep } from "node:path";

import { run } from "../processes.ts";

// Settings files an older factory may have copied into a copy; removed when
// found, so a job never runs with the owner's settings. The examples the
// project keeps (.env.example, .env.test.example …) stay: a copy's own
// settings start from them.
// The usual names for an example: .env.example, .env.sample, .env.template.
const EXAMPLE_ENDS = [".example", ".sample", ".template"];

function isSettings(file: string): boolean {
  const name = basename(file);
  return name === ".env" || name.startsWith(".env.");
}

function isExample(file: string): boolean {
  return exampleOf(file) !== null;
}

// The settings file an example makes (.env.sample makes .env), or null when
// the file is not an example.
export function exampleOf(file: string): string | null {
  if (!isSettings(file)) return null;
  const end = EXAMPLE_ENDS.find((one) => file.endsWith(one));
  return end ? file.slice(0, -end.length) : null;
}

export function leftOut(file: string): boolean {
  return isSettings(file) && !isExample(file);
}

// Stages everything in a copy but its own settings files (.env, .env.test
// …, made from the examples), which are never committed; changes to the examples are.
// Everything is added the plain way, which keeps to the project's
// .gitignore, and a settings file the project does not ignore is taken out
// again. (Leaving them out by name instead makes git refuse when the
// project ignores them already.)
export async function stageAllButSettings(folder: string): Promise<void> {
  const git = (...args: string[]) => run("git", ["-C", folder, ...args]);
  await git("add", "--all");
  const staged = (await git("diff", "--cached", "--name-only", "-z"))
    .split("\0")
    .filter(leftOut);
  if (staged.length > 0)
    await git("rm", "--cached", "--quiet", "--", ...staged);
}

// The settings files (.env, .env.*) anywhere in a copy but in installed
// packages and git's own folder, as paths inside it. (fs.globSync's "**"
// does not find them on every Node version: the folder is read instead.)
export function settingsIn(folder: string): string[] {
  return readdirSync(folder, { recursive: true, encoding: "utf8" })
    .map((path) => path.split(sep).join("/"))
    .filter(
      (path) =>
        /(^|\/)\.env(\.[\w.-]+)?$/.test(path) &&
        !/(^|\/)(node_modules|\.git)\//.test(path),
    );
}

// Whether a product's folder in a copy should have a settings file (.env)
// and cannot: the product's git ignores it, so the owner's is never brought
// and nothing is committed to make it from, and the project keeps no example
// of it (.env.example, .env.sample, .env.template). Said to the builder, who
// would otherwise look for the file and find nothing.
export async function lacksSettingsExample(folder: string): Promise<boolean> {
  const settings = join(folder, ".env");
  if (existsSync(settings)) return false;
  if (EXAMPLE_ENDS.some((end) => existsSync(settings + end))) return false;
  try {
    await run("git", ["-C", folder, "check-ignore", "--quiet", ".env"]);
    return true;
  } catch {
    return false;
  }
}
