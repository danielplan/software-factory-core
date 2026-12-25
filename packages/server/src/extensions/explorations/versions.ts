// What runs the app on a board, a card or a prototype of before: found by
// its key, its branch, where it opens and how its run shows.

import { type Board, runsApp, type Running } from "@software-factory/core";

import type { VersionRun } from "../../prototypes/mode.ts";

import { linkedFromAll, withThing } from "./board-things.ts";

export type Made = Running;

export function prototypeOf(board: Board, key: string): Made | null {
  for (const thing of board.things)
    if (runsApp(thing) && thing.key === key) return thing;
  return null;
}

// The things a prototype is built from (sketches, ideas, choices), each with
// an arrow to it: the prototype's card shows what it was meant to be from
// the moment it is on the board, whatever happens to its build.
export function withBasis(
  board: Board,
  key: string,
  basedOn: readonly string[] | undefined,
): Board {
  const made = prototypeOf(board, key);
  return made ? linkedFromAll(board, basedOn, made.id) : board;
}

// The letter, or with the first free number when it is taken (A2, A3 …).
export function freeKey(board: Board, key: string): string {
  for (let number = 1; ; number += 1) {
    const name = number === 1 ? key : `${key}${String(number)}`;
    if (!prototypeOf(board, name)) return name;
  }
}

export function prototypeBranch(exploration: string, key: string): string {
  return `proto/${exploration}-${key.toLowerCase()}`;
}

// The address that shows a prototype where the change is (the page it
// opens on), with the variant shown (?variant=).
type Opened = {
  opens?: string;
  variant?: string;
  variants?: readonly unknown[];
};

export function shownAddress(url: string, made: Opened | null): string {
  const address = new URL(made?.opens ?? "", url);
  if (made?.variant && (made.variants?.length ?? 0) > 1)
    address.searchParams.set("variant", made.variant);
  return address.toString();
}

// The page the maker said the change is on: its line "Opens at: #build".
export function opensIn(said: string): string | undefined {
  const line = said.split("\n").findLast((one) => one.includes("Opens at:"));
  const after = line?.slice(line.indexOf("Opens at:") + 9).trim() ?? "";
  const page = after.replaceAll(/[`*_]/g, "").trim().split(/\s/)[0] ?? "";
  return /^[/#?]/.test(page) ? page : undefined;
}

// The states the maker said each variant can be shown in: its line
// "States: empty, loading, problem" (none when it said none).
// What a maker writes when it made no states ("States: none"): not a
// state to switch to.
const NO_STATES = new Set(["none", "no", "no-states", "n-a", "na"]);

export function statesIn(said: string): string[] | undefined {
  const line = said.split("\n").findLast((one) => one.includes("States:"));
  if (!line) return undefined;
  const names = line
    .slice(line.indexOf("States:") + 7)
    .replaceAll(/[`*_.]/g, "")
    .split(",")
    .map((one) => one.trim().toLowerCase())
    .filter((one) => /^[a-z0-9][a-z0-9-]{0,29}$/.test(one))
    .filter((one) => !NO_STATES.has(one));
  return names.length > 0 ? [...new Set(names)].slice(0, 8) : undefined;
}

// A prototype marked as being made, or as done (with the page the maker
// said the change is on); null when there is no such prototype.
export function markedIn(
  board: Board,
  key: string,
  now: { making?: boolean; opens?: string; states?: string[] },
): Board | null {
  const made = prototypeOf(board, key);
  if (!made) return null;
  const rest: Made = { ...made };
  delete rest.making;
  return withThing(board, {
    ...rest,
    ...(now.opens ? { opens: now.opens } : {}),
    ...(now.states ? { states: now.states } : {}),
    ...(now.making ? { making: true } : {}),
  });
}

// The prototype the project's start was worked out for: it carries Doodle's
// line about it (once, on this one); null when there is no such prototype.
export function withStartSetUp(board: Board, key: string): Board | null {
  const made = prototypeOf(board, key);
  return made ? withThing(board, { ...made, startSetUp: true }) : null;
}

// The prototypes marked as being made that no maker is on now: the factory
// closed before they were done.
export function cutOffIn(
  board: Board,
  making: (key: string) => boolean,
): Set<string> {
  return new Set(
    board.things.flatMap((thing) =>
      runsApp(thing) && thing.making && !making(thing.key) ? [thing.key] : [],
    ),
  );
}

// How such a prototype shows: stopped, and why.
export function cutRun(run: VersionRun): VersionRun {
  return {
    ...run,
    state: "failed",
    url: null,
    problem:
      "It stopped while being made: the factory closed. Ask the kobold to make it again.",
  };
}

// How each prototype runs, as the board shows it: one marked as being made
// that no maker is on now (the factory closed meanwhile) says so.
export function runsShown(
  board: Board,
  runOf: (key: string) => VersionRun,
  runs: VersionRun[],
): VersionRun[] {
  const cut = cutOffIn(board, (key) => runOf(key).making);
  const known = new Set(runs.map((run) => run.version));
  return [
    ...runs.map((run) => (cut.has(run.version) ? cutRun(run) : run)),
    ...[...cut]
      .filter((key) => !known.has(key))
      .map((key) => cutRun(runOf(key))),
  ];
}
