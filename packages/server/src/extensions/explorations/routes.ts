// The Explorations pages' routes: the list, one exploration, and its
// buttons (Start, New exploration, Drop, Make, Open, Test, Hand off, Keep
// exploring, what a
// person does on the board, and what they say to the kobold). Each change is told to the page;
// the kobold's tools are answered at /api/kobble/explorations/mcp/<id>.

import {
  askOverMinutes,
  type Claude,
  type KobbleStore,
} from "@software-factory/core";

import { asked, field } from "../../asked.ts";
import type { Cards } from "../../cards/cards.ts";
import { Refused } from "../../refused.ts";
import type { Route } from "../../http.ts";
import { addressSet } from "./address.ts";
import { productLook } from "./product-look.ts";
import type { PageReading } from "./web-pages.ts";
import { checkSetup } from "./prototype-upkeep.ts";
import { fileAnswer, pictureAnswer } from "./board-files.ts";
import { boardRoutes } from "./board-routes.ts";
import { runRoutes } from "./run-routes.ts";
import { situationRoutes, situationsShown } from "./situation-route.ts";
import {
  dropExploration,
  explorationOf,
  freshExploration,
  newExploration,
  startExploration,
} from "./actions.ts";
import { ExplorationPrototypes } from "./prototypes.ts";
import { notStartingIn, PrototypeKeeper } from "./keeper.ts";
import { keepWorkedVariants } from "./worked-variants.ts";
import { toldOfPrototypes } from "./told.ts";
import { unmadeIn } from "./unmade.ts";
import { ExplorationTalks } from "./talks.ts";
import { talkRoutes } from "./talk-routes.ts";
import { type HandedOff, handOffAnswer } from "./hand-off-result.ts";
import { moveOldStates } from "./old-states.ts";
import { settling } from "./hand-off-seen.ts";
import { handOffRunner } from "./hand-off-now.ts";
import type { TestsPlug } from "../../plugs/tests.ts";
import type { PersonasPlug } from "../../plugs/personas.ts";
import type { SignalsPlug } from "../../plugs/signals.ts";
import { fileRefusals } from "./refusals.ts";
import type { PastBuild } from "../../plugs/work.ts";
import { explorationPage, explorationsView } from "./views.ts";
import { ExplorationWorlds } from "./worlds.ts";
import { HandOffs } from "./handing-off.ts";
import { testPrototype } from "./test-prototype.ts";
import { expertRoutes } from "./expert-routes.ts";
import { versionRoutes } from "./version-routes.ts";
import type { StartBrowser } from "./doodle-browser.ts";

export type ExplorationsOptions = {
  project: string;
  root: string;
  claude: Claude;
  store: () => KobbleStore;
  cards: () => Cards;
  // The last cards the builder built (the Factory's plug), to estimate a
  // hand-off by.
  pastBuilds?: () => Promise<PastBuild[]>;
  // Who an idea is for (Personas' plug) and the prototypes' tests
  // (Testing's); none while that extension is not installed.
  personas: () => PersonasPlug | null;
  testing: () => TestsPlug | null;
  // Where a refusal of Doodle's permissions is filed (Signals' plug).
  signals?: () => SignalsPlug | null;
  // Doodle's browser, to try the prototypes (doodle-browser.ts); none: it
  // only reads.
  browser?: StartBrowser;
  onChange: () => void;
  // How a link's page is read, asked about frames and photographed, and a
  // made prototype photographed (the web and Playwright, but in tests).
} & PageReading;

// A button: done, then the page is told.
const buttonOf =
  (onChange: () => void) =>
  (act: (body: unknown) => unknown): Route =>
  async (body) => {
    const answer = await act(body);
    onChange();
    return answer ?? {};
  };

export function servedExplorations(options: ExplorationsOptions) {
  const { store } = options;
  const worlds = new ExplorationWorlds(options);
  const talks = new ExplorationTalks({
    ...options,
    worlds,
    refused: fileRefusals(options.signals ?? (() => null), options.project),
  });
  const prototypes = new ExplorationPrototypes({ ...options, worlds });
  // Keeps the open explorations' prototypes ready (keeper.ts).
  const keeper = new PrototypeKeeper({
    ...options,
    mode: prototypes.mode,
    start: (id, key) => prototypes.open(id, key),
  });
  toldOfPrototypes(prototypes, talks);
  // A restart while a maker was at work: it carries on.
  prototypes.pickUpCutOff();
  // Handed off, by the button or the kobold (hand-off-now.ts).
  const handOffs = new HandOffs(options.onChange);
  const handOffNow: HandOffNow = handOffRunner(
    handOffs,
    { prototypes },
    options,
  );
  talks.makeWith(makersFor(store, prototypes, options, handOffNow));
  // The variant the team works on alone is kept after a while.
  const worked = keepWorkedVariants(options, prototypes, talks);
  const button = buttonOf(options.onChange);
  const making = (id: string, key: string) =>
    prototypes.mode.runOf(id, key).making;
  const routes = {
    ...readRoutes(store, { talks, prototypes, handOffs, worlds }, options),
    ...expertRoutes(store, button, () => talks.pointActs()),
    ...buttonRoutes(store, button, {
      talks,
      prototypes,
      keeper,
      handOffNow,
      personas: options.personas,
      worlds,
    }),
    ...talkRoutes(store, talks, button),
    ...boardRoutes(store, button, talks, options),
    ...versionRoutes(store, button, { root: options.root, talks, prototypes }),
  };
  return {
    routes,
    talks,
    prototypes,
    keeper,
    worlds,
    // Test: a test on the prototype's branch, as the exploration's
    // first persona; it shows on the prototype's card.
    testRoute: button((body) => ({
      test: testPrototype(store(), options.testing(), body, making),
    })),
    // What an earlier version left waiting or kept for later is moved on
    // (old-states.ts), once the factory runs.
    oldStates: () => moveOldStates(oldStatesOn(options, handOffNow)),
    close: () => {
      for (const one of [talks, keeper, prototypes, worked]) one.close();
    },
    checkSetup: () => {
      checkSetup(options);
    },
  };
}

// What the kobold who talks with the team can have done: the prototype's
// copy to build in (start, variant, keep), what is done when its turn is over,
// and handing the exploration off.
function makersFor(
  store: () => KobbleStore,
  prototypes: ExplorationPrototypes,
  options: ExplorationsOptions,
  handOffNow: HandOffNow,
): Parameters<ExplorationTalks["makeWith"]>[0] {
  const explorationIn = (id: string) => explorationOf(store(), id);
  const done = <T>(made: T): T => {
    options.onChange();
    return made;
  };
  return {
    making: (id) => prototypes.beingMade(id),
    notStarting: (id) => notStartingIn(prototypes.mode.view(id)),
    start: async (id, asked) =>
      done(await prototypes.start(explorationIn(id), asked)),
    variant: async (id, prototype, way) =>
      done(await prototypes.variant(explorationIn(id), prototype, way)),
    keep: async (id, prototype, keep) =>
      done(await prototypes.keep(explorationIn(id), prototype, keep)),
    address: (id, prototype, address) =>
      done(addressSet(prototypes.mode, store(), id, prototype, address)),
    finish: async (id, turn) => {
      const kept = await prototypes.finish(explorationIn(id), turn);
      options.onChange();
      return kept;
    },
    // Handed off by the kobold, on the team's yes: as the button does; not
    // while it builds a prototype (its copy goes with the hand-off).
    handOff: async (id, split) => {
      if (prototypes.beingMade(id).length > 0)
        throw new Refused(
          "A prototype is being built: hand off once your answer is done.",
        );
      return handOffAnswer(
        await handOffNow(id, { split: split === true }),
        askOverMinutes(options.root),
      );
    },
    release: (id, thing) => {
      const made = store()
        .board(id)
        .things.find((one) => one.id === thing);
      if (made?.kind === "prototype") prototypes.release(id, made.key);
    },
  };
}

function readRoutes(
  store: () => KobbleStore,
  on: {
    talks: ExplorationTalks;
    prototypes: ExplorationPrototypes;
    handOffs: HandOffs;
    worlds: ExplorationWorlds;
  },
  options: ExplorationsOptions,
): Record<string, Route> {
  const { talks, prototypes, handOffs } = on;
  // An unfinished hand-off whose cards reached To do another way is
  // handed off (hand-off-seen.ts), looked at as the page is opened.
  const settle = settling(options, handOffs, prototypes);
  return {
    "GET /api/kobble/explorations/picture": (_body, url) =>
      pictureAnswer(
        store(),
        asked(url, "id", "exploration"),
        asked(url, "name", "picture"),
      ),
    "GET /api/kobble/explorations/file": (_body, url) =>
      fileAnswer(
        store(),
        explorationOf(store(), asked(url, "id", "exploration")).id,
        asked(url, "name", "file"),
      ),
    "GET /api/kobble/explorations": async () => {
      await settle(
        store()
          .all("explorations")
          .map((one) => one.id),
      );
      return explorationsView(
        store(),
        (one) => talks.view(one),
        (one) => prototypes.runs(one),
        options.personas(),
      );
    },
    "GET /api/kobble/exploration": async (_body, url) => {
      const id = asked(url, "id", "exploration");
      explorationOf(store(), id);
      await settle([id]);
      const exploration = explorationOf(store(), id);
      return explorationPage(store(), exploration, {
        runs: prototypes.runs(exploration.id),
        canRun: prototypes.mode.canStart(),
        canStartOver: prototypes.mode.canStartOver(),
        situations: situationsShown(on.worlds, exploration.id),
        talk: talks.view(exploration.id),
        handingOff: handOffs.has(exploration.id),
        unmade: unmadeIn(options.project, store().board(exploration.id)),
        personas: options.personas(),
        testing: options.testing(),
        expertThinking: talks.expert.thinking(exploration.id),
        look: productLook(options.root),
      });
    },
  };
}

function buttonRoutes(
  store: () => KobbleStore,
  button: (act: (body: unknown) => unknown) => Route,
  on: {
    talks: ExplorationTalks;
    prototypes: ExplorationPrototypes;
    keeper: PrototypeKeeper;
    handOffNow: HandOffNow;
    personas: () => PersonasPlug | null;
    worlds: ExplorationWorlds;
  },
): Record<string, Route> {
  const { talks, prototypes } = on;
  const id = (body: unknown) => explorationOf(store(), field(body, "id")).id;
  const key = (body: unknown) => field(body, "key");
  return {
    "POST /api/kobble/explorations": button((body) => ({
      exploration: newExploration(store(), body, on.personas()),
    })),
    "POST /api/kobble/explorations/fresh": button(() => ({
      exploration: freshExploration(store()),
    })),
    "POST /api/kobble/explorations/start": button((body) => {
      const started = id(body);
      if (startExploration(store(), started)) void talks.begin(started);
    }),
    // A page started the exploration in Sprocket's window (New exploration,
    // Explore on a signal): Doodle plans it there, and takes its first look
    // when there is an idea.
    "POST /api/kobble/explorations/in-window": button((body) => {
      const joined = id(body);
      talks.window.plan(joined);
      if (startExploration(store(), joined)) void talks.begin(joined);
    }),
    // The exploration opened on its canvas: Doodle no longer plans it as in
    // Sprocket's window.
    "POST /api/kobble/explorations/on-canvas": button((body) => {
      talks.window.canvas(id(body));
    }),
    "POST /api/kobble/explorations/drop": button(async (body) => {
      const dropped = dropExploration(store(), field(body, "id"));
      await prototypes.removeAll(dropped.id);
    }),
    ...situationRoutes(button, on, { id, key }),
    ...runRoutes(button, prototypes, on.keeper, { id, key }),
    // Handed off, the exploration is done: its prototypes stop. Split it
    // (split: true) hands it off as smaller cards.
    "POST /api/kobble/explorations/hand-off": button(
      async (body) =>
        await on.handOffNow(id(body), {
          split: (body as { split?: unknown } | null)?.split === true,
        }),
    ),
  };
}

// The exploration and the option a prototype's branch is for.
export function branchParts(
  on: string,
): { exploration: string; key: string } | null {
  const found = /^proto\/(X-\d+)-([a-z]+)$/.exec(on);
  return found?.[1] && found[2]
    ? { exploration: found[1], key: found[2].toUpperCase() }
    : null;
}

type HandOffNow = (
  id: string,
  asked?: { split?: boolean; planned?: boolean },
) => Promise<HandedOff>;

// What moving on the old Waiting and Later needs (old-states.ts).
function oldStatesOn(options: ExplorationsOptions, handOffNow: HandOffNow) {
  return {
    store: options.store,
    signals: options.signals ?? (() => null),
    plan: (id: string) => handOffNow(id, { planned: true }),
  };
}
