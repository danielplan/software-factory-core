// The Expert's one read as something is sent to be built (its
// before-it-is-sent.md): the plan next to the talk, what Bolt would have to
// guess that people would notice, and what is in the plan that nobody said.
// Code asks for it, so no send goes unread; it warns and never holds anything
// back: a second send of the same plan goes, and leaves the points to Bolt.

import { createHash } from "node:crypto";

import type { Claude, KobbleStore, Said } from "@software-factory/core";
import { z } from "zod";

import { LEFT_TO_BOLT } from "../../cards/readiness.ts";
import type { Talk } from "../../coach/talk.ts";
import type { ChatNews } from "./chat-news.ts";
import { guideFiles, instructionsOf } from "../../skill-folder.ts";
import { logged } from "../../kobble/logged-store.ts";
import { inLanguage } from "../../language.ts";
import { Refused } from "../../refused.ts";
import { explorationOf } from "./actions.ts";
import { lastJson } from "./expert-prompt.ts";
import { expertRun } from "./expert-run.ts";
import { changed, planNow, quoted, savePlan } from "./plan-text.ts";

export type SendingOn = {
  claude: Claude;
  project: string;
  root: string;
  store: () => KobbleStore;
  talk: (id: string) => Talk;
  news: ChatNews;
  // The chat shows "Expert is thinking…" while the work runs.
  thinking: <T>(id: string, work: () => Promise<T>) => Promise<T>;
};

// What a send met: the Expert's points (or that it could not read), so the
// team settles them or sends again.
export type Stopped = { found: string; failed: boolean };

const TIME_LIMIT_MS = 4 * 60_000;
const RIGHTS = {
  readOnly: true,
  tools: ["Read", "Grep", "Glob"],
  deny: ["Read(**/.env*)"],
};
const WHO = { kobold: "Doodle", tinker: "Doodle", expert: "Expert" } as const;

const answerSchema = z.object({
  found: z.string().trim().min(1).nullable(),
  left: z.array(z.string().trim().min(1)).optional(),
});

const planHash = (plan: string) =>
  createHash("sha256").update(plan).digest("hex").slice(0, 16);

const said = (message: Said) =>
  `- ${message.from === "you" ? "Team" : WHO[message.from]}: ${message.text}`;

function promptOf(on: SendingOn, id: string, plan: string): string {
  const store = on.store();
  return [
    `Exploration ${id}, "${explorationOf(store, id).title}", is about to be sent to be built. Read it once, as your before-it-is-sent.md says.`,
    'Answer with one JSON block: `{"found": "…", "left": ["…"]}`, in the team\'s language; or `{"found": null}` when there is nothing.',
    "`found` is your one short message to the team: at most three sentences, only what matters most.",
    "`left` is the same points for Bolt, one short statement each of what is open, never a question and never addressed to the team.",
    "It may be written into the plan, which others may read: name no customer and no person.",
    "",
    "## The plan",
    plan || "(nothing written)",
    "",
    "## The talk",
    ...store.conversation(id).messages.map(said),
  ].join("\n");
}

// The Expert's newest finding, also one posted while Doodle still answers
// (kept after that answer).
function lastSent(on: SendingOn, id: string) {
  const talk = on.talk(id);
  return [...talk.messages, ...talk.after].findLast((one) => one.sending);
}

// The finding (found: null when there is nothing), or null altogether when
// the Expert cannot run.
async function read(
  on: SendingOn,
  id: string,
  plan: string,
): Promise<z.infer<typeof answerSchema> | null> {
  const run = expertRun(on, {
    rights: RIGHTS,
    instructions: inLanguage(instructionsOf(guideFiles(on.root, "expert"))),
    timeLimitMs: TIME_LIMIT_MS,
  });
  const result = await run(promptOf(on, id, plan), false);
  const answer = result.ok
    ? answerSchema.safeParse(lastJson(result.text))
    : null;
  return answer?.success ? answer.data : null;
}

// Before anything is sent: null when it may go. Stopped once for a plan, the
// next send of it goes, and what was found is written into it, left to Bolt.
export async function beforeSending(
  on: SendingOn,
  id: string,
): Promise<Stopped | null> {
  const store = on.store();
  if (explorationOf(store, id).status !== "exploring")
    throw new Refused(`${id} is not open any more.`);
  const plan = planNow(store, id);
  const hash = planHash(plan);
  const open = lastSent(on, id)?.sending;
  if (open?.plan === hash) {
    logged(store, id, () => [
      { event: "sent-after-warning", leftToBolt: !open.failed },
    ]);
    if (!open.failed) leaveToBolt(on, id, plan);
    return null;
  }
  const answer = await on.thinking(id, () => read(on, id, plan));
  logged(on.store(), id, () => [readEvent(answer)]);
  if (answer && answer.found === null) return null;
  return warn(on, id, hash, answer);
}

function readEvent(answer: z.infer<typeof answerSchema> | null) {
  const outcome = answer?.found ? "found" : "nothing";
  return {
    event: "expert-read-before-sending",
    outcome: answer ? outcome : "failed",
    found: answer?.found ?? null,
    left: answer?.left ?? [],
  };
}

// What was found (or that it could not read), said in the chat.
function warn(
  on: SendingOn,
  id: string,
  plan: string,
  answer: z.infer<typeof answerSchema> | null,
): Stopped {
  const failed = answer === null;
  const text = answer?.found ?? "";
  const left = answer?.left ?? [];
  on.talk(id).post({
    from: "expert",
    text,
    sending: {
      plan,
      ...(failed ? { failed: true } : {}),
      ...(left.length > 0 ? { left } : {}),
    },
  });
  if (!failed)
    on.news.add(
      id,
      `As they sent it, the Expert read the plan and found: ${text}`,
    );
  return { found: text, failed };
}

// The points the team left to the builder, written into the plan they read
// (never word for word what somebody said).
function leaveToBolt(on: SendingOn, id: string, plan: string): void {
  const store = on.store();
  const left = lastSent(on, id)?.sending?.left;
  const heard = store.get("explorations", id)?.heard.map((one) => one.text);
  const points =
    !left || quoted(left.join("\n"), heard ?? [])
      ? "What the Expert raised as it was sent, in the talk."
      : left.map((one) => `- ${one}`).join("\n");
  savePlan(
    store,
    id,
    changed(plan, {
      part: "behind",
      text: `${LEFT_TO_BOLT}\n\n${points}`,
    }),
    "kobold",
  );
}
