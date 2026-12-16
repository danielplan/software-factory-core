// How the builder tidies its copies: those whose pull request is merged go
// (sweep.ts), and the factory's own that no card uses give their room back
// (idle-copies.ts). One after the other; the second never waits on the first
// failing.

import type { Cards } from "../../../cards/cards.ts";
import type { CodeHost } from "../../../code-host.ts";
import { shortOfRoom } from "../../../disk-room.ts";
import { homeOf, cardCopyIn } from "../../../prototypes/copies.ts";
import { tidyCopies } from "../../../prototypes/upkeep.ts";
import { emptyingIdle } from "./idle-copies.ts";
import type { Jobs } from "./jobs.ts";
import { sweepFor } from "./sweep.ts";

type Tidying = {
  project: string;
  // The issues Kobble waits for "did it work?" about.
  waiting?: () => ReadonlySet<number>;
  // The time (the tests give their own).
  now?: () => number;
  // After how long unused the emptying takes a copy (a day when not given).
  after?: number;
};

// The sweep and the emptying, as one.
export function tidyingFor(
  settings: Tidying,
  // The folder of the factory's own copies.
  copies: string,
  cards: Cards,
  codeHost: CodeHost,
  // The jobs know the copies the factory works in now.
  jobs: Pick<Jobs, "working">,
): () => Promise<void> {
  const { project, waiting, now, after } = settings;
  const sweep = sweepFor(project, codeHost, [copies, homeOf(project)], (path) =>
    cardCopyIn(project, path),
  );
  const empty = emptyingIdle({
    project,
    copies,
    cards,
    ...(waiting ? { waiting } : {}),
    working: () => jobs.working(),
    ...(now ? { now } : {}),
    ...(after === undefined ? {} : { after }),
  });
  return async () => {
    try {
      await sweep();
    } finally {
      await empty();
    }
  };
}

// Unused for this long, a copy gives its room back when the disk is short.
const SHORT_OF_ROOM_AFTER_MS = 3_600_000;

// Looks at the disk before a card's copy is made or its packages installed:
// with too little room the copies are tidied first (merged ones, idle build
// copies and unused prototype copies, each after an hour unused, not a
// day or two weeks). The free bytes when there is still too little; null
// when there is room.
export function roomFor(
  ...args: [Tidying, string, Cards, CodeHost, Pick<Jobs, "working">]
): (free?: () => number) => Promise<number | null> {
  const [settings, copies, ...rest] = args;
  const tidy = tidyingFor(
    { ...settings, after: SHORT_OF_ROOM_AFTER_MS },
    copies,
    ...rest,
  );
  return (free) =>
    shortOfRoom({
      folder: copies,
      ...(free ? { free } : {}),
      tidy: async () => {
        await tidy().catch(() => undefined);
        await tidyCopies({
          project: settings.project,
          finished: () => false,
          busy: () => false,
          days: () => 0,
          ...(settings.now ? { now: settings.now } : {}),
        });
      },
    });
}
