// Signals: what the live app reports and what people say (bugs, requests,
// feedback), kept in step with the live app, what Sieve makes of the new
// ones when the team asks it to go through them (sorter.ts), and what a
// person does with one signal (Fix, Explore, Dismiss) or one of Sieve's
// things (Hand off, Explore, Dismiss, another kind). It owns the `signals` records and offers
// them through its plug; the personas' names come from Personas' plug, an
// exploration from Explorations' (`ideas`), a fix's card from the `tasks`
// slot.

import {
  alreadyFor,
  defineExtension,
  type KobbleStore,
} from "@software-factory/core";

import type { Route } from "../../http.ts";
import { kept } from "../../kobble/records.ts";
import type { Host, Served } from "../../plugs/extension.ts";
import type { IdeasPlug } from "../../plugs/ideas.ts";
import type { SignalsPlug } from "../../plugs/signals.ts";
import { field } from "../../asked.ts";
import { Refused } from "../../refused.ts";
import {
  dismissSignal,
  exploreSignal,
  fixSignals,
  fresh as signalOf,
} from "./actions.ts";
import { BacklogSync } from "./backlog.ts";
import { fixAskedSchema, planFix, planText } from "./fix-plan.ts";
import { Sorter } from "./sorter.ts";
import { connect, disconnect } from "./connect.ts";
import { liveSettings } from "./live-source.ts";
import { signalsPlug as supportPlug } from "./support.ts";
import { LiveSync } from "./sync.ts";
import { handledView, signalsView } from "./views.ts";

export const extension = defineExtension({
  id: "signals",
  name: "Signals",
  about: "What the live app reports.",
  core: true,
  // A fix becomes a card on the board where work is tracked.
  slots: ["tasks"],
  brings: {
    pages: ["signals"],
    blocks: ["signals"],
    kobolds: ["sorter"],
  },
  stages: [
    {
      id: "signals",
      name: "Signals",
      before: ["explore", "build", "done"],
    },
  ],
});

// The signals, as other extensions reach them: new ones get their id and
// the "already" check against the explorations (Explorations' plug) and the
// signals there are.
export function signalsOffer(
  store: () => KobbleStore,
  ideas: () => IdeasPlug | null,
): SignalsPlug {
  return {
    all: () => store().all("signals"),
    get: (id) => store().get("signals", id),
    report: (reported) => {
      const records = store();
      const explorations = ideas()?.all() ?? [];
      const signals = records.all("signals");
      return reported.map((one) => {
        const signal = records.put("signals", {
          ...one,
          id: records.nextId("signals"),
          already: alreadyFor(one.text, explorations, signals),
        });
        signals.push(signal);
        return signal;
      });
    },
    change: (signal) => store().put("signals", signal),
  };
}

// Sieve, given the other extensions' plugs and the Backlog read in first.
function sorterOf(host: Host, backlog: BacklogSync): Sorter {
  return new Sorter({
    claude: host.claude,
    project: host.project,
    store: host.records,
    explorations: () => host.plug("ideas")?.all() ?? [],
    // The open cards on the board, as the builder last read it: not the
    // Backlog's ideas, which are signals themselves.
    cards: () => {
      const work = host.plug("work");
      const ideas = new Set((work?.ideas() ?? []).map((one) => one.number));
      return (work?.view()?.cards ?? [])
        .filter(
          (card) =>
            !card.closed && card.stage !== "done" && !ideas.has(card.number),
        )
        .map(({ number, title }) => ({ number, title }));
    },
    prepare: () => backlog.run(),
    test: (id) => host.plug("tests")?.of([id])[0] ?? null,
    plan: (heard) =>
      planFix({ claude: host.claude, project: host.project }, { heard }),
    changed: () => {
      host.changed("signals");
    },
  });
}

export function serve(host: Host): Served {
  const ideas = () => host.plug("ideas");
  const backlog = new BacklogSync({
    store: host.records,
    work: () => host.plug("work"),
    ideas,
    cards: host.cards,
    changed: () => {
      host.changed("signals");
    },
  });
  const sorter = sorterOf(host, backlog);
  const sync = new LiveSync({
    store: host.records,
    settings: () => liveSettings(host.project),
    onSynced: () => {
      host.changed("signals");
    },
  });
  return {
    routes: {
      ...readRoutes(host, sync, sorter, backlog),
      ...liveRoutes(host, sync),
      ...buttonRoutes(host),
      ...groupRoutes(host, sorter),
    },
    offers: {
      signals: signalsOffer(host.store, ideas),
      home: {
        blocks: () => ({
          signals: {
            new: (host.records()?.all("signals") ?? []).filter(
              (one) => one.status === "new",
            ).length,
          },
        }),
      },
    },
    support: () =>
      supportPlug({
        store: host.store,
        cards: host.cards,
        isOn: host.isOn,
        ideas,
        changed: host.changed,
      }),
    start: () => {
      sync.start();
      backlog.start();
    },
    stop: () => {
      sync.close();
      backlog.close();
    },
  };
}

// The new signals (with the personas' names, the tests going on and
// Sieve's suggestions), the handled ones, and a sync now.
function readRoutes(
  host: Host,
  sync: LiveSync,
  sorter: Sorter,
  backlog: BacklogSync,
): Record<string, Route> {
  const personas = () => host.plug("personas")?.all() ?? [];
  return {
    "GET /api/kobble/signals": () =>
      kept(() => {
        // The board's Backlog is read in as the page is read.
        void backlog.run();
        return signalsView(host.store(), sync.view(), {
          personas: personas(),
          tests: host.plug("tests")?.now() ?? [],
          column: (issue) => host.plug("work")?.column(issue) ?? null,
          sorting: sorter.view(),
        });
      }),
    "POST /api/kobble/sync": async () => {
      const added = await sync.sync();
      return { added: added.length, sync: sync.view() };
    },
    "GET /api/kobble/handled": () =>
      kept(() => handledView(host.store(), personas())),
  };
}

// Connecting the live app and disconnecting it; each sync starts again.
function liveRoutes(host: Host, sync: LiveSync): Record<string, Route> {
  return {
    "POST /api/kobble/connect": async (body) => {
      const { ignored } = await connect(host.project, body);
      sync.start();
      host.changed("signals");
      return { ignored, sync: sync.view() };
    },
    "POST /api/kobble/disconnect": () => {
      disconnect(host.project);
      sync.close();
      host.changed("signals");
      return { sync: sync.view() };
    },
  };
}

// A button's route: what it changed is told to the page; a record that does
// not fit is refused with why.
function changingOf(host: Host) {
  return (act: Route): Route =>
    async (body, url) => {
      const answer = await kept(() => act(body, url));
      host.changed("signals");
      return answer;
    };
}

// The buttons: Fix, Explore (or Add to), Dismiss. Each change is told to
// the page; a record that does not fit is refused with why.
function buttonRoutes(host: Host): Record<string, Route> {
  const changing = changingOf(host);
  return {
    // What the builder would do, before Fix makes the card (fix-plan.ts).
    "POST /api/kobble/signals/fix-plan": (body) =>
      kept(async () => {
        const heard = idsOf(body).map((id) => {
          const signal = signalOf(host.store(), id);
          const test = signal.step
            ? (host.plug("tests")?.of([signal.step.test])[0] ?? null)
            : null;
          return { signal, test };
        });
        const asked = fixAskedSchema.parse(body);
        return {
          plan: await planFix(
            { claude: host.claude, project: host.project },
            { heard, before: asked.before, correction: asked.correction },
          ),
        };
      }),
    // One signal (id) or a group (ids): one card.
    "POST /api/kobble/signals/fix": changing(async (body) => {
      const { plan } = fixAskedSchema.parse(body);
      const signals = await fixSignals(
        host.store(),
        idsOf(body),
        host.cards,
        plan ? { title: plan.title, text: planText(plan) } : null,
      );
      return { signal: signals[0], signals };
    }),
    "POST /api/kobble/signals/explore": changing((body) =>
      exploreSignal(host.store(), field(body, "id"), host.plug("ideas")),
    ),
    "POST /api/kobble/signals/dismiss": changing((body) => ({
      signal: dismissSignal(host.store(), field(body, "id")),
    })),
  };
}

// The signals a button is for: a group's (ids), else the one (id).
function idsOf(body: unknown): string[] {
  const ids = (body as { ids?: unknown } | null)?.ids;
  if (
    Array.isArray(ids) &&
    ids.length > 0 &&
    ids.every((one): one is string => typeof one === "string")
  )
    return ids;
  return [field(body, "id")];
}

// Sieve: Go through them, and what a person does with one of its things
// (Hand off, Explore, Dismiss, and the menu's other kinds).
function groupRoutes(host: Host, sorter: Sorter): Record<string, Route> {
  const changing = changingOf(host);
  const id = (body: unknown) => field(body, "group");
  return {
    "POST /api/kobble/signals/sort": () => {
      void sorter.sort();
      return { sorting: sorter.view() };
    },
    "POST /api/kobble/signals/group/handoff": changing(async (body) => ({
      done: await sorter.handOff(id(body), host.cards),
    })),
    "POST /api/kobble/signals/group/explore": changing((body) => ({
      done: sorter.explore(id(body), host.plug("ideas")),
    })),
    "POST /api/kobble/signals/group/dismiss": changing(async (body) => ({
      done: await sorter.dismiss(id(body), host.cards),
    })),
    "POST /api/kobble/signals/group/proposal": changing((body) => {
      const yes = (body as { yes?: unknown } | null)?.yes;
      if (typeof yes !== "boolean") throw new Refused("Say Yes or No.");
      sorter.answer(id(body), field(body, "proposal"), yes);
      return { sorting: sorter.view() };
    }),
    "POST /api/kobble/signals/group/move": changing((body) => {
      const kind = field(body, "kind");
      if (kind !== "handoff" && kind !== "explore")
        throw new Refused(`“${kind}” is not a kind of thing.`);
      sorter.move(id(body), kind);
      return { sorting: sorter.view() };
    }),
  };
}
