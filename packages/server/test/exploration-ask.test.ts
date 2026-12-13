import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import type { KobbleStore } from "@software-factory/core";
import { guidesFolder } from "@software-factory/skills";

import { talkFrom, talkText } from "../../core/src/kobble/conversation.ts";
import {
  ASK_LIMITS,
  ASK_SHOWN,
  ASKED_ALREADY,
  Asking,
  askOf,
} from "../src/extensions/explorations/asks.ts";
import {
  askAnsweredEvent,
  conversationEvents,
} from "../src/kobble/usage-log.ts";
import type { Talk } from "../src/coach/talk.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// Doodle's quick questions in the chat (decision 0029): a question with a
// few short answers to tap, or a statement to confirm, under its message.
// A tap is sent as the person's own message, folds the question and can't
// be repeated; writing something else folds it as answered in their own
// words; it all survives a reload.

const chips = (...labels: string[]) => labels.map((label) => ({ label }));

test("a quick question has two to four short, different answers", () => {
  const asked = askOf({
    kind: "answers",
    question: " Who is it for? ",
    about: "Who it's for",
    chips: [
      { label: "Owners", line: " the shop's owner ", icon: "person" },
      { label: "Staff" },
    ],
  });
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
    askOf({ kind: "answers", question: "Who?", ...more });
  assert.throws(refused({ chips: chips("One") }), /2 to 4 short answers/);
  assert.throws(
    refused({ chips: chips("A", "B", "C", "D", "E") }),
    /2 to 4 short answers/,
  );
  assert.throws(
    refused({ chips: chips("x".repeat(ASK_LIMITS.label + 1), "B") }),
    /at most 40 letters/,
  );
  assert.throws(refused({ chips: chips("A", "A") }), /each answer different/);
  assert.throws(
    refused({ chips: [{ label: "A", line: "y".repeat(81) }, { label: "B" }] }),
    /line at most 80/,
  );
  assert.throws(
    () => askOf({ kind: "answers", chips: chips("A", "B") }),
    /say the question/,
  );
});

test("the same question twice in one turn is not asked again; a different one takes its place", () => {
  const talk = { messages: [], after: [] } as unknown as Talk;
  const asking = new Asking({
    store: () =>
      ({ board: () => ({ things: [], links: [] }) }) as unknown as KobbleStore,
    talk: () => talk,
    onChange: () => undefined,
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
  assert.equal(
    asking.ask("X-2", { kind: "confirm", statement: "Rows stack on phones" }),
    ASK_SHOWN,
  );
});

test("a statement to confirm says what is confirmed", () => {
  assert.throws(() => askOf({ kind: "confirm" }), /say what they confirm/);
  const ask = askOf({ kind: "confirm", statement: " Bruno pays monthly " });
  assert.deepEqual(
    { ...ask, id: "" },
    { id: "", kind: "confirm", statement: "Bruno pays monthly" },
  );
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
    assert.match(doodle.text, /^<!-- step: ask -->\s+What/);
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

test("Yes, that's it confirms a statement; nothing else does", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "ask",
          {
            kind: "confirm",
            statement: "Bruno sees at a glance when to refill",
          },
        ],
      ],
      reply: "Is this right?",
    },
    { calls: [], reply: "Good: I'll draw it." },
  ]);
  try {
    await factory.press("/say", { id: "X-3", text: "Fuel" });
    const asked = await factory.settled("X-3");
    const ask = asked.talk.messages.at(-1)?.ask;
    assert.ok(ask?.kind === "confirm");
    assert.equal(ask.statement, "Bruno sees at a glance when to refill");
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
      text: "Yes, that's it",
    });
    assert.equal(yes.status, 200);
    const agreed = await factory.settled("X-3");
    const folded = agreed.talk.messages.find((one) => one.ask?.id === ask.id);
    assert.deepEqual(folded?.ask?.answered, { picked: ["yes"] });
    assert.equal(agreed.talk.messages.at(-2)?.text, "Yes, that's it");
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
    assert.match(factory.answers[0]?.[0] ?? "", /2 to 4 short answers/);
    assert.equal(page.talk.messages.at(-1)?.ask, undefined);
  } finally {
    await factory.close();
  }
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

test("Doodle's guide: every question is asked in one place, the board or the question box", () => {
  const coach = readFileSync(
    join(guidesFolder, "exploration-coach.md"),
    "utf8",
  );
  assert.match(coach, /## Chat or board/);
  assert.match(coach, /Every question is asked in one place, never in both/);
  assert.match(coach, /\*\*In the chat's question box\*\* \(`ask`\)/);
  assert.match(coach, /\*\*Never a decision out of the blue\*\*/);
  assert.match(coach, /Never write\s+answers\s+to\s+pick\s+as\s+text/);
  assert.doesNotMatch(coach, /as a short list the team can pick from/);
  assert.match(coach, /never ask the\s+same question again/);
});
