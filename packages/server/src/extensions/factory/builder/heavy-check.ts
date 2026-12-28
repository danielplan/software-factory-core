// What Bolt is told about the checks' costs (check-costs.ts): what they
// usually take, what this card made heavier, and the card of its own for a
// check that is heavy without it. That card goes to To do, so Bolt repairs
// it without anyone asking.

import type { Cards } from "../../../cards/cards.ts";
import { gigabytes } from "../../../disk-room.ts";
import type { CheckCosts, CostRun, Heavier, Heavy } from "./check-costs.ts";
import { fileOnce } from "./file-once.ts";

const MINUTE = 60_000;

const minutes = (ms: number) => `${(ms / MINUTE).toFixed(1)} min`;

const level = ({ memory, cpu }: { memory: number; cpu: number }) =>
  `${gigabytes(memory)} of memory and ${minutes(cpu)} of processor time`;

const largest = (run: CostRun) =>
  run.largest
    .map((one) => `\`${one.name}\` ${gigabytes(one.memory)}`)
    .join(", ");

const LOOK_FOR =
  "Look for what takes it: a test that starts more than it needs, repeats slow work or leaves programs running, a tool that holds the whole project in memory, too much side by side. Measure before and after. Every check still has to find what it finds now: never skip, loosen or remove one.";

// What the checks usually cost, in Bolt's first message; empty when nothing
// is known yet.
export function costsFact(costs: CheckCosts | undefined): string {
  const known = costs?.usual() ?? [];
  if (known.length === 0) return "";
  const lines = known.map(
    ({ check, run }) =>
      `- ${check}: ${minutes(run.ms)}, at most ${level(run)} (${largest(run)})`,
  );
  return `## What the checks cost on this computer

${lines.join("\n")}

Other cards are checked here at the same time, and a person works here. Keep what you add light. The factory measures every run: what your change makes clearly heavier comes back to you.`;
}

// What this card made heavier, for Bolt.
export function heavierReport(heavier: Heavier[]): string {
  const lines = heavier.map(
    ({ check, run, usual }) =>
      `- ${check}: ${level(run)}. Usually ${level(usual)}. The most memory was held by ${largest(run)}.`,
  );
  return `${lines.join("\n")}

${LOOK_FOR}

When the card needs what it costs, or the cause is not in your change, leave it and say so on the card's page.`;
}

// Each heavy check's own card.
export async function fileHeavy(
  cards: Cards,
  heavy: Heavy[],
  onActivity: (line: string) => void,
): Promise<void> {
  for (const { check, run, usual } of heavy) {
    const before = usual ? `; usually it was ${level(usual)}` : "";
    onActivity(`${check} is heavy (${level(run)}): it gets a card of its own`);
    const text = [
      `The check \`${check}\` takes ${level(run)} on the computer that ran it${before}.`,
      `The most memory was held by ${largest(run)}.`,
      "Several cards are checked side by side, so a check this heavy can fill the computer, and everything on it stops.",
      `Make it lighter. ${LOOK_FOR}`,
      "When it can't be lighter, say why on the card's page: that is an answer too.",
    ].join("\n\n");
    const title = `Heavy check: ${check}`.slice(0, 200);
    await fileOnce(cards, { title, text, stage: "todo" }, onActivity);
  }
}
