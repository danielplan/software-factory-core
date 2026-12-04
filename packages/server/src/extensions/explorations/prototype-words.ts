// A prototype in the board's short lines, as Doodle and the Expert read it:
// its variants and the one shown, what the team asked to change on it, and
// its versions: which one is current, what came before (each made on which
// one), and the earlier one the next change starts from; and its lane on the
// board (lane-words.ts): which row is which, the tips, where it forks.

import type { Thing } from "@software-factory/core";

import { currentOf, madeOn, type Numbered, numbered } from "./history.ts";
import { laneWords } from "./lane-words.ts";

type Made = Extract<Thing, { kind: "prototype" }>;

export function prototypeWords(made: Made): string {
  return `${variantWords(made)}${changeWords(made)}${historyWords(made)}${laneWords(made)}`;
}

// A prototype's variants, and the one the team looks at.
function variantWords(made: Made): string {
  const variants = made.variants ?? [];
  if (variants.length < 2) return "";
  const lines = variants.map(
    (one) =>
      `    ${one.key}. ${one.name}: ${one.difference || "—"}${one.key === made.variant ? " (shown)" : ""}`,
  );
  return ["; variants:", ...lines].join("\n");
}

// The first two and the last three of a long list; all of a short one.
function firstAndLast<T>(all: T[], line: (one: T, at: number) => string) {
  if (all.length <= 6) return all.map(line);
  return [
    ...all.slice(0, 2).map(line),
    "    …",
    ...all.slice(-3).map((one, at) => line(one, all.length - 3 + at)),
  ];
}

// What the team asked to change on a prototype, in order, so the kobold
// sees how long the chain is and where it started; long ones keep the
// first and the last few.
function changeWords(made: Made): string {
  const changes = made.changes ?? [];
  if (changes.length === 0) return "";
  const short = (one: string) =>
    one.length > 120 ? one.slice(0, 119) + "…" : one;
  const shown = firstAndLast(
    changes,
    (one, at) => `    ${String(at + 1)}. ${short(one)}`,
  );
  return [`; changed ${String(changes.length)} times:`, ...shown].join("\n");
}

// Its versions: the current one, and the history, oldest first (the first
// and the last few of a long one). The team goes back to one with the
// button on the prototype's history.
function historyWords(made: Made): string {
  const current = currentOf(made);
  if (!current) return "";
  const short = (one: string) =>
    one.length > 100 ? one.slice(0, 99) + "…" : one;
  const all = numbered(made);
  const lines = firstAndLast(all, ({ version, number }, at) => {
    const head = number === null ? "-" : `${String(number)}.`;
    const when = version.at.slice(0, 16).replace("T", " ");
    return `    ${head} ${when} ${version.kind}${onWords(all, at)}: ${short(version.what)}`;
  });
  return [
    `; current version: ${String(current.number)} of ${String(all.filter((one) => one.number !== null).length)}${current.version.kind === "back" ? " (the team went back to an earlier one)" : ""}${startsWords(made)}; history:`,
    ...lines,
  ].join("\n");
}

// A version made on another than the one before it (explored from, or
// gone back to): which.
function onWords(all: Numbered[], at: number): string {
  const one = all[at];
  if (one?.number === null || one?.number === undefined) return "";
  const on = madeOn(all, at);
  const before = all.slice(0, at).findLast((it) => it.number !== null);
  return on && on !== before ? ` on version ${String(on.number)}` : "";
}

// The earlier version the team explores from: the next change starts
// from it, not from the current one.
function startsWords(made: Made): string {
  if (!made.startsFrom) return "";
  const from = numbered(made).find(
    (one) => one.version.commit === made.startsFrom,
  );
  return from
    ? `; the team explores from version ${String(from.number)}: your next change_prototype starts from its code, not the current one's`
    : "";
}
