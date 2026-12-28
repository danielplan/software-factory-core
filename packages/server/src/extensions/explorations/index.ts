// Explorations: an idea thought through with Doodle, the explorer kobold,
// on a whiteboard; Doodle builds prototypes of it itself, and the one
// the team agrees on is handed off as a card (the `tasks` slot). It owns
// the `explorations` records and offers them through its plug (`ideas`);
// who an idea is for comes from Personas' plug, a prototype's tests from
// Testing's (`tests`), the builder's past build times (a hand-off's
// estimate) from the Factory's (`work`).

import { defineExtension } from "@software-factory/core";

import { keptAll, usageOf } from "../../kobble/records.ts";
import type { Host, Served } from "../../plugs/extension.ts";
import type { IdeasPlug } from "../../plugs/ideas.ts";
import type { PersonasPlug } from "../../plugs/personas.ts";
import { agreeRoutes } from "./agree.ts";
import { explorationAnswers } from "./answers.ts";
import { ideasOffer } from "./ideas.ts";
import { tookTest } from "./test-notes.ts";
import { type ExplorationsOptions, servedExplorations } from "./routes.ts";
import { explorationsPlug } from "./support.ts";
import { explorationRoutes } from "./usage.ts";
import { runningSettings } from "./running-settings.ts";
import type { PrototypeKeeper } from "./keeper.ts";
import type { ExplorationPrototypes } from "./prototypes.ts";

export const extension = defineExtension({
  id: "explorations",
  name: "Planning",
  about: "Explore an idea before building.",
  core: true,
  needs: ["factory"],
  // How many prototypes run at once, and how long an unused one runs.
  settings: [runningSettings],
  // An agreed prototype is handed off as a card on the board.
  slots: ["tasks"],
  brings: {
    pages: ["explore"],
    blocks: ["exploring"],
    kobolds: ["explorer"],
  },
  stages: [
    {
      id: "explore",
      name: "Planning",
      after: ["signals"],
      before: ["build", "done"],
    },
  ],
});

// Cards just handed off, on the Factory page at once.
async function placedOn(host: Host, numbers: number[]): Promise<void> {
  const work = host.plug("work");
  if (!work) return;
  const cards = host.cards();
  work.placed(await Promise.all(numbers.map((number) => cards.show(number))));
}

// What the Explorations pages are served with.
const servedWith = (host: Host): ExplorationsOptions => ({
  project: host.project,
  root: host.factory,
  claude: host.claude,
  store: host.store,
  records: host.records,
  cards: host.cards,
  pastBuilds: async () => (await host.plug("work")?.pastBuilds()) ?? [],
  placed: (numbers) => placedOn(host, numbers),
  personas: () => host.plug("personas"),
  testing: () => host.plug("tests"),
  signals: () => host.plug("signals"),
  browser: host.browser,
  onChange: () => {
    host.changed("explorations");
  },
});

export function serve(host: Host): Served {
  const personas = () => host.plug("personas");
  const signals = () => host.plug("signals");
  const explorations = servedExplorations(servedWith(host));
  const resume = resumer(explorations, host);
  const usage = () => usageOf(host.factory, host.project);
  return {
    routes: keptAll({
      ...explorationRoutes(explorations, host.store, usage),
      ...agreeing(host),
    }),
    answers: explorationAnswers({
      boardTools: (id) => explorations.talks.tools(id),
      prototypes: explorations.prototypes,
      worlds: explorations.worlds,
    }),
    offers: {
      ideas: ideasOffer({
        store: host.store,
        busy: explorations.handingOff,
        personas,
        prototype: (id, key, persona) =>
          explorations.prototypes.address(id, key, persona),
        tested: testedOn(host, personas, explorations.talks),
      }),
      home: { blocks: () => homeBlocks(host) },
    },
    // A hand-off under way runs without a kobold in a turn.
    atWork: () => (explorations.handingOff() ? { cards: [] } : null),
    support: () =>
      explorationsPlug({
        store: host.store,
        personas,
        signals,
        talks: explorations.talks,
        changed: host.changed,
      }),
    // Where the server answers Doodle's board tools and the makers'.
    listen: (base) => {
      explorations.talks.serveToolsAt(`${base}/kobble/explorations/mcp`);
      explorations.prototypes.serveAt(base);
      resume.listening();
    },
    start: resume.started,
    stop: resume.stopped,
  };
}

// Agreeing on the goal of a card's question.
const agreeing = (host: Host) =>
  agreeRoutes({
    store: host.store,
    work: () => host.plug("work"),
    changed: () => {
      host.changed("explorations");
    },
  });

// A persona's test of a prototype: what they ran into, back on it.
function testedOn(
  host: Host,
  personas: () => PersonasPlug | null,
  talks: { personDid: (id: string, words: string) => void },
): IdeasPlug["tested"] {
  return (test, findings) => {
    const name = personas()?.get(test.persona)?.name ?? "The test user";
    tookTest(host.store(), test, { findings, name }, (id, words) => {
      talks.personDid(id, words);
    });
    host.changed("explorations");
  };
}

// The open explorations' prototypes start again by themselves once the
// server listens (their worlds answer there) and the extension runs.
function resumer(
  explorations: {
    keeper: PrototypeKeeper;
    prototypes: ExplorationPrototypes;
    close: () => void;
    checkSetup: () => void;
    oldStates: () => Promise<string | null>;
  },
  host: Pick<Host, "changed">,
) {
  const { keeper } = explorations;
  const ready = {
    listening: false,
    started: false,
    moved: false,
  };
  const resume = () => {
    if (!ready.listening || !ready.started) return;
    keeper.resume();
    if (!ready.moved) {
      ready.moved = true;
      void explorations
        .oldStates()
        .then((moved) => {
          if (moved) host.changed("explorations");
        })
        .catch(() => undefined);
    }
    // Copies nobody needs any more go once the factory runs (upkeep.ts).
    explorations.prototypes.copyUpkeep.due();
  };
  return {
    listening: () => {
      ready.listening = true;
      resume();
    },
    started: () => {
      ready.started = true;
      resume();
      explorations.checkSetup();
    },
    stopped: () => {
      ready.started = false;
      explorations.close();
    },
  };
}

// The data of the Explorations Home block: how many are being explored.
function homeBlocks(host: Host): Record<string, unknown> {
  const all = host.records()?.all("explorations") ?? [];
  return {
    exploring: {
      count: all.filter((one) => one.status === "exploring").length,
    },
  };
}
