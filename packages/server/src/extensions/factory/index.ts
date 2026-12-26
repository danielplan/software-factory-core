// The Factory: the board where work is built. Its builder (builder/) works
// the cards of the board where work is tracked (the `tasks` slot) and opens
// pull requests where the code lives (the `code` slot); the Factory page
// shows the board, a card beside it, and the builder at work. It is always
// installed, and offers the board work through its plug (`work`): the page's
// state, Sprocket, Explorations and Signals reach it there.

import { CORE_VERSION, defineExtension } from "@software-factory/core";

import type { IncomingMessage, ServerResponse } from "node:http";
import { basename, join } from "node:path";

import { on, text } from "../../asked.ts";
import type { WorkView } from "../../api.ts";
import { FeedbackBoard } from "../../feedback/board.ts";
import { kobbleSender } from "../../feedback/sender.ts";
import { teamWordsOf } from "../../feedback/team-words.ts";
import { type Route, send } from "../../http.ts";
import { kept } from "../../kobble/records.ts";
import { LIVE_PATH } from "../../code-host.ts";
import type { Host, Served } from "../../plugs/extension.ts";
import type { WorkPlug } from "../../plugs/work.ts";
import { baseBranchFor } from "../../base-branch.ts";
import { orderCard } from "../../cards/order.ts";
import { Refused } from "../../refused.ts";
import { buildHistory } from "./builder/run-history.ts";
import { readRuns, runsFileIn, runsView } from "./builder/build-runs.ts";
import { ConnectedWork } from "./builder/connect-work.ts";
import { copiesFolder, copyMaker } from "./builder/work-for.ts";
import { claimAll, claimsIn } from "./builder/job-claims.ts";
import { inCopyOfMain } from "./builder/try-copy.ts";
import { supportCards } from "./card-look.ts";
import { cardPictureRoute } from "./card-picture.ts";
import { factoryCardRoutes } from "./factory-card.ts";
import { cardControlRoutes } from "./card-control-routes.ts";
import { lineNameOf } from "../../lines.ts";
import { boardIdeas, columnOf, factoryView } from "./factory-view.ts";
import { PastBuilds } from "./past-builds.ts";
import { FACTORY_FLOW } from "./flow-steps.ts";
import { skillText } from "./skill-text.ts";
import { factoryPlug } from "./support.ts";
import { thisComputersPhones } from "./phone/phones.ts";
import { phoneRoutes } from "./phone/routes.ts";
import { TryIts } from "./try-it/run.ts";
import { tryingIn } from "./try-it/trying.ts";

export const extension = defineExtension({
  id: "factory",
  name: "Factory",
  about: "The board where work is built.",
  core: true,
  always: true,
  slots: ["code", "tasks"],
  brings: {
    pages: ["build"],
    blocks: ["status", "waiting", "loop", "reviews"],
    kobolds: ["builder"],
  },
  stages: [
    {
      id: "build",
      name: "Factory",
      after: ["signals", "explore"],
      before: ["done"],
    },
    { id: "done", name: "Done", after: ["build"] },
  ],
  flow: FACTORY_FLOW,
});

// The factory's own report to Kobble's board, following the team's switch.
function toKobbleOf(host: Host) {
  return kobbleSender({
    board: new FeedbackBoard(
      host.kobbleHome(),
      join(host.factory, "settings", "feedback-sent.json"),
    ),
    words: () => teamWordsOf(host.project, host.factory),
    version: CORE_VERSION,
    byItself: () => host.plug("kobbleSending")?.byItself() ?? true,
  });
}

// The board work, with what it tells the page: the whole state changed, or
// one card's line did.
function workOf(host: Host): ConnectedWork {
  return new ConnectedWork({
    project: host.project,
    claude: host.claude,
    available: host.available,
    onChange: host.stateChanged,
    onActivity: host.activity,
    codeHosts: host.slots.code,
    boards: host.slots.tasks,
    signals: () => host.plug("signals"),
    ideas: () => host.plug("ideas"),
    toKobble: toKobbleOf(host),
    ...(host.builderBrowser ? { browser: host.builderBrowser } : {}),
    phones: thisComputersPhones(),
  });
}

// What the page reads besides the board: the past builds, and this
// computer's phone simulators.
function historyRoutes(host: Host): Record<string, Route> {
  const { project, factory, available } = host;
  const runs = () => readRuns(runsFileIn(copiesFolder(project)));
  return {
    "GET /api/kobble/factory/runs": () => runsView(runs()),
    "GET /api/kobble/factory/history": (_body, url) =>
      buildHistory(runs(), url.searchParams, new Date(), basename(project)),
    ...phoneRoutes(factory, available, thisComputersPhones()),
  };
}

export function serve(host: Host): Served {
  const work = workOf(host);
  const tries = triesOf(host);
  const offer = workOffer(work, new PastBuilds(host.cards), host);
  const following = followed(host, work);
  return {
    routes: {
      "GET /api/kobble/factory": () =>
        kept(() =>
          factoryView(
            work.view(),
            { ideas: host.plug("ideas"), signals: host.plug("signals") },
            work.hostOrNull()?.merge !== undefined,
          ),
        ),
      // Whether this Kobble is a copy a card is tried in (try-it/trying.ts).
      "GET /api/kobble/factory/trying": () => ({ trying: tryingIn() }),
      ...historyRoutes(host),
      "GET /api/kobble/factory/skill": (_body, url) =>
        skillText(url.searchParams.get("name") ?? ""),
      ...factoryCardRoutes(
        host.factory,
        host.slots.tasks,
        () => work.hostOrRefuse(),
        (labels) => lineNameOf(host.factory, host.available, labels),
        { tries, merges: () => work.merging() },
      ),
      ...cardPictureRoute(host.project),
      ...workRoutes(work),
      ...orderRoutes(host.cards, work),
      ...cardControlRoutes(() => work.controlsOrRefuse()),
    },
    answers: [
      {
        matches: (incoming, url) =>
          url.pathname === LIVE_PATH && incoming.method === "POST",
        answer: (incoming, response) => answerSignal(incoming, response, work),
      },
    ],
    offers: { work: offer, home: { blocks: () => homeBlocks(work.view()) } },
    support: () =>
      factoryPlug(
        supportCards({
          project: host.project,
          cards: host.cards,
          work: () => work.view(),
          answer: offer.answer,
          baseBranch: () => baseBranchFor(host.project, work.hostOrNull()),
        }),
        host.cards,
      ),
    // Where the code host's events come.
    listen: (base) => {
      work.listenAt(base);
    },
    ...following,
    stop: () => {
      following.stop();
      void tries.stopAll().then(() => thisComputersPhones().closeAll());
    },
  };
}

// The copies a card's version is tried in ("Try it").
const triesOf = (host: Host) =>
  new TryIts({
    project: host.project,
    factory: host.factory,
    available: host.available,
    phones: thisComputersPhones(),
    // The tab "Try it" opens starts the copy itself: the card follows.
    onChange: () => {
      host.changed("try-it");
    },
  });

// The board work, as the core and the other extensions reach it.
function workOffer(
  work: ConnectedWork,
  past: PastBuilds,
  host: Host,
): WorkPlug {
  return {
    view: () => work.view(),
    answer: (number, said) => work.orRefuse().answer(number, said),
    refresh: () => {
      work.refresh();
    },
    ideas: () => boardIdeas(work.view()),
    column: (issue) => columnOf(issue, work.view()),
    pastBuilds: () => past.list(),
    hold: (why) => {
      work.builder()?.hold(why);
    },
    busy: () => work.builder()?.busy() ?? false,
    // The copy Sieve tries a bug out in: a folder of its own beside the
    // builder's, on the newest main (try-copy.ts).
    inCopy: async (use, onActivity) => {
      const copyOf = copyMaker(host.project, copiesFolder(host.project), {
        baseBranch: () => baseBranchFor(host.project, work.hostOrNull()),
      });
      // One session at a time in the copy, between two Kobbles too.
      const held = await claimAll(
        claimsIn(copiesFolder(host.project)),
        ["tryout"],
        () => {
          onActivity?.(
            "Waiting for another session to finish trying something out",
          );
        },
      );
      try {
        return await inCopyOfMain(
          { workspace: await copyOf("tryout"), available: host.available },
          use,
          onActivity,
        );
      } finally {
        held.release();
      }
    },
  };
}

// The board work follows the factory: connected when it opens (again when
// its files change), stopped when it closes; from the start, so the page's
// state shows the board as the factory opens.
function followed(host: Host, work: ConnectedWork) {
  let unwatch: (() => void) | null = null;
  const start = () => {
    unwatch ??= host.watch({
      opened: (root) => {
        work.connect(root);
      },
      closing: () => work.saveAll(),
      closed: () => {
        work.stop();
      },
    });
  };
  start();
  return {
    start,
    stop: () => {
      unwatch?.();
      unwatch = null;
      work.stop();
    },
  };
}

// The data of the Factory's Home blocks.
function homeBlocks(view: WorkView | null): Record<string, unknown> {
  return {
    status: { connected: view !== null, problem: view?.problem ?? null },
    waiting: { count: view?.asking?.length ?? 0 },
    reviews: {
      count: (view?.cards ?? []).filter((card) => card.stage === "review")
        .length,
    },
  };
}

// The Factory page's switches: the builder and the coach in the cards on
// or off, the board read again, and an answer on a stuck card.
function workRoutes(work: ConnectedWork): Record<string, Route> {
  return {
    "POST /api/builder": (body) => {
      work.orRefuse().switch("build", on(body));
    },
    "POST /api/coach-in-cards": (body) => {
      work.orRefuse().switch("chat", on(body));
    },
    "POST /api/work/refresh": () => work.orRefuse().refresh(),
    "POST /api/work/answer": (body) => {
      const number = Number((body as { number?: unknown } | null)?.number);
      if (!Number.isInteger(number)) throw new Refused("Say which card.");
      const said = text(body, "text").trim();
      if (said === "") throw new Refused("Write or pick an answer first.");
      return work.orRefuse().answer(number, said);
    },
  };
}

// A card of To do put on top, or right after another one (the page's drag
// and Build next), answered once the board is read again.
function orderRoutes(
  cards: Host["cards"],
  work: ConnectedWork,
): Record<string, Route> {
  return {
    "POST /api/work/order": async (body) => {
      const { number, after } = (body ?? {}) as Record<string, unknown>;
      if (!isNumber(number) || !(after === null || isNumber(after)))
        throw new Refused("Say which card goes where.");
      // Read again when refused too: a card taken meanwhile leaves To do.
      try {
        await orderCard(cards(), number, after);
      } finally {
        await work.orRefuse().refresh();
      }
      return { ordered: number };
    },
  };
}

const isNumber = (value: unknown): value is number => Number.isInteger(value);

// An event the code host sent, checked by the host.
async function answerSignal(
  incoming: IncomingMessage,
  response: ServerResponse,
  work: ConnectedWork,
): Promise<void> {
  let body = "";
  for await (const chunk of incoming) body += String(chunk);
  const taken = work.signal(incoming.headers, body);
  send(
    response,
    taken ? 200 : 403,
    taken ? {} : { error: "Not the code host's." },
  );
}
