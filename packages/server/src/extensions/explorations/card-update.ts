// Bringing the plan card up to date (guide card-update.md): Doodle writes
// the card while the team talks, but a turn can change the prototype or
// settle something in the chat without it (decision 0017), and the builder
// builds from the card. So the card is written again from the whole
// conversation and the prototype as it is now, at every hand-off, and in a
// turn that changed the prototype when Doodle did not write the card in it.

import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  type Claude,
  PLAN_AREAS,
  type PlanCard,
  type KobbleStore,
} from "@software-factory/core";
import { guidesFolder } from "@software-factory/skills";
import { z } from "zod";

import { Refused } from "../../refused.ts";
import { explorationOf } from "./actions.ts";
import { boardText } from "./board-things.ts";
import { cardText, EMPTY_CARD, writeLines } from "./card.ts";
import { changesOf, SPEAKERS } from "./spec-writer.ts";

const TIME_LIMIT_MS = 5 * 60_000;

// What it answers: by area, lines changed (with their id) or new, and the
// ids that go.
const answerSchema = z.object({
  areas: z.partialRecord(
    z.enum(PLAN_AREAS),
    z.object({
      lines: z
        .array(
          z.object({
            id: z.string().optional(),
            text: z.string().min(1),
            agreed: z.boolean().optional(),
            why: z.string().optional(),
          }),
        )
        .default([]),
      remove: z.array(z.string()).default([]),
    }),
  ),
});

export type CardUpdate = (id: string) => Promise<void>;

// After a turn: the card is written again when the turn kept prototype
// changes and Doodle did not write the card in it. Never thrown at the turn
// (the hand-off writes the card again); true when the card was written.
export async function followsTurn(
  on: { claude: Claude; project: string; store: () => KobbleStore },
  id: string,
  turn: { kept: readonly string[] | undefined; cardBefore: string },
): Promise<boolean> {
  if ((turn.kept?.length ?? 0) === 0) return false;
  if (JSON.stringify(on.store().card(id)) !== turn.cardBefore) return false;
  await cardUpdater(on)(id).catch(() => undefined);
  return true;
}

export function cardUpdater(options: {
  claude: Claude;
  project: string;
  store: () => KobbleStore;
}): CardUpdate {
  return async (id) => {
    const store = options.store();
    const exploration = explorationOf(store, id);
    const card = store.card(id) ?? EMPTY_CARD;
    const said = store
      .conversation(id)
      .messages.map((m) => `${SPEAKERS[m.from]}: ${m.text}`);
    const board = store.board(id);
    const prompt = [
      `Bring the plan card of exploration ${id}, "${exploration.title}", up to date, as the guide says.`,
      "",
      "## The card as it is",
      cardText(card),
      "",
      "## The board",
      boardText(exploration, board),
      "",
      "## The conversation",
      ...(said.length > 0 ? said : ["(none)"]),
      ...board.things
        .flatMap((thing) => (thing.kind === "prototype" ? [thing.branch] : []))
        .flatMap((branch) => [
          "",
          `## What the prototype's branch \`${branch}\` changed`,
          changesOf(options.project, branch),
        ]),
    ].join("\n");
    const result = await options.claude.run({
      agent: "explorer",
      cwd: options.project,
      prompt,
      readOnly: true,
      tools: [],
      deny: ["Read(**/.env*)"],
      instructions: readFileSync(join(guidesFolder, "card-update.md"), "utf8"),
      session: { id: randomUUID(), resume: false },
      once: true,
      timeLimitMs: TIME_LIMIT_MS,
      onActivity: () => {},
    });
    const next = result.ok ? applied(card, result.text) : null;
    if (!next)
      throw new Refused(
        "Doodle could not bring the card up to date: its answer could not be used. Try again.",
      );
    // The card as it is now, the lines changed by their ids: a line the
    // team's next words changed meanwhile is still there to change.
    store.saveCard(id, next);
  };
}

// The card with the answer's lines written; null when it is no answer.
function applied(card: PlanCard, text: string): PlanCard | null {
  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  if (first < 0 || last < first) return null;
  const json = text.slice(first, last + 1);
  try {
    const answer = answerSchema.parse(JSON.parse(json));
    let next = card;
    for (const area of PLAN_AREAS) {
      const one = answer.areas[area];
      if (one) next = writeLines(next, area, one.lines, one.remove);
    }
    return next;
  } catch {
    return null;
  }
}
