// A stop that is the factory's problem, not the card's (a `factory_problem`
// finish, or one the build line found itself: an install, access) is
// reported as a signal in Signals; the card waits for Retry once it is fixed.

import type { NewSignal } from "../../../plugs/signals.ts";
import { readFinish } from "./finish-mark.ts";
import { type Note, stripMarker } from "./protocol.ts";

export type Signals = () => {
  report: (signals: NewSignal[]) => unknown;
} | null;

export function reportFactoryProblem(
  signals: Signals | undefined,
  card: { number: number; title: string },
  stop: { text: string; note: Note },
  now: Date,
): void {
  const plug = signals?.();
  if (!plug || stop.note !== "setup-failed") return;
  plug.report([
    {
      type: "bug",
      source: "errors",
      sourceId: `factory-problem:${String(card.number)}`,
      customer: null,
      persona: null,
      at: now.toISOString(),
      text: `${card.title}: ${what(stop.text)}`,
      status: "new",
      to: null,
    },
  ]);
}

const LONGEST = 500;

function what(text: string): string {
  const finish = readFinish(text);
  if (finish?.result === "factory_problem")
    return `${finish.failed} It tried: ${finish.tried} Instead: ${finish.instead}`;
  return stripMarker(text).replace(/\s+/g, " ").slice(0, LONGEST);
}
