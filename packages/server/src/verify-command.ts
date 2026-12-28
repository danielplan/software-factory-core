// software-factory verify [file…]: each product's verify command (its
// product.json's, or its kit's usual one), run in its folder; with files,
// only the products they are in; with --pushed, the products a push
// changes.
// A verify command that is a list of named parts runs them side by side
// (core: verify-parts.ts), each part's output shown when it ends.
// software-factory check-format [file…]: the format check of each product a
// file is in (its own `npm run format:check`, when it has one). They are the
// project's own checks: `npm run verify` at the top of a project and its git
// hooks run them (project-files.ts). Each product's output is shown as it
// runs; the command fails when one check failed.

import { execFileSync, spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

import {
  findFactory,
  findProducts,
  type Kit,
  type Product,
  runParts,
  type Verify,
  type VerifyPart,
} from "@software-factory/core";
import { GIT } from "@software-factory/knowledge-base";

type Out = (line: string) => void;
// Runs a command line in a folder, its output shown; true when it passed.
export type Shell = (command: string, cwd: string) => boolean;

// Git tells a hook which repository it runs for (GIT_DIR and friends); a
// product's check that makes its own scratch repository would inherit them
// and change this one instead, so the checks start without them.
const GIT_HOOK_VARIABLES = [
  "GIT_DIR",
  "GIT_WORK_TREE",
  "GIT_INDEX_FILE",
  "GIT_COMMON_DIR",
  "GIT_PREFIX",
  "GIT_OBJECT_DIRECTORY",
  "GIT_ALTERNATE_OBJECT_DIRECTORIES",
];

function checkEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  for (const name of GIT_HOOK_VARIABLES) Reflect.deleteProperty(env, name);
  return env;
}

export const realShell: Shell = (command, cwd) =>
  spawnSync(command, { cwd, env: checkEnv(), shell: true, stdio: "inherit" })
    .status === 0;

// Runs a command line in a folder beside others, its output kept.
const partShell = (command: string, cwd: string) =>
  new Promise<{ ok: boolean; output: string }>((resolve) => {
    const child = spawn(command, {
      cwd,
      env: checkEnv(),
      shell: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    const collect = (chunk: Buffer) => {
      output += chunk.toString();
    };
    child.stdout.on("data", collect);
    child.stderr.on("data", collect);
    child.on("error", (error) => {
      resolve({ ok: false, output: `${output}\n${error.message}` });
    });
    child.on("close", (code) => {
      resolve({ ok: code === 0, output });
    });
  });

export function verifyHere(
  from: string,
  files: string[],
  kits: Kit[],
  out: Out,
  shell: Shell = realShell,
): Promise<number> {
  return checkEach(from, files, out, shell, (product): Verify[] => {
    const kit = kits.find((one) => one.kind === product.kind);
    const command = product.commands.verify ?? kit?.commands.verify;
    if (command) return [command];
    if (kit) {
      out(
        `${product.id}: no verify command in its product.json, so nothing checks it.`,
      );
      return [];
    }
    return ownScriptOf(product, out);
  });
}

// A product whose kit is none of Kobble's (an app that embeds the factory
// brings it): its own `npm run verify`, when it has one; the kit's checks
// run only inside that app.
function ownScriptOf(product: Product, out: Out): string[] {
  const inside = `its kit for a ${product.kind} is not one of Kobble's, so the kit's checks run only inside the app that brings it`;
  if (scriptsOf(product.folder).includes("verify")) {
    out(`${product.id}: ${inside}; here its own npm run verify runs.`);
    return ["npm run verify"];
  }
  out(
    `${product.id}: no verify command in its product.json or its package.json, and ${inside}.`,
  );
  return [];
}

// The commit the factory's builder has just checked, named to the push
// that publishes it: the hook before the push does not check it again.
export const CHECKED_COMMIT = "SOFTWARE_FACTORY_CHECKED";

// software-factory verify --pushed, as the git hook before a push runs it:
// the products the pushed commits change, from what git gives the hook (a
// line per branch: <local ref> <local sha> <remote ref> <remote sha>). The
// commits are the ones no remote has yet, so a new branch counts only its
// own. Nothing pushed, or no product changed: nothing to check. A commit
// the factory has just checked (CHECKED_COMMIT) is not checked twice, and a
// commit made on top of it is checked only for what changed since.
export function verifyPushed(
  from: string,
  input: string,
  kits: Kit[],
  out: Out,
  {
    shell = realShell,
    checked = process.env[CHECKED_COMMIT],
  }: { shell?: Shell; checked?: string } = {},
): Promise<number> {
  const shas = pushedShas(input);
  const unchecked = shas.filter((sha) => sha !== checked);
  if (unchecked.length < shas.length)
    out("The factory has just checked this commit: not checking it again.");
  const files = pushedFiles(from, unchecked, checked);
  if (files.length === 0) return Promise.resolve(0);
  return verifyHere(from, files, kits, out, shell);
}

// Whether `ancestor` is a commit that `sha` comes after (false for anything
// else, such as a commit this copy does not have).
function isAncestor(from: string, ancestor: string, sha: string): boolean {
  try {
    execFileSync(GIT, ["merge-base", "--is-ancestor", ancestor, sha], {
      cwd: from,
      stdio: "ignore",
    });
    return true;
  } catch {
    return false;
  }
}

function pushedShas(input: string): string[] {
  return input
    .split(/\r?\n/)
    .map((line) => line.trim().split(/\s+/))
    .filter((parts) => parts.length === 4 && !/^0+$/.test(parts[1] ?? ""))
    .map((parts) => parts[1] ?? "");
}

// The files the commits change that no remote has; not what the commit the
// factory checked (`since`) already holds, when the commits come after it.
function pushedFiles(from: string, shas: string[], since?: string): string[] {
  const files = shas.flatMap((sha) =>
    execFileSync(
      GIT,
      [
        "log",
        // A merge too: without it git names no file for one, and a push of
        // main brought in was not checked at all.
        "-m",
        "--name-only",
        "--format=",
        sha,
        "--not",
        "--remotes",
        ...(since && isAncestor(from, since, sha) ? [since] : []),
      ],
      { cwd: from, encoding: "utf8" },
    ).split("\n"),
  );
  return [...new Set(files.filter((file) => file.trim() !== ""))];
}

export function checkFormatHere(
  from: string,
  files: string[],
  out: Out,
  shell: Shell = realShell,
): Promise<number> {
  return checkEach(from, files, out, shell, (product) =>
    scriptsOf(product.folder).includes("format:check")
      ? ["npm run format:check"]
      : [],
  );
}

type Failed = { product: Product; name: string; command: string };

// Runs the check each product (each one a file is in, when files are
// given) has, in its folder; fails when any failed.
async function checkEach(
  from: string,
  files: string[],
  out: Out,
  shell: Shell,
  commandOf: (product: Product) => Verify[],
): Promise<number> {
  const root = findFactory(resolve(from));
  if (!root) {
    out("There is no factory here: run it in a project.");
    return 1;
  }
  const paths = files.map((file) => resolve(from, file));
  // The folder the factory's folder is in: where `alsoChecks` start from.
  const project = dirname(root);
  const products = findProducts(root).products.filter(
    (p) =>
      files.length === 0 ||
      holdsAny(
        [p.folder, ...(p.alsoChecks ?? []).map((f) => resolve(project, f))],
        paths,
      ),
  );
  const failed: Failed[] = [];
  for (const product of products) {
    const [command] = commandOf(product);
    if (command === undefined) continue;
    if (typeof command !== "string") {
      failed.push(...(await checkParts(product, command, out)));
      continue;
    }
    out(`▶ ${product.id}: ${command}`);
    if (!shell(command, product.folder))
      failed.push({ product, name: product.id, command });
  }
  if (failed.length === 0) return 0;
  out("\nThese checks failed:");
  for (const { product, name, command } of failed)
    out(
      `  ✗ ${name}: ${command} (in ${relative(from, product.folder) || "."})`,
    );
  out("Fix them and try again. Never skip the checks with --no-verify.");
  return 1;
}

// A product's parts side by side, all to the end; the ones that failed.
async function checkParts(
  product: Product,
  parts: VerifyPart[],
  out: Out,
): Promise<Failed[]> {
  const ran = await runParts(parts, async (part) => {
    const name = `${product.id}: ${part.name}`;
    const started = Date.now();
    out(`▶ ${name}: ${part.command}`);
    const { ok, output } = await partShell(part.command, product.folder);
    const took = String(Math.round((Date.now() - started) / 1000));
    out(`${ok ? "✓" : "✘"} ${name} (${took} s)`);
    if (output.trim() !== "") out(output.trimEnd());
    return ok ? null : { product, name, command: part.command };
  });
  return ran.flatMap((one) => (one ? [one] : []));
}

function holdsAny(folders: string[], paths: string[]): boolean {
  return paths.some((path) =>
    folders.some(
      (folder) => path === folder || path.startsWith(`${folder}${sep}`),
    ),
  );
}

// The scripts in the folder's package.json; none without one.
function scriptsOf(folder: string): string[] {
  const file = join(folder, "package.json");
  if (!existsSync(file)) return [];
  try {
    const data = JSON.parse(readFileSync(file, "utf8")) as {
      scripts?: Record<string, string>;
    };
    return Object.keys(data.scripts ?? {});
  } catch {
    return [];
  }
}
