// The Factory page: the connected GitHub board's cards in four columns (To
// do, Building, Review, Done), each with where it came from: an
// exploration's handed-off prototype, or a fix of a signal. Read from what
// the builder last read of the board.

import { fixMarks } from "../../cards/cards.ts";
import type { BuildSign, StartedOn } from "../../build-sign-view.ts";
import type {
  Asking,
  CardView,
  Stage,
  StuckView,
  WorkView,
} from "../../api.ts";
import type { Proven, TryWord } from "../../page-view.ts";
import type { IdeasPlug } from "../../plugs/ideas.ts";
import type { SignalsPlug } from "../../plugs/signals.ts";

export const FACTORY_COLUMNS = [
  { id: "todo", title: "To do" },
  { id: "building", title: "Building" },
  { id: "review", title: "Review" },
  { id: "done", title: "Done" },
] as const;
type Column = (typeof FACTORY_COLUMNS)[number]["id"];

export type FactoryCard = {
  number: number;
  title: string;
  url: string;
  // The open cards it waits for.
  waitsFor: number[];
  // The exploration it was handed off from, with the agreed prototype.
  // Its title is what people see; the id (X-1) and key (B) are for links.
  from: { exploration: string; title: string; key: string | null } | null;
  // A fix of a signal.
  fix: boolean;
  type: CardView["type"];
  // auto-fix, recurring: it went to the factory by itself, or came back.
  marks: ReturnType<typeof fixMarks>;
  // The pull request the builder opened for it, once it has.
  pullRequest: string | null;
  // That pull request's state, for the colour of its button.
  pullRequestState: CardView["pullRequestState"];
  // That pull request clashes with main while the card is in Review:
  // Resolve asks the builder to settle it.
  conflict: boolean;
  // In Review with something not seen (what the check or the builder
  // could not show): a yellow mark that says how much and what, and Merge
  // asks first.
  proven: Proven | null;
  verdict: TryWord | null;
  answered: string | null;
  // A merge or Resolve on it: where it is, or which one it waits for.
  merging: CardView["merging"] | null;
  // It clashes, and the card is back in To do or Building: the builder is
  // settling it, nothing to press.
  resolving: boolean;
  // Handed back from Stuck with the owner's hint.
  hint: boolean;
  // A hand-off made it but did not finish: handing off again finishes it.
  unfinished: boolean;
  // Agreed work waiting for Let in, shown above To do, with the builder's
  // estimate from its text.
  planned: boolean;
  estimate: string | null;
  // In To do and kept waiting by the hold for the new Kobble.
  waitsForKobble: boolean;
  // Who builds it, while it is building: the account of the factory that
  // took it, and whether that is this factory (several may share a board).
  builtBy: { who: string; here: boolean } | null;
  // What the builder is doing on it, while it is building (the same on
  // every computer that reads the board): its status sign.
  sign: BuildSign | null;
  // Where it was last started, while it is in To do or Building.
  startedOn: StartedOn | null;
};

export type FactoryView = {
  connected: boolean;
  problem: string | null;
  read: string | null;
  // To do's cards can be dragged into another order.
  orders: boolean;
  // Kobble merges a pull request itself here (where the code lives).
  merges: boolean;
  columns: { id: Column; title: string; cards: FactoryCard[] }[];
  // The cards where the factory waits for the owner, oldest first.
  waiting: Asking[];
  // The cards the builder got stuck on, waiting in Backlog for a hint,
  // longest stuck first.
  stuck: StuckView[];
  // The cards it builds now, by number, and the same in words; on each,
  // what it is doing right now (its latest step), by card number.
  builder: {
    on: boolean;
    working: string | null;
    cards: number[];
    now: Record<number, string>;
    trace: Record<number, string[]>;
  };
  // While no new card starts because a new Kobble waits for the jobs under
  // way: the cards it waits for, and the ones that start after it. The
  // page says it in its words; none when cards start as usual.
  hold: { waitsFor: number[]; next: number[] } | null;
};

// The Factory page shows agreed work only: an idea in the board's Backlog
// (or in no column) is a signal for Sieve instead (boardIdeas).
const OF_STAGE: Record<Stage, Column | null> = {
  backlog: null,
  todo: "todo",
  doing: "building",
  review: "review",
  done: "done",
};

function columnOfCard(card: CardView): Column | null {
  if (card.closed) return "done";
  return card.stage ? OF_STAGE[card.stage] : null;
}

// The board's ideas: open cards in its Backlog or in no column, not agreed
// work yet. They wait in Explorations until someone explores one. A card the
// builder got stuck on waits in Backlog too, but is not an idea: it shows in
// the Factory page's Stuck list only. Nor is a card a hand-off made but did
// not finish (its exploration hands it off again).
export function boardIdeas(
  work: WorkView | null,
): { number: number; title: string; url: string }[] {
  return (work?.cards ?? [])
    .filter(
      (card) =>
        !card.closed &&
        !card.stuck &&
        !card.unfinished &&
        columnOfCard(card) === null,
    )
    .map(({ number, title, url }) => ({ number, title, url }));
}

// The column of an issue ("#41") on the board, in words; none when the
// board does not show it.
export function columnOf(issue: string, work: WorkView | null): string | null {
  const card = work?.cards.find((one) => `#${String(one.number)}` === issue);
  if (!card) return null;
  const id = columnOfCard(card);
  return FACTORY_COLUMNS.find((column) => column.id === id)?.title ?? null;
}

export function factoryView(
  work: WorkView | null,
  // Where cards came from: the explorations handed off as cards
  // (Explorations' plug), and the issues signals were fixed in ("#41",
  // Signals' plug); none of either while it is not installed.
  from: { ideas: IdeasPlug | null; signals: SignalsPlug | null },
  merges = false,
): FactoryView {
  const { handedOff, fixes } = cameFrom(from);
  const cards = (work?.cards ?? []).map((card) => {
    const column = columnOfCard(card);
    const made = handedOff.find((one) => one.work === card.number);
    return {
      column,
      card: {
        number: card.number,
        title: card.title,
        url: card.url,
        // Said on a card in To do only: there it decides what is built.
        waitsFor: column === "todo" ? (card.waitsFor ?? []) : [],
        from: made
          ? { exploration: made.exploration, title: made.title, key: made.key }
          : null,
        fix: fixes.has(`#${String(card.number)}`),
        type: card.type ?? null,
        marks: fixMarks(card.labels),
        pullRequest: card.pullRequest,
        pullRequestState: card.pullRequestState ?? null,
        ...marksOf(card, column),
        hint: card.hint ?? false,
        answered: card.answered ?? null,
        unfinished: card.unfinished ?? false,
        planned: card.planned ?? false,
        estimate: card.estimate ?? null,
        waitsForKobble: keptWaiting(card, column),
        ...builderMarks(card, column),
      },
    };
  });
  return {
    ...readingOf(work),
    merges,
    waiting: [...(work?.asking ?? [])].sort((a, b) => a.number - b.number),
    stuck: work?.stuck ?? [],
    columns: FACTORY_COLUMNS.map((column) => ({
      ...column,
      cards: ordered(
        column.id,
        cards.filter((one) => one.column === column.id).map((one) => one.card),
      ),
    })),
    builder: builderOf(work),
    hold: holdOf(work),
  };
}

// Whether a board is connected, the last reading of it, and whether it
// keeps To do in an order that can be changed.
function readingOf(work: WorkView | null) {
  return {
    connected: work !== null,
    problem: work?.problem ?? null,
    read: work?.read ?? null,
    orders: work?.orders ?? false,
  };
}

// Done shows the newest cards first (the highest number); every other column
// keeps the board's order: To do is built from the top.
function ordered(column: Column, cards: FactoryCard[]): FactoryCard[] {
  return column === "done" ? cards.sort((a, b) => b.number - a.number) : cards;
}

const showsWord = (column: Column | null) =>
  column === "review" || column === "done";

// What a card in Review, Done or being settled shows: a clash with main
// (Resolve), the builder settling it, how much of its page is ticked and Try
// it's word.
function marksOf(card: CardView, column: Column | null) {
  const clashes = card.conflict ?? false;
  const merging = card.merging ?? null;
  return {
    merging,
    conflict: clashes && column === "review" && !merging,
    resolving: clashes && (column === "todo" || column === "building"),
    proven: showsWord(column) ? (card.proven ?? null) : null,
    verdict: showsWord(column) ? (card.verdict ?? null) : null,
  };
}

// Who builds a card and what the builder does on it: shown only while it
// is in Building. In Building and To do, where it was last started.
function builderMarks(card: CardView, column: Column | null) {
  const building = column === "building";
  return {
    builtBy: building ? (card.builtBy ?? null) : null,
    sign: building ? (card.sign ?? null) : null,
    startedOn: building || column === "todo" ? (card.startedOn ?? null) : null,
  };
}

// A card in To do that the hold on new cards keeps waiting (a new Kobble
// waits for the cards under way).
function keptWaiting(card: CardView, column: Column | null): boolean {
  return column === "todo" && (card.waitsForHold ?? false);
}

function holdOf(work: WorkView | null): FactoryView["hold"] {
  return work?.builder.hold ?? null;
}

// The explorations handed off as cards, and the issues signals were fixed
// in ("#41").
function cameFrom(from: {
  ideas: IdeasPlug | null;
  signals: SignalsPlug | null;
}) {
  const fixed = (from.signals?.all() ?? []).flatMap((signal) =>
    signal.status === "fixed" && signal.to ? [signal.to] : [],
  );
  return {
    handedOff: from.ideas?.handedOff() ?? [],
    fixes: new Set(fixed),
  };
}

// The builder's switch and what it builds now, every card it is on.
function builderOf(work: WorkView | null): FactoryView["builder"] {
  const builder = work?.builder;
  const cards = builder?.working ? [builder.working, ...builder.also] : [];
  return {
    on: builder?.on ?? false,
    cards: cards.map((one) => one.number),
    // What it did on each card so far, step by step: its trace.
    trace: Object.fromEntries(cards.map((one) => [one.number, one.steps])),
    now: Object.fromEntries(
      cards.map((one) => [
        one.number,
        // Nothing before its first step: the page says it is getting started.
        one.activity ?? "",
      ]),
    ),
    working:
      cards.length > 0
        ? cards.map((one) => `#${String(one.number)} ${one.title}`).join(", ")
        : null,
  };
}
