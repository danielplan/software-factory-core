import assert from "node:assert/strict";
import { test } from "node:test";

import { agreeRoutes } from "../src/extensions/explorations/agree.ts";
import { goalQuestion } from "../src/extensions/explorations/ideas.ts";
import { answerOf } from "../src/extensions/factory/builder/answer.ts";
import { readQuestion } from "../src/extensions/factory/builder/ask.ts";
import { exploreQuestion } from "../src/extensions/factory/builder/goal-question.ts";
import { acme } from "./sort-fixture.ts";

// When the goal itself is the question, a card goes to Explore with it, and
// agreeing there puts the goal on the same card.

const asked = (aboutGoal: boolean) =>
  answerOf(
    {
      word: "ask",
      ask: {
        ...readQuestion(
          "Should the basket stay after signing out?\n\nIt is cleared on purpose: a shared computer.\n\n1. Keep clearing it\n   Nothing changes.\n2. Keep it\n   The next person sees it.",
          "decide",
        ),
        ...(aboutGoal ? { goal: true as const } : {}),
      },
    },
    "/copy",
    44,
  ).text;

const CARD = { number: 44, title: "The basket is lost" };

test("a question about the goal opens one exploration per card", () => {
  const { store } = acme();
  const ideas = {
    question: (one: Parameters<typeof goalQuestion>[1]) =>
      goalQuestion(store, one),
  };
  const before = store.all("explorations").length;
  const text = exploreQuestion(ideas, CARD, asked(true));
  assert.match(text, /waits in Explore as X-\d+/);
  exploreQuestion(ideas, CARD, asked(true));
  const made = store.all("explorations").slice(before);
  assert.equal(made.length, 1);
  assert.deepEqual(made[0]?.question, {
    card: 44,
    ask: "Should the basket stay after signing out?",
    found: "It is cleared on purpose: a shared computer.",
    suggested: "Keep clearing it\n\nNothing changes.",
  });
});

test("a question about how to build stays on the card", () => {
  const ideas = {
    question: () => assert.fail("nothing to explore"),
  };
  const text = asked(false);
  assert.equal(exploreQuestion(ideas, CARD, text), text);
});

test("agreeing answers the card with the goal and closes the exploration", async () => {
  const { store } = acme();
  const { id } = goalQuestion(store, {
    ...CARD,
    card: CARD.number,
    ask: "Keep it?",
    found: "Cleared on purpose.",
    suggested: "No.",
  });
  const answered: [number, string][] = [];
  const routes = agreeRoutes({
    store: () => store,
    work: () => ({
      answer: (number, said) => {
        answered.push([number, said]);
        return Promise.resolve();
      },
    }),
    changed: () => undefined,
  });
  const agree = routes["POST /api/kobble/explorations/agree"];
  assert.ok(agree);
  const url = new URL("https://kobble");
  await assert.rejects(
    async () => await agree({ id, goal: " " }, url),
    /agree on/,
  );
  await agree({ id, goal: "Keep clearing it." }, url);
  assert.deepEqual(answered, [
    [44, `The goal, agreed in Explore (${id}):\n\nKeep clearing it.`],
  ]);
  const done = store.get("explorations", id);
  assert.ok(done);
  assert.equal(done.status, "handed-off");
  assert.equal(done.work, 44);
  await assert.rejects(
    async () => await agree({ id, goal: "Again." }, url),
    /no question/,
  );
});
