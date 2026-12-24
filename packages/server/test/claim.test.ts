import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  builderIdIn,
  claimOf,
  takenByAnother,
  withBuilder,
} from "../src/extensions/factory/builder/claim.ts";
import {
  type BoardCard,
  decide,
} from "../src/extensions/factory/builder/decide.ts";
import { markComment } from "../src/extensions/factory/builder/protocol.ts";
import type { Message } from "../src/code-host.ts";

// What the card's thread says about who builds it: the first start in its
// round names the factory (the claim itself: one-card-one-owner.test.ts).

const message = (body: string): Message => ({
  author: "owner",
  body,
  at: "2026-01-01T00:00:00Z",
  where: "card",
});
const startBy = (who: string | null) =>
  message(
    markComment(
      who
        ? withBuilder("The builder started on this card.", who)
        : "The builder started on this card.",
      "started",
    ),
  );
const note = (text: string, kind: Parameters<typeof markComment>[1]) =>
  message(markComment(text, kind));

test("the first start since the factory last let go of the card names who has it", () => {
  assert.equal(claimOf([]), undefined);
  assert.equal(claimOf([startBy("a"), startBy("b")]), "a");
  assert.equal(claimOf([startBy("b"), startBy("a")]), "b");
  // An older factory's start names nobody.
  assert.equal(claimOf([startBy(null), startBy("a")]), null);
  // Reports do not hand the card over; any other note does.
  assert.equal(
    claimOf([startBy("a"), note("Session 1 done", "progress"), startBy("b")]),
    "a",
  );
  assert.equal(
    claimOf([startBy("a"), note("No copy", "not-started"), startBy("b")]),
    "a",
  );
  assert.equal(
    claimOf([startBy("a"), note("Ready", "review-ready"), startBy("b")]),
    "b",
  );
  assert.equal(
    claimOf([startBy("a"), note("Ready", "review-ready"), message("Fix it")]),
    undefined,
  );

  assert.equal(takenByAnother([startBy("a")], "b"), true);
  assert.equal(takenByAnother([startBy("a")], "a"), false);
  assert.equal(takenByAnother([startBy(null)], "a"), false);
  assert.equal(takenByAnother([startBy("a")], undefined), false);
});

test("a take-over note and Back to To do end the claim: the next start wins, and the card is no longer another factory's", () => {
  const taken = [
    startBy("other"),
    note("Taken over by mate's factory.", "moved-back"),
  ];
  assert.equal(claimOf(taken), undefined);
  assert.equal(takenByAnother(taken, "me"), false);
  // The next start wins, from then on the card is the other factory's to leave.
  assert.equal(claimOf([...taken, startBy("me")]), "me");
  assert.equal(takenByAnother([...taken, startBy("me")], "other"), true);
  // A paused card stays the other factory's: only the take-over lets go.
  const paused = [startBy("other"), note("Paused.", "paused")];
  assert.equal(takenByAnother(paused, "me"), true);
  assert.equal(takenByAnother([...paused, message("Back")], "me"), true);
});

test("a factory's name is made once and kept beside its copies", async () => {
  const folder = await mkdtemp(join(tmpdir(), "claim-"));
  try {
    const first = builderIdIn(join(folder, "copies"));
    assert.match(first, /^\S+$/);
    assert.equal(builderIdIn(join(folder, "copies")), first);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});

function boardCard(over: Partial<BoardCard> = {}): BoardCard {
  return {
    number: 7,
    title: "Low fuel banner",
    url: "https://github.com/o/r/issues/7",
    body: "",
    stage: "doing",
    closed: false,
    agreedInText: false,
    waitsFor: [],
    thread: [],
    pullRequest: null,
    awaitsAnswer: false,
    labels: [],
    stuck: false,
    ...over,
  };
}

test("a card another factory started is not resumed; its own and an older factory's are", () => {
  const resumed = [{ lane: "build", kind: "build", number: 7 }];
  const jobs = (thread: Message[], me?: string) =>
    decide([boardCard({ thread })], new Set(), new Date(), me).jobs;
  assert.deepEqual(jobs([startBy("other")], "me"), []);
  assert.deepEqual(jobs([startBy("me"), startBy("other")], "me"), resumed);
  assert.deepEqual(jobs([startBy("other"), startBy("me")], "me"), []);
  assert.deepEqual(jobs([startBy(null)], "me"), resumed);
  assert.deepEqual(jobs([startBy("other")]), resumed);
});
