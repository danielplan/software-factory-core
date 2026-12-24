// What a person does with an exploration: make a new one for an idea of the
// team's, drop it, agree to a prototype (or take it
// back), and hand off the agreed prototype: handoff.md beside it and a
// GitHub issue on the connected board with the idea, the agreed
// prototype's branch and what was learned.

import {
  type Board,
  type Exploration,
  type KobbleStore,
  titleOf,
} from "@software-factory/core";
import { z } from "zod";

import type { Cards } from "../../cards/cards.ts";
import type { TestsPlug } from "../../plugs/tests.ts";
import type { PersonasPlug } from "../../plugs/personas.ts";
import type { SignalsPlug } from "../../plugs/signals.ts";
import type { PastBuild } from "../../plugs/work.ts";
import { openChoice } from "./choice-rules.ts";
import { chosenVariant, handoffText, type Made } from "./handoff-text.ts";
import {
  cardText,
  type HandedOff,
  withoutLater,
  writeEstimated,
  type Written,
} from "./hand-off-result.ts";
import { overLimit } from "./estimate.ts";
import type { SpecWriter } from "./spec-writer.ts";
import { handOffSplit } from "./split.ts";
import { handedOffCard } from "./hand-off-cards.ts";
import { alreadyHandedOff } from "./hand-off-seen.ts";
import type { OwnerCheck } from "../../cards/readiness.ts";
import { NotFound, Refused } from "../../refused.ts";

export function explorationOf(store: KobbleStore, id: string): Exploration {
  const exploration = store.get("explorations", id);
  if (!exploration) throw new NotFound(`There is no exploration “${id}”.`);
  return exploration;
}

// Not done with yet: being explored.
function open(store: KobbleStore, id: string): Exploration {
  const exploration = explorationOf(store, id);
  if (exploration.status !== "exploring")
    throw new Refused(`${id} is ${exploration.status} already.`);
  return exploration;
}

// Start: the exploration is explored now (one left in the old waiting
// state, since the Waiting list is gone, is opened first). True when Doodle
// may take its first look: it is being explored; Doodle's own first look
// holds back when the talk has begun already.
export function startExploration(store: KobbleStore, id: string): boolean {
  const exploration = explorationOf(store, id);
  if (exploration.status === "waiting")
    store.put("explorations", { ...exploration, status: "exploring" });
  return ["waiting", "exploring"].includes(exploration.status);
}

const newSchema = z.object({
  title: z.string().trim().min(1, "Say what to explore."),
  idea: z.string().trim().default(""),
  persona: z.string().optional(),
  // A Backlog issue of the board it starts from.
  issue: z.number().int().positive().optional(),
});

// New exploration: a team idea, no signal needed; it is explored at once.
// The persona it is for, when one is named, must be there (Personas'
// plug).
export function newExploration(
  store: KobbleStore,
  body: unknown,
  personas: PersonasPlug | null,
  now: Date = new Date(),
): Exploration {
  const parsed = newSchema.safeParse(body);
  if (!parsed.success)
    throw new Refused(parsed.error.issues.map((i) => i.message).join(" "));
  const { title, idea, persona, issue } = parsed.data;
  if (persona && !personas?.get(persona))
    throw new Refused(`There is no persona “${persona}”.`);
  const taken = issue
    ? store.all("explorations").find((one) => one.issue === issue)
    : undefined;
  if (taken)
    throw new Refused(`#${String(issue)} is explored already, in ${taken.id}.`);
  return store.put("explorations", {
    id: store.nextId("explorations"),
    title: titleOf(title),
    status: "exploring",
    personas: persona ? [persona] : [],
    signals: [],
    heard: [],
    idea: idea || title,
    created: now.toISOString(),
    work: null,
    ...(issue ? { issue } : {}),
  });
}

// Another idea, parked by the kobold from an exploration: a signal in
// Signals, a note nobody has decided on yet; what the kobold is told.
export function parkIdea(
  on: Parking,
  idea: { title: string; idea: string; persona?: string },
  now: Date = new Date(),
): string {
  return keepIdea(on, idea, now).said;
}

type Parking = {
  signals?: () => SignalsPlug | null;
  personas?: () => PersonasPlug | null;
  onChange: () => void;
};

// An idea's title as its signal keeps it: none when it is blank.
function named(title: string): { title?: string } {
  return title.trim() ? { title: title.trim() } : {};
}

// The same, with the signal it made: Sprocket shows it as a card.
export function keepIdea(
  on: Parking,
  idea: { title: string; idea: string; persona?: string },
  now: Date = new Date(),
): { said: string; id: string } {
  const persona = idea.persona ?? null;
  if (persona && !on.personas?.()?.get(persona))
    throw new Refused(`There is no persona “${persona}”.`);
  const signals = on.signals?.();
  if (!signals)
    throw new Refused("Signals is not installed: nowhere to keep it.");
  const [parked] = signals.report([
    {
      type: "idea",
      source: "note",
      sourceId: null,
      customer: null,
      persona,
      at: now.toISOString(),
      text: idea.idea.trim() || idea.title,
      ...named(idea.title),
      status: "new",
      to: null,
    },
  ]);
  on.onChange();
  const id = parked?.id ?? "";
  return {
    said: `Parked “${idea.title}” as signal ${id} in Signals; the team decides on it there.`,
    id,
  };
}

// A fresh exploration, opened at once on its canvas: the team says its idea
// to the kobold there, who names it. One the team opened and left without
// a word is opened again instead of making another.
export function freshExploration(
  store: KobbleStore,
  now: Date = new Date(),
): Exploration {
  const untouched = store
    .all("explorations")
    .find(
      (one) =>
        one.status === "exploring" &&
        !one.idea &&
        one.signals.length === 0 &&
        !one.issue &&
        store.conversation(one.id).messages.length === 0,
    );
  if (untouched) return untouched;
  return store.put("explorations", {
    id: store.nextId("explorations"),
    title: NEW_TITLE,
    status: "exploring",
    personas: [],
    signals: [],
    heard: [],
    idea: "",
    created: now.toISOString(),
    work: null,
  });
}

export const NEW_TITLE = "New idea";

// Dropped, by the Drop button or by Doodle on the team's word: its
// prototypes stop, their copies go, then it says Dropped. When that fails it
// stays open. The copies kept for changes their branch lacks.
export async function dropExploration(
  store: KobbleStore,
  id: string,
  prototypes: { removeAll: (id: string) => Promise<string[]> },
): Promise<string[]> {
  open(store, id);
  const kept = await prototypes.removeAll(id);
  store.put("explorations", { ...open(store, id), status: "dropped" });
  return kept;
}

// Hand off: the agreed prototype becomes a GitHub issue on the connected
// board, its first column; handoff.md says the same. An idea that changes no
// screen (how the builder works, a rule) needs no prototype: then the
// board's agreed choices, notes and diagrams are what is handed off. A
// board with a prototype on it hands off that prototype, agreed and with
// its variant, or nothing: a prototype the team worked on is never dropped
// on the way to the builder. The board is read again before the card is
// made, so an agreement that changed meanwhile is never lost. A prototype
// that was never made (unmade.ts) is left out: nothing in it to build from.
// A hand-off tried again first looks at its remembered cards on the board:
// all past Backlog (moved on by hand), it is done, and nothing is written
// (hand-off-seen.ts); one the builder has is never written again or closed.
// The spec ends with an estimate of the builder's time (estimate.ts): over
// the team's limit, the card is Planned (it waits in To do until Let in).
export async function handOff(
  store: KobbleStore,
  id: string,
  cards: () => Cards,
  // Writes the spec the card gets; the short summary when there is none or
  // it cannot.
  write?: SpecWriter,
  more: HandOffMore = {},
): Promise<HandedOff> {
  const exploration = open(store, id);
  const settled = await alreadyHandedOff(store, cards, id);
  if (settled) return settled;
  const agreed = madeToHandOff(store.board(id), more.unmade);
  const connected = cards();
  const written = await specOf(store, exploration, agreed, write, more);
  // Split it: as its parts' cards at once, from the spec just written, even
  // on the first hand-off (the team said yes to splitting before it was
  // kept for later).
  if (more.split) {
    return handOffSplit(store, connected, exploration, written, {
      prototype: agreed?.key,
      ready: more.ready,
    });
  }
  // Longer than the team's limit (or one kept for later before Planned
  // existed): the card is made as usual, marked Planned.
  const planned =
    more.planned === true || overLimit(written.estimate, more.limit ?? 0);
  const text = cardText(written, exploration, agreed?.key);
  // Handed off agreed: straight to To do, the go-ahead to build it. An
  // exploration of a Backlog issue fills in that issue instead.
  const { card, waits, left } = await handedOffCard(
    store,
    connected,
    exploration,
    text,
    { ready: more.ready, planned },
  );
  store.saveHandoff(
    id,
    `# ${exploration.title}\n\n${text}\n\nHanded off as #${String(card.number)}.\n`,
  );
  // Read again: the card was remembered on it while it was made.
  store.put("explorations", {
    ...withoutLater(explorationOf(store, id)),
    status: "handed-off",
    work: card.number,
  });
  return {
    issue: card.number,
    url: card.url,
    estimate: written.estimate,
    ...(planned ? { planned } : {}),
    ...(waits.length > 0 ? { waits } : {}),
    ...(left.length > 0 ? { leftAlone: left } : {}),
  };
}

type HandOffMore = {
  // The agreed prototype's tests (Testing's plug); none while Testing is
  // not installed.
  testing?: TestsPlug | null;
  // The board's prototypes never made (unmade.ts).
  unmade?: (board: Board) => string[];
  // The last cards the builder built (the Factory's plug), to estimate by.
  past?: () => Promise<PastBuild[]>;
  // Minutes of building over which the card is Planned; 0 or none never.
  limit?: number;
  // Planned whatever the estimate (an idea kept for later before Planned).
  planned?: boolean;
  now?: Date;
  // Handed off as parts, each a card waiting for the one before (split.ts).
  split?: boolean;
  // Reads a card's plan for what the owner still has to decide: such a card
  // waits in the backlog with the question, not in To do (readiness.ts).
  ready?: OwnerCheck;
};

// The spec kept for later, when the board's agreement is still the same;
// otherwise written now, refused when the agreement changed meanwhile.
async function specOf(
  store: KobbleStore,
  exploration: Exploration,
  agreed: Made | undefined,
  write: SpecWriter | undefined,
  more: HandOffMore,
): Promise<Written> {
  const kept = exploration.later;
  // Kept, unless the team now asks to split it and it has no parts yet.
  if (kept?.agreed === agreedOf(agreed) && (!more.split || kept.parts))
    return kept;
  const board = store.board(exploration.id);
  const tests = more.testing?.of(agreed?.tests ?? []) ?? [];
  const summary = handoffText(exploration, board, agreed, tests);
  const written = await writeEstimated(
    write,
    {
      exploration,
      summary,
      limit: more.limit ?? 0,
      split: more.split === true,
      ...(agreed ? { branch: agreed.branch } : {}),
    },
    more.past,
  );
  const now = madeToHandOff(store.board(exploration.id), more.unmade);
  if (agreedOf(now) !== agreedOf(agreed))
    throw new Refused(
      "What is agreed on the board changed while the spec was written: hand it off again.",
    );
  return written;
}

// The prototype handed off: the agreed one, with its variant when it has
// several; none for a board without a prototype (or only ones never made).
// The plan goes as the kobold wrote it. Refused only while a choice is open
// on the board (the team decides it first), or with several prototypes and
// none agreed, saying what is missing.
export function prototypeToHandOff(
  board: Board,
  unmade: string[] = [],
): Made | undefined {
  const open = openChoice(board);
  if (open)
    throw new Refused(
      `${open.id} is still open: the team decides it on the board first.`,
    );
  const made = board.things.filter(
    (one): one is Made => one.kind === "prototype" && !unmade.includes(one.key),
  );
  // The one agreed, or the only one there is: no button marks it.
  const agreed =
    made.find((one) => one.agreed) ?? (made.length === 1 ? made[0] : undefined);
  if (made.length > 0 && !agreed) throw agreeFirst(made);
  return agreed ? withVariant(agreed) : undefined;
}

// The agreed prototype, refused while its variant is still to be chosen.
function withVariant(agreed: Made): Made {
  if ((agreed.variants?.length ?? 0) > 1 && !chosenVariant(agreed))
    throw new Refused(
      `Say which variant of prototype ${agreed.key} is to be built first.`,
    );
  return agreed;
}

// No prototype agreed on: which to agree, or to have Doodle take them off.
function agreeFirst(made: Made[]): Refused {
  return new Refused(
    `Several prototypes are on the board (${made.map((one) => one.key).join(", ")}): the team says once which one to build, or none (from the plan); they mark that one on the board, or Doodle takes the others off.`,
  );
}

// The prototype handed off, leaving out those never made.
function madeToHandOff(
  board: Board,
  unmade: ((board: Board) => string[]) | undefined,
): Made | undefined {
  return prototypeToHandOff(board, unmade ? unmade(board) : []);
}

function agreedOf(made: Made | undefined): string {
  return made ? `${made.key}/${chosenVariant(made)?.key ?? ""}` : "";
}

// The exploration's title or idea, as the kobold names it.
export function renameExploration(
  store: KobbleStore,
  id: string,
  { title, idea }: { title?: string; idea?: string },
): void {
  const exploration = open(store, id);
  store.put("explorations", {
    ...exploration,
    title: title?.trim() || exploration.title,
    idea: idea?.trim() || exploration.idea,
  });
}
