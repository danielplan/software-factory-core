import assert from "node:assert/strict";
import { test } from "node:test";

import { markComment } from "../src/extensions/factory/builder/protocol.ts";
import {
  pageMark,
  reviewedIn,
} from "../src/extensions/factory/builder/review-note.ts";
import { readPage } from "../src/extensions/factory/builder/page.ts";
import { now, project, settled, setUp } from "./builder-stage.ts";
import { notProven, proven, type Seen } from "./check-stage.ts";
import { aCard, checksThat, merging, writesHello } from "./merge-stage.ts";
import { DECIDE, found } from "./pretend-finish.ts";
import { isTry } from "./step-prompts.ts";

// Try it's word decides whether a card is merged by itself, not the number of
// ticks: only a page with nothing ticked, or none at all, keeps it back.

async function built(answer: string, auto = true) {
  const { copy, folder } = await project();
  const kept = aCard();
  const { claude } = writesHello((prompt) => (isTry(prompt) ? answer : null));
  const host = merging(folder);
  const { work } = setUp(kept, claude, copy, [], 1, {
    codeHost: host.codeHost,
    mergeOnGreen: () => auto,
    shell: checksThat(),
  });
  work.switch("build", true);
  await settled(work);
  const card = kept.get(2);
  assert.ok(card);
  return { card, last: card.comments.at(-1)?.body ?? "", work, host, kept };
}

const TICKED = [proven("It greets.")];
const OPEN = [proven("It greets."), notProven("It greets a phone.", "None.")];
const NONE = [notProven("It greets.", "No way to see it.")];

const PAGES: [string, Seen[], boolean][] = [
  ["every line ticked", TICKED, true],
  ["a line open", OPEN, true],
  ["nothing ticked", NONE, false],
  ["no lines at all", [], false],
];

for (const [name, lines, merged] of PAGES) {
  test(`works, ${name}: ${merged ? "merged" : "Review"}`, async () => {
    const { card } = await built(found({ promises: lines }));
    assert.equal(card.stage, merged ? "done" : "review");
  });

  test(`needs you, ${name}: Review`, async () => {
    const { card } = await built(found({ promises: lines }, "needs-you"));
    assert.equal(card.stage, "review");
  });

  test(`broken, ${name}: never merged`, async () => {
    const { card, host } = await built(found({ promises: lines }, "back"));
    assert.notEqual(card.stage, "done");
    assert.equal(host.prs.made.length, 0);
  });
}

test("needs you: the card keeps the sentence for the person", async () => {
  const said = `${DECIDE}Decide whether old orders are deleted.`;
  const answer = found({ promises: TICKED }, "needs-you");
  const { card, last } = await built(`${said}\n${answer}`);
  assert.match(last, /Needs you, all 1 tried\. Decide whether old orders/);
  assert.equal(
    reviewedIn(card.comments)?.say,
    "Decide whether old orders are deleted.",
  );
});

test("works with Auto-merge off: Review, with what was tried", async () => {
  const { card, last } = await built(found({ promises: OPEN }), false);
  assert.equal(card.stage, "review");
  assert.match(last, /Works, 1 not tried\. Auto-merge is off/);
});

test("a card that waits in Review already stays there: nothing is merged after the fact", async () => {
  const { card, work, host } = await built(found({ promises: OPEN }), false);
  // As a card that an older Kobble left waiting for its open line.
  card.comments.push({
    author: "factory",
    body: markComment(
      `1 of 2 not proven.\n\n${pageMark({ page: readPage("- [x] A\n- [ ] B"), word: "works" })}`,
      "review-ready",
    ),
    at: now(),
    where: "card",
  });
  await work.refresh();
  await settled(work);
  assert.equal(card.stage, "review");
  assert.equal(host.prs.made[0]?.state, "OPEN");
});
