import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { test } from "node:test";

import { WarmClaude } from "../src/index.ts";
import { base } from "./pretend-claude.ts";

// Where Claude Code takes in what was told in the middle of a turn: at its
// next message (after the step it was on), or, when it was writing its last
// words, in the turn it answers it with. The turn says so, so the chat can
// show the words in their place.

// A pretend Claude Code driven by the test: what it prints is sent by hand.
function handClaude() {
  const stdout = new PassThrough();
  const stdin = new PassThrough();
  const child = Object.assign(new EventEmitter(), {
    stdin,
    stdout,
    stderr: new PassThrough(),
    kill() {
      stdout.end();
      return true;
    },
  });
  const send = (event: object) => stdout.write(`${JSON.stringify(event)}\n`);
  const text = (words: string) =>
    send({
      type: "stream_event",
      event: { delta: { type: "text_delta", text: words } },
    });
  const next = () => new Promise((resolve) => setImmediate(resolve));
  return { start: () => child, send, text, next };
}

test("what was told is taken in at the next message, before its words are shown", async () => {
  const hand = handClaude();
  const warm = new WarmClaude("claude", { start: hand.start, followMs: 5 });
  const seen: string[] = [];
  const turn = warm.run({
    ...base,
    prompt: "Build it",
    session: { id: "s-1", resume: false },
    onText: (text) => seen.push(`text:${text}`),
    onTakenIn: (count) => seen.push(`in:${count}`),
  });
  hand.send({ type: "stream_event", event: { type: "message_start" } });
  hand.text("Looking. ");
  assert.equal(warm.tell("s-1", "make it blue"), true);
  assert.equal(warm.tell("s-1", "and round"), true);
  await hand.next();
  assert.deepEqual(seen, ["text:Looking. "]);
  // The step it was on ends, and it starts its next message.
  hand.send({ type: "stream_event", event: { type: "message_start" } });
  hand.text("Blue. ");
  hand.send({ type: "result", result: "Blue. " });
  const result = await turn;
  assert.deepEqual(seen, ["text:Looking. ", "in:2", "text:Blue. "]);
  assert.equal(result.text, "Blue. ");
  assert.equal(result.latest, "Blue. ");
  warm.stop();
});

test("words told while it wrote its last words are taken in when it starts answering them", async () => {
  const hand = handClaude();
  const warm = new WarmClaude("claude", { start: hand.start, followMs: 200 });
  const seen: string[] = [];
  const turn = warm.run({
    ...base,
    prompt: "the sea",
    session: { id: "s-1", resume: false },
    onText: (text) => seen.push(`text:${text}`),
    onTakenIn: (count) => seen.push(`in:${count}`),
  });
  hand.send({ type: "stream_event", event: { type: "message_start" } });
  hand.text("The sea. ");
  assert.equal(warm.tell("s-1", "the sky"), true);
  hand.send({ type: "result", result: "The sea." });
  await hand.next();
  assert.deepEqual(seen, ["text:The sea. "]);
  hand.send({ type: "system", subtype: "init" });
  hand.send({ type: "stream_event", event: { type: "message_start" } });
  hand.text("The sky. ");
  hand.send({ type: "result", result: "The sky." });
  const result = await turn;
  assert.deepEqual(seen, ["text:The sea. ", "in:1", "text:The sky. "]);
  assert.equal(result.text, "The sea.\n\nThe sky.");
  assert.equal(result.latest, "The sky.");
  warm.stop();
});

test("a turn nothing was told in has no latest answer", async () => {
  const hand = handClaude();
  const warm = new WarmClaude("claude", { start: hand.start });
  const turn = warm.run({
    ...base,
    prompt: "Hi",
    session: { id: "s-1", resume: false },
    onTakenIn: () => assert.fail("nothing was told"),
  });
  hand.send({ type: "stream_event", event: { type: "message_start" } });
  hand.send({ type: "stream_event", event: { type: "message_start" } });
  hand.send({ type: "result", result: "Hello." });
  const result = await turn;
  assert.equal(result.latest, undefined);
  warm.stop();
});
