// A stop that is the factory's problem, not the card's (a `factory_problem`
// finish, or one the build line found itself: an install, access) is
// reported, and the card waits for Retry once it is fixed. The project's own
// (a missing program, a failed install) is a signal in Signals. One with
// Kobble itself goes to Kobble's public board instead (decision 0092), and
// the stop keeps where it went, so the card says it was reported only when
// it was.

import type { NewSignal } from "../../../plugs/signals.ts";
import type { ToKobble } from "../../../feedback/sender.ts";
import { finishBlock, readFinish, withoutFinish } from "./finish-mark.ts";
import { type Note, stripMarker } from "./protocol.ts";

export type Signals = () => {
  report: (signals: NewSignal[]) => unknown;
} | null;

export type Reporters = { signals?: Signals; toKobble?: ToKobble };

// Reports the stop; its words as they go on the card.
export async function reportFactoryProblem(
  reporters: Reporters,
  card: { number: number; title: string },
  stop: { text: string; note: Note },
  now: Date,
): Promise<string> {
  // A question may carry a problem with Kobble itself (answer.ts), whatever
  // stopped the card.
  const finish = readFinish(stop.text);
  if (finish?.result === "factory_problem" && finish.kobble) {
    // A board that cannot be reached must not lose the stop itself.
    const sent = await reporters
      .toKobble?.({ kind: "bug", ...finish.kobble })
      .catch(() => null);
    if (!sent) return stop.text;
    const block = finishBlock({ ...finish, sent });
    return `${withoutFinish(stop.text).trimEnd()}\n\n${block}`;
  }
  if (stop.note !== "setup-failed") return stop.text;
  reporters.signals?.()?.report([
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
  return stop.text;
}
const LONGEST = 500;

function what(text: string): string {
  const finish = readFinish(text);
  if (finish?.result === "factory_problem")
    return `${finish.failed} It tried: ${finish.tried} Instead: ${finish.instead}`;
  return stripMarker(text).replace(/\s+/g, " ").slice(0, LONGEST);
}
