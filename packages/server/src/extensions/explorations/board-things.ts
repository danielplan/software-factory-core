// The things on an exploration's board and the arrows between them: what
// the kobold and the people do to them (add, change, remove, link, unlink,
// agree to a prototype, choose an option, group, move), checked so that what does not fit is
// said plainly, and the board in short lines as the kobold reads it.

import {
  type Board,
  type BoardLink,
  type Exploration,
  shownVersion,
  type Thing,
} from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { extrasLines } from "./choice-modes.ts";
import { drawingLine } from "./drawing-words.ts";
import { differenceOf, noPickWords } from "./option-words.ts";
import { ownLine } from "./own-lines.ts";
import { prototypeWords } from "./prototype-words.ts";

export type Option = { key: string; name: string; difference: string };
// A row of a choice's table: a point the options are compared on, each
// option's cell by its letter.
export type Point = { label: string; cells: Record<string, string> };

const MOST_POINTS = 6;

// A choice's points, checked against its options: each with a label, its
// cells only for options the choice has (by their letter, any case), at
// most six. A cell of an option that is gone goes with it.
export function withPoints(options: Option[], points: Point[]): Point[] {
  if (points.length > MOST_POINTS)
    throw new Refused(`A choice has at most ${String(MOST_POINTS)} points.`);
  const keys = new Set(options.map((one) => one.key));
  return points.map((point) => {
    const label = point.label.trim();
    if (!label) throw new Refused("A point needs a label.");
    const cells: Record<string, string> = {};
    for (const [key, cell] of Object.entries(point.cells)) {
      const letter = key.trim().toUpperCase();
      if (!keys.has(letter))
        throw new Refused(`There is no option ${letter} for “${label}”.`);
      cells[letter] = cell.trim();
    }
    return { label, cells };
  });
}

// The cells of options still on the choice (after options were taken off).
export function pointsFor(options: Option[], points: Point[]): Point[] {
  const keys = new Set(options.map((one) => one.key));
  return points.map((point) => ({
    label: point.label,
    cells: Object.fromEntries(
      Object.entries(point.cells).filter(([key]) => keys.has(key)),
    ),
  }));
}

// A new id for a thing of this kind: note-1, note-2…
export function newId(board: Board, kind: string): string {
  const taken = new Set([
    ...board.things.map((one) => one.id),
    ...board.links.map((one) => one.id),
  ]);
  let n = 1;
  while (taken.has(`${kind}-${String(n)}`)) n += 1;
  return `${kind}-${String(n)}`;
}

export function thingOf(board: Board, id: string): Thing {
  const thing = board.things.find((one) => one.id === id);
  if (!thing) throw new Refused(`There is no thing “${id}” on the board.`);
  return thing;
}

export function withThing(board: Board, thing: Thing): Board {
  const at = board.things.findIndex((one) => one.id === thing.id);
  return {
    ...board,
    things: at >= 0 ? board.things.with(at, thing) : [...board.things, thing],
  };
}

export function withoutThing(board: Board, id: string): Board {
  const thing = thingOf(board, id);
  if (thing.kind === "idea")
    throw new Refused(
      "The idea card stays on the board: change its words (name_exploration).",
    );
  // A prototype the team did not agree on can go (a broken first version
  // is in nobody's way then); the agreed one is what is built, so it
  // stays until the agreement is taken back. Its branch stays either way.
  if (thing.kind === "prototype" && thing.agreed)
    throw new Refused(
      `Prototype ${thing.key} is agreed: mark it a sketch first, once the team says it is not to be built.`,
    );
  return {
    // A card takes its marks with it.
    things: board.things.filter(
      (one) => one.id !== id && !(one.kind === "mark" && one.on === id),
    ),
    links: board.links.filter((one) => one.from !== id && one.to !== id),
  };
}

export function linked(
  board: Board,
  from: string,
  to: string,
  label = "",
): Board {
  thingOf(board, from);
  thingOf(board, to);
  if (from === to) throw new Refused("An arrow joins two different things.");
  const others = board.links.filter(
    (one) => !(one.from === from && one.to === to),
  );
  const link: BoardLink = { id: newId(board, "link"), from, to, label };
  return { ...board, links: [...others, link] };
}

// An arrow from each thing a new prototype (or variant) is built from, to it
// (the one place both ways of starting one draw them). A thing already
// joined to it keeps its arrow and label, as the choice a prototype is made
// from does.
export function linkedFromAll(
  board: Board,
  from: readonly string[] | undefined,
  to: string,
): Board {
  let next = board;
  for (const id of new Set(from ?? [])) {
    if (id === to) continue;
    if (next.links.some((one) => one.from === id && one.to === to)) continue;
    next = linked(next, id, to);
  }
  return next;
}

export function unlinked(board: Board, from: string, to: string): Board {
  const links = board.links.filter(
    (one) => !(one.from === from && one.to === to),
  );
  if (links.length === board.links.length)
    throw new Refused(`There is no arrow from ${from} to ${to}.`);
  return { ...board, links };
}

// A letter written in front of a name: one capital, then ·, :, ., ), -,
// – or —, then a space (or nothing more): "E · Always on", "B: Only when
// asked", "C) Never". "A-frame" or "Q&A" have no letter in front.
const LETTERED = /^([A-Z])\s*[·:.)–—-](\s.*)?$/su;

// The name as written, without the letter in front of it when that is one
// of the choice's own letters (the card shows the letter already); "Q: what
// is it?" in a choice of A to C keeps its Q. A name that is only a letter
// ("A · ") is refused.
function nameOf(given: string | undefined, letters: string[]): string {
  const written = (given ?? "").trim();
  const lettered = LETTERED.exec(written);
  const name =
    lettered && letters.includes(lettered[1] ?? "")
      ? (lettered[2] ?? "").trim()
      : written;
  noPickWords(name);
  if (written && !name)
    throw new Refused(
      `“${written}” is only the option's letter: give it a name, a few words.`,
    );
  return name;
}

// Options added (the next free letter) or changed (by their letter).
export function withOptions(options: Option[], changes: Partial<Option>[]) {
  // The choice's letters: those it has, and as many more as options added.
  const letters = [
    ...options.map((one) => one.key),
    ...Array.from({ length: options.length + changes.length }, (_, at) =>
      String.fromCharCode(65 + at),
    ),
  ];
  let now = [...options];
  for (const change of changes) now = withOption(now, change, letters);
  return now.toSorted((a, b) => a.key.localeCompare(b.key));
}

function withOption(
  now: Option[],
  change: Partial<Option>,
  letters: string[],
): Option[] {
  const key = change.key?.trim().toUpperCase() ?? "";
  const at = now.findIndex((one) => one.key === key);
  const before = now[at];
  if (!before) {
    const name = nameOf(change.name, letters);
    if (!name) throw new Refused("A new option needs a name.");
    const fresh = { name, difference: differenceOf(change.difference) ?? "" };
    return [...now, { key: nextLetter(now.map((one) => one.key)), ...fresh }];
  }
  return now.with(at, {
    key,
    name: nameOf(change.name, letters) || before.name,
    difference: differenceOf(change.difference) ?? before.difference,
  });
}

export function nextLetter(taken: string[]): string {
  for (let at = 0; at < 26; at++) {
    const letter = String.fromCharCode(65 + at);
    if (!taken.includes(letter)) return letter;
  }
  throw new Refused("There are 26 options already.");
}

// Agreed or a sketch again. One prototype at most is agreed: agreeing to
// one makes the others sketches.
export function agreed(board: Board, id: string, now: boolean): Board {
  const thing = thingOf(board, id);
  if (now && thing.kind !== "prototype")
    throw new Refused("Only a prototype is agreed: the one the team builds.");
  return {
    ...board,
    things: board.things.map((one) => {
      if (one.id === id) return { ...one, agreed: now };
      if (now && thing.kind === "prototype" && one.kind === "prototype")
        return { ...one, agreed: false };
      return one;
    }),
  };
}

// The idea card, and what we heard when the exploration has signals, are on
// every board, sitting like any other card.
export function completed(exploration: Exploration, board: Board): Board {
  const fixed: Thing[] = [];
  const fresh = { agreed: false, place: null, by: "kobold" as const };
  if (!board.things.some((one) => one.kind === "idea"))
    fixed.push({ id: "idea", kind: "idea", ...fresh });
  if (
    exploration.heard.length > 0 &&
    !board.things.some((one) => one.kind === "heard")
  )
    fixed.push({ id: "heard", kind: "heard", ...fresh });
  return { ...board, things: [...fixed, ...board.things] };
}

// Whose it is, when it is not the kobold's.
function whoseWords(thing: Thing): string {
  if (thing.by === "person") return ", the team's own";
  if (thing.by === "expert")
    return `, ${thing.expert?.act ?? "changed"} by the Expert`;
  return "";
}

function headOf(thing: Thing): string {
  const state =
    thing.kind === "prototype" && thing.agreed ? ", agreed to build" : "";
  const whose = whoseWords(thing);
  const group = thing.group ? `, in “${thing.group}”` : "";
  return `- ${thing.id} (${thing.kind}${state}${whose}${group})`;
}

// The team's idea, or what we heard.
function fixedWords(kind: "idea" | "heard", exploration: Exploration) {
  if (kind === "idea") return exploration.idea || "not said yet";
  return exploration.heard.map((one) => one.text).join(" / ");
}

function choiceLine(head: string, thing: Extract<Thing, { kind: "choice" }>) {
  const chosen = thing.chosen ? ` (chosen: ${thing.chosen})` : "";
  const options = thing.options.map((o) => {
    const recommended =
      o.key === thing.recommended ? " (you recommend it)" : "";
    return `    ${o.key}. ${o.name}: ${o.difference || "—"}${recommended}`;
  });
  const points = (thing.points ?? []).map((point) => {
    const cells = thing.options.map(
      (o) => o.key + " " + (point.cells[o.key] || "—"),
    );
    return `    ${point.label}: ${cells.join("; ")}`;
  });
  return [
    `${head}: ${thing.title}${chosen}`,
    ...options,
    ...points,
    ...extrasLines(thing),
  ].join("\n");
}

// A thing's line, in the exploration `of`.
function line(thing: Thing, of: Exploration, all: Thing[] = []): string {
  const head = headOf(thing);
  switch (thing.kind) {
    case "idea":
    case "heard":
      return `${head}: ${fixedWords(thing.kind, of)}`;
    case "note":
      return `${head}: ${thing.text}`;
    case "choice":
      return choiceLine(head, thing);
    case "prototype":
      return `${head}: ${thing.key} · ${thing.name}, on ${thing.branch}${prototypeWords(thing)}`;
    case "diagram":
      return `${head}: ${thing.title}`;
    case "concept":
      return `${head}: ${thing.title}: ${thing.what} Here: ${thing.here}`;
    case "drawing":
      return drawingLine(head, thing);
    case "card":
      return cardLine(head, thing);
    // The team's own: a picture, a file, a link, a sketch, a mark.
    default:
      return ownLine(head, thing, of, all);
  }
}

// A card with no type: its title and the words on it.
function cardLine(head: string, thing: Extract<Thing, { kind: "card" }>) {
  const version = shownVersion(thing);
  const words = version.content
    .replaceAll(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replaceAll(/<[^>]*>/g, " ")
    .replaceAll(/\s+/g, " ")
    .trim();
  const notes = [
    thing.versions.length > 1
      ? `version ${String(thing.shown + 1)} of ${String(thing.versions.length)}`
      : "",
    thing.away ? "put away" : "",
    thing.sent ? `tapped: ${thing.sent.words}` : "",
    thing.broke === thing.shown ? "stopped working: repair it" : "",
  ].filter(Boolean);
  const said = notes.length > 0 ? ` [${notes.join("; ")}]` : "";
  const short = words.length > 300 ? `${words.slice(0, 300)}…` : words;
  return `${head}: ${thing.title}${said}: ${short}`;
}

// A sketch card's marks are told with the card, and the marks on any other
// card in one line (the first of them).
function hidden(thing: Thing, at: number, things: Thing[]): boolean {
  if (thing.kind !== "mark") return false;
  const card = things.find((one) => one.id === thing.on);
  if (card?.kind === "sketch") return true;
  return (
    things.findIndex((one) => one.kind === "mark" && one.on === thing.on) !== at
  );
}

// The board in short lines, as the kobold reads it.
export function boardText(exploration: Exploration, board: Board): string {
  const full = completed(exploration, board);
  return [
    `${exploration.id} · ${exploration.title} (${exploration.status})`,
    "Things:",
    ...full.things
      .filter((thing, at) => !hidden(thing, at, full.things))
      .map((thing) => line(thing, exploration, full.things)),
    "Arrows:",
    ...full.links.map(
      (one) =>
        `- ${one.from} → ${one.to}${one.label ? " (" + one.label + ")" : ""}`,
    ),
  ].join("\n");
}
