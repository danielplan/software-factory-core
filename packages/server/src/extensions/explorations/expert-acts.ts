// What the team does with a point of the Expert's, from its buttons in the
// chat: Fix it hands it to Tinker as a change (Tinker's message shows the
// job), or to Doodle when no prototype can take it; Tidy up, on the
// prototype's card, hands its small things on how the screens look to
// Tinker, whatever the team does with the point; Keep it marks it
// decided, with an optional reason that may become a house rule; Why? has
// the Expert answer in the chat, a reply quoting the point. Each decision
// is logged (decisions.json).

import type { Claude, ExpertPoint, KobbleStore } from "@software-factory/core";

import type { CoachMessage } from "../../api.ts";
import type { Talk } from "../../coach/talk.ts";
import { Refused } from "../../refused.ts";
import type { ChatNews } from "./chat-news.ts";
import { logDecision } from "./expert-files.ts";
import {
  fixedNote,
  fixNote,
  fixWords,
  keptNote,
  tidiedNote,
  tidyWords,
} from "./expert-words.ts";
import { proposeRules } from "./house-rules.ts";
import { prototypeOf } from "./versions.ts";

export type PointActs = {
  claude: Claude;
  project: string;
  store: () => KobbleStore;
  talk: (id: string) => Talk;
  onChange: () => void;
  news: ChatNews;
  // A change for Tinker to make to a prototype.
  change: (id: string, prototype: string, change: string) => void;
  // Words said to Doodle as the team's.
  sayNow: (id: string, words: string) => void;
};

export function fixPoint(on: PointActs, id: string, point: string): void {
  const { text, point: found } = decide(on, id, point, { state: "fix" });
  const prototype = found.prototype;
  if (prototype && prototypeOf(on.store().board(id), prototype)) {
    on.change(id, prototype, `${found.todo} (The Expert's point: ${text})`);
    on.news.add(id, fixedNote(text, prototype));
    return;
  }
  on.news.add(id, fixNote(text, found));
  on.sayNow(id, fixWords(found));
}

// Tidy up: the point's small things on how the prototype's screens look go
// to Tinker as one change, and the point says they are tidied.
export function tidyPoint(on: PointActs, id: string, point: string): void {
  const talk = on.talk(id);
  const { point: found } = pointIn(talk, point);
  const things = found.smaller.filter((one) => one.area === "screens");
  const prototype = found.prototype;
  if (found.tidied === true) throw new Refused("These are tidied already.");
  if (things.length === 0 || !prototype)
    throw new Refused("There is nothing on a prototype to tidy up here.");
  if (!prototypeOf(on.store().board(id), prototype))
    throw new Refused(`Prototype ${prototype} is no longer on the board.`);
  talk.rewrite(
    (message) => message.point?.id === point,
    (message) => ({ ...message, point: { ...found, tidied: true } }),
  );
  on.change(id, prototype, tidyWords(things));
  on.news.add(id, tidiedNote(things.length, prototype));
}

export function keepPoint(
  on: PointActs,
  id: string,
  point: string,
  reason?: string,
): void {
  const why = reason?.trim();
  const kept = decide(on, id, point, {
    state: "kept",
    ...(why ? { reason: why } : {}),
  });
  on.news.add(id, keptNote(kept.text, kept.point));
  if (why)
    void proposeRules(on).then(() => {
      on.onChange();
    });
}

// Why?: the Expert's reasoning, as a reply quoting its point.
export function whyPoint(on: PointActs, id: string, point: string): void {
  const { text, point: found } = pointIn(on.talk(id), point);
  on.talk(id).post({
    from: "expert",
    text: found.why,
    reply: { point: found.id, quote: text },
  });
}

// The point marked fixed or kept, and the decision logged; refused when it
// is decided already.
function decide(
  on: PointActs,
  id: string,
  point: string,
  change: Pick<ExpertPoint, "state" | "reason">,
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
  logDecision(on.store(), {
    exploration: id,
    point,
    by: decided.area,
    what: now.text,
    suggestion: decided.todo,
    act: decided.state === "fix" ? "fix" : "kept",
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
