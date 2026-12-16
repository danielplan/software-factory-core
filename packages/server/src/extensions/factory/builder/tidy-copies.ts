// How the builder tidies its copies: those whose pull request is merged go
// (sweep.ts), and the factory's own that no card uses give their room back
// (idle-copies.ts). One after the other; the second never waits on the first
// failing.

import type { Cards } from "../../../cards/cards.ts";
import type { CodeHost } from "../../../code-host.ts";
import { homeOf, cardCopyIn } from "../../../prototypes/copies.ts";
import { emptyingIdle } from "./idle-copies.ts";
import type { Jobs } from "./jobs.ts";
import { sweepFor } from "./sweep.ts";

export function tidyingFor(
  settings: {
    project: string;
    // The issues Kobble waits for "did it work?" about.
    waiting?: () => ReadonlySet<number>;
  },
  // The folder of the factory's own copies.
  copies: string,
  cards: Cards,
  codeHost: CodeHost,
  // The jobs know the copies the factory works in now.
  jobs: Pick<Jobs, "working">,
): () => Promise<void> {
  const { project, waiting } = settings;
  const sweep = sweepFor(project, codeHost, [copies, homeOf(project)], (path) =>
    cardCopyIn(project, path),
  );
  const empty = emptyingIdle({
    project,
    copies,
    cards,
    ...(waiting ? { waiting } : {}),
    working: () => jobs.working(),
  });
  return async () => {
    try {
      await sweep();
    } finally {
      await empty();
    }
  };
}
