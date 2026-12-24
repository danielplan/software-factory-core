// A card's folder and what is made beside it: its demo and the demo's own
// copies, its data, its ports, and the check of main made for it. The one
// place that takes them away, so none is left behind; and the emptying of an
// idle folder, which takes only what can be made again.

import { existsSync, lstatSync, readdirSync, rmSync } from "node:fs";
import { basename, dirname, join } from "node:path";

import { run } from "@software-factory/core";

import { type Card, isStuck } from "../../../cards/cards.ts";
import { hasOrigin } from "../../../copy-changes.ts";
import { runningIn } from "../../../running-in.ts";
import { lastUsed } from "../../../prototypes/upkeep.ts";
import { stopLeftovers } from "./leftovers.ts";
import { mainCopyFolder } from "./main-fails.ts";
import { packagesOf } from "./package-donors.ts";
import { realOf, within } from "./sweep.ts";

export const cardCopyName = (number: number) => `card-${String(number)}`;

// A card's folder, or anything beside it: `card-7`, `card-7-data`,
// `card-7.ports.json`, never `card-70`.
export const CARD_ENTRY = /^card-(\d+)($|[-.])/;

export type ListedCard = Pick<Card, "number" | "stage" | "closed"> &
  Partial<Pick<Card, "labels">>;

const IDLE_MS = 24 * 3_600_000;

// The folders of a product's build, by their usual names.
const BUILD_OUTPUT = ["dist", "build", "dist-prototype", ".next", "out"];

// What is beside the folder and named after it.
export function besideOf(folder: string): string[] {
  const home = dirname(folder);
  if (!existsSync(home)) return [];
  const name = basename(folder);
  return readdirSync(home)
    .filter((one) => one.startsWith(`${name}-`) || one.startsWith(`${name}.`))
    .map((one) => join(home, one));
}

// Takes the folder away with what is beside it: what runs in them is stopped
// first. Only call it once nothing in the folder can be lost. `keepData`: the
// card is still open, and its data (ignored by git, so the code host never
// has it) stays.
export async function removeCardFolder(
  project: string,
  folder: string,
  { keepData }: { keepData: boolean },
): Promise<void> {
  const data = `${folder}-data`;
  const beside = besideOf(folder).filter((one) => !keepData || one !== data);
  for (const one of [folder, ...beside]) await stopLeftovers(one);
  if (existsSync(join(folder, ".git")))
    await git(project, "worktree", "remove", "--force", folder);
  for (const one of beside) rmSync(one, { recursive: true, force: true });
  await removeMainCheck(project, folder);
  // Copies a Kobble started in there made of this project.
  await git(project, "worktree", "prune");
}

// The check of main made for this copy (main-fails.ts).
export async function removeMainCheck(
  project: string,
  folder: string,
): Promise<void> {
  const main = mainCopyFolder(folder);
  if (!existsSync(main)) return;
  await git(project, "worktree", "remove", "--force", main).catch(() => "");
  rmSync(main, { recursive: true, force: true });
}

export type EmptyOptions = {
  now?: () => number;
  // The folders programs run in; read from the computer when not given.
  inUse?: () => Promise<string[]>;
};

// Takes the installed packages and build output out of a folder nobody used
// for a day, only where git ignores them: its code, commits, uncommitted
// work, settings files and databases stay, and the next build installs again.
// Never while a program runs in it or beside it. Whether anything went.
export async function emptyIdleFolder(
  folder: string,
  options: EmptyOptions = {},
): Promise<boolean> {
  if (!existsSync(join(folder, ".git"))) return false;
  if ((options.now ?? Date.now)() - lastUsed(folder) <= IDLE_MS) return false;
  const found = await candidatesIn(folder);
  if (found.length === 0) return false;
  const busy = (await (options.inUse ?? runningIn)()).map(realOf);
  const own = [folder, ...besideOf(folder)].map(realOf);
  if (busy.some((inner) => own.some((outer) => within(inner, outer))))
    return false;
  let any = false;
  for (const one of found)
    if (await ignored(folder, one)) {
      rmSync(one, { recursive: true, force: true });
      any = true;
    }
  return any;
}

// The copy's packages folders, and the build folders beside each product's
// `product.json` (and the copy's top), as real folders.
async function candidatesIn(copy: string): Promise<string[]> {
  const products = await git(
    copy,
    "ls-files",
    "--",
    "product.json",
    "**/product.json",
  ).catch(() => "");
  const outputs = [
    copy,
    ...products
      .split("\n")
      .filter((line) => line.trim() !== "")
      .map((file) => join(copy, dirname(file))),
  ].flatMap((folder) => BUILD_OUTPUT.map((name) => join(folder, name)));
  return [...packagesOf(copy, true), ...outputs].filter(isFolder);
}

// A real folder (not a link, which is no one's packages or build).
function isFolder(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

// Whether git ignores the folder: it does not once it keeps something in it.
async function ignored(copy: string, folder: string): Promise<boolean> {
  return await git(copy, "check-ignore", "-q", "--", folder).then(
    () => true,
    () => false,
  );
}

const git = (folder: string, ...args: string[]) =>
  run("git", ["-C", folder, ...args]);

// An open card that waits for its owner keeps its folder, unless it was put
// back in line or is in review.
export const keepsFolder = (card: ListedCard) =>
  !card.closed &&
  card.stage !== "todo" &&
  card.stage !== "review" &&
  isStuck(card.labels ?? []);

// The copy's view of the code host, fetched again. Throws when it cannot be
// reached, so nothing is taken as being there that may not be.
export async function confirmed(path: string): Promise<void> {
  if (!(await hasOrigin(path))) return;
  await run("git", ["-C", path, "fetch", "--quiet", "--prune", "origin"], {
    env: { GIT_TERMINAL_PROMPT: "0" },
  });
}

export async function isBusy(path: string): Promise<boolean> {
  const at = realOf(path);
  return (await runningIn()).some((one) => within(realOf(one), at));
}

// The branch a copy is on ("" on none); null when it is no copy.
export async function branchIn(path: string): Promise<string | null> {
  if (!existsSync(join(path, ".git"))) return null;
  return await run("git", ["-C", path, "branch", "--show-current"]).then(
    (out) => out.trim(),
    () => null,
  );
}
