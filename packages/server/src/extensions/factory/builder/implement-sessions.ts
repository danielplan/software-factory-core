// Build's work (build-line.ts): a few sessions in a row while the card is
// not finished (sessions.ts), each with the copy's products running
// (implement-products.ts). The first is told the card, the later ones only
// to go on.

import { headOf } from "../../../push.ts";
import { costsFact } from "./heavy-check.ts";
import { withImplementProducts } from "./implement-products.ts";
import type { Answer, LineTools } from "./line-tools.ts";
import { pageFileOf } from "./page-file.ts";
import { CONTINUE_SESSIONS, type GaveUp, runSessions } from "./sessions.ts";
import { stepMessage } from "./step-message.ts";

type Turn = Parameters<typeof withImplementProducts<Answer>>[2];

const goOn = (card: number, page: string) =>
  `## Go on: card #${String(card)}

The card is not finished: go on with what is still open. Your page (\`${page}\`) says where you are. Call \`done\` when it is ready, or \`ask\` when a person is needed.`;

export async function implementSessions(
  tools: LineTools,
  // What Try it sent back, when it did.
  report: string | null,
  turn: Turn,
): Promise<{ answer: Answer; gaveUp: GaveUp | null }> {
  const { card } = tools;
  let sessions = 0;
  return await runSessions(false, {
    session: async () => {
      sessions += 1;
      if (sessions > 1) tools.onSession?.(sessions, CONTINUE_SESSIONS);
      const copy = (await tools.at.build()).path;
      const task =
        sessions > 1
          ? goOn(card.number, pageFileOf(copy, card.number))
          : stepMessage({
              step: "build",
              card,
              copy,
              available: tools.available,
              report,
              facts: [costsFact(tools.costs)],
            });
      return withImplementProducts(tools, task, turn);
    },
    head: async () => headOf((await tools.at.build()).path),
    progress: (n, of) =>
      tools.say(
        `Session ${String(n)} of ${String(of)} done; the builder goes on.`,
        "progress",
      ),
  });
}
