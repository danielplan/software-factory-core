// What a card says of the try-out when a bug Sieve saw is handed off: the
// steps, what happened, what should, the likely cause with its file, and the
// pictures. The pictures are kept in a folder the team's git keeps
// (kobble/tryouts/), so the card's page can show them once they are on the
// default branch; the signals' own folder stays on this computer.

import { copyFileSync, mkdirSync } from "node:fs";
import { join, relative } from "node:path";

import {
  FACTORY_FOLDER,
  KOBBLE_FOLDER,
  type KobbleStore,
  type TryOut,
  tryOutShotFile,
} from "@software-factory/core";

import type { SortGroup } from "./sort.ts";

export const numbered = (steps: string[]): string[] =>
  steps.map((step, at) => `${String(at + 1)}. ${step}`);

// What a seen bug says besides its steps: what happened, what should, and
// the likely cause with its file.
function saw(tryOut: TryOut, code: string): string[] {
  const file = tryOut.file ? ` (in ${code}${tryOut.file}${code})` : "";
  return [
    `What happened: ${tryOut.happened}`,
    ...(tryOut.expected ? [`What should happen: ${tryOut.expected}`] : []),
    ...(tryOut.cause ? [`Likely cause${file}: ${tryOut.cause}`] : []),
  ];
}

// What Sieve saw when it tried the bug out: the plan starts from it.
export function seenText(tryOut: TryOut | null | undefined): string {
  if (tryOut?.state !== "seen") return "";
  return [
    'Sieve tried this bug out in the running product and SAW it. Start from this: your cause and plan use its steps and cause, and "How we\'ll know" is the same steps done again.',
    "Steps:",
    ...numbered(tryOut.steps),
    ...saw(tryOut, ""),
  ].join("\n");
}

export function tryOutCardText(
  group: Pick<SortGroup, "id" | "tryOut">,
  on: {
    store: KobbleStore;
    project: string;
    // The address a card's page shows a project file from; none: its path.
    link: ((path: string) => string) | undefined;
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
    return [`![${name}](${on.link ? on.link(path) : path})`];
  });
  return [
    "### What Sieve saw when it tried it out",
    "",
    "Steps:",
    ...numbered(tryOut.steps),
    "",
    ...saw(tryOut, "`"),
    ...(pictures.length > 0 ? ["", ...pictures] : []),
  ].join("\n");
}
