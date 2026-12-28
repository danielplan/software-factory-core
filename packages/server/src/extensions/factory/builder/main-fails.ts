// A check that fails in files the card did not change may be failing on main
// too: then the card is not what broke it, and a builder fixing it in every
// card (each spending the same twenty minutes) is waste. So the factory runs
// that check once on main (kept per main commit and shared by every card
// built here, main-result.ts). When main fails it in the same files, the card
// goes on past it, and one card tells the owner: "Main fails <check>".

import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";

import { type Available, run } from "@software-factory/core";

import type { Cards } from "../../../cards/cards.ts";
import { FAILING, reportOf, shownOutput } from "./check-report.ts";
import type { Check, CheckOutcome, CheckResult, Shell } from "./checks.ts";
import { realShell } from "../../../checks/shell.ts";
import { type Disk, withRoom } from "./disk-pause.ts";
import { Paused } from "./usage-limit.ts";
import { buildShared } from "./shared-builds.ts";
import { type MainResult, mainResultOf } from "./main-result.ts";

export const LEFT_FOR_MAIN =
  "Main fails this check too; left for the main card";

export type MainOptions = {
  copy: string;
  available: Available;
  base: string;
  // The files the card changed.
  changed: string[];
  // The card that is checked, and the cards to tell the owner on.
  card?: number;
  cards?: Cards;
  shell?: Shell;
  // Main is not checked on a full disk: the card waits.
  disk?: Disk;
  // Runs checks in a copy of main (checks.ts: runChecks).
  runIn: (folder: string, checks: Check[]) => Promise<CheckOutcome>;
  onActivity: (line: string) => void;
};

// The outcome without the checks that main fails too, in the same files; the
// others stay failed. Nothing changes when no failed check qualifies.
export async function pastMainFailures(
  options: MainOptions,
  outcome: CheckOutcome,
): Promise<CheckOutcome> {
  const failed = (outcome.results ?? []).filter((result) => !result.ok);
  if (failed.length === 0) return outcome;
  const named = new Map(
    failed.map((result) => [result, failingFiles(result.output, options.copy)]),
  );
  const candidates = failed.filter((result) => {
    const files = named.get(result) ?? [];
    return (
      files.length > 0 && !files.some((f) => changedByCard(options, result, f))
    );
  });
  if (candidates.length === 0) return outcome;
  const left = await leftForMain(options, candidates, named);
  if (left.size === 0) return outcome;
  const remaining = (outcome.results ?? []).filter(
    (result) => !result.ok && !left.has(result.name),
  );
  return {
    ...outcome,
    passed: remaining.length === 0,
    report: reportOf(remaining),
    failed: remaining.map((result) => result.name),
  };
}

// The names of the candidates that main fails too, in the same files; each is
// said on the card's activity.
async function leftForMain(
  options: MainOptions,
  candidates: CheckResult[],
  named: Map<CheckResult, string[]>,
): Promise<Set<string>> {
  const left = new Set<string>();
  const sha = await mainCommit(options);
  if (sha === null) return left;
  for (const result of candidates) {
    let main: MainResult;
    try {
      main = await onMain(options, sha, result);
    } catch (error) {
      if (error instanceof Paused) throw error;
      // Main could not be checked: it is not known to fail.
      continue;
    }
    const files = named.get(result) ?? [];
    if (main.ok || !files.every((file) => main.files.includes(file))) continue;
    left.add(result.name);
    const card = main.card === undefined ? "" : ` (card #${String(main.card)})`;
    options.onActivity(`${LEFT_FOR_MAIN}: ${result.name}${card}`);
  }
  return left;
}

// The files a failed check names in what it said: its failing lines and the
// two after (where the test tools put the file's location), and the line
// before when it is only a path (where the linters put it), without the
// installed packages and the runtime's own files. The same names in the same
// words on the card and on main, so they can be compared: a name inside the
// folder the check ran in (`root`) is given from the folder's top.
// A path with an extension, of a kind of source or settings file, is a word
// of a line on its own.
const WORDS = /[\s'"`()[\]<>,;:=]+/;
const KINDS = new Set(
  "ts tsx js jsx mjs cjs mts cts svelte vue py rb go rs java kt cs php css scss html json yml yaml md sh".split(
    " ",
  ),
);
const BARE_PATH = /^\S+\.\w+$/;

export function failingFiles(output: string, root = ""): string[] {
  const lines = output.split("\n");
  const near = new Set<number>();
  lines.forEach((line, at) => {
    if (!FAILING.test(line)) return;
    for (let i = at; i <= at + 2; i++) near.add(i);
    if (BARE_PATH.test((lines[at - 1] ?? "").trim())) near.add(at - 1);
  });
  const files = new Set<string>();
  for (const at of near)
    for (const word of (lines[at] ?? "")
      .replace(/node:\S+/g, "")
      .split(WORDS)) {
      const name = word.replace(/^[./]+/, "");
      const inside = root.replace(/^\/+/, "");
      const own =
        inside !== "" && name.startsWith(`${inside}/`)
          ? name.slice(inside.length + 1)
          : name;
      const kind = own.slice(own.lastIndexOf(".") + 1);
      if (own.includes(".") && KINDS.has(kind) && !own.includes("node_modules"))
        files.add(own);
    }
  return [...files].sort((a, b) => a.localeCompare(b));
}

// Whether the card changed this file, named as the check names it (from its
// product's folder, or from the copy's top).
function changedByCard(
  { copy, changed }: MainOptions,
  check: Check,
  file: string,
): boolean {
  const inside = relative(copy, check.folder).split(sep).join("/");
  const names = [file, inside === "" ? file : `${inside}/${file}`];
  return names.some((name) => changed.includes(name));
}

async function mainCommit(options: MainOptions): Promise<string | null> {
  try {
    return (
      await run("git", [
        "-C",
        options.copy,
        "rev-parse",
        `origin/${options.base}`,
      ])
    ).trim();
  } catch {
    return null;
  }
}

// What main says to the check: the kept answer for this commit, else made
// now (once, however many cards ask).
function onMain(
  options: MainOptions,
  sha: string,
  failed: Check,
): Promise<MainResult> {
  const { onActivity } = options;
  return mainResultOf(
    sha,
    failed.name,
    async () => {
      onActivity(
        `Checking ${failed.name} on main (${sha.slice(0, 7)}) too, as it fails in files this card did not change`,
      );
      // What fails there on a full disk is not kept as main's answer.
      const ran = await withRoom(
        options.disk ?? {},
        () => runOnMain(options, sha, failed),
        (one) => !one.passed,
      );
      const main: MainResult = {
        ok: ran.passed,
        files: failingFiles(ran.output, ran.root),
        shown: shownOutput(ran.output),
      };
      if (main.ok || main.files.length === 0) return main;
      const card = await tellOwner(options, sha, failed.name, main.shown);
      return card === null ? main : { ...main, card };
    },
    {
      onWait: () => {
        onActivity(
          `Waiting for another card's run of ${failed.name} on main: it is checked once`,
        );
      },
    },
  );
}

// The check run on main's commit in a copy of main of its own (beside the
// card's work, which stays as it is), in this copy's place for ports and test
// data. Throws when main could not be set up, so nothing is kept for it.
async function runOnMain(
  options: MainOptions,
  sha: string,
  failed: Check,
): Promise<{ passed: boolean; output: string; root: string }> {
  const { copy, available, shell } = options;
  const main = await mainCopy(copy, sha);
  // The check and what it comes after, in main's copy.
  const inMain = (one: Check): Check => ({
    name: one.name,
    folder: join(main, relative(copy, one.folder)),
    command: one.full ?? one.command,
    ...(one.env ? { env: one.env } : {}),
    ...(one.product ? { product: one.product } : {}),
    ...(one.after ? { after: inMain(one.after) } : {}),
  });
  const check = inMain(failed);
  await buildShared(main, available, shell ?? realShell, () => undefined);
  const ran = await options.runIn(main, [check]);
  return {
    passed: ran.passed,
    output: (ran.results ?? []).map((r) => r.output).join("\n"),
    root: main,
  };
}

// Where the copy's check of main is: in the computer's temporary folder.
export const mainCopyFolder = (copy: string) =>
  join(
    tmpdir(),
    `kobble-main-${createHash("sha256").update(copy).digest("hex").slice(0, 12)}`,
  );

// Main's commit checked out in a folder of its own for this copy, made once
// and moved to the newest commit (its packages stay, so they are installed
// only when main's lock file changes).
async function mainCopy(copy: string, sha: string): Promise<string> {
  const folder = mainCopyFolder(copy);
  const git = (cwd: string, ...args: string[]) =>
    run("git", ["-c", "core.hooksPath=/dev/null", "-C", cwd, ...args]);
  if (existsSync(join(folder, ".git"))) {
    await git(folder, "checkout", "--quiet", "--detach", "--force", sha);
    await git(folder, "clean", "-fdq");
  } else {
    await git(copy, "worktree", "prune");
    await git(copy, "worktree", "add", "--quiet", "--detach", folder, sha);
  }
  return folder;
}

// Tells the owner main fails the check: a comment on the open card "Main
// fails <check>", else a new card with that title; its number, null when
// the card could not be made.
async function tellOwner(
  options: MainOptions,
  sha: string,
  name: string,
  shown: string,
): Promise<number | null> {
  const { cards, card } = options;
  if (!cards) return null;
  const title = `Main fails ${name}`;
  const who = card === undefined ? "a card" : "card #" + String(card);
  const text = [
    `The factory ran the check \`${name}\` on main (commit ${sha.slice(0, 7)}) while checking ${who}, because it failed there in files the card did not change.`,
    "Main fails it too:",
    "```\n" + shown + "\n```",
    "The cards that meet this failure go on past it instead of each fixing it.",
    "Until it is fixed on main, they carry it.",
  ].join("\n\n");
  try {
    const open = (await cards.list()).find(
      (one) => one.title === title && !one.closed,
    );
    if (open) {
      await cards.comment(open.number, text);
      return open.number;
    }
    return (await cards.create(title, text)).number;
  } catch (error) {
    options.onActivity(
      `The card "${title}" could not be filed: ${error instanceof Error ? error.message : String(error)}`,
    );
    return null;
  }
}
