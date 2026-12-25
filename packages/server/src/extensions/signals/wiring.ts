// How Signals joins its parts to the other extensions' plugs: Sieve the
// sorter, and the interviews put in (interviews.ts).

import type { BacklogSync } from "./backlog.ts";
import type { Host } from "../../plugs/extension.ts";
import { Interviews } from "./interviews.ts";
import { signalsOffer } from "./offer.ts";
import { Sorter } from "./sorter.ts";
import { Tickets } from "./tickets.ts";
import { TryOuts } from "./try-out.ts";
import { whisperTranscriber } from "./transcribe.ts";

// Sieve, given the other extensions' plugs and the Backlog read in first, and
// what tries its bugs out (try-out.ts): a new bug it sorts is tried by itself.
export function sortingOf(
  host: Host,
  backlog: BacklogSync,
): { sorter: Sorter; tries: TryOuts; tickets: Tickets } {
  const tries = new TryOuts({
    claude: host.claude,
    project: host.project,
    store: host.records,
    work: () => host.plug("work"),
    browser: host.browser,
    test: (id) => host.plug("tests")?.of([id])[0] ?? null,
    report: signalsOffer(host.store, () => host.plug("ideas")).report,
    changed: () => {
      host.changed("signals");
    },
  });
  // The sorter and the tickets call each other once both are there.
  const tickets: Tickets = new Tickets({
    store: host.records,
    cards: host.cards,
    board: () => host.plug("work")?.view()?.cards ?? [],
    busy: () => sorter.busy(),
    decided: (id, did, number) => {
      sorter.decided(id, did, number);
    },
    changed: () => {
      host.changed("signals");
    },
  });
  const sorter: Sorter = sorterOf(host, backlog, { tries, tickets });
  return { sorter, tries, tickets };
}

function sorterOf(
  host: Host,
  backlog: BacklogSync,
  { tries, tickets }: { tries: TryOuts; tickets: Tickets },
): Sorter {
  return new Sorter({
    tickets,
    claude: host.claude,
    project: host.project,
    factory: host.factory,
    report: signalsOffer(host.store, () => host.plug("ideas")).report,
    store: host.records,
    explorations: () => host.plug("ideas")?.all() ?? [],
    // The board's cards as the builder last read them: not the Backlog's
    // ideas, which are signals themselves.
    cards: () => {
      const work = host.plug("work");
      const ideas = new Set((work?.ideas() ?? []).map((one) => one.number));
      return (work?.view()?.cards ?? [])
        .filter((card) => !ideas.has(card.number))
        .map(({ number, title, stage, closed }) => ({
          number,
          title,
          stage,
          closed,
        }));
    },
    prepare: () => backlog.run(),
    test: (id) => host.plug("tests")?.of([id])[0] ?? null,
    tryOut: (ids) => {
      tries.auto(ids);
    },
    changed: () => {
      host.changed("signals");
    },
  });
}

// Interviews put in: read here, transcribed here, made into signals, and
// Sieve goes through them (interviews.ts).
export function interviewsOf(host: Host, sorter: Sorter): Interviews {
  return new Interviews({
    store: host.store,
    transcribe: whisperTranscriber(),
    sort: async () => {
      await sorter.sort();
      return sorter.view().problem;
    },
    stopped: () => sorter.stopped,
    changed: () => {
      host.changed("signals");
    },
  });
}
