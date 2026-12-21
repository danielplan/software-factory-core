// A factory problem the builder ended with (its typed finish) is reported to
// the factory as a signal in Signals, so the team that makes the factory
// sees it; the card waits for Retry once it is fixed.

import type { NewSignal } from "../../../plugs/signals.ts";
import { readFinish } from "./finish-mark.ts";

export type Signals = () => {
  report: (signals: NewSignal[]) => unknown;
} | null;

export function reportFactoryProblem(
  signals: Signals | undefined,
  card: { number: number; title: string },
  text: string,
  now: Date,
): void {
  const finish = readFinish(text);
  const plug = signals?.();
  if (!plug || finish?.result !== "factory_problem") return;
  plug.report([
    {
      type: "bug",
      source: "errors",
      sourceId: `factory-problem:${String(card.number)}`,
      customer: null,
      persona: null,
      at: now.toISOString(),
      text: `${card.title}: ${finish.failed} It tried: ${finish.tried} Instead: ${finish.instead}`,
      status: "new",
      to: null,
    },
  ]);
}
