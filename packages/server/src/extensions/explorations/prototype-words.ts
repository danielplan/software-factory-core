// A prototype in the board's short lines, as Doodle and the Expert read it:
// its variants and the one shown, what the team asked to change on it, and
// its versions: which one is current, and what came before.

import type { Thing } from "@software-factory/core";

import { currentOf, numbered } from "./history.ts";

type Made = Extract<Thing, { kind: "prototype" }>;

export function prototypeWords(made: Made): string {
  return `${variantWords(made)}${changeWords(made)}${historyWords(made)}`;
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
  const lines = firstAndLast(numbered(made), ({ version, number }) => {
    const head = number === null ? "-" : `${String(number)}.`;
    const when = version.at.slice(0, 16).replace("T", " ");
    return `    ${head} ${when} ${version.kind}: ${short(version.what)}`;
  });
  return [
    `; current version: ${String(current.number)} of ${String(numbered(made).filter((one) => one.number !== null).length)}${current.version.kind === "back" ? " (the team went back to an earlier one)" : ""}; history:`,
    ...lines,
  ].join("\n");
}
