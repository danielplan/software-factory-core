// What Home shows, worked out from what the server sends: what waits for
// the owner (a pull request to review, a question on a card, a card the
// builder got stuck on, an exploration
// with a next step, new signals to sort), and the loop from what came in to
// what is done, each stage with its count and its latest two. Kept apart
// from the page so it is checked on its own.

import type { TFunction } from "i18next";
import type { WorkView } from "../api/client.ts";
import { reasonOf } from "./stuck-view.ts";
import { ENGLISH } from "../i18n/messages.ts";

type Words = TFunction;

export type WaitingItem = {
  id: string;
  kind: "Review" | "Answer" | "Continue" | "Sort";
  title: string;
  about: string;
  // The card's number ("#55"), when it is one.
  number: string | null;
  href: string;
  // A pull request on GitHub, opened in a new tab.
  outside: boolean;
};

type Row = {
  id: string;
  title: string;
  line: string | null;
  busy: string | null;
};

export type HomeInput = {
  work: WorkView | null;
  signals: { text: string }[];
  fresh: number;
  exploring: Row[];
};

// The most there is in the list; the rest wait on their pages.
const MOST = 6;

export function waitingOf(
  input: HomeInput,
  m: Words = ENGLISH,
  why: TFunction = ENGLISH,
): WaitingItem[] {
  const { work } = input;
  const cards = (work?.cards ?? []).filter((card) => !card.closed);
  const review: WaitingItem[] = cards
    .filter((card) => card.stage === "review")
    .map((card) => ({
      id: `review-${String(card.number)}`,
      kind: "Review",
      title: card.title,
      about: card.pullRequest ? m("home.review.built") : m("home.review.waits"),
      number: `#${String(card.number)}`,
      href: card.pullRequest ?? card.url,
      outside: true,
    }));
  const go: WaitingItem[] = input.exploring
    .filter((row) => row.line && !row.busy)
    .map((row) => ({
      id: `explore-${row.id}`,
      kind: "Continue",
      title: row.title,
      about: row.line ?? "",
      number: null,
      href: `/explorations/${encodeURIComponent(row.id)}`,
      outside: false,
    }));
  const sort: WaitingItem[] =
    input.fresh > 0
      ? [
          {
            id: "sort",
            kind: "Sort",
            title: m("home.newSignals", { count: input.fresh }),
            about: input.signals[0]?.text.split("\n")[0] ?? "",
            number: null,
            href: "/signals",
            outside: false,
          },
        ]
      : [];
  return [...answersOf(work, m, why), ...review, ...go, ...sort].slice(0, MOST);
}

// The builder's questions, then the cards it got stuck on (they wait for a
// hint), each answered on the Factory page.
function answersOf(
  work: WorkView | null,
  m: Words,
  why: TFunction,
): WaitingItem[] {
  const item = (number: number, title: string, about: string) => ({
    id: `answer-${String(number)}`,
    kind: "Answer" as const,
    title,
    about,
    number: `#${String(number)}`,
    href: "/factory",
    outside: false,
  });
  return [
    ...(work?.asking ?? []).map((asking) =>
      item(asking.number, asking.title, asking.ask?.question ?? m("home.asks")),
    ),
    ...(work?.stuck ?? []).map((one) =>
      item(one.number, one.title, reasonOf(one, why)),
    ),
  ];
}

export type Stage = {
  id: string;
  name: string;
  // Null for a stage of a team's own extension that holds no work yet: it
  // only shows where it sits.
  count: number | null;
  // What the count is ("new", "being explored", "building · 1 to review").
  says: string;
  // The latest two.
  items: string[];
  href: string;
};

// A stage in the order of work, with the name of the extension that brings it
// and whether that one is Kobble's own.
export type Placed = {
  id: string;
  name: string;
  by: string;
  own: boolean;
};

// The loop: the stages in the order the team has them. The stages Kobble
// counts (signals, exploring, building, done) show while their extension is
// installed; a team's own stage shows where it sits, without a count.
export function loopOf(
  input: HomeInput,
  m: Words = ENGLISH,
  pages: TFunction = ENGLISH,
  order: Placed[] | null = null,
): Stage[] {
  const counted = countedStages(input, m, pages);
  if (!order) return counted;
  // A card is a piece of work; a team's stage holds the open ones it is
  // labelled with (Kobble counts its own stages from the board's columns).
  const piecesIn = (stage: string) =>
    (input.work?.cards ?? []).filter(
      (card) => !card.closed && card.stage !== "done" && card.held === stage,
    ).length;
  return order.flatMap((place): Stage[] => {
    const known = counted.find((stage) => stage.id === place.id);
    if (known) return [known];
    const pieces = piecesIn(place.id);
    return place.own
      ? []
      : [
          {
            id: place.id,
            name: place.name,
            count: pieces > 0 ? pieces : null,
            says:
              pieces > 0
                ? m("home.stages.pieces", { count: pieces })
                : place.by,
            items: [],
            href: "/marketplace",
          },
        ];
  });
}

function countedStages(input: HomeInput, m: Words, pages: TFunction): Stage[] {
  const cards = input.work?.cards ?? [];
  const open = cards.filter((card) => !card.closed);
  const building = open.filter(
    (card) => card.stage === "todo" || card.stage === "doing",
  );
  const review = open.filter((card) => card.stage === "review");
  const done = cards.filter((card) => card.closed || card.stage === "done");
  const two = (titles: string[]) => titles.slice(0, 2);
  return [
    {
      id: "signals",
      name: pages("shell.pages.signals"),
      count: input.fresh,
      says: m("home.stages.newSignals"),
      items: two(
        input.signals.map((signal) => signal.text.split("\n")[0] ?? ""),
      ),
      href: "/signals",
    },
    {
      id: "explore",
      name: pages("shell.pages.explore"),
      count: input.exploring.length,
      says: m("home.stages.exploring"),
      items: two(input.exploring.map((row) => row.title)),
      href: "/explorations",
    },
    {
      id: "build",
      name: pages("shell.pages.build"),
      count: building.length,
      says:
        review.length > 0
          ? m("home.stages.toBuildAndReview", { review: review.length })
          : m("home.stages.toBuild"),
      items: two([...review, ...building].map((card) => card.title)),
      href: "/factory",
    },
    {
      id: "done",
      name: m("home.stages.done"),
      count: done.length,
      says: m("home.stages.merged"),
      items: two(done.map((card) => card.title)),
      href: "/factory",
    },
  ];
}

// How the product is doing, in a line: the light of its parts and what
// the builder works on.
export function statusLine(
  product: { light: string; running: number; shown: number },
  building: string | null,
  m: Words = ENGLISH,
): string {
  const work = building
    ? m("home.line.building", { card: building })
    : m("home.line.resting");
  return `${productLine(product, m)} · ${work}`;
}

function productLine(
  product: { light: string; running: number; shown: number },
  line: Words,
): string {
  if (product.shown === 0) return line("home.line.none");
  if (product.light === "problem") return line("home.line.problem");
  if (product.light === "starting") return line("home.line.starting");
  if (product.running === product.shown) return line("home.line.running");
  if (product.running === 0) return line("home.line.stopped");
  return line("home.line.some", {
    running: product.running,
    shown: product.shown,
  });
}
