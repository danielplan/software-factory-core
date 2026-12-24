import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import type { Board } from "@software-factory/core";
import { guidesFolder } from "@software-factory/skills";

import { talkFrom, talkText } from "../../core/src/kobble/conversation.ts";
import {
  ASK_SHOWN,
  ASKED_ALREADY,
  Asking,
  ONE_PER_ANSWER,
} from "../src/extensions/explorations/asks.ts";
import {
  askAnsweredEvent,
  conversationEvents,
} from "../src/kobble/usage-log.ts";
import type { Talk } from "../src/coach/talk.ts";

// Doodle's question box: the rules it keeps and what is kept of it.

const none = { things: [], links: [] } as unknown as Board;
const chips = (...labels: string[]) => labels.map((label) => ({ label }));

// Doodle's question box, the rules it keeps and what is kept of it.

test("one question per answer: the same one again is not asked twice, another is refused", () => {
  const talk = { messages: [], after: [] } as unknown as Talk;
  const asking = new Asking({
    store: () => ({ board: () => none, card: () => null }) as never,
    talk: () => talk,
    onChange: () => undefined,
    point: () => undefined,
  });
  const row = (question: string) => ({
    kind: "answers" as const,
    question,
    chips: chips("Two names per line", "The dropdown itself"),
  });
  assert.equal(asking.ask("X-2", row("Which part of the row?")), ASK_SHOWN);
  assert.match(ASK_SHOWN, /no visible output/);
  // Reworded, same answers: still the same question (Coval X-2).
  assert.equal(
    asking.ask("X-2", row("Which part of the line row?")),
    ASKED_ALREADY,
  );
  assert.throws(
    () =>
      asking.ask("X-2", {
        kind: "ready",
        lines: ["Rows stack on phones", "Names stay on one line"],
      }),
    new RegExp(ONE_PER_ANSWER.slice(0, 20)),
  );
});

test("the question comes last: board and plan changes after it in the same answer are refused", () => {
  const talk = { messages: [], after: [] } as unknown as Talk;
  const asking = new Asking({
    store: () => ({ board: () => none, card: () => null }) as never,
    talk: () => talk,
    onChange: () => undefined,
    point: () => undefined,
  });
  asking.notAfterAsk("X-2");
  asking.ask("X-2", {
    kind: "answers",
    question: "Who?",
    chips: chips("A", "B"),
  });
  assert.throws(() => {
    asking.notAfterAsk("X-2");
  }, /the question comes last/);
  asking.turnEnded("X-2", false);
  asking.notAfterAsk("X-2");
});

test("conversation.md keeps the question with Doodle's message, and the usage log what was shown and picked", () => {
  const ask = {
    id: "ask-1",
    kind: "answers" as const,
    question: "Who?",
    chips: chips("Owners", "Staff"),
  };
  const talk = {
    session: null,
    messages: [{ from: "kobold" as const, text: "Who is it for?", ask }],
  };
  const text = talkText(talk);
  assert.match(text, /^\*\*Kobold:\*\* <!-- ask: \{/);
  assert.deepEqual(talkFrom(text).messages[0], talk.messages[0]);
  assert.deepEqual(
    conversationEvents({ session: null, messages: [] }, talk).map(
      (one) => one.event,
    ),
    ["kobold-said", "ask-shown"],
  );
  assert.deepEqual(askAnsweredEvent(ask, { picked: ["Owners"] }), {
    event: "ask-answered",
    ask: "ask-1",
    kind: "answers",
    picked: ["Owners"],
  });
  assert.deepEqual(askAnsweredEvent(ask, { own: true }), {
    event: "ask-answered",
    ask: "ask-1",
    kind: "answers",
    own: true,
  });
});

test("Doodle's guide: each question is asked once, a tap or an interactive sketch", () => {
  const coach = readFileSync(
    join(guidesFolder, "exploration-coach.md"),
    "utf8",
  ).replace(/\s+/g, " ");
  assert.match(coach, /\*\*Ask each question once,\*\* one open at a time/);
  assert.match(coach, /A tap answers it .*: `answers`/);
  assert.match(coach, /It takes more .*: `sketch`, answered only in the/);
  assert.match(coach, /not in your words/);
});
