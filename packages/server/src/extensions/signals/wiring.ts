// How Signals joins its parts to the other extensions' plugs: Sieve the
// sorter, and the interviews put in (interviews.ts).

import type { BacklogSync } from "./backlog.ts";
import type { Host } from "../../plugs/extension.ts";
import { planFix } from "./fix-plan.ts";
import { Interviews } from "./interviews.ts";
import { readInterview } from "./read-interview.ts";
import { signalsOffer } from "./offer.ts";
import { Sorter } from "./sorter.ts";
import { whisperTranscriber } from "./transcribe.ts";

// Sieve, given the other extensions' plugs and the Backlog read in first.
export function sorterOf(host: Host, backlog: BacklogSync): Sorter {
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

// Interviews put in: read here, transcribed here, made into signals, and
// Sieve goes through them (interviews.ts).
export function interviewsOf(host: Host, sorter: Sorter): Interviews {
  const ideas = () => host.plug("ideas");
  const { report } = signalsOffer(host.store, ideas);
  return new Interviews({
    store: host.store,
    transcribe: whisperTranscriber(),
    read: (interview) =>
      readInterview({ claude: host.claude, project: host.project }, interview),
    report,
    sort: () => sorter.sort(),
    changed: () => {
      host.changed("signals");
    },
  });
}
