import assert from "node:assert/strict";
import { test } from "node:test";

import { coachMessageSchema } from "../src/api/schemas/coach.ts";
import { supportViewSchema } from "../src/api/schemas/support.ts";
import { waitingFrom } from "../src/lib/waiting-words.ts";

// The person's words not taken in yet sit at the end, marked: the answer
// being written is shown above them.

test("the waiting words start at the first marked message", () => {
  assert.equal(waitingFrom([]), 0);
  assert.equal(waitingFrom([{}, {}]), 2);
  assert.equal(waitingFrom([{}, { waiting: true }, { waiting: true }]), 1);
});

test("the mark comes through the schemas of the chats", () => {
  assert.equal(
    coachMessageSchema.parse({ from: "owner", text: "blue", waiting: true })
      .waiting,
    true,
  );
  const view = supportViewSchema.parse({
    messages: [{ from: "you", text: "blue", waiting: true }],
    writing: "",
    activity: null,
    problem: null,
    went: null,
    joined: null,
  });
  assert.equal(view.messages[0]?.waiting, true);
});
