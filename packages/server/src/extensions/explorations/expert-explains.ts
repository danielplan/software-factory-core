// "Why?" on a point: a short turn of the Expert's that explains it (guide
// expert-answer.md, "When they press Why?"): why it matters for this team,
// one small worked example and the principle by its name, in at most six
// short lines. Not the point's own `why` line again, which they have read;
// when the turn fails, that line is the answer, as it was before.

import { randomUUID } from "node:crypto";

import type { Claude, ExpertPoint, KobbleStore } from "@software-factory/core";

import { explorationOf } from "./actions.ts";
import { cardText } from "./card.ts";
import { chatLine, expertGuide } from "./expert-prompt.ts";

const TIME_LIMIT_MS = 3 * 60_000;
// The chat it reads, and how long its explanation may be.
const LATELY = 14;
export const MOST_LINES = 6;

// It answers from what it is given: no tool, and nothing changed.
const EXPLAIN_RIGHTS = { readOnly: true, tools: [] as string[] };

type ExplainOn = {
  claude: Claude;
  project: string;
  store: () => KobbleStore;
};

// The lines of its answer: the words, without the JSON block it may still
// end with.
export function linesOf(text: string): string[] {
  const unfenced = text.replaceAll(/```[\s\S]*?```/g, "");
  return unfenced
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function explainPrompt(
  on: ExplainOn,
  id: string,
  said: string,
  point: ExpertPoint,
): string {
  const store = on.store();
  const exploration = explorationOf(store, id);
  const rule = point.rule
    ? `${point.rule.name}: ${point.rule.says} (${point.rule.link})`
    : "none";
  return [
    `Exploration ${id}, "${exploration.title}". The team pressed Why? on your point: explain it, in at most ${String(MOST_LINES)} short lines (your guide says how).`,
    "",
    "## Your point",
    `- Area: ${point.area}`,
    `- What: ${said}`,
    `- What you suggested: ${point.todo}`,
    `- What you would change: ${point.change ?? "nothing (a remark)"}`,
    `- Your example: ${(point.steps ?? []).join(" · ") || "none"}`,
    `- The principle: ${rule}`,
    `- The line they have read: ${point.why}`,
    "",
    "## The plan card",
    cardText(store.card(id)),
    "",
    "## The chat lately",
    ...store.conversation(id).messages.slice(-LATELY).map(chatLine),
  ].join("\n");
}

// The explanation, or null when it could not be made.
export async function explain(
  on: ExplainOn,
  id: string,
  said: string,
  point: ExpertPoint,
): Promise<string | null> {
  const session = randomUUID();
  const run = (prompt: string, resume: boolean) =>
    on.claude
      .run({
        cwd: on.project,
        prompt,
        ...EXPLAIN_RIGHTS,
        instructions: expertGuide(),
        session: { id: session, resume },
        once: true,
        timeLimitMs: TIME_LIMIT_MS,
        onActivity: () => undefined,
      })
      .catch(() => ({ ok: false as const, text: "" }));
  let result = await run(explainPrompt(on, id, said, point), false);
  if (result.ok && linesOf(result.text).length > MOST_LINES)
    result = await run(
      `Say it again in at most ${String(MOST_LINES)} short lines, no more.`,
      true,
    );
  if (!result.ok) return null;
  const lines = linesOf(result.text).slice(0, MOST_LINES);
  return lines.length > 0 ? lines.join("\n\n") : null;
}
