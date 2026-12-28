import assert from "node:assert/strict";
import { test } from "node:test";

import {
  heardChoices,
  heardYes,
  spokenChoices,
} from "../src/lib/voice/heard-choice.ts";
import {
  openAsk,
  spokenWithAsk,
  voiceAnswer,
} from "../src/extensions/explorations/voice-answer.ts";
import { messagesIn } from "../src/i18n/messages.ts";

// A quick question answered by voice: the answer whose words were said,
// else the place named; a yes agrees; the answers said as "A, B or C?".

const labels = [
  "Which unit needs fuel soon",
  "Their next refill",
  "The whole fleet at a glance",
  "Something is wrong",
];

test("the answer whose words were said, even with 'one' in the sentence", () => {
  assert.deepEqual(heardChoices("hmm, I think the fuel one", labels), [0]);
  assert.deepEqual(heardChoices("the refill one", labels), [1]);
  assert.deepEqual(heardChoices("when something's wrong", labels), [3]);
  assert.deepEqual(heardChoices("die Refills", labels), [1]);
});

test("else the place named, in the call's languages", () => {
  assert.deepEqual(heardChoices("the second", labels), [1]);
  assert.deepEqual(heardChoices("die dritte bitte", labels), [2]);
  assert.deepEqual(heardChoices("il primo", labels), [0]);
  assert.deepEqual(heardChoices("number four", labels), [3]);
});

test("nothing clear, nothing picked: their words go as their own", () => {
  assert.deepEqual(heardChoices("I'm not sure yet", labels), []);
  assert.deepEqual(heardChoices("una cosa diversa", labels), []);
  assert.deepEqual(heardChoices("first or second", labels), []);
});

test("several: every answer whose words were said", () => {
  const rows = ["Fuel left", "Days until empty", "Where the unit is"];
  assert.deepEqual(heardChoices("fuel and days left", rows, true), [0, 1]);
  assert.deepEqual(heardChoices("the first and the third", rows, true), [0, 2]);
});

test("a yes agrees, a 'not' does not", () => {
  assert.ok(heardYes("Yes, that's it"));
  assert.ok(heardYes("ja genau"));
  assert.ok(heardYes("sì, esatto"));
  assert.ok(!heardYes("not really"));
  assert.ok(!heardYes("no, owners don't book"));
});

test("the answers said as one short question", () => {
  assert.equal(
    spokenChoices(["Fuel soon", "Next refill", "Something wrong"], "or"),
    "Fuel soon, Next refill or Something wrong?",
  );
  assert.equal(spokenChoices(["Yes"], "or"), "Yes?");
});

test("in a call: a clear answer is a tap, the rest their own words; the answers are said", () => {
  const t = messagesIn("en");
  const ask = {
    id: "ask-1",
    kind: "answers" as const,
    question: "What first?",
    about: "First",
    chips: [{ label: "Fuel soon" }, { label: "Next refill" }],
  };
  const said = { from: "kobold" as const, text: "What first?", ask };
  assert.equal(openAsk([said])?.id, "ask-1");
  // Something else said or answered since: it is still open to a tap.
  const you = { from: "you" as const, text: "why?" };
  assert.equal(openAsk([said, you])?.id, "ask-1");
  const picked = { ...ask, answered: { own: true as const } };
  assert.equal(openAsk([{ ...said, ask: picked }, you]), null);
  assert.deepEqual(voiceAnswer(ask, "the refill one", t), {
    picked: ["Next refill"],
    text: "First: Next refill",
  });
  assert.equal(voiceAnswer(ask, "not sure", t), null);
  const ready = {
    id: "a",
    kind: "ready" as const,
    lines: ["Fewer calls", "A text at 20 %"],
  };
  assert.deepEqual(voiceAnswer(ready, "yes", t)?.picked, ["yes"]);
  assert.equal(voiceAnswer(ready, "wait", t), null);
  assert.equal(
    spokenWithAsk({ from: "kobold" as const, text: "Done.", ask: ready }, t)
      .text,
    "Done.\n\nFewer calls A text at 20 % Shall I hand it off?",
  );
  // Older chats' statements to confirm are read, never answered.
  const old = { id: "b", kind: "confirm" as const, statement: "Fewer calls" };
  assert.equal(voiceAnswer(old, "yes", t), null);
  assert.equal(
    spokenWithAsk(said, t).text,
    "What first?\n\nFuel soon or Next refill?",
  );
});
