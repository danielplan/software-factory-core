// A card's copy made ready on the newest main, before any work: an earlier
// Kobble's upgrade card main has already is done; otherwise the packages
// follow main's lock file (install.ts) and the products' prepare commands
// run (shared-builds.ts).

import type { LineTools } from "./build-line.ts";
import { installProblem } from "./install.ts";
import { readyCopy } from "./shared-builds.ts";
import { upgradeDoneAlready } from "./upgrade-card.ts";
import type { Outcome } from "./walk.ts";

export async function readyOnMain(
  tools: LineTools,
  copy: string,
): Promise<Outcome> {
  const { card, cards, say } = tools;
  const done = upgradeDoneAlready(card.title, copy);
  if (done !== null) {
    await say(done, "nothing-to-change");
    await cards.move(card.number, "done");
    return { kind: "end", to: "done" };
  }
  const installed = await readyCopy(copy, tools);
  if (installed.ok) return { kind: "pass" };
  return {
    kind: "stop",
    text: `Installing the packages of the newest main failed:\n\n${installProblem(installed.output)}`,
    note: "setup-failed",
    again: true,
  };
}
