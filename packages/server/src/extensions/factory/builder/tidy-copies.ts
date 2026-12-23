// How the builder tidies copies whose pull request is merged (sweep.ts), and
// makes room before a card starts. The cards' own copies go by themselves
// once their card leaves building (card-copies.ts).

import { basename, dirname } from "node:path";

import type { CodeHost } from "../../../code-host.ts";
import { shortOfRoom } from "../../../disk-room.ts";
import { homeOf, cardCopyIn } from "../../../prototypes/copies.ts";
import { tidyUnusedCopies } from "../../../prototypes/upkeep.ts";
import { sweepFor } from "./sweep.ts";

type Tidying = {
  project: string;
  // The time (the tests give their own).
  now?: () => number;
};

// The copy a Kobble upgrade is made in (session-updates.ts).
const UPGRADE = "kobble-upgrade";

// The sweep: of the factory's own copies only a card's prototype and the
// upgrade's go with their merged pull request.
export const tidyingFor = (
  { project }: Tidying,
  // The folder of the factory's own copies.
  copies: string,
  codeHost: CodeHost,
): (() => Promise<void>) =>
  sweepFor(
    project,
    codeHost,
    [copies, homeOf(project)],
    (path) =>
      cardCopyIn(project, path) ||
      (basename(path) === UPGRADE && dirname(path) === copies),
  );

// Looks at the disk before a card's copy is made or its packages installed:
// with too little room the copies are tidied first (merged ones, and
// prototype copies unused for an hour, not two weeks). The free bytes when there is still too little; null
// when there is room.
export function roomFor(
  settings: Tidying,
  copies: string,
  codeHost: CodeHost,
): (free?: () => number) => Promise<number | null> {
  const tidy = tidyingFor(settings, copies, codeHost);
  return (free) =>
    shortOfRoom({
      folder: copies,
      ...(free ? { free } : {}),
      tidy: async () => {
        await tidy().catch(() => undefined);
        await tidyUnusedCopies(settings.project, settings.now);
      },
    });
}
