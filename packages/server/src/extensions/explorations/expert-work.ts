// What the Expert does on the board for a point, as it works and after:
// which things its point is about (the only ones it may change), what each
// act did (kept in the point's `work`, with the thing as it was, so Undo can
// put it back), the label each thing carries on the board, and keeping or
// undoing one. Pure: the board and the point in, the new ones out.

import type {
  Board,
  ExpertPoint,
  ExpertWork,
  Thing,
} from "@software-factory/core";

import { Refused } from "../../refused.ts";
import type { Act } from "./board-acts.ts";
import { thingOf, withoutThing, withThing } from "./board-things.ts";

// A thing in a few words: its note, its title, its name.
export function nameOf(thing: Thing): string {
  const words = wordsOf(thing);
  return words.length > 40 ? `${words.slice(0, 39).trim()}…` : words;
}

function wordsOf(thing: Thing): string {
  if (thing.kind === "note") return thing.text;
  if (thing.kind === "prototype") return thing.name;
  return "title" in thing ? thing.title : thing.id;
}

// The things a point is about: the one it is on, the prototype it names,
// and what the Expert added for it since. Nothing else may be changed.
export function aboutThings(board: Board, point: ExpertPoint): string[] {
  const own = (point.work ?? []).flatMap((one) =>
    one.act === "add" && one.thing ? [one.thing] : [],
  );
  const prototype = board.things.find(
    (one) => one.kind === "prototype" && one.key === point.prototype,
  );
  return [point.on, prototype?.id, ...own].flatMap((id) => (id ? [id] : []));
}

// Refused when the act would change what the point is not about.
export function checkScope(board: Board, point: ExpertPoint, act: Act): void {
  const about = aboutThings(board, point);
  const named = namedIn(act);
  if (!named || named.some((id) => about.includes(id))) return;
  const list = about.length > 0 ? about.join(", ") : "nothing yet";
  throw new Refused(
    `Your point is not about ${named.join(" / ")}: change only what it is about (${list}), or add new things.`,
  );
}

// The things an act changes (an arrow's ends too); none for one that only
// adds.
function namedIn(act: Act): string[] | null {
  if (act.act === "change" || act.act === "remove" || act.act === "version")
    return [act.id];
  if (act.act === "card") return act.id ? [act.id] : null;
  if (act.act === "away" || act.act === "back") return act.ids;
  if (act.act === "link" || act.act === "unlink") return [act.from, act.to];
  return null;
}

type Done = { work: ExpertWork[]; board: Board };

// The point's work and the board once `act` was made (`before` is the board
// as it was): the act written down, and the thing it touched labelled.
export function recorded(
  point: ExpertPoint,
  act: Act,
  before: Board,
  after: Board,
): Done {
  const work = [...(point.work ?? [])];
  if (act.act === "link" || act.act === "unlink")
    return {
      work: [
        ...work,
        { act: act.act, name: `${act.from} → ${act.to}`, done: true },
      ],
      board: after,
    };
  if (act.act === "remove") return removed(work, act.id, before, after);
  if (act.act === "change")
    return changedOn(point, work, act.id, before, after);
  if (act.act === "card" && act.id)
    return changedOn(point, work, act.id, before, after);
  const fresh = after.things.find(
    (one) => !before.things.some((was) => was.id === one.id),
  );
  if (!fresh) return { work, board: after };
  const entry: ExpertWork = {
    act: "add",
    kind: fresh.kind,
    name: nameOf(fresh),
    thing: fresh.id,
    done: true,
  };
  return {
    work: [...work, entry],
    board: labelled(after, fresh.id, point, "added"),
  };
}

// The thing with the Expert's label on it, and as its own.
export function labelled(
  board: Board,
  id: string,
  point: ExpertPoint,
  how: "added" | "changed",
): Board {
  const thing = thingOf(board, id);
  const did = (point.change ?? point.todo).slice(0, 160);
  return withThing(board, {
    ...thing,
    ...(thing.kind === "prototype" ? {} : { by: "expert" as const }),
    expert: { point: point.id, act: how, did },
  });
}

// The board without the Expert's label on a thing, when it is its point's
// (a change Doodle could not make).
export function unlabelled(board: Board, id: string, point: string): Board {
  const thing = board.things.find((one) => one.id === id);
  if (thing?.expert?.point !== point) return board;
  const without = Object.entries(thing).filter(([key]) => key !== "expert");
  return withThing(board, Object.fromEntries(without) as Thing);
}

// The steps that made a change (not the ones Doodle could not make).
export function madeOf(work: readonly ExpertWork[]): ExpertWork[] {
  return work.filter((one) => !one.failed);
}

// The things the steps changed, for the quiet line (a thing taken off is
// not there to show).
export function changedThings(work: readonly ExpertWork[]): string[] {
  return madeOf(work).flatMap((one) =>
    one.thing && one.act !== "remove" ? [one.thing] : [],
  );
}

// A thing taken off: written down with what it was, or, when the Expert
// added it itself, as if it never was.
function removed(
  work: ExpertWork[],
  id: string,
  before: Board,
  after: Board,
): Done {
  const at = work.findIndex((one) => one.thing === id);
  const was = work[at];
  if (was?.act === "add") return { work: work.toSpliced(at, 1), board: after };
  const gone = thingOf(before, id);
  const entry: ExpertWork = {
    act: "remove",
    kind: gone.kind,
    name: nameOf(gone),
    thing: id,
    done: true,
    before: was?.before ?? gone,
  };
  return {
    work: at >= 0 ? work.with(at, entry) : [...work, entry],
    board: after,
  };
}

// A thing changed: written down once, with what it was before the first
// change, and labelled (as added when the Expert added it itself).
function changedOn(
  point: ExpertPoint,
  work: ExpertWork[],
  id: string,
  before: Board,
  after: Board,
): Done {
  const at = work.findIndex((one) => one.thing === id && one.act !== "remove");
  const now = thingOf(after, id);
  const entry: ExpertWork =
    at >= 0
      ? { ...(work[at] as ExpertWork), name: nameOf(now) }
      : {
          act: "change",
          kind: now.kind,
          name: nameOf(now),
          thing: id,
          done: true,
          before: thingOf(before, id),
        };
  return {
    work: at >= 0 ? work.with(at, entry) : [...work, entry],
    board: labelled(
      after,
      id,
      point,
      entry.act === "add" ? "added" : "changed",
    ),
  };
}

// The board with the Expert's change to a thing kept: its label goes.
export function keptOn(board: Board, id: string): Board {
  const thing = board.things.find((one) => one.id === id);
  if (!thing?.expert) return board;
  return withThing(board, {
    ...thing,
    expert: { ...thing.expert, kept: true },
  });
}

// The board with the Expert's change put back: what it added taken off with
// its arrows, what it changed or took off as it was.
export function undoneOn(board: Board, entry: ExpertWork): Board {
  const id = entry.thing ?? "";
  const now = board.things.find((one) => one.id === id);
  if (entry.act === "add") return now ? withoutThing(board, id) : board;
  if (!entry.before) throw new Refused("There is nothing to put back here.");
  if (entry.act === "remove")
    return now ? board : withThing(board, entry.before);
  // A card shows what it showed before; every version stays.
  if (now?.kind === "card" && entry.before.kind === "card") {
    const { title, shown } = entry.before;
    return withThing(board, {
      ...entry.before,
      versions: now.versions,
      title,
      shown,
      place: now.place,
    });
  }
  // Where the team moved it since stays.
  return now
    ? withThing(board, { ...entry.before, place: now.place })
    : withThing(board, entry.before);
}

// What can be put back one by one: things it added, changed or took off.
export function undoable(entry: ExpertWork): boolean {
  return (
    !entry.decided &&
    entry.done &&
    (entry.act === "add" ||
      ((entry.act === "change" || entry.act === "remove") && !!entry.before))
  );
}

// The point's state once its work is decided: undone when everything it did
// was put back.
export function stateAfter(work: readonly ExpertWork[]): ExpertPoint["state"] {
  const things = work.filter((one) => one.thing && one.act !== "prototype");
  return things.length > 0 && things.every((one) => one.decided === "undone")
    ? "undone"
    : "done";
}
