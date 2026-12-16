// A prototype's history on the board (its `history`, oldest first): every
// version Doodle made or changed (a commit on its branch), every going back
// to an earlier version (a new commit with that version's code on top, so
// nothing later is lost), and every variant chosen over the others (a note,
// no commit). Each version keeps what the board said of the prototype then
// (its name, variants, page, states and moments), so going back brings them back.
// Going back waits in Doodle's line like a change does: it is a request of
// its own words there ("Go back to version 2 (1a2b3c4)."), never handed to
// Doodle.

import type { Board } from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { type Option, withThing } from "./board-things.ts";
import { type Made, prototypeOf } from "./versions.ts";

export type Version = NonNullable<Made["history"]>[number];

// The most versions a prototype keeps on the board: the oldest go first.
const MOST_VERSIONS = 60;

// A version as it is shown: its number among the versions with a commit
// (none for a choice), and whether it is the current one.
export type Numbered = { version: Version; number: number | null };

const short = (words: string, most: number) => {
  const line = words.trim().replaceAll(/\s+/g, " ");
  return line.length > most ? `${line.slice(0, most - 1)}…` : line;
};

// What the board says of the prototype now, kept with a version.
function snapshotOf(made: Made): Partial<Version> {
  const { name, difference, variants, variant, opens, states, moments } = made;
  const { leftOut } = made;
  return {
    name,
    difference,
    ...(variants ? { variants } : {}),
    ...(variant ? { variant } : {}),
    ...(opens ? { opens } : {}),
    ...(states ? { states } : {}),
    ...(moments ? { moments } : {}),
    ...(leftOut ? { leftOut } : {}),
  };
}

// The prototype with a version added at the end (the oldest go past the
// most kept), with what the board says of it now.
export function withVersion(
  board: Board,
  key: string,
  version: Omit<Version, "at"> & { at?: string },
): Board {
  const made = prototypeOf(board, key);
  if (!made) return board;
  const added: Version = {
    ...(version.kind === "chose" ? {} : snapshotOf(made)),
    ...version,
    at: version.at ?? new Date().toISOString(),
    what: short(version.what, 300),
    ...(version.said ? { said: short(version.said, 300) } : {}),
  };
  const history = [...(made.history ?? []), added].slice(-MOST_VERSIONS);
  return withThing(board, { ...made, history });
}

// A version Doodle made: the prototype made, or changed as asked.
// On: the version it was made on (none for the first).
export function madeVersion(
  made: Made,
  commit: string,
  change: { change?: string; on?: string },
  said: string,
): Omit<Version, "at"> {
  return {
    kind: change.change ? "changed" : "made",
    commit,
    what: change.change ?? made.name,
    ...(change.on ? { on: change.on } : {}),
    ...(said.trim() ? { said: firstLine(said) } : {}),
  };
}

// Doodle's own line on what it did: the first line of its last paragraph
// that says more than the page it opens on or its states.
function firstLine(said: string): string {
  const meant = (paragraph: string) =>
    paragraph
      .split("\n")
      .map((one) => one.replaceAll(/[*_`#>]/g, "").trim())
      .find((one) => one && !/^(Opens at|States):/i.test(one));
  const paragraphs = said
    .trim()
    .split(/\n\s*\n/)
    .reverse();
  return short(paragraphs.map(meant).find(Boolean) ?? "", 200);
}

// The note of a variant chosen over the others; none when there were none.
export function choiceNote(
  made: Made,
  keep: string,
): Omit<Version, "at"> | null {
  const variants = made.variants ?? [];
  const kept = variants.find((one) => one.key === keep);
  const over = variants.filter((one) => one.key !== keep);
  if (!kept || over.length === 0) return null;
  const named = (one: Option) => `${one.key} (“${one.name}”)`;
  return {
    kind: "chose",
    what: `Chose ${named(kept)} over ${over.map(named).join(", ")}`,
    kept,
    over,
  };
}

// The versions with their numbers.
export function numbered(made: Made): Numbered[] {
  let count = 0;
  return (made.history ?? []).map((version) => {
    if (!version.commit) return { version, number: null };
    count += 1;
    return { version, number: count };
  });
}

// The current version: the last one with a commit.
export function currentOf(made: Made): Numbered | null {
  return numbered(made).findLast((one) => one.number !== null) ?? null;
}

// The version a version was made on: the one it names, the one it went
// back to, or else the one before it; none for the first.
export function madeOn(all: Numbered[], at: number): Numbered | null {
  const { version } = all[at] ?? {};
  const named = version?.on ?? version?.from;
  if (named) {
    const found = all.find((one) => one.version.commit === named);
    if (found) return found;
  }
  return all.slice(0, at).findLast((one) => one.number !== null) ?? null;
}

// The version of a commit (its full or short name).
export function versionAt(made: Made, commit: string): Numbered {
  const found = numbered(made).find(
    (one) =>
      one.number !== null &&
      (one.version.commit?.startsWith(commit) ||
        commit.startsWith(one.version.commit ?? "-")),
  );
  if (!found)
    throw new Refused(`Prototype ${made.key} has no version ${commit}.`);
  return found;
}

// The prototype as the board said it was at a version (from before
// versions kept that, it stays as it is).
export function asAt(made: Made, version: Version): Made {
  if (version.name === undefined) return made;
  const back: Made = {
    ...made,
    name: version.name,
    difference: version.difference ?? "",
  };
  delete back.variants;
  delete back.variant;
  delete back.opens;
  delete back.states;
  delete back.moments;
  delete back.leftOut;
  return {
    ...back,
    ...(version.variants ? { variants: version.variants } : {}),
    ...(version.variant ? { variant: version.variant } : {}),
    ...(version.opens ? { opens: version.opens } : {}),
    ...(version.states ? { states: version.states } : {}),
    ...(version.moments ? { moments: version.moments } : {}),
    ...(version.leftOut ? { leftOut: version.leftOut } : {}),
  };
}

// Going back, as it waits in Doodle's line.
const GO_BACK = /^Go back to version (\d+) \(([0-9a-f]{7,40})\)\.$/;

export function goBackAsked(number: number, commit: string): string {
  return `Go back to version ${String(number)} (${commit.slice(0, 12)}).`;
}

// The commit a request goes back to; null for any other request.
export function goBackIn(request: string): string | null {
  return GO_BACK.exec(request.trim())?.[2] ?? null;
}

// The choice the prototype's variants answer, marked with the variant
// kept: the newest choice with an arrow into it that has that option.
export function chosenOn(board: Board, made: Made, keep: string): Board {
  const choice = board.links
    .filter((link) => link.to === made.id)
    .map((link) => board.things.find((one) => one.id === link.from))
    .findLast(
      (one) =>
        one?.kind === "choice" &&
        one.options.some((option) => option.key === keep),
    );
  return choice?.kind === "choice" && choice.chosen !== keep
    ? withThing(board, { ...choice, chosen: keep })
    : board;
}

// The prototype without an earlier version picked to start from: a field
// older boards may still carry (Explore from here is gone, decision 0037).
export function fromCurrent(made: Made): Made {
  const now = { ...made };
  delete now.startsFrom;
  // The variants change: which one was worked on starts over.
  delete now.workedOn;
  return now;
}
