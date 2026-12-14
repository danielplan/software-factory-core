// The Explorations pages' routes: the list, one exploration, and its
// buttons (Start, New exploration, Drop, Make, Open, Test, Hand off, Keep
// exploring, what a
// person does on the board, and what they say to the kobold). Each change is told to the page;
// the kobold's tools are answered at /api/kobble/explorations/mcp/<id>.

import { extname } from "node:path";

import {
  askOverMinutes,
  type Claude,
  type KobbleStore,
} from "@software-factory/core";

import { asked, field } from "../../asked.ts";
import type { Cards } from "../../cards/cards.ts";
import { Refused } from "../../refused.ts";
import { FileAnswer, type Route } from "../../http.ts";
import { PICTURE_TYPES } from "../../coach/pictures.ts";
import { productLook } from "./product-look.ts";
import type { PageReading } from "./web-pages.ts";
import { checkSetup } from "./prototype-upkeep.ts";
import { fileAnswer } from "./board-files.ts";
import { boardRoutes } from "./board-routes.ts";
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
import { exploreAgain, type HandedOff, handOffAnswer } from "./later.ts";
import { handOffRunner } from "./hand-off-now.ts";
import type { TestsPlug } from "../../plugs/tests.ts";
import type { PersonasPlug } from "../../plugs/personas.ts";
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
  const talks = new ExplorationTalks({ ...options, worlds });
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
  const runner = handOffRunner(handOffs, { prototypes, keeper }, options);
  // The team asking to hand off is a moment for the Expert.
  const handOffNow: HandOffNow = (id, asked) => {
    talks.expert.moment(id, { kind: "handoff" }, "handoff");
    return runner(id, asked);
  };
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
    finish: async (id, turn) => {
      await prototypes.finish(explorationIn(id), turn);
      options.onChange();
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

// What the switch on the prototype's frame offers.
function situationsShown(worlds: ExplorationWorlds, id: string) {
  const { names, current } = worlds.situationsOf(id);
  return {
    names: names.map(({ key, name, about }) => ({ key, name, about })),
    current,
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
  return {
    "GET /api/kobble/explorations/picture": (_body, url) => {
      const file = store().ownFile(
        explorationOf(store(), asked(url, "id", "exploration")).id,
        "pictures",
        asked(url, "name", "picture"),
      );
      if (!file) throw new Refused("There is no such picture.");
      return new FileAnswer(file, PICTURE_TYPES[extname(file)] ?? "image/png");
    },
    "GET /api/kobble/explorations/file": (_body, url) =>
      fileAnswer(
        store(),
        explorationOf(store(), asked(url, "id", "exploration")).id,
        asked(url, "name", "file"),
      ),
    "GET /api/kobble/explorations": () =>
      explorationsView(
        store(),
        (one) => talks.view(one),
        (one) => prototypes.runs(one),
        options.personas(),
      ),
    "GET /api/kobble/exploration": (_body, url) => {
      const exploration = explorationOf(
        store(),
        asked(url, "id", "exploration"),
      );
      return explorationPage(store(), exploration, {
        runs: prototypes.runs(exploration.id),
        canRun: prototypes.mode.canStart(),
        canStartOver: prototypes.mode.canStartOver(),
        situations: situationsShown(on.worlds, exploration.id),
        talk: talks.view(exploration.id),
        handingOff: handOffs.of(exploration.id),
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
    // The exploration opened on its canvas: Doodle no longer plans it as in
    // Sprocket's window.
    "POST /api/kobble/explorations/on-canvas": button((body) => {
      talks.window.canvas(id(body));
    }),
    "POST /api/kobble/explorations/drop": button(async (body) => {
      const dropped = dropExploration(store(), field(body, "id"));
      await prototypes.removeAll(dropped.id);
    }),
    // The prototype's made-up data, started again from another situation:
    // every open prototype shows it within seconds (world-route.ts).
    "POST /api/kobble/explorations/situation": button((body) => {
      try {
        on.worlds.start(id(body), field(body, "situation"));
      } catch (error) {
        if (error instanceof Error && !(error instanceof Refused))
          throw new Refused(error.message);
        throw error;
      }
    }),
    "POST /api/kobble/explorations/open": button(async (body) => {
      on.keeper.used(id(body), key(body));
      return {
        run: await prototypes.open(id(body), key(body), persona(body)),
      };
    }),
    // Start over: the prototype stops and starts again with its data made
    // again from the demo.
    "POST /api/kobble/explorations/start-over": button(async (body) => {
      on.keeper.used(id(body), key(body));
      return { run: await prototypes.startOver(id(body), key(body)) };
    }),
    // Handed off, the exploration is done: its prototypes stop. Handed off
    // again when kept for later: Build now, or Split it (split: true).
    "POST /api/kobble/explorations/hand-off": button(
      async (body) =>
        await on.handOffNow(id(body), {
          split: (body as { split?: unknown } | null)?.split === true,
        }),
    ),
    // Kept for later, explored again instead (to make it smaller).
    "POST /api/kobble/explorations/explore-again": button((body) => {
      exploreAgain(store(), id(body));
    }),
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

// The persona a prototype is opened for, when one is.
function persona(body: unknown): string | undefined {
  const value = (body as { persona?: unknown } | null)?.persona;
  return typeof value === "string" && value ? value : undefined;
}

type HandOffNow = (
  id: string,
  asked?: { split?: boolean },
) => Promise<HandedOff>;
