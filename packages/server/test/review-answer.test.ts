import assert from "node:assert/strict";
import { test } from "node:test";

import { pretendQueue } from "./merge-stage.ts";

import type { Cards } from "../src/cards/cards.ts";
import type { PullRequests } from "../src/code-host.ts";
import { answerRoutes } from "../src/extensions/factory/answer-routes.ts";
import type { CheckedPromise } from "../src/extensions/factory/builder/check-result.ts";
import {
  notProvenFor,
  proofOf,
} from "../src/extensions/factory/builder/not-proven.ts";
import {
  notProvenIn,
  notSeenIn,
  summaryOf,
} from "../src/extensions/factory/builder/not-seen.ts";
import {
  answerMark,
  markComment,
  notProvenMark,
  proofMark,
  readNote,
  stripMarker,
  type Proof,
} from "../src/extensions/factory/builder/protocol.ts";
import { askedToCheckAgain } from "../src/extensions/factory/builder/pull-requests.ts";
import {
  answerOf,
  checkAgainText,
  decideAnswer,
  TRIED_WORDS,
} from "../src/extensions/factory/builder/review-answer.ts";
import { mergeOne } from "../src/extensions/factory/merge-routes.ts";
import { Refused } from "../src/refused.ts";
import { checkOf, notProven, proven } from "./check-stage.ts";

// What a card in Review says to do next: the check writes it, the factory
// corrects it, and Merge, Check again, Send back and "I tried it" follow it.

const PROVEN = [proven("It greets.")];
const UNPROVEN = [
  notProven("The picture shows on GitHub.", "no hand-off was made.", {
    look_at: "The picture on the card's page.",
    try_it: "Hand a card off.",
  }),
];
const SOME = [...PROVEN, ...UNPROVEN];

test("the answer the check gave is taken as it is", () => {
  const next_step = {
    answer: "check-again" as const,
    say: "It was never tried with a real builder.",
    try_for_real: "Run a card with the demo's real builder.",
  };
  assert.deepEqual(answerOf(checkOf(SOME, { next_step })), {
    kind: "check-again",
    say: "It was never tried with a real builder.",
    tryReal: "Run a card with the demo's real builder.",
  });
  assert.equal(answerOf(checkOf(PROVEN)), null);
  assert.equal(answerOf(null), null);
});

const proof = (promises: CheckedPromise[]): Proof => {
  const read = proofOf(checkOf(promises));
  assert.ok(read);
  return read;
};

test("an answer that cannot be right is corrected", () => {
  const written = (kind: "ready" | "safe" | "check-again", tryReal = "") => ({
    kind,
    say: "Words.",
    tryReal,
  });
  const some = proof(SOME);
  // Nothing unseen is ready, whatever was written.
  assert.equal(decideAnswer(proof(PROVEN), written("safe"), 0)?.kind, "ready");
  assert.equal(decideAnswer(proof(PROVEN), written("safe"), 0)?.say, "");
  // A promise not proven is never "Ready to merge", and loses its sentence.
  const careful = decideAnswer(some, written("ready"), 1);
  assert.equal(careful?.kind, "try-first");
  assert.equal(careful.say, "");
  // "Check it again" with nothing to try for real is "Try this first".
  assert.equal(
    decideAnswer(some, written("check-again"), 1)?.kind,
    "try-first",
  );
  assert.equal(
    decideAnswer(some, written("check-again", "Use the real builder."), 1)
      ?.tryReal,
    "Use the real builder.",
  );
  // No answer written: the careful one.
  assert.equal(decideAnswer(some, null, 1)?.kind, "try-first");
  // A card with no feature check has none.
  assert.equal(decideAnswer(null, written("safe"), 1), null);
});

// A review-ready note the way the hand-over writes it.
// The pushed branch holds the newest main: the usual case.
const holdsMain = () => Promise.resolve(true);

function note(
  promises: CheckedPromise[],
  written: Parameters<typeof decideAnswer>[1],
  withMark = true,
) {
  const read = proof(promises);
  const lines = notProvenFor(checkOf(promises), []);
  const answer = decideAnswer(read, written, lines.length);
  const marks = [
    ...(lines.length > 0 ? [notProvenMark(lines)] : []),
    proofMark(read),
    ...(answer && withMark ? [answerMark(answer)] : []),
  ].join("\n");
  return { body: markComment(`Built.\n\n${marks}`, "review-ready") };
}

test("a card from before the answers has one, worked out from its kept proof", () => {
  const all = notSeenIn([note(PROVEN, null, false)]);
  assert.equal(all.answer?.kind, "ready");
  assert.equal(summaryOf(all)?.answer?.kind, "ready");
  assert.equal(summaryOf(all)?.count, 0);
  const some = notSeenIn([note(SOME, null, false)]);
  assert.equal(some.answer?.kind, "try-first");
  assert.equal(some.items.length, 1);
});

test("the answer rides on the note and is not shown in its words", () => {
  const written = { kind: "safe" as const, say: "Look later.", tryReal: "" };
  const made = note(SOME, written);
  assert.equal(notSeenIn([made]).answer?.say, "Look later.");
  assert.doesNotMatch(stripMarker(made.body), /answer/);
});

test("the owner's word makes the card ready and Merge stops asking", () => {
  const made = note(SOME, null);
  assert.equal(notProvenIn([made]).length, 1);
  const tried = { body: markComment(TRIED_WORDS, "tried") };
  assert.equal(readNote(tried.body), "tried");
  const seen = notSeenIn([made, tried]);
  assert.equal(seen.answer?.kind, "ready");
  assert.equal(seen.answer.tried, true);
  assert.deepEqual(notProvenIn([made, tried]), []);
  // A new hand-over starts again: the word was for the earlier one.
  assert.equal(notSeenIn([made, tried, made]).answer?.kind, "try-first");
});

test("Merge asks with the answer's sentence unless the answer is Merge's own", () => {
  const sentence = (kind: "safe" | "try-first" | "check-again" | "broken") =>
    note(SOME, {
      kind,
      say: "It was never seen.",
      tryReal: "Use it.",
    });
  assert.deepEqual(notProvenIn([sentence("safe")]), []);
  assert.deepEqual(notProvenIn([sentence("try-first")]), [
    "It was never seen.",
  ]);
  assert.deepEqual(notProvenIn([sentence("broken")]), ["It was never seen."]);
  // Without a sentence, what was not seen is said.
  assert.match(notProvenIn([note(SOME, null)])[0] ?? "", /picture/);
});

function board(comments: { body: string }[], stage = "review") {
  const said: string[] = [];
  const moved: string[] = [];
  const cards = {
    show: () => Promise.resolve({ stage, comments }),
    comment: (_number: number, text: string) => {
      said.push(text);
      return Promise.resolve();
    },
    move: (_number: number, to: string) => {
      moved.push(to);
      return Promise.resolve();
    },
  } as unknown as Cards;
  const codeHost = (state = "OPEN") =>
    ({
      find: () => Promise.resolve({ number: 9, url: "u", state, draft: false }),
      merge: () => Promise.resolve("abc"),
    }) as unknown as PullRequests;
  return { cards, said, moved, codeHost };
}

test("Merge: Merge's own answers merge at once, the others ask first", async () => {
  const safe = note(SOME, {
    kind: "safe",
    say: "Look later.",
    tryReal: "",
  });
  const first = board([safe]);
  assert.deepEqual(
    await mergeOne(
      {
        cards: first.cards,
        host: first.codeHost(),
        ready: holdsMain,
        ...pretendQueue(),
      },
      4,
    ),
    {
      merged: 9,
    },
  );
  const careful = board([note(SOME, null)]);
  await assert.rejects(
    mergeOne(
      {
        cards: careful.cards,
        host: careful.codeHost(),
        ready: holdsMain,
        ...pretendQueue(),
      },
      4,
    ),
    (error) => error instanceof Refused && /not seen/.test(error.message),
  );
  assert.deepEqual(
    await mergeOne(
      {
        cards: careful.cards,
        host: careful.codeHost(),
        ready: holdsMain,
        ...pretendQueue(),
      },
      4,
      true,
    ),
    {
      merged: 9,
    },
  );
});

const routes = (b: ReturnType<typeof board>) =>
  answerRoutes(
    () => ({ cards: b.cards }),
    () => b.codeHost(),
  );
const call = async (
  b: ReturnType<typeof board>,
  route: string,
  body: object,
): Promise<unknown> => {
  const handler = routes(b)[`POST /api/kobble/factory/${route}`];
  assert.ok(handler);
  return await handler(body, new URL("https://x/"));
};

test("I tried it keeps the owner's word on the card", async () => {
  const b = board([note(SOME, null)]);
  await call(b, "tried", { number: 7 });
  assert.equal(readNote(b.said[0] ?? ""), "tried");
  const ready = board([note(PROVEN, null)]);
  await assert.rejects(call(ready, "tried", { number: 7 }), Refused);
});

test("Check again puts the card back in To do with what to try for real", async () => {
  const check = note(SOME, {
    kind: "check-again",
    say: "Never tried for real.",
    tryReal: "Run a card with the demo's real builder.",
  });
  const b = board([check]);
  await call(b, "check-again", { number: 7 });
  assert.deepEqual(b.moved, ["todo"]);
  assert.equal(
    b.said[0],
    checkAgainText("Run a card with the demo's real builder."),
  );
  // Only for a card that says so.
  await assert.rejects(
    call(board([note(SOME, null)]), "check-again", { number: 7 }),
    Refused,
  );
});

test("the owner's check-again ask walks only the feature check, until it is handed over again", () => {
  const said = (body: string) => ({
    body,
    author: "owner",
    at: "2026-12-16T10:00:00Z",
    where: "card" as const,
  });
  const ask = said(checkAgainText("Use it."));
  const handed = said(note(SOME, null).body);
  assert.equal(askedToCheckAgain({ thread: [handed, ask] }), true);
  assert.equal(
    askedToCheckAgain({
      thread: [handed, ask, said(markComment("Started.", "started"))],
    }),
    true,
  );
  assert.equal(askedToCheckAgain({ thread: [handed, ask, handed] }), false);
  assert.equal(
    askedToCheckAgain({ thread: [handed, ask, said("Change this.")] }),
    false,
  );
});

test("Send back gives the builder the fault, and the owner's sentence", async () => {
  const broken = note(SOME, {
    kind: "broken",
    say: "Good cards are stopped.",
    tryReal: "",
  });
  const b = board([broken]);
  await call(b, "send-back", { number: 7, text: "Also check the long ones." });
  assert.deepEqual(b.moved, ["todo"]);
  assert.match(b.said[0] ?? "", /Good cards are stopped\./);
  assert.match(b.said[0] ?? "", /Also check the long ones\.$/);
  const plain = board([broken]);
  await call(plain, "send-back", { number: 7 });
  assert.doesNotMatch(plain.said[0] ?? "", /Also/);
  await assert.rejects(
    call(board([note(SOME, null)]), "send-back", { number: 7 }),
    Refused,
  );
});
