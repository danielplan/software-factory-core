// A copy's settings files (.env, .env.test …): never the owner's, never
// committed; the examples the project keeps (.env.example …) are.

import { copyFileSync, existsSync, readdirSync } from "node:fs";
import { basename, join, sep } from "node:path";

import { run } from "../processes.ts";

// Settings files an older factory may have copied into a copy; removed when
// found, so a job never runs with the owner's settings. The examples the
// project keeps (.env.example, .env.test.example …) stay: a copy's own
// settings start from them. The usual names for an example are .env.example,
// .env.sample and .env.template.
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

// Installed packages, also half copied ones: made again from the lock file.
const NOT_PACKAGES = [
  ":(exclude,glob)**/node_modules",
  ":(exclude,glob)**/node_modules/**",
  ":(exclude,glob)**/node_modules.cloning/**",
];

// Stages everything in a copy but its installed packages and its own
// settings files (.env, .env.test …, made from the examples), which are never
// committed; changes to the examples are.
// Everything is added the plain way, which keeps to the project's
// .gitignore, and a settings file the project does not ignore is taken out
// again. (Leaving them out by name instead makes git refuse when the
// project ignores them already.) `env`: another index to stage in
// (snapshot.ts).
export async function stageAllButSettings(
  folder: string,
  env: NodeJS.ProcessEnv = {},
): Promise<void> {
  const git = (...args: string[]) =>
    run("git", ["-C", folder, ...args], { env });
  await git("add", "--all", "--", ".", ...NOT_PACKAGES);
  const staged = (await git("diff", "--cached", "--name-only", "-z"))
    .split("\0")
    .filter(leftOut);
  if (staged.length > 0)
    await git("rm", "--cached", "--quiet", "--", ...staged);
}

// The files of a copy that have changes git does not hold yet (edited, new
// or deleted), as paths inside it, but its own settings files, which are
// never committed (stageAllButSettings). Empty when everything is kept.
export async function changedFiles(folder: string): Promise<string[]> {
  const out = await run("git", [
    "-C",
    folder,
    "status",
    "--porcelain",
    "-z",
    "--no-renames",
    "--untracked-files=all",
  ]);
  return out
    .split("\0")
    .filter((entry) => entry !== "")
    .map((entry) => entry.slice(3))
    .filter((file) => !leftOut(file));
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

// A copy's own settings: made from the project's examples where it has none
// yet, never the owner's; a product's copy settings (copyEnv) come on top.
export function settingsFromExamples(folder: string): void {
  for (const example of settingsIn(folder)) {
    const made = exampleOf(example);
    if (!made) continue;
    const own = join(folder, made);
    if (!existsSync(own)) copyFileSync(join(folder, example), own);
  }
}
