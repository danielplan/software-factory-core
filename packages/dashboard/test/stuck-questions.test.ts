import assert from "node:assert/strict";
import { test } from "node:test";

import type { Cards } from "../../server/src/cards/cards.ts";
import { holdForOwner } from "../../server/src/cards/readiness.ts";
import { stuckOf } from "../../server/src/extensions/factory/builder/decide.ts";
import { finishAnswer } from "../../server/src/extensions/factory/builder/finish.ts";
import { markComment } from "../../server/src/extensions/factory/builder/protocol.ts";
import { beforeTaking } from "../../server/src/extensions/factory/builder/take-guards.ts";
import { outcomeOf } from "../../server/src/extensions/factory/builder/walk.ts";
import {
  kindOf,
  reasonOf,
  type Stuck,
  tallyOf,
} from "../src/lib/stuck-view.ts";

// Every question the factory writes, from the comment it really writes to
// what the Stuck box shows. Never a hand-made `ask` given to the page: each
// half's tests would stay green while the question is lost between them.

const QUESTION =
  "Are the three proposed tests (a real hand-off on a private repository, forced attaching failures, and a build with named and unnamed screenshots) how you want this card checked, or what should be changed?";

// What the Stuck box is given for a card with this comment on it.
function boxed(body: string): Stuck {
  const said = stuckOf({
    stage: "backlog",
    closed: false,
    stuck: true,
    thread: [{ author: "me", body, at: "2026-12-23T10:00:00Z", where: "card" }],
  });
  assert.ok(said);
  return { number: 812, title: "A card", url: "https://x/812", ...said };
}

test("the check before To do: the whole question, as Needs your answer", async () => {
  let written = "";
  await holdForOwner(
    {
      comment: async (_number: number, body: string) => {
        written = body;
      },
      move: async () => {},
    } as unknown as Cards,
    812,
    QUESTION,
  );
  const one = boxed(written);
  assert.equal(kindOf(one), "needs-answer");
  assert.equal(one.ask?.question, QUESTION);
  assert.ok(reasonOf(one).includes(QUESTION));
  assert.deepEqual(tallyOf([one]), { unfinished: 0, paused: 0, asking: 1 });
});

// The comment the builder's `needs_you` ends up as on the card.
function needsYou(
  question: string,
  answers: { key: string; answer: string; means: string }[],
): Stuck {
  const answer = finishAnswer({
    result: "needs_you",
    question,
    why: "Only you can say.",
    answers,
    suggested: "A",
    finished: "The first part.",
  });
  const outcome = outcomeOf(answer);
  assert.ok(outcome.kind === "stop");
  return boxed(markComment(outcome.text, outcome.note));
}

test("the builder's needs_you: the whole question, with its answers", () => {
  const one = needsYou(QUESTION, [
    { key: "A", answer: "Those three", means: "It is checked as planned." },
    { key: "B", answer: "Fewer", means: "One test is left out." },
  ]);
  assert.equal(kindOf(one), "needs-you");
  assert.ok(reasonOf(one).includes(QUESTION));
  assert.equal(one.ask?.answers.length, 2);
});

test("a request for permission: the whole request, with its answers", () => {
  const request = "May the factory use your account to attach the pictures?";
  const one = needsYou(request, [
    { key: "A", answer: "Yes", means: "Sign in, and it attaches them." },
    { key: "B", answer: "No", means: "The pictures stay on a side branch." },
  ]);
  assert.equal(kindOf(one), "needs-you");
  assert.ok(reasonOf(one).includes(request));
});

test("a card merged into another: the whole question before it is taken", async () => {
  const outcome = await beforeTaking({
    card: {
      number: 4,
      thread: [
        {
          author: "owner",
          body: "Merged into #9.",
          at: "2026-12-23T09:00:00Z",
          where: "card",
        },
      ],
    },
  } as unknown as Parameters<typeof beforeTaking>[0]);
  assert.ok(outcome?.kind === "stop");
  const one = boxed(markComment(outcome.text, outcome.note));
  assert.equal(kindOf(one), "needs-answer");
  assert.equal(one.ask?.question, outcome.text);
  assert.ok(reasonOf(one).includes(outcome.text));
});

test("a failed build and an old operational report are no questions", () => {
  const failed = boxed(markComment("The build stopped: x", "failed"));
  assert.equal(kindOf(failed), "gave-up");
  const report = boxed(
    markComment(
      `The install failed.\n\n<!-- software-factory:ask\n${JSON.stringify({
        question: "Try again?",
        answers: [{ answer: "Yes", means: "It tries again." }],
      })}\n-->`,
      "blocked",
    ),
  );
  assert.equal(report.ask, null);
  assert.equal(kindOf(report), "gave-up");
  assert.deepEqual(tallyOf([failed, report]), {
    unfinished: 2,
    paused: 0,
    asking: 0,
  });
});
