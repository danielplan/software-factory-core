// One hook system: lefthook (decision 0033). A project or product from
// before the core owned its git hooks may still carry husky: a `.husky/`
// folder, a `husky` package, a `"prepare": "husky"` script, the old
// `"husky": { "hooks": … }` key, or git's `core.hooksPath` pointed into
// `.husky`. Next to the core's lefthook.yml, either both run or only one
// does. Setup and every upgrade take husky out of the project's top and
// of each folder in it (each product): the hooks' commands that the core's
// lefthook.yml does not run already go into the team's factory/hooks.yml,
// so nothing of the team's is lost; the rest of husky is removed.

import { spawnSync } from "node:child_process";
import {
  existsSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, relative, resolve } from "node:path";

import { FACTORY_FOLDER, findProducts } from "@software-factory/core";
import { GIT } from "@software-factory/knowledge-base";

const HUSKY = ".husky";

// The hooks git runs that a team may have written for husky.
const GIT_HOOKS = new Set([
  "applypatch-msg",
  "pre-applypatch",
  "post-applypatch",
  "pre-commit",
  "pre-merge-commit",
  "prepare-commit-msg",
  "commit-msg",
  "post-commit",
  "pre-rebase",
  "post-checkout",
  "post-merge",
  "pre-push",
  "post-rewrite",
]);

// Lines that are husky's own, not a command of the team's.
const HUSKY_LINES = [/^#/, /husky\.sh/, /^$/];

// Commands the core's lefthook.yml runs already (its format, docs and
// verify checks, and the install after a pull): not carried over.
const COVERED = [
  /^npm run (verify|check:format|check:docs|format:check)$/,
  /^npx (--no-install )?software-factory /,
  /^npm (install|ci)$/,
  /^npx (--no-install )?prettier --check\b/,
];

// A hook's commands, carried over from husky.
type Carried = { hook: string; name: string; run: string };

type PackageData = Record<string, unknown> & {
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  husky?: { hooks?: Record<string, string> };
};

// The places husky may be in: the project's top, each folder in it, and
// each product the factory knows (which may sit deeper).
function placesOf(project: string): string[] {
  const places = new Set([project]);
  for (const entry of readdirSync(project, { withFileTypes: true }))
    if (
      entry.isDirectory() &&
      !entry.name.startsWith(".") &&
      entry.name !== "node_modules" &&
      entry.name !== FACTORY_FOLDER
    )
      places.add(join(project, entry.name));
  const root = join(project, FACTORY_FOLDER);
  if (existsSync(root))
    for (const product of findProducts(root).products)
      places.add(resolve(project, product.folder));
  return [...places].filter((place) => existsSync(place));
}

function readPackage(place: string): PackageData | null {
  const file = join(place, "package.json");
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, "utf8")) as PackageData;
  } catch {
    return null;
  }
}

const isHuskyScript = (command: string) => /\bhusky\b/.test(command);

const hasHuskyPackage = (data: PackageData) =>
  data.devDependencies?.husky !== undefined ||
  data.dependencies?.husky !== undefined;

// What of husky is in a place, said in short words; empty when none.
function tracesIn(place: string): string[] {
  const traces: string[] = [];
  if (existsSync(join(place, HUSKY))) traces.push(`${HUSKY}/`);
  const data = readPackage(place);
  if (!data) return traces;
  if (hasHuskyPackage(data)) traces.push("the husky package");
  if (data.husky) traces.push('the "husky" key');
  if (isHuskyScript(data.scripts?.prepare ?? ""))
    traces.push('"prepare": husky');
  return traces;
}

// husky's traces in the project, each place said in a line, for the check.
export function huskyTraces(project: string): string[] {
  return placesOf(project).flatMap((place) => {
    const traces = tracesIn(place);
    if (traces.length === 0) return [];
    const where = relative(project, place) || "The project's top";
    return [
      `${where}: husky is still there (${traces.join(", ")}) next to the core's lefthook: software-factory upgrade carries its hooks into factory/hooks.yml and removes it.`,
    ];
  });
}

// A hook's commands: husky's own lines and what the core runs left out.
function commandsOf(script: string): string[] {
  return script
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line) => !HUSKY_LINES.some((own) => own.test(line.trim())))
    .filter((line) => !COVERED.some((core) => core.test(line.trim())));
}

function carried(place: string, hook: string, lines: string[]): Carried[] {
  if (lines.length === 0) return [];
  // husky ran a hook with `sh -e`: a failing line still stops it.
  const run =
    lines.length === 1 ? lines.join("") : ["set -e", ...lines].join("\n");
  const where = place === "" ? "" : `${place} `;
  return [{ hook, name: `${where}${hook} (from husky)`, run }];
}

// The team's hooks in a place, from .husky/ and the old "husky" key.
function hooksIn(project: string, place: string): Carried[] {
  const where = relative(project, place);
  const hooks: Carried[] = [];
  const folder = join(place, HUSKY);
  if (existsSync(folder) && statSync(folder).isDirectory())
    for (const hook of readdirSync(folder).sort((a, b) => a.localeCompare(b)))
      if (GIT_HOOKS.has(hook) && statSync(join(folder, hook)).isFile())
        hooks.push(
          ...carried(
            where,
            hook,
            commandsOf(readFileSync(join(folder, hook), "utf8")),
          ),
        );
  const old = readPackage(place)?.husky?.hooks ?? {};
  for (const [hook, command] of Object.entries(old))
    if (GIT_HOOKS.has(hook))
      hooks.push(...carried(where, hook, commandsOf(command)));
  return hooks;
}

// A script's steps without husky's, and without the `cd` that only led to
// it ("cd .. && husky web/.husky && node setup.mjs" keeps "node setup.mjs").
function withoutHusky(script: string): string[] {
  const kept: string[] = [];
  let moves: string[] = [];
  for (const part of script.split("&&").map((step) => step.trim())) {
    if (/^cd\b/.test(part)) moves.push(part);
    else if (isHuskyScript(part)) moves = [];
    else if (part) {
      kept.push(...moves, part);
      moves = [];
    }
  }
  return kept;
}

// The package.json without husky: its package, key and prepare script (a
// prepare that does more keeps the rest).
function cleanPackage(place: string): void {
  const data = readPackage(place);
  if (!data) return;
  const file = join(place, "package.json");
  const text = readFileSync(file, "utf8");
  const next: PackageData = { ...data };
  delete next.husky;
  for (const key of ["dependencies", "devDependencies"] as const) {
    const listed = next[key];
    if (listed?.husky === undefined) continue;
    const rest = { ...listed };
    delete rest.husky;
    next[key] = rest;
  }
  const scripts = { ...next.scripts };
  if (scripts.prepare && isHuskyScript(scripts.prepare)) {
    const rest = withoutHusky(scripts.prepare);
    if (rest.length > 0) scripts.prepare = rest.join(" && ");
    else delete scripts.prepare;
    next.scripts = scripts;
  }
  const indent = /\n([ \t]+)"/.exec(text)?.[1] ?? "  ";
  writeFileSync(file, `${JSON.stringify(next, null, indent)}\n`);
}

// The hooks as lefthook's settings.
function asYaml(hooks: Carried[]): string {
  const byHook = new Map<string, Carried[]>();
  for (const hook of hooks)
    byHook.set(hook.hook, [...(byHook.get(hook.hook) ?? []), hook]);
  return [...byHook]
    .map(
      ([hook, jobs]) =>
        `${hook}:\n  jobs:\n${jobs
          .map(
            (job) =>
              `    - name: ${JSON.stringify(job.name)}\n      run: ${JSON.stringify(job.run)}\n`,
          )
          .join("")}`,
    )
    .join("");
}

// The top-level keys of a lefthook settings file.
function keysOf(text: string): Set<string> {
  return new Set(
    [...text.matchAll(/^([A-Za-z][\w-]*):/gm)].map((found) => found[1] ?? ""),
  );
}

// The carried hooks written for lefthook: into factory/hooks.yml, or, when
// it has one of the same hooks already (two keys would clash), into a file
// of their own for the owner to bring over.
function writeCarried(project: string, hooks: Carried[]): string | null {
  const team = join(project, FACTORY_FOLDER, "hooks.yml");
  const text = existsSync(team) ? readFileSync(team, "utf8") : "";
  const yaml = `# Carried over from husky by the core (decision 0033).\n${asYaml(hooks)}`;
  const keys = keysOf(text);
  if (hooks.some((hook) => keys.has(hook.hook))) {
    const own = `${FACTORY_FOLDER}/hooks-from-husky.yml`;
    writeFileSync(join(project, own), yaml);
    return own;
  }
  const before = text === "" || text.endsWith("\n") ? "" : "\n";
  writeFileSync(team, `${text}${before}\n${yaml}`);
  return null;
}

// git's core.hooksPath pointed into .husky (husky's install) let go, so
// lefthook's hooks in .git/hooks run.
function letGoOfHooksPath(project: string): boolean {
  const got = spawnSync(GIT, ["config", "--local", "--get", "core.hooksPath"], {
    cwd: project,
    encoding: "utf8",
  });
  if (got.status !== 0 || !got.stdout.includes(HUSKY)) return false;
  spawnSync(GIT, ["config", "--local", "--unset-all", "core.hooksPath"], {
    cwd: project,
  });
  return true;
}

// husky taken out of the project; what was done and what is left to the
// owner.
export function leaveHusky(project: string): {
  done: string[];
  left: string[];
} {
  const done: string[] = [];
  const left: string[] = [];
  const hooks: Carried[] = [];
  for (const place of placesOf(project)) {
    const traces = tracesIn(place);
    if (traces.length === 0) continue;
    hooks.push(...hooksIn(project, place));
    rmSync(join(place, HUSKY), { recursive: true, force: true });
    cleanPackage(place);
    done.push(
      `Removed husky from ${relative(project, place) || "the project's top"} (${traces.join(", ")}): lefthook runs the git hooks. Run npm install.`,
    );
  }
  if (letGoOfHooksPath(project))
    done.push(
      "Let go of git's core.hooksPath into .husky, so lefthook's hooks run.",
    );
  if (hooks.length === 0) return { done, left };
  const names = hooks.map((hook) => hook.name).join(", ");
  const own = writeCarried(project, hooks);
  if (own)
    left.push(
      `husky's hooks (${names}) are in ${own}: factory/hooks.yml has the same hooks already, so bring their jobs over into it.`,
    );
  else done.push(`Carried husky's hooks into factory/hooks.yml: ${names}.`);
  return { done, left };
}
