import assert from "node:assert/strict";
import { test } from "node:test";

import {
  type Conversation,
  talkFrom,
  talkText,
} from "../src/kobble/conversation.ts";

// conversation.md keeps the exploration's group chat: who said each
// message, and Tinker's job before its words.

test("a group chat with Tinker's job is kept in conversation.md and read back", () => {
  const talk: Conversation = {
    session: "abc-1",
    messages: [
      { from: "you", text: "Make the button green" },
      { from: "kobold", text: "Passed on to Tinker. About 30 s." },
      {
        from: "tinker",
        text: "Made it green.\n\nOn the order page.",
        job: {
          id: "j1",
          prototype: "B",
          act: "change",
          state: "done",
          since: "2026-12-03T10:00:00.000Z",
          seconds: 34,
        },
      },
    ],
  };
  const text = talkText(talk);
  assert.match(text, /\*\*Tinker:\*\* <!-- job: \{"id":"j1"/);
  assert.deepEqual(talkFrom(text), talk);
});

test("a job that does not read leaves only the words", () => {
  const read = talkFrom(
    '**Tinker:** <!-- job: {"id":1} -->\nHi\n\n**Tinker:** <!-- job: {nope} -->\nThere',
  );
  assert.deepEqual(read.messages, [
    { from: "tinker", text: "Hi" },
    { from: "tinker", text: "There" },
  ]);
  assert.equal(read.session, null);
});
