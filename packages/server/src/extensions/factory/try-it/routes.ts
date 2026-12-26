// The routes of "Try it" on a card in Review: start (or open again) the
// card's version in a copy, look at it while it starts, and stop. Every word
// of the owner that decides the card (merge, a change) stops the copy too
// (`stoppingWhenDecided`).

import type { Cards } from "../../../cards/cards.ts";
import type { PullRequests } from "../../../code-host.ts";
import type { Route } from "../../../http.ts";
import { Refused } from "../../../refused.ts";
import type { TryIts } from "./run.ts";

const numberOf = (body: unknown): number => {
  const number = Number((body as { number?: unknown } | null)?.number);
  if (!Number.isInteger(number)) throw new Refused("Say which card.");
  return number;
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
    "POST /api/kobble/factory/try-it/simulator": async (body) => {
      const number = numberOf(body);
      await inReview(number);
      const { platform } = body as { platform?: unknown };
      if (platform !== "android" && platform !== "ios")
        throw new Refused("Say which simulator.");
      return tries.simulator(number, platform);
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
  };
}

// The routes that decide a card, each also stopping its copy when it is done.
const DECIDING = [
  "/api/kobble/factory/merge",
  "/api/kobble/factory/change",
  "/api/kobble/factory/resolve",
  "/api/kobble/factory/delete",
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
