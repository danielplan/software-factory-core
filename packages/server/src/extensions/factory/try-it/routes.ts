// The routes of "Try it" on a card in Review: start (or open again) the
// card's version in a copy, look at it while it starts, say a step works or
// does not (a step that does not goes back to the builder with the owner's
// words), and stop. Every word of the owner that decides the card (merge, "I
// tried it", check again, send back, a change) stops the copy too
// (`stoppingWhenDecided`).

import type { Cards } from "../../../cards/cards.ts";
import type { PullRequests } from "../../../code-host.ts";
import type { Route } from "../../../http.ts";
import { Refused } from "../../../refused.ts";
import { backToTodo } from "../back-to-todo.ts";
import { notSeenIn } from "../builder/not-seen.ts";
import type { TryIts } from "./run.ts";
import { stepFailed, stepsOf } from "./steps.ts";

const numberOf = (body: unknown): number => {
  const number = Number((body as { number?: unknown } | null)?.number);
  if (!Number.isInteger(number)) throw new Refused("Say which card.");
  return number;
};

// The words the owner wrote next to a step.
const wordsOf = (body: unknown): string => {
  const words = (body as { words?: unknown } | null)?.words;
  return typeof words === "string" ? words.trim() : "";
};

export function tryItRoutes(
  connected: () => { cards: Cards },
  codeHost: () => PullRequests,
  tries: TryIts,
): Record<string, Route> {
  // A card in Review: the only one that is tried.
  const inReview = async (number: number) => {
    const card = await connected().cards.show(number);
    if (card.stage !== "review")
      throw new Refused(`#${String(number)} is not in Review.`);
    return card;
  };
  return {
    "GET /api/kobble/factory/try-it": (_body, url) =>
      tries.view(numberOf({ number: url.searchParams.get("number") })),
    "POST /api/kobble/factory/try-it": async (body) => {
      const number = numberOf(body);
      await inReview(number);
      return tries.start(number);
    },
    // Used: the hour starts again.
    "POST /api/kobble/factory/try-it/touch": (body) => {
      tries.touch(numberOf(body));
      return {};
    },
    "POST /api/kobble/factory/try-it/stop": async (body) => {
      await tries.stop(numberOf(body));
      return {};
    },
    // A step that does not work: the card back in To do with the step and
    // the owner's words.
    "POST /api/kobble/factory/try-it/send-back": async (body) => {
      const number = numberOf(body);
      const words = wordsOf(body);
      if (words === "") throw new Refused("Say in a few words what you saw.");
      const card = await inReview(number);
      const steps = stepsOf(notSeenIn(card.comments).items);
      const id = Number((body as { step?: unknown }).step);
      const step = steps.find((one) => one.id === id);
      if (!step) throw new Refused("That step is not on the card.");
      return await backToTodo(
        connected,
        codeHost,
        number,
        stepFailed(step, words),
      );
    },
  };
}

// The routes that decide a card, each also stopping its copy when it is done.
const DECIDING = [
  "/api/kobble/factory/merge",
  "/api/kobble/factory/tried",
  "/api/kobble/factory/check-again",
  "/api/kobble/factory/send-back",
  "/api/kobble/factory/change",
  "/api/kobble/factory/resolve",
  "/api/kobble/factory/delete",
  "/api/kobble/factory/try-it/send-back",
];

export function stoppingWhenDecided(
  routes: Record<string, Route>,
  tries: TryIts,
): Record<string, Route> {
  return Object.fromEntries(
    Object.entries(routes).map(([key, route]): [string, Route] => {
      if (!DECIDING.some((path) => key.endsWith(` ${path}`)))
        return [key, route];
      return [
        key,
        async (body, url) => {
          const done = await route(body, url);
          const number = Number((body as { number?: unknown } | null)?.number);
          if (Number.isInteger(number)) await tries.stop(number);
          return done;
        },
      ];
    }),
  );
}
