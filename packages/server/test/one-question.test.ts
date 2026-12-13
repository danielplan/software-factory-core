import assert from "node:assert/strict";
import { test } from "node:test";

import type { KobbleStore } from "@software-factory/core";

import type { Talk } from "../src/coach/talk.ts";
import { ASK_SHOWN, Asking } from "../src/extensions/explorations/asks.ts";

// One question waits for the team at a time, in one place: a question in
// the chat, a choice or ways on the board; and what the team will get waits
// until they tried the prototype.

const chips = (...labels: string[]) => labels.map((label) => ({ label }));

test("one question waits at a time: none in the chat while a choice waits on the board, no choice while a question waits", () => {
  const choice = {
    id: "choice-1",
    kind: "choice",
    title: "Where the overview gets its projects",
    options: [],
    chosen: null as string | null,
  };
  const talk = { messages: [], after: [] } as unknown as Talk;
  const asking = new Asking({
    store: () =>
      ({
        board: () => ({ things: [choice], links: [] }),
      }) as unknown as KobbleStore,
    talk: () => talk,
    onChange: () => undefined,
  });
  const question = {
    kind: "answers" as const,
    question: "Which way comes closest?",
    chips: chips("The list", "The cards"),
  };
  assert.throws(
    () => asking.ask("X-6", question),
    /Where the overview gets its projects.*still waiting/,
  );
  choice.chosen = "B";
  assert.equal(asking.ask("X-6", question), ASK_SHOWN);
  assert.throws(() => {
    asking.noQuestionWaiting("X-6");
  }, /already waits/);
  asking.turnEnded("X-6", false);
  asking.noQuestionWaiting("X-6");
});

test("what the team will get is not shown before they tried a prototype, when the change has screens", () => {
  const sketch = {
    id: "drawing-1",
    kind: "drawing",
    title: "Mail card",
    drawing: { form: "screen", screen: "Settings", parts: [] },
  };
  const things: unknown[] = [sketch];
  const talk = { messages: [], after: [] } as unknown as Talk;
  const asking = new Asking({
    store: () =>
      ({
        board: () => ({ things, links: [] }),
        card: () => null,
      }) as unknown as KobbleStore,
    talk: () => talk,
    onChange: () => undefined,
  });
  assert.throws(
    () => asking.result("X-9", ["You connect your own mailbox."]),
    /tried a prototype/,
  );
  things.push({ id: "prototype-1", kind: "prototype" });
  // With a prototype, it is refused only for its own reasons (no plan).
  assert.throws(
    () => asking.result("X-9", ["You connect your own mailbox."]),
    (error: Error) => !/tried a prototype/.test(error.message),
  );
});
