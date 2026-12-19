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

test("the Expert's point and its answer to Why? are kept in conversation.md and read back", () => {
  const talk: Conversation = {
    session: null,
    messages: [
      {
        from: "expert",
        text: "Someone who wanted 08:00 just sees “full”.",
        point: {
          id: "E-1",
          area: "product",
          todo: "Offer the nearest free time.",
          why: "The calls are the problem.",
          prototype: "B",
          smaller: [{ area: "screens", what: "Colour only.", todo: "Bold." }],
          state: "kept",
          reason: "One shop for now",
        },
      },
      {
        from: "expert",
        text: "The calls are the problem.",
        reply: { point: "E-1", quote: "Someone who wanted 08:00" },
      },
    ],
  };
  const text = talkText(talk);
  assert.match(text, /\*\*Expert:\*\* <!-- point: \{"id":"E-1"/);
  assert.deepEqual(talkFrom(text), talk);
});

test("the Expert's point with its change, preview and work, and its quiet line, are kept and read back", () => {
  const talk: Conversation = {
    session: null,
    messages: [
      {
        from: "expert",
        text: "The day has no reminder step.",
        point: {
          id: "E-1",
          area: "product",
          todo: "Add the reminder.",
          change: "I'd add the reminder step to the day.",
          preview: { title: "Day", diagram: "flowchart TD\n  A --> B" },
          why: "She forgets the basket.",
          state: "done",
          work: [
            {
              act: "change",
              kind: "diagram",
              name: "Mia's day",
              thing: "diagram-1",
              done: true,
              decided: "kept",
            },
          ],
        },
      },
      {
        from: "expert",
        text: "The Expert changed 1 thing on the board.",
        changed: { point: "E-1", things: ["diagram-1"] },
      },
    ],
  };
  const read = talkFrom(talkText(talk));
  assert.equal(
    read.messages[0]?.point?.change,
    "I'd add the reminder step to the day.",
  );
  assert.equal(read.messages[0].point.work?.[0]?.decided, "kept");
  assert.deepEqual(read.messages[1]?.changed, {
    point: "E-1",
    things: ["diagram-1"],
  });
});

test("the Expert's question before drawing is kept in conversation.md and read back", () => {
  const talk: Conversation = {
    session: null,
    messages: [
      { from: "you", text: "Let guests change their pick-up time" },
      {
        from: "expert",
        text: "Who changes the pick-up time, and where are they standing when they do?",
        question: {
          when: "drawing",
          takes: "the plan assumes the guest changes it sitting at home",
        },
      },
      { from: "you", text: "The guest does, usually from the queue outside." },
    ],
  };
  assert.deepEqual(talkFrom(talkText(talk)), talk);
});

test("a question that does not read leaves only the words", () => {
  const read = talkFrom(
    '**Expert:** <!-- question: {"when":"never"} -->\nWho signs the order?\n',
  );
  assert.deepEqual(read.messages, [
    { from: "expert", text: "Who signs the order?" },
  ]);
});
