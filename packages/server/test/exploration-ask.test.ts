import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board } from "@software-factory/core";

import { askOf, readyOf } from "../src/extensions/explorations/ask-of.ts";
import { READY_SHOWN } from "../src/extensions/explorations/asks.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// Doodle's question box in the chat (decision 0029): a question with two or
// three short answers to tap, or what they'll get (ready), under its message.
// A tap is sent as the person's own message, folds the question and can't
// be repeated; a question stays open while the person asks something else,
// until Doodle asks another or says their words answered it; it all survives
// a reload.

const none = { things: [], links: [] } as unknown as Board;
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

test("ready shows what they'll get in two to four lines", () => {
  const lines = ["Staff mark an order ready", "The customer gets a text"];
  const ready = readyOf(lines);
  assert.deepEqual({ ...ready, id: "" }, { id: "", kind: "ready", lines });
  assert.match(READY_SHOWN, /Hand off and Change something/);
  assert.throws(() => readyOf(["One line"]), /2 to 4 lines/);
  assert.throws(() => readyOf(["a", "b", "c", "d", "e"]), /2 to 4 lines/);
  assert.deepEqual(readyOf(["a", "x".repeat(500)]).kind, "ready");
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
    // Its words stay, above the box.
    assert.equal(
      doodle.text,
      "<!-- step: ask -->\n\nWhat should be better, and for whom?",
    );
    const ask = doodle.ask;
    assert.ok(ask?.kind === "answers");
    assert.equal(ask.chips.length, 2);
    assert.match(
      factory.answers[0]?.[0] ?? "",
      /don't list the answers in your words/,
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

const who = {
  kind: "answers",
  question: "Who is it for?",
  chips: chips("Owners", "Staff"),
};

test("a question stays open while they ask something back, and is not shown twice", async () => {
  const factory = await explorationsFactory([
    { calls: [["ask", who]], reply: "" },
    { calls: [["ask", who]], reply: "The people you invite." },
    { calls: [["ask", { kind: "answered" }]], reply: "Drivers, then." },
  ]);
  try {
    await factory.press("/say", { id: "X-3", text: "An idea" });
    const asked = await factory.settled("X-3");
    // Nothing said beside it: the box stands alone.
    const doodle = asked.talk.messages.at(-1)!;
    assert.equal(doodle.text, "<!-- step: ask -->");
    const id = doodle.ask?.id ?? "";
    await factory.press("/say", { id: "X-3", text: "Who can that be?" });
    const back = await factory.settled("X-3");
    assert.match(
      factory.seen.at(-1)?.prompt ?? "",
      /Still open under your earlier message: “Who is it for\?”/,
    );
    assert.match(factory.answers[1]?.[0] ?? "", /shown already/);
    assert.equal(back.talk.messages.filter((one) => one.ask).length, 1);
    const open = back.talk.messages.find((one) => one.ask?.id === id);
    assert.equal(open?.ask?.answered, undefined);
    assert.equal(
      back.talk.messages.at(-1)?.text,
      "<!-- step: ask -->\n\nThe people you invite.",
    );
    // Their words answered it, and nothing new is asked.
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

test("another question takes the open one's place; what they'll get folds with their words", async () => {
  const factory = await explorationsFactory([
    { calls: [["ask", who]], reply: "" },
    {
      calls: [["ask", { ...who, question: "Which of them first?" }]],
      reply: "Then staff.",
    },
    {
      calls: [["ask", { kind: "ready", lines: ["A list", "A button"] }]],
      reply: "",
    },
    { calls: [], reply: "Changed." },
  ]);
  try {
    for (const text of ["An idea", "Staff, mostly", "All good"]) {
      await factory.press("/say", { id: "X-3", text });
      await factory.settled("X-3");
    }
    await factory.press("/say", { id: "X-3", text: "Drop the button" });
    const after = await factory.settled("X-3");
    const asks = after.talk.messages.flatMap((one) => one.ask ?? []);
    assert.deepEqual(
      asks.map((ask) => [ask.kind, ask.answered]),
      [
        ["answers", { own: true }],
        ["answers", { own: true }],
        ["ready", { own: true }],
      ],
    );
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
