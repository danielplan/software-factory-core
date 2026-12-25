// What the team does with a point of the Expert's, from its buttons in the
// chat: Do it has the Expert make the change itself on the board (and ask
// Doodle for a prototype), its steps ticking off on the point; Leave it
// marks it decided, with an optional reason that may become a house rule;
// Why? has the Expert explain it in the chat, a reply quoting the point
// (expert-explains.ts). A
// point with no change is a remark: it has no Do it, and Why? explains
// the worry the same way. Each decision is logged (decisions.json).

import type { Claude, ExpertPoint, KobbleStore } from "@software-factory/core";

import type { CoachMessage } from "../../api.ts";
import type { Talk } from "../../coach/talk.ts";
import { Refused } from "../../refused.ts";
import type { ChatNews } from "./chat-news.ts";
import { explain } from "./expert-explains.ts";
import { decisionsOf, logDecision } from "./expert-files.ts";
import { keptNote } from "./expert-words.ts";
import { proposeRules } from "./house-rules.ts";

export type PointActs = {
  claude: Claude;
  project: string;
  root: string;
  store: () => KobbleStore;
  talk: (id: string) => Talk;
  onChange: () => void;
  news: ChatNews;
  // The chat shows "Expert is thinking…" while the work runs.
  thinking: <T>(id: string, work: () => Promise<T>) => Promise<T>;
  // The Expert does the point (expert-does.ts): its turn runs on.
  does: (id: string, point: string) => void;
};

export function doPoint(on: PointActs, id: string, point: string): void {
  const { point: found } = pointIn(on.talk(id), point);
  if (!found.change)
    throw new Refused(
      "This point is a remark: there is nothing for the Expert to do.",
    );
  // What an earlier try already did stays (and what it was before, for Undo).
  decide(on, id, point, { state: "doing", work: found.work ?? [] }, "do");
  on.does(id, point);
}

export function keepPoint(
  on: PointActs,
  id: string,
  point: string,
  reason?: string,
): void {
  const why = reason?.trim();
  const kept = decide(
    on,
    id,
    point,
    { state: "kept", ...(why ? { reason: why } : {}) },
    "kept",
  );
  on.news.add(id, keptNote(kept.text, kept.point));
  if (why)
    void proposeRules(on).then(() => {
      on.onChange();
    });
}

// Why?: the Expert explains its point in a short turn of its own (why it
// matters here, a small example, the principle), as a reply quoting the
// point; when that turn fails, its `why` line is the reply.
export function whyPoint(on: PointActs, id: string, point: string): void {
  const { text, point: found } = pointIn(on.talk(id), point);
  void on
    .thinking(id, () => explain(on, id, text, found))
    .catch(() => null)
    .then((explained) => {
      on.talk(id).post({
        from: "expert",
        text: explained ?? found.why,
        reply: { point: found.id, quote: text },
      });
    });
}

// The point marked, and the decision logged; refused when it is decided
// already.
function decide(
  on: PointActs,
  id: string,
  point: string,
  change: Pick<ExpertPoint, "state" | "reason" | "work">,
  act: "do" | "kept",
): { text: string; point: ExpertPoint } {
  const talk = on.talk(id);
  const now = pointIn(talk, point);
  if (now.point.state !== "open")
    throw new Refused("The team decided this point already.");
  const decided = { ...now.point, ...change };
  talk.rewrite(
    (message) => message.point?.id === point,
    (message) => ({ ...message, point: decided }),
  );
  // Trying Do it again (after the Expert asked, or Doodle could not) is the
  // same decision.
  const logged = decisionsOf(on.store()).decisions.some(
    (one) => one.exploration === id && one.point === point && one.act === act,
  );
  if (!logged)
    logDecision(on.store(), {
      exploration: id,
      point,
      by: decided.area,
      what: now.text,
      suggestion: decided.change ?? decided.todo,
      act,
      ...(decided.reason ? { reason: decided.reason } : {}),
    });
  return { text: now.text, point: decided };
}

function pointIn(
  talk: Talk,
  point: string,
): { text: string; point: ExpertPoint } {
  const message: CoachMessage | undefined = [
    ...talk.messages,
    ...talk.after,
  ].findLast((one) => one.point?.id === point);
  if (!message?.point) throw new Refused(`There is no point “${point}”.`);
  return { text: message.text, point: message.point };
}
