// The Expert's one way to look: it reads, in a conversation of its own that
// changes nothing, and returns what it found. It never posts: what is told to
// the team, and when, is for who asked (expert.ts). Everything that makes it
// look calls this.

import {
  type Claude,
  FINDING_KINDS,
  type ExpertFinding,
  type KobbleStore,
} from "@software-factory/core";
import { z } from "zod";

import { logged } from "../../kobble/logged-store.ts";
import {
  expertGuide,
  expertPrompt,
  lastJson,
  LOOK_RIGHTS,
  type Moment,
} from "./expert-prompt.ts";
import { namesALetter } from "./expert-rules.ts";
import { expertRun } from "./expert-run.ts";

export type ReviewOn = {
  claude: Claude;
  project: string;
  root: string;
  store: () => KobbleStore;
};

// What a look found: the points to decide (not kept yet), and what it thinks
// when it was asked and nothing is to be decided. null: it could not look.
export type Review = {
  findings: Omit<ExpertFinding, "id">[];
  say: { title: string; what: string; why: string } | null;
} | null;

// Under the 11 minutes a tool of Doodle's has.
const TIME_LIMIT_MS = 6 * 60_000;

const words = z.string().trim().min(1);

const answerSchema = z.object({
  findings: z
    .array(
      z.object({
        kind: z.enum(FINDING_KINDS).catch("product"),
        title: words,
        what: words,
        // Often said within `what`; a finding is not lost for it.
        todo: z.string().nullish(),
        bolt: z.string().nullish(),
        why: z.string().nullish(),
        on: z.string().nullish(),
      }),
    )
    .default([]),
  say: z
    .object({ title: words, what: words, why: z.string().nullish() })
    .nullish(),
});

// How many findings a look may bring: one along or asked, four for the whole
// plan.
const most = (moment: Moment) => (moment.kind === "read" ? 4 : 1);

export function readReview(text: string, moment: Moment): Review {
  const parsed = answerSchema.safeParse(lastJson(text));
  if (!parsed.success) return null;
  const { findings, say } = parsed.data;
  return {
    findings: findings.slice(0, most(moment)).map((one) => ({
      kind: one.kind,
      title: one.title,
      what: one.what,
      todo: one.todo?.trim() ?? "",
      bolt: one.bolt?.trim() || one.what,
      why: one.why?.trim() ?? "",
      ...(one.on?.trim() ? { on: one.on.trim() } : {}),
      state: "found" as const,
    })),
    say: say
      ? { title: say.title, what: say.what, why: say.why?.trim() ?? "" }
      : null,
  };
}

// What to tell it when its findings fit but name a prototype by its letter;
// null when they are fine.
export function reviewProblem(text: string, moment: Moment): string | null {
  const review = readReview(text, moment);
  if (!review) return null;
  const said = [
    ...review.findings.flatMap((one) => [one.title, one.what, one.todo]),
    ...(review.say ? [review.say.title, review.say.what] : []),
  ];
  return said.some(namesALetter)
    ? 'Say the same again, ending with the same JSON block, fixed: never name a prototype by its letter ("A", "prototype B"): say "the prototype", or what it shows.'
    : null;
}

export async function review(
  on: ReviewOn,
  asked: { id: string; moment: Moment },
): Promise<Review> {
  const { id, moment } = asked;
  const started = Date.now();
  const run = expertRun(on, {
    rights: LOOK_RIGHTS,
    instructions: expertGuide(on.root),
    timeLimitMs: TIME_LIMIT_MS,
  });
  const prompt = expertPrompt(on, id, moment);
  let result = await run(prompt, false);
  // Said wrong (a prototype's letter) is asked for again, fixed, once.
  const fix = result.ok ? reviewProblem(result.text, moment) : null;
  if (fix) result = await run(fix, true);
  const found = result.ok ? readReview(result.text, moment) : null;
  logged(on.store(), id, () => [
    {
      event: "expert-review",
      by: moment.kind === "asked" ? moment.by : moment.kind,
      asked: moment.kind === "asked" ? moment.asked : "",
      seconds: Math.round((Date.now() - started) / 1000),
      // How much it was given and said, in characters.
      read: prompt.length,
      said: result.text.length,
      outcome: found ? String(found.findings.length) : "failed",
    },
  ]);
  return found;
}
