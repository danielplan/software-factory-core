// What a card says of the try-out when a bug Sieve saw is handed off: the
// steps, what happened, what should, and the pictures. It gives no cause and
// no file: Bolt proves the cause when it builds it. The pictures are kept in
// a folder the team's git keeps (kobble/tryouts/), and go to the board with
// the card; the signals' own folder stays on this computer.

import { copyFileSync, mkdirSync } from "node:fs";
import { join, relative } from "node:path";

import {
  FACTORY_FOLDER,
  KOBBLE_FOLDER,
  type KobbleStore,
  type TryOut,
  tryOutShotFile,
} from "@software-factory/core";

import type { SortGroup } from "./sorter-helpers.ts";

export const numbered = (steps: string[]): string[] =>
  steps.map((step, at) => `${String(at + 1)}. ${step}`);

// What a seen bug says besides its steps: what happened and what should.
function saw(tryOut: TryOut): string[] {
  return [
    `What happened: ${tryOut.happened}`,
    ...(tryOut.expected ? [`What should happen: ${tryOut.expected}`] : []),
  ];
}

export function tryOutCardText(
  group: Pick<SortGroup, "id" | "tryOut">,
  on: {
    store: KobbleStore;
    project: string;
    now?: () => Date;
  },
): string {
  const tryOut = group.tryOut;
  if (tryOut?.state !== "seen") return "";
  const day = (on.now?.() ?? new Date()).toISOString().slice(0, 10);
  const folder = join(
    on.project,
    FACTORY_FOLDER,
    KOBBLE_FOLDER,
    "tryouts",
    `${group.id}-${day}`,
  );
  const pictures = tryOut.pictures.flatMap((name) => {
    const from = tryOutShotFile(on.store.root, group.id, name);
    if (!from) return [];
    mkdirSync(folder, { recursive: true });
    copyFileSync(from, join(folder, name));
    const path = relative(on.project, join(folder, name));
    return [`![${name}](${path})`];
  });
  return [
    "### What Sieve saw when it tried it out",
    "",
    "Steps:",
    ...numbered(tryOut.steps),
    "",
    ...saw(tryOut),
    ...(pictures.length > 0 ? ["", ...pictures] : []),
  ].join("\n");
}
