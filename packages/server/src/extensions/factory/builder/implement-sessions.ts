// Implement's work (build-line.ts): a few sessions in a row while the card is
// not finished (sessions.ts), each with the copy's products running
// (implement-products.ts) and told what an earlier one left.

import { beforeAnswer } from "../../../extension-guides.ts";
import { headOf } from "../../../push.ts";
import { withImplementProducts } from "./implement-products.ts";
import type { Answer, LineTools } from "./line-tools.ts";
import { buildPrompt } from "./prompts.ts";
import { readNote } from "./protocol.ts";
import { earlierWork } from "./run-file.ts";
import { runFileSection } from "./run-folder.ts";
import { CONTINUE_SESSIONS, type GaveUp, runSessions } from "./sessions.ts";

type Turn = Parameters<typeof withImplementProducts<Answer>>[2];

export async function implementSessions(
  tools: LineTools,
  // What the feature check sent back, when it did.
  report: string | null,
  turn: Turn,
): Promise<{ answer: Answer; gaveUp: GaveUp | null }> {
  const { card } = tools;
  const continued =
    card.stage === "doing" ||
    card.thread.some((m) => readNote(m.body) === "started");
  let sessions = 0;
  return await runSessions(continued, {
    session: async (earlier) => {
      sessions += 1;
      if (sessions > 1) tools.onSession?.(sessions, CONTINUE_SESSIONS);
      const copy = (await tools.at.build()).path;
      const work = earlier ? earlierWork(copy, card.number) : null;
      const task = buildPrompt(card, work, tools.at.name, report);
      return withImplementProducts(
        tools,
        beforeAnswer(task, runFileSection(copy, card.number)),
        turn,
      );
    },
    head: async () => headOf((await tools.at.build()).path),
    progress: (n, of, text) =>
      tools.say(
        `Session ${String(n)} of ${String(of)} done:\n\n${text}`,
        "progress",
      ),
  });
}
