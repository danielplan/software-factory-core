// A program still runs in a folder an older Kobble built the card in: the
// card's work there cannot be moved to the card's own folder yet, and the
// program is not the factory's to stop (a person's terminal, an older Kobble
// at work). Only this card waits, and carries on by itself.

import { branchOf } from "../../../cards/cards.ts";
import { saidAlready } from "./disk-pause.ts";
import type { BuildCopy } from "./turn.ts";
import { clockOf, Paused } from "./usage-limit.ts";

const FOLDER_WAIT_MS = 10 * 60_000;

export function folderBusyPause(folder: string, now: Date): Paused {
  const until = new Date(now.getTime() + FOLDER_WAIT_MS);
  return new Paused(
    until,
    `Paused: the work on this card is in \`${folder}\`, made by an older Kobble, and a program still runs there. Close it (a terminal open there, a server left running). The factory carries on with this card by itself, looking again at about ${clockOf(until)}; what is done so far is kept.`,
    true,
    "a program still runs in the card's old folder",
    "folder-busy",
  );
}

// Before the card is taken: said once, while nothing changes.
export async function waitForFolder(tools: {
  card: { number: number; thread: readonly { body: string }[] };
  at: { build: () => Promise<Pick<BuildCopy, "busyFolder">> };
  now?: () => Date;
}): Promise<void> {
  const copy = await tools.at.build();
  const folder = await copy.busyFolder?.(branchOf(tools.card.number));
  if (!folder) return;
  const pause = folderBusyPause(folder, tools.now?.() ?? new Date());
  pause.quiet = saidAlready(tools.card.thread, "folder-busy");
  throw pause;
}
