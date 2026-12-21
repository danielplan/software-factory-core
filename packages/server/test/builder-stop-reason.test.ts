import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { withPlan } from "../src/cards/cards.ts";
import {
  notProvenOf,
  readNote,
} from "../src/extensions/factory/builder/protocol.ts";
import {
  type Kept,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";
import { leaveProof } from "./pretend-check.ts";
import { ownerQuestion } from "./factory-question.ts";

// A stopped step says on the card what stopped it and what has to happen
// next: an agent that stops without it is asked once, in the same
// conversation.

const CHECK = "Your step: Check the feature";
const ASKED = "You stopped without";

// A check that stopped for want of a way to look never leaves the card
// stuck (decision 0106): it waits in Review marked not proven, with the
// reason it gave.
function unproven(said: string, why: RegExp) {
  assert.equal(readNote(said), "review-ready");
  assert.match(notProvenOf(said).join(" "), why);
}

// The card built and checked: `check` answers the feature check and what
// the factory asks after it.
async function checked(check: (asked: boolean) => string) {
  const { copy } = await project();
  const kept = new Map<number, Kept>([
    [
      11,
      {
        title: "Untestable",
        stage: "todo",
        body: withPlan("", "The plan."),
        comments: [],
      },
    ],
  ]);
  const sessions: (string | undefined)[] = [];
  const { claude, prompts } = pretendClaude((options) => {
    const asked = options.prompt.includes(ASKED);
    // The check's conversation: its step, being told to carry on, the ask.
    const id = options.session?.id;
    if (options.prompt.includes(CHECK) || sessions.includes(id)) {
      sessions.push(id);
      const answer = check(asked);
      // As a real check that finishes after all: it leaves its Proof.
      if (asked) {
        const step = { ...options, prompt: `## ${CHECK}, card #11` };
        leaveProof(step, answer);
      }
      return answer;
    }
    if (options.prompt.includes("building card"))
      writeFileSync(join(options.cwd, "app", "UNTESTED.md"), "x");
    return "Done.\nSTATUS: done";
  });
  const { work, prs } = setUp(kept, claude, copy, [true]);
  work.switch("build", true);
  await settled(work);
  const said = kept.get(11)?.comments.at(-1)?.body ?? "";
  const asks = prompts.filter((p) => p.includes(ASKED)).length;
  return { said, asks, sessions, prs };
}

test("a check that stops with only what it is about to do is asked once for the reason", async () => {
  const { said, asks, sessions } = await checked((asked) =>
    asked
      ? "Stopped: no browser opens.\nNext: restart the factory.\nSTATUS: setup"
      : "I'm going to try the page.\nSTATUS: setup",
  );
  assert.equal(asks, 1);
  assert.equal(sessions[0], sessions[1]);
  unproven(
    said,
    /Stopped: no browser opens\. Next: restart the factory\..*Its last notes.*I'm going to try the page\./,
  );
});

test("a check that still gives no reason has the card say so, with its last notes", async () => {
  const { said, asks } = await checked(
    () => "I'm going to try the page.\nSTATUS: setup",
  );
  assert.equal(asks, 1);
  unproven(
    said,
    /did not say why it stopped or what has to happen next.*Its last notes.*I'm going to try the page\./,
  );
});

test("a status the step does not offer is asked about, even with a reason", async () => {
  const { said, asks } = await checked(
    () => "**Stopped:** no page.\n**Next:** add one.\nSTATUS: waiting",
  );
  assert.equal(asks, 1);
  assert.equal(readNote(said), "failed");
  assert.match(said, /no page\./);
  assert.doesNotMatch(said, /did not say why/);
});

test("a check that answers with no status at all is asked for the reason too", async () => {
  const { said, asks } = await checked(() => "I'm going to try the page.");
  assert.equal(asks, 1);
  assert.equal(readNote(said), "failed");
  assert.match(said, /did not say why it stopped/);
  assert.match(said, /stopped 3 times without finishing/);
});

test("an asked check that can finish after all goes on", async () => {
  const { asks, prs } = await checked((asked) =>
    asked ? "Checked.\nSTATUS: done" : "Trying.\nSTATUS: waiting",
  );
  assert.equal(asks, 1);
  assert.equal(prs.made.length, 1);
});

test("a stopped check asked for its reason never counts as proven", async () => {
  const { said } = await checked((asked) =>
    asked ? "Checked.\nSTATUS: done" : "Trying.\nSTATUS: setup",
  );
  unproven(said, /did not say why it stopped/);
});

test("a reason given at once, or an owner question, is not asked again", async () => {
  const reason = await checked(
    () => "Stopped: no key.\nNext: add it.\nSTATUS: setup",
  );
  assert.equal(reason.asks, 0);
  unproven(reason.said, /no key\./);
  const question = await checked(() =>
    ownerQuestion("May the check use the live account?", true),
  );
  assert.equal(question.asks, 0);
  assert.equal(readNote(question.said), "blocked");
});
