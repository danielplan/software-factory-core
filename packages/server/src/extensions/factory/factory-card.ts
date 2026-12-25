// One card of the Factory page, opened beside the board: its plan, what it
// is about, the conversation with the builder (who said what, the factory's
// notes in words), the pull request, and its type, which can be changed;
// a card not wanted any more is deleted (closed, off the board).

import { dirname } from "node:path";

import type { Route } from "../../http.ts";
import { field } from "../../asked.ts";
import { fixMarks, branchOf } from "../../cards/cards.ts";
import { withoutStatus } from "./builder/build-status.ts";
import { waitingPause } from "./builder/decide.ts";
import {
  type Note,
  type PauseReason,
  type NotSeenItem,
  type Proof,
  type ReviewAnswer,
  readNote,
  stripMarker,
} from "./builder/protocol.ts";
import { notSeenIn, proofIn } from "./builder/not-seen.ts";
import { type PullRequests } from "../../code-host.ts";
import {
  aboutOf,
  type Cards,
  CARD_TYPES,
  type CardDetail,
  type CardType,
  planOf,
  typeOf,
} from "../../cards/cards.ts";
import { cardsFor, type TaskBoards } from "../../cards/cards-for.ts";
import { Refused } from "../../refused.ts";
import { answerRoutes } from "./answer-routes.ts";
import { backToTodo } from "./back-to-todo.ts";
import { readRuns, runsFileIn } from "./builder/build-runs.ts";
import { copiesFolder } from "./builder/work-for.ts";
import {
  branchReady,
  type Merges,
  mergeRoutes,
  notWhileMerging,
} from "./merge-routes.ts";
import type { TryIts } from "./try-it/run.ts";
import { stoppingWhenDecided, tryItRoutes } from "./try-it/routes.ts";
import { stepsOf, type TryStep } from "./try-it/steps.ts";

export type CardPanel = {
  number: number;
  title: string;
  url: string;
  column: string;
  // In the builder's column: it cannot be deleted meanwhile.
  building: boolean;
  type: CardType | null;
  marks: ReturnType<typeof fixMarks>;
  // The team's line it is built on (its label chose it); none: the default.
  line: string | null;
  // What the card asks for, without the agreed plan; the plan apart.
  about: string;
  plan: string | null;
  // Where the work is, in a line, from the factory's last note.
  status: string;
  // Waiting for a pause to end (Claude's usage limit, GitHub's): when it
  // carries on by itself and why (none in a pause written before the
  // reason was kept); null when it does not wait.
  pause: { until: string; reason: PauseReason | null } | null;
  said: {
    by: "factory" | "person";
    author: string;
    // What kind of note the factory wrote (builder/protocol.ts); null for a
    // person's words.
    note: string | null;
    text: string;
    at: string;
  }[];
  // In Review: what the last review-ready note says was not seen (what, why
  // and how to try it), and the feature check's proof list (each promise with
  // its verdict and screenshots). Merge asks first when something is not seen.
  notSeen: NotSeenItem[];
  // What the feature check lists as not checked, a line each.
  notChecked: string[];
  // The same as short steps to try: what to do, what should be seen.
  steps: TryStep[];
  // What to do next, on top of the card (review-answer.ts); null for a card
  // with no feature check.
  answer: ReviewAnswer | null;
  proof: Proof | null;
  pullRequest: {
    url: string;
    state: string;
    draft: boolean;
    // Kobble merges it here (where the code lives on this computer); on
    // GitHub people merge on its own page.
    canMerge: boolean;
  } | null;
};

const STATUS: Partial<Record<Note, string>> = {
  question: "The coach asks you something about the plan",
  "plan-agreed": "The plan is agreed: move it to To do to build it",
  blocked: "The builder stopped and waits for your answer",
  failed: "The builder could not finish: comment to let it try again",
  started: "The builder is building it",
  progress: "The builder is building it, session by session",
  "moved-back": "Moved back to To do",
  "review-ready": "Built: the pull request is ready for your review",
  tried: "Built, and you tried it: ready to merge",
  merged: "Built and merged by itself",
  fixed: "Review comments answered",
  "checks-failed": "Built, but some checks still fail",
  "out-of-sessions":
    "Not finished after its sessions: continue to give it more",
  paused: "Paused; it carries on by itself",
  held: "Paused by you: resume it, or put it back in To do",
};

export function factoryCardRoutes(
  factory: string,
  // Where work is tracked: the trackers' cards (the `tasks` slot).
  boards: TaskBoards,
  // Where the code lives: the card's pull request is there.
  codeHost: () => PullRequests,
  // The name of the team's line a card's labels choose (lines.ts).
  lineName: (labels: string[]) => string | null = () => null,
  {
    tries,
    merges = noBoard,
  }: {
    // The copies the owner tries a card's version in ("Try it").
    tries?: TryIts;
    // The merge queue of the connected board, and how a card is taken.
    merges?: () => Pick<Merges, "queue" | "take">;
  } = {},
): Record<string, Route> {
  const connected = () => {
    const found = cardsFor(factory, boards);
    if ("problem" in found) throw new Refused(found.problem);
    return found;
  };
  const routes: Record<string, Route> = {
    "GET /api/kobble/factory/card": async (_body, url) => {
      const number = Number(url.searchParams.get("number"));
      if (!Number.isInteger(number)) throw new Refused("Say which card.");
      const { cards } = connected();
      // Both at once: each is a call to GitHub.
      const [card, pr] = await Promise.all([
        cards.show(number),
        codeHost().find(branchOf(number)),
      ]);
      return panelOf(card, pr, {
        merges: codeHost().merge !== undefined,
        line: lineName(card.labels),
      });
    },
    ...mergeRoutes(connected, codeHost, merges, async (number) => {
      const project = dirname(factory);
      const base = await codeHost().baseBranch();
      const runs = readRuns(runsFileIn(copiesFolder(project)));
      const tested = runs.findLast((one) => one.card === number)?.kept?.tested;
      return await branchReady(project, base, number, tested);
    }),
    ...answerRoutes(connected, codeHost),
    ...typeRoute(connected),
    // Ask for a change: the owner's words on the card, and the card back in
    // To do; the builder walks its line again on the same branch and updates
    // the same pull request.
    "POST /api/kobble/factory/change": async (body) => {
      const asked = (body ?? {}) as { number?: unknown; text?: unknown };
      const text = typeof asked.text === "string" ? asked.text.trim() : "";
      if (!text) throw new Refused("Say what to change.");
      return await backToTodo(connected, codeHost, Number(asked.number), text);
    },
    "POST /api/kobble/factory/delete": async (body) => {
      const number = Number((body as { number?: unknown } | null)?.number);
      if (!Number.isInteger(number)) throw new Refused("Say which card.");
      const { cards } = connected();
      if (!cards.remove) throw new Refused("This board cannot delete cards.");
      await cards.remove(number);
      return { deleted: number };
    },
    ...(tries ? tryItRoutes(connected, codeHost, tries) : {}),
  };
  const guarded = notWhileMerging(routes, () => merges().queue);
  return tries ? stoppingWhenDecided(guarded, tries) : guarded;
}

function noBoard(): never {
  throw new Refused("Connect a board first: the builder works its cards.");
}

// The card's type, changed.
function typeRoute(connected: () => { cards: Cards }): Record<string, Route> {
  return {
    "POST /api/kobble/factory/type": async (body) => {
      const number = Number((body as { number?: unknown } | null)?.number);
      const asked = field(body, "type");
      const type = CARD_TYPES.find((one) => one === asked) ?? null;
      if (!Number.isInteger(number) || (asked !== "none" && !type))
        throw new Refused("Say which card and which type.");
      const { cards } = connected();
      if (!cards.setType) throw new Refused("This board cannot keep types.");
      await cards.setType(number, type);
      return { type };
    },
  };
}

function panelOf(
  card: CardDetail,
  pr: { url: string; state: string; draft: boolean } | null,
  shown: { merges: boolean; line: string | null },
): CardPanel {
  const plan = planOf(card.body);
  const about = aboutOf(card.body);
  const comments = withoutStatus(card.comments);
  const notes = comments.flatMap((c) => readNote(c.body) ?? []);
  const last = notes.at(-1);
  return {
    number: card.number,
    title: card.title,
    url: card.url,
    column: card.column,
    building: card.stage === "doing",
    type: typeOf(card.labels),
    marks: fixMarks(card.labels),
    line: shown.line,
    about,
    plan,
    status: (last && STATUS[last]) ?? (plan ? "Planned" : "Not planned yet"),
    pause: pauseShown(card, comments),
    ...reviewPart(card, comments),
    said: comments.map((c) => ({
      by: readNote(c.body) ? "factory" : "person",
      author: c.author,
      note: readNote(c.body),
      text: stripMarker(c.body),
      at: c.at,
    })),
    pullRequest: pr
      ? {
          url: pr.url,
          state: pr.state,
          draft: pr.draft,
          canMerge: shown.merges && pr.state === "OPEN" && !pr.draft,
        }
      : null,
  };
}

// In Review: what to do next, what was not seen and the proof list.
function reviewPart(
  card: CardDetail,
  comments: CardDetail["comments"],
): Pick<CardPanel, "notSeen" | "notChecked" | "steps" | "answer" | "proof"> {
  if (card.stage !== "review")
    return {
      notSeen: [],
      notChecked: [],
      steps: [],
      answer: null,
      proof: null,
    };
  const seen = notSeenIn(comments);
  return {
    notSeen: seen.items,
    notChecked: seen.notChecked,
    steps: stepsOf(seen.items),
    answer: seen.answer,
    proof: proofIn(comments),
  };
}

// A card waits for a pause to end in Building, or in To do before it is
// taken.
export function pauseShown(
  card: Pick<CardDetail, "stage">,
  comments: CardDetail["comments"],
): CardPanel["pause"] {
  const waits = card.stage === "doing" || card.stage === "todo";
  const pause = waits ? waitingPause(comments, new Date()) : null;
  return pause
    ? { until: pause.until.toISOString(), reason: pause.reason }
    : null;
}
