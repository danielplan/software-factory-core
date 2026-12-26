// What a board that changed says to the usage log (usage-log.ts): the board
// as it is now, and by name what happened on it: a card made, changed, gone
// back to, put away or brought back, with its content at that moment; what a
// person drew or added, and what was taken off; each version of the running
// app; and the events of prototypes and concepts. Pure, so the rules have
// tests.

import {
  type Board,
  runsApp,
  type Running,
  shownVersion,
  type Thing,
} from "@software-factory/core";

import type { UsageEvent } from "./usage-log.ts";

type By = Thing["by"];
type Card = Extract<Thing, { kind: "card" }>;
export type AppVersion = NonNullable<Running["history"]>[number];

// A version of the running app that is new on the board, and the one before
// it (none for the first).
export type NewVersion = {
  made: Running;
  version: AppVersion & { commit: string };
  before: string | null;
};

// `by`: who did it, when the board does not say (put away, brought back, gone
// back).
export function boardEvents(
  before: Board,
  after: Board,
  by?: By,
): UsageEvent[] {
  if (JSON.stringify(before) === JSON.stringify(after)) return [];
  const old = new Map(before.things.map((thing) => [thing.id, thing]));
  const kept = new Set(after.things.map((thing) => thing.id));
  return [
    { event: "board", board: after },
    ...after.things.flatMap((thing) => {
      const was = old.get(thing.id);
      if (thing.kind === "card")
        return cardEvents(was?.kind === "card" ? was : null, thing, by);
      return was ? [] : addedEvents(thing);
    }),
    ...before.things
      .filter((thing) => !kept.has(thing.id))
      .map((thing) => ({ event: "thing-removed", thing })),
    ...newVersions(before, after).map(appEvent),
    ...prototypeEvents(before, after),
    ...conceptEvents(before, after),
  ];
}

// The card as it is shown now.
function cardAt(card: Card) {
  const { title, content, format } = shownVersion(card);
  return { card: card.id, version: card.shown + 1, title, content, format };
}

function cardEvents(was: Card | null, card: Card, by?: By): UsageEvent[] {
  const who = by ? { by } : {};
  if (!was)
    return [{ event: "card-made", ...cardAt(card), by: shownVersion(card).by }];
  const events: UsageEvent[] = [];
  if (card.versions.length > was.versions.length)
    events.push({
      event: "card-changed",
      ...cardAt(card),
      by: shownVersion(card).by,
    });
  else if (card.shown !== was.shown)
    events.push({ event: "card-gone-back", ...cardAt(card), ...who });
  if (card.away && !was.away)
    events.push({
      event: "card-put-away",
      ...cardAt(card),
      ...(card.awayFor ? { instead: card.awayFor } : {}),
      ...who,
    });
  if (!card.away && was.away)
    events.push({ event: "card-brought-back", ...cardAt(card), ...who });
  return events;
}

// What a person drew or added.
function addedEvents(thing: Thing): UsageEvent[] {
  // A prototype has events of its own.
  return thing.by === "person" && thing.kind !== "prototype"
    ? [{ event: "thing-added", thing }]
    : [];
}

const running = (board: Board) => board.things.filter(runsApp);

export function newVersions(before: Board, after: Board): NewVersion[] {
  const known = new Set(
    running(before).flatMap((one) =>
      (one.history ?? []).map((version) => `${one.key}/${version.commit}`),
    ),
  );
  return running(after).flatMap((made) => {
    let last: string | null = null;
    return (made.history ?? []).flatMap((version) => {
      const { commit } = version;
      if (!commit) return [];
      const previous = last;
      last = commit;
      return known.has(`${made.key}/${commit}`)
        ? []
        : [{ made, version: { ...version, commit }, before: previous }];
    });
  });
}

export function patchPath(exploration: string, one: NewVersion): string {
  return `prototypes/${exploration}/${one.made.key}-${one.version.commit.slice(0, 12)}.patch`;
}

function appEvent({ made, version }: NewVersion): UsageEvent {
  return {
    event: "app-changed",
    key: made.key,
    card: made.id,
    commit: version.commit,
    what: version.what,
    ...(version.said ? { said: version.said } : {}),
    // Only the team goes back to an earlier version.
    by: version.kind === "back" ? "person" : "kobold",
  };
}

// Each prototype asked for, made (the kobold's last words came) or agreed.
function prototypeEvents(before: Board, after: Board): UsageEvent[] {
  const old = new Map(running(before).map((one) => [one.key, one]));
  return running(after).flatMap((made) => {
    const was = old.get(made.key);
    const events: UsageEvent[] = [];
    const name = made.kind === "card" ? made.title : made.name;
    if (!was) events.push({ event: "prototype-asked", key: made.key, name });
    if (made.said && made.said !== was?.said)
      events.push({
        event: "prototype-made",
        key: made.key,
        branch: made.branch,
        said: made.said,
      });
    if ("agreed" in made && made.agreed && !was?.agreed)
      events.push({ event: "prototype-agreed", key: made.key });
    return events;
  });
}

// Each concept card put on the board for the first time.
function conceptEvents(before: Board, after: Board): UsageEvent[] {
  const known = new Set(before.things.map((thing) => thing.id));
  return after.things.flatMap((thing) =>
    thing.kind === "concept" && !known.has(thing.id)
      ? [
          {
            event: "concept-explained",
            title: thing.title,
            what: thing.what,
            here: thing.here,
          },
        ]
      : [],
  );
}
