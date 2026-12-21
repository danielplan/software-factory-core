import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board } from "@software-factory/core";

import {
  askOf,
  READY_SHOWN,
  readyOf,
} from "../src/extensions/explorations/asks.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// Doodle's question box in the chat (decision 0029): a question with two or
// three short answers to tap, or what they'll get (ready), under its message.
// A tap is sent as the person's own message, folds the question and can't
// be repeated; writing something else folds it as answered in their own
// words; it all survives a reload.

const none = { things: [], links: [] } as unknown as Board;
const openChoice = {
  things: [
    {
      id: "choice-1",
      kind: "choice",
      agreed: false,
      place: null,
      by: "kobold",
      title: "How?",
      options: [],
      chosen: null,
    },
  ],
  links: [],
} as unknown as Board;

const chips = (...labels: string[]) => labels.map((label) => ({ label }));

test("a question has two or three short, different answers", () => {
  const asked = askOf(
    {
      kind: "answers",
      question: " Who is it for? ",
      about: "Who it's for",
      chips: [
        { label: "Owners", line: " the shop's owner ", icon: "person" },
        { label: "Staff" },
      ],
    },
    none,
  );
  assert.equal(asked.kind, "answers");
  assert.match(asked.id, /^ask-/);
  assert.deepEqual(asked, {
    id: asked.id,
    kind: "answers",
    question: "Who is it for?",
    about: "Who it's for",
    chips: [
      { label: "Owners", line: "the shop's owner", icon: "person" },
      { label: "Staff" },
    ],
  });
  const refused = (more: object) => () =>
    askOf({ kind: "answers", question: "Who?", ...more }, none);
  assert.throws(refused({ chips: chips("One") }), /2 to 3 short answers/);
  assert.throws(
    refused({ chips: chips("A", "B", "C", "D") }),
    /2 to 3 short answers/,
  );
  assert.throws(refused({ chips: chips("A", "A") }), /each answer different/);
  assert.throws(refused({ chips: chips("", "B") }), /each answer/);
  // Any length: a long tap label and a long line are taken whole.
  const long = askOf(
    {
      kind: "answers",
      question: "Who?",
      chips: [
        { label: "x".repeat(200), line: "y".repeat(300) },
        { label: "B" },
      ],
    },
    none,
  );
  assert.ok(long.kind === "answers");
  const [chip] = long.chips;
  assert.ok(chip);
  assert.equal(chip.label.length, 200);
  assert.equal(chip.line?.length, 300);
  assert.throws(
    () => askOf({ kind: "answers", chips: chips("A", "B") }, none),
    /say the question/,
  );
});

test("ready shows what they'll get in two to four lines, and is refused while a choice is open", () => {
  const lines = ["Staff mark an order ready", "The customer gets a text"];
  const ready = readyOf(lines, none);
  assert.deepEqual({ ...ready, id: "" }, { id: "", kind: "ready", lines });
  assert.match(READY_SHOWN, /Hand off and Change something/);
  assert.throws(
    () => readyOf(lines, openChoice),
    /choice-1 is still open: the team decides it on the board first/,
  );
  assert.throws(() => readyOf(["One line"], none), /2 to 4 lines/);
  assert.throws(() => readyOf(["a", "b", "c", "d", "e"], none), /2 to 4 lines/);
  assert.deepEqual(readyOf(["a", "x".repeat(500)], none).kind, "ready");
});

test("Doodle asks with chips under its message; a tap is the person's message, folds it and cannot be repeated; it survives a reload", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "ask",
          {
            kind: "answers",
            question: "What should be better?",
            about: "Better",
            chips: [
              { label: "When to refill", line: "see it at a glance" },
              { label: "Clearer numbers" },
            ],
          },
        ],
      ],
      reply: "What should be better, and for whom?",
    },
    { calls: [], reply: "Got it." },
  ]);
  try {
    await factory.press("/say", { id: "X-3", text: "More useful data" });
    const asked = await factory.settled("X-3");
    const doodle = asked.talk.messages.at(-1)!;
    assert.equal(doodle.from, "kobold");
    // The words written after the question were dropped: the question is
    // the last thing, and it stands alone.
    assert.equal(doodle.text, "<!-- step: ask -->\n\nWhat should be better?");
    const ask = doodle.ask;
    assert.ok(ask?.kind === "answers");
    assert.equal(ask.chips.length, 2);
    assert.match(
      factory.answers[0]?.[0] ?? "",
      /Do not list the answers in your words/,
    );
    // Kept with the conversation: a reload shows it, still open.
    const kept = factory.store.conversation("X-3").messages.at(-1)!;
    assert.equal(kept.ask?.id, ask.id);
    assert.equal(kept.ask.answered, undefined);
    // A pick that is not one of its answers, or two of one, is refused.
    const wrong = await factory.press("/answer", {
      id: "X-3",
      ask: ask.id,
      picked: ["Something else"],
      text: "Better: Something else",
    });
    assert.equal(wrong.status, 409);
    const two = await factory.press("/answer", {
      id: "X-3",
      ask: ask.id,
      picked: ["When to refill", "Clearer numbers"],
      text: "Better: both",
    });
    assert.equal(two.status, 409);
    const tap = await factory.press("/answer", {
      id: "X-3",
      ask: ask.id,
      picked: ["When to refill"],
      text: "Better: When to refill",
    });
    assert.equal(tap.status, 200);
    const answered = await factory.settled("X-3");
    const said = answered.talk.messages.map((one) => [one.from, one.text]);
    assert.deepEqual(said.slice(-2), [
      ["you", "Better: When to refill"],
      ["kobold", "Got it."],
    ]);
    assert.equal(factory.seen.at(-1)?.prompt.startsWith("Better: When"), true);
    const folded = answered.talk.messages.find((one) => one.ask?.id === ask.id);
    assert.deepEqual(folded?.ask?.answered, { picked: ["When to refill"] });
    const again = await factory.press("/answer", {
      id: "X-3",
      ask: ask.id,
      picked: ["Clearer numbers"],
      text: "Better: Clearer numbers",
    });
    assert.equal(again.status, 409);
    assert.match(String(again.body["error"]), /answered already/);
    // conversation.md keeps it as plain words, the question with it.
    const reread = factory.store.conversation("X-3");
    assert.deepEqual(
      reread.messages.find((one) => one.ask?.id === ask.id)?.ask?.answered,
      { picked: ["When to refill"] },
    );
  } finally {
    await factory.close();
  }
});

test("writing something else folds an open question as answered in their own words", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "ask",
          {
            kind: "answers",
            question: "Who is it for?",
            chips: chips("Owners", "Staff"),
          },
        ],
      ],
      reply: "",
    },
    { calls: [], reply: "Thanks." },
  ]);
  try {
    await factory.press("/say", { id: "X-3", text: "An idea" });
    const asked = await factory.settled("X-3");
    // Nothing said beside it: the question is its words.
    const doodle = asked.talk.messages.at(-1)!;
    assert.equal(doodle.text, "<!-- step: ask -->\n\nWho is it for?");
    const id = doodle.ask?.id ?? "";
    await factory.press("/say", { id: "X-3", text: "The drivers, really" });
    const after = await factory.settled("X-3");
    const folded = after.talk.messages.find((one) => one.ask?.id === id);
    assert.deepEqual(folded?.ask?.answered, { own: true });
    const late = await factory.press("/answer", {
      id: "X-3",
      ask: id,
      picked: ["Owners"],
      text: "Owners",
    });
    assert.equal(late.status, 409);
  } finally {
    await factory.close();
  }
});

test("Hand off on a ready card is a yes; nothing else answers it", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "ask",
          {
            kind: "ready",
            lines: ["Bruno sees when to refill", "A text goes out at 20 %"],
          },
        ],
      ],
      reply: "That is what you get.",
    },
    { calls: [], reply: "Handing it off." },
  ]);
  try {
    await factory.press("/say", { id: "X-3", text: "Fuel" });
    const asked = await factory.settled("X-3");
    const ask = asked.talk.messages.at(-1)?.ask;
    assert.ok(ask?.kind === "ready");
    assert.deepEqual(ask.lines, [
      "Bruno sees when to refill",
      "A text goes out at 20 %",
    ]);
    const no = await factory.press("/answer", {
      id: "X-3",
      ask: ask.id,
      picked: ["no"],
      text: "No",
    });
    assert.equal(no.status, 409);
    const yes = await factory.press("/answer", {
      id: "X-3",
      ask: ask.id,
      picked: ["yes"],
      text: "Hand it off.",
    });
    assert.equal(yes.status, 200);
    const agreed = await factory.settled("X-3");
    const folded = agreed.talk.messages.find((one) => one.ask?.id === ask.id);
    assert.deepEqual(folded?.ask?.answered, { picked: ["yes"] });
    assert.equal(agreed.talk.messages.at(-2)?.text, "Hand it off.");
  } finally {
    await factory.close();
  }
});

test("a turn that fails drops its question; a refused one is not shown", async () => {
  const factory = await explorationsFactory([
    {
      calls: [["ask", { kind: "answers", question: "Who?", chips: [] }]],
      reply: "Who is it for?",
    },
  ]);
  try {
    await factory.press("/say", { id: "X-3", text: "An idea" });
    const page = await factory.settled("X-3");
    assert.match(factory.answers[0]?.[0] ?? "", /2 to 3 short answers/);
    assert.equal(page.talk.messages.at(-1)?.ask, undefined);
  } finally {
    await factory.close();
  }
});

test("a long answer still reads on the page", async () => {
  const { askSchema } = await import("@software-factory/core");
  const parsed = askSchema.safeParse({
    id: "ask-1",
    kind: "answers",
    question: "What happens?",
    chips: [{ label: "x".repeat(200), line: "y".repeat(300) }, { label: "B" }],
  });
  assert.ok(parsed.success);
});
