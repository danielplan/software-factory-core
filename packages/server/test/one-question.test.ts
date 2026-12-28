import assert from "node:assert/strict";
import { test } from "node:test";

import type { KobbleStore } from "@software-factory/core";

import type { Talk } from "../src/coach/talk.ts";
import { ASK_SHOWN, Asking } from "../src/extensions/explorations/asks.ts";

// One question waits for the team at a time, in one place: a question in
// the chat, a choice or ways on the board.

const chips = (...labels: string[]) => labels.map((label) => ({ label }));

test("one question waits at a time in the chat; an open choice of before holds nothing", () => {
  const choice = {
    id: "choice-1",
    kind: "choice",
    title: "Where the overview gets its projects",
    options: [],
    chosen: null,
  };
  const talk = { messages: [], after: [] } as unknown as Talk;
  const asking = new Asking({
    store: () =>
      ({
        board: () => ({ things: [choice], links: [] }),
      }) as unknown as KobbleStore,
    talk: () => talk,
    onChange: () => undefined,
    point: () => undefined,
  });
  const question = {
    kind: "answers" as const,
    question: "Which way comes closest?",
    chips: chips("The list", "The cards"),
  };
  assert.equal(asking.ask("X-6", question), ASK_SHOWN);
  assert.throws(() => {
    asking.noQuestionWaiting("X-6");
  }, /already waits/);
  asking.turnEnded("X-6", false);
  asking.noQuestionWaiting("X-6");
});

test("once the team said something, the open question holds nothing up; it folds when Doodle says so", () => {
  const ask = {
    id: "ask-1",
    kind: "answers",
    question: "Which way?",
    chips: chips("The list", "The cards"),
  };
  const messages: Record<string, unknown>[] = [
    { from: "coach", text: "", ask },
  ];
  const talk = {
    messages,
    after: [],
    rewrite: (
      which: (one: unknown) => boolean,
      change: (one: unknown) => Record<string, unknown>,
    ) => {
      const at = messages.findLastIndex(which);
      messages[at] = change(messages[at]);
      return true;
    },
  } as unknown as Talk;
  const asking = new Asking({
    store: () =>
      ({
        root: "",
        board: () => ({ things: [], links: [] }),
      }) as unknown as KobbleStore,
    talk: () => talk,
    onChange: () => undefined,
    point: () => undefined,
  });
  // Nothing said yet: it waits, and Doodle cannot call it answered.
  assert.throws(() => {
    asking.refuseOpenQuestion("X-6");
  }, /still waiting/);
  assert.throws(
    () => asking.ask("X-6", { kind: "answered" }),
    /said nothing since/,
  );
  messages.push({ from: "owner", text: "Why those two?" });
  assert.equal(asking.waiting("X-6"), false);
  assert.equal(asking.open("X-6")?.id, "ask-1");
  asking.noQuestionWaiting("X-6");
});
