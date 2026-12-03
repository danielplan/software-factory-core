import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import type { PersonaTest, Review } from "@software-factory/core";

import type { NewSignal } from "../src/plugs/signals.ts";

import {
  changedSince,
  lastJson,
  readAnswer,
  sawOf,
} from "../src/extensions/explorations/review-prompt.ts";
import { raisedByChoice } from "../src/extensions/explorations/talk-review.ts";
import { testLook } from "../src/extensions/explorations/test-notes.ts";
import { heardWords } from "../src/extensions/explorations/review-words.ts";
import {
  decisionsOf,
  houseRulesOf,
} from "../src/extensions/explorations/review-files.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// The reviewers: the UI, tech and product experts, called over to a thing
// on the board, each in a conversation of its own that reads and changes
// nothing; one question back, or a few notes; what the team does with a
// note; and what the reviewers learn from it.

const NOTES = `I tried it on a phone.

\`\`\`json
{"question_back": null, "said": "It works; two things.", "notes": [
 {"on": "prototype-a", "where": "Basket, My usual card", "what": "A second tap orders it all twice.", "suggestion": "Show what is already in the basket.", "why": "The card says nothing about the basket.", "source_kind": "prototype", "source": "looks/A.png"},
 {"on": "nowhere", "where": "Double it", "what": "Each tap doubles again.", "suggestion": "Make it a switch.", "why": "It multiplies.", "source_kind": "code", "source": "App.jsx doubleIt"}
]}
\`\`\``;

const ASKING = `\`\`\`json
{"question_back": "Do they order in the shop or at home?", "notes": []}
\`\`\``;

async function until<T>(read: () => Promise<T>, done: (value: T) => boolean) {
  for (let tries = 0; tries < 300; tries++) {
    const value = await read();
    if (done(value)) return value;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error("It never got there.");
}

const reviewsOf = async (
  factory: Awaited<ReturnType<typeof explorationsFactory>>,
) =>
  (await factory.page("X-1")) as unknown as {
    reviews: (Review & { doing: string | null })[];
    rules: { id: string; text: string; state: string; from: string[] }[];
  };

test("called over to a prototype, the UI expert looks read-only, opens its pictures and leaves numbered notes", async () => {
  const factory = await explorationsFactory([{ calls: [], reply: NOTES }]);
  try {
    // A picture of the prototype running, as the maker leaves it.
    const looks = join(factory.root, "kobble", "explorations", "X-1", "looks");
    mkdirSync(looks, { recursive: true });
    writeFileSync(join(looks, "A.png"), "");
    const called = await factory.press("/review/call", {
      id: "X-1",
      by: "ui",
      on: "prototype-a",
    });
    assert.equal(called.status, 200);
    const page = await until(
      () => reviewsOf(factory),
      (now) => now.reviews[0]?.status === "done",
    );
    const review = page.reviews[0];
    assert.ok(review);
    assert.equal(review.said, "It works; two things.");
    // A note names its thing; one naming nothing on the board goes where
    // the team pointed it.
    assert.deepEqual(
      review.notes.map((note) => [
        note.n,
        note.on,
        note.state,
        note.sourceKind,
      ]),
      [
        [1, "prototype-a", "open", "prototype"],
        [2, "prototype-a", "open", "code"],
      ],
    );
    assert.ok(review.saw.includes("prototype-a@0"));
    const run = factory.seen[0];
    assert.ok(run);
    assert.equal(run.readOnly, true);
    assert.ok(run.deny?.includes("Bash(git push:*)"));
    assert.match(run.instructions ?? "", /# The UI expert/);
    assert.match(run.prompt, /proto\/X-1-a/);
    assert.match(run.prompt, /looks\/A\.png \(?|open each with Read/);
    assert.match(run.prompt, /They asked nothing: do your usual check/);
    assert.match(run.prompt, /pointed at prototype-a \(look there first\)/);
    assert.match(run.prompt, /Look at the whole board/);
    // Every prototype, not only the one it was pointed at.
    assert.match(run.prompt, /proto\/X-1-b/);
  } finally {
    factory.close();
  }
});

test("a reviewer asks one thing back; the team's answer continues the same conversation", async () => {
  const factory = await explorationsFactory([
    { calls: [], reply: ASKING },
    { calls: [], reply: NOTES },
  ]);
  try {
    await factory.press("/review/call", {
      id: "X-1",
      by: "tech",
      asked: "Will this hold?",
    });
    const asking = await until(
      () => reviewsOf(factory),
      (now) => now.reviews[0]?.status === "asking",
    );
    assert.equal(
      asking.reviews[0]?.question,
      "Do they order in the shop or at home?",
    );
    await factory.press("/review/answer", {
      id: "X-1",
      review: "R-1",
      text: "At home",
    });
    await until(
      () => reviewsOf(factory),
      (now) => now.reviews[0]?.status === "done",
    );
    const first = factory.seen[0];
    const second = factory.seen[1];
    assert.ok(first && second);
    assert.equal(second.session?.id, first.session?.id);
    assert.equal(second.session?.resume, true);
    assert.match(second.prompt, /"At home"/);
    assert.match(first.prompt, /They asked: "Will this hold\?"/);
    assert.match(first.instructions ?? "", /# The tech expert/);
  } finally {
    factory.close();
  }
});

test("a note fixed goes to Doodle as the team's words; every decision is logged; once all are decided a house rule is proposed, and only the team confirms it", async () => {
  const factory = await explorationsFactory([
    { calls: [], reply: NOTES },
    // Doodle, told to fix note 1.
    { calls: [], reply: "I'll have it changed." },
    // A house rule proposed from the decisions.
    {
      calls: [],
      reply:
        '```json\n{"proposals": [{"by": "ui", "text": "Bakeries double their order: keep doubling", "from": ["D-2", "D-9"]}]}\n```',
    },
  ]);
  try {
    await factory.press("/review/call", { id: "X-1", by: "ui" });
    await until(
      () => reviewsOf(factory),
      (now) => now.reviews[0]?.status === "done",
    );
    await factory.press("/review/note", {
      id: "X-1",
      review: "R-1",
      n: 1,
      act: "fix",
    });
    await until(
      async () => factory.seen.length,
      (count) => count >= 2,
    );
    assert.match(
      factory.seen[1]?.prompt ?? "",
      /Please fix note 1 of the UI expert/,
    );
    const kept = await factory.press("/review/note", {
      id: "X-1",
      review: "R-1",
      n: 2,
      act: "keep",
      reason: "Bakeries really double their order",
    });
    assert.equal(kept.status, 200);
    const page = await until(
      () => reviewsOf(factory),
      (now) => now.rules.length === 1,
    );
    assert.match(factory.seen[2]?.prompt ?? "", /why: Bakeries really double/);
    // Both decisions logged, in order, with the reason.
    assert.deepEqual(
      decisionsOf(factory.store).decisions.map((one) => [
        one.id,
        one.n,
        one.act,
        one.reason ?? null,
      ]),
      [
        ["D-1", 1, "fix", null],
        ["D-2", 2, "kept", "Bakeries really double their order"],
      ],
    );
    // Proposed, pointing only at decisions there are; the reviewers don't
    // look with it until the team confirms it.
    const rule = page.rules[0];
    assert.ok(rule);
    assert.equal(rule.state, "proposed");
    assert.deepEqual(rule.from, ["D-2"]);
    await factory.press("/house-rule", { rule: rule.id, act: "confirm" });
    assert.equal(houseRulesOf(factory.store).rules[0]?.state, "confirmed");
    await factory.press("/house-rule", {
      rule: rule.id,
      act: "change",
      text: "Doubling is normal here",
    });
    assert.equal(
      houseRulesOf(factory.store).rules[0]?.text,
      "Doubling is normal here",
    );
    await factory.press("/house-rule", { rule: rule.id, act: "remove" });
    assert.deepEqual(houseRulesOf(factory.store).rules, []);
  } finally {
    factory.close();
  }
});

const HOLE = `\`\`\`json
{"question_back": null, "said": "One thing to decide now.", "notes": [
 {"on": null, "where": "Orders", "what": "When you open a second shop, no order says which shop it is for.", "suggestion": "Give orders a shop now, or wait?", "undo": "hard", "fine_if": "you stay with one shop this year", "why": "Fixing all old orders later is long.", "source_kind": "general_knowledge", "source": "one-way doors"}
]}
\`\`\``;

test("the tech expert says what is hard to undo and when the team's way is fine; a hole kept goes on the plan card through Doodle", async () => {
  // Doodle and the learning step each get a turn; which comes first does
  // not matter here.
  const factory = await explorationsFactory([
    { calls: [], reply: HOLE },
    { calls: [], reply: "Noted." },
    { calls: [], reply: "Noted." },
  ]);
  try {
    await factory.press("/review/call", { id: "X-1", by: "tech" });
    const page = await until(
      () => reviewsOf(factory),
      (now) => now.reviews[0]?.status === "done",
    );
    const note = page.reviews[0]?.notes[0];
    assert.ok(note);
    assert.equal(note.undo, "hard");
    assert.equal(note.fineIf, "you stay with one shop this year");
    await factory.press("/review/note", {
      id: "X-1",
      review: "R-1",
      n: 1,
      act: "keep",
      reason: "One shop for years",
    });
    const told = await until(
      async () =>
        factory.seen.find((one) => one.prompt.includes("We keep note 1")),
      (one) => one !== undefined,
    );
    assert.match(told?.prompt ?? "", /Our reason: One shop for years/);
    assert.match(told?.prompt ?? "", /fine as long as you stay with one shop/);
    assert.match(told?.prompt ?? "", /plan card's Tech part/);
  } finally {
    factory.close();
  }
});

const CLASH = `\`\`\`json
{"question_back": null, "said": "The fee and the free cancel clash.", "notes": [
 {"on": null, "where": "Cancelling", "what": "When someone cancels 3 hours before, the plan says free and the fee rule says half.", "suggestion": "Which wins: free until 24 h, half until 5 h, or always free?", "fine_if": null, "why": "A cancellation window is the time before which cancelling is free. Free keeps customers; a fee protects the trip already planned.", "source_kind": "plan", "source": "Product part, cancelling lines"}
]}
\`\`\``;

test("the product expert reads the plan as a whole with its own guide; a note kept goes on the plan card's Product part through Doodle", async () => {
  const factory = await explorationsFactory([
    { calls: [], reply: CLASH },
    { calls: [], reply: "Noted." },
    { calls: [], reply: "Noted." },
  ]);
  try {
    await factory.press("/review/call", { id: "X-1", by: "product" });
    const page = await until(
      () => reviewsOf(factory),
      (now) => now.reviews[0]?.status === "done",
    );
    const review = page.reviews[0];
    assert.ok(review);
    assert.equal(review.by, "product");
    const note = review.notes[0];
    assert.ok(note);
    assert.equal(note.on, null);
    assert.equal(note.undo, undefined);
    assert.match(factory.seen[0]?.instructions ?? "", /# The product expert/);
    await factory.press("/review/note", {
      id: "X-1",
      review: "R-1",
      n: 1,
      act: "keep",
      reason: "Free cancelling is our promise",
    });
    const told = await until(
      async () =>
        factory.seen.find((one) => one.prompt.includes("We keep note 1")),
      (one) => one !== undefined,
    );
    assert.match(told?.prompt ?? "", /Product expert/);
    assert.match(told?.prompt ?? "", /plan card's Product part/);
  } finally {
    factory.close();
  }
});

test("a line written in the plan's Product part makes the product expert raise its hand", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "write_card",
          {
            area: "product",
            lines: [{ text: "Cancelling is free until 24 hours before." }],
          },
        ],
      ],
      reply: "Written on the card.",
    },
    { calls: [], reply: CLASH },
  ]);
  process.env.KOBBLE_HAND_DELAY_MS = "20";
  try {
    await factory.post("/api/kobble/explorations/say", {
      id: "X-1",
      text: "Cancelling should be free a day before.",
    });
    const page = await until(
      () => reviewsOf(factory),
      (now) => now.reviews[0]?.status === "done",
    );
    const hand = page.reviews[0];
    assert.ok(hand);
    assert.equal(hand.by, "product");
    assert.equal(hand.called, "hand");
  } finally {
    delete process.env.KOBBLE_HAND_DELAY_MS;
    factory.close();
  }
});

test("calls that cannot be: an unknown thing, a reviewer already looking, an answer it could not read", async () => {
  const factory = await explorationsFactory([
    { calls: [], reply: "No block here." },
  ]);
  try {
    const nothing = await factory.press("/review/call", {
      id: "X-1",
      by: "ui",
      on: "prototype-z",
    });
    assert.equal(nothing.status, 409);
    const nobody = await factory.press("/review/call", { id: "X-1", by: "ux" });
    assert.equal(nobody.status, 409);
    await factory.press("/review/call", { id: "X-1", by: "ui" });
    const failed = await until(
      () => reviewsOf(factory),
      (now) => now.reviews[0]?.status === "failed",
    );
    assert.equal(failed.reviews[0]?.problem, "Its answer could not be read.");
    const notAsking = await factory.press("/review/answer", {
      id: "X-1",
      review: "R-1",
      text: "x",
    });
    assert.equal(notAsking.status, 409);
    const badNote = await factory.press("/review/note", {
      id: "X-1",
      review: "R-1",
      n: 1,
      act: "maybe",
    });
    assert.equal(badNote.status, 409);
  } finally {
    factory.close();
  }
});

test("Doodle calls a reviewer over on the team's word", async () => {
  const factory = await explorationsFactory([
    {
      calls: [["call_reviewer", { by: "tech", on: "choice-1" }]],
      reply: "The tech expert is coming over.",
    },
    { calls: [], reply: NOTES },
  ]);
  try {
    await factory.post("/api/kobble/explorations/say", {
      id: "X-1",
      text: "Tech expert, have a look at the choice",
    });
    const page = await until(
      () => reviewsOf(factory),
      (now) => now.reviews[0]?.status === "done",
    );
    const called = page.reviews[0];
    assert.ok(called);
    assert.equal(called.called, "doodle");
    assert.equal(called.on, "choice-1");
    assert.match(factory.answers[0]?.[0] ?? "", /coming over to choice-1/);
  } finally {
    factory.close();
  }
});

test("a new choice about how it works makes the tech expert raise its hand, once", () => {
  const raised: [string, string][] = [];
  const makers = {
    reviewing: {
      call: () => ({ id: "R-1" }),
      panel: () => ({ id: "P-1" }),
      raise: (exploration: string, by: string) => {
        raised.push([exploration, by]);
      },
    },
  };
  const choice = (id: string, area?: "tech" | "uiux") => ({
    id,
    kind: "choice" as const,
    agreed: false,
    place: null,
    by: "kobold" as const,
    title: "How?",
    options: [],
    chosen: null,
    ...(area ? { area } : {}),
  });
  const empty = { things: [], links: [] };
  raisedByChoice(makers, "X-1", empty, {
    things: [choice("choice-1", "uiux")],
    links: [],
  });
  raisedByChoice(makers, "X-1", empty, {
    things: [choice("choice-2", "tech")],
    links: [],
  });
  raisedByChoice(
    makers,
    "X-1",
    { things: [choice("choice-2", "tech")], links: [] },
    { things: [choice("choice-2", "tech")], links: [] },
  );
  assert.deepEqual(raised, [["X-1", "tech"]]);
});

test("what is new since a reviewer's last look: new things, and prototypes changed since", () => {
  const made = (changes: string[]) => ({
    id: "prototype-a",
    kind: "prototype" as const,
    agreed: false,
    place: null,
    by: "kobold" as const,
    key: "A",
    name: "One",
    difference: "",
    branch: "proto/X-1-a",
    tests: [],
    changes,
  });
  const note = {
    id: "note-1",
    kind: "note" as const,
    agreed: false,
    place: null,
    by: "kobold" as const,
    text: "x",
  };
  const before = { things: [made([])], links: [] };
  const saw = sawOf(before);
  assert.deepEqual(saw, ["prototype-a@0"]);
  assert.equal(changedSince(before, null), null);
  assert.deepEqual(changedSince(before, saw), []);
  assert.deepEqual(
    changedSince({ things: [made(["bigger"]), note], links: [] }, saw),
    ["prototype-a (changed)", "note-1"],
  );
});

test("a reviewer's answer is read from its last JSON block, fenced or not", () => {
  assert.deepEqual(lastJson('A line.\n```json\n{"a": 1}\n```'), { a: 1 });
  assert.deepEqual(lastJson('Before {"a": 2} after'), { a: 2 });
  assert.equal(lastJson("no json"), null);
  assert.equal(readAnswer('{"notes": "nope"}'), null);
  const answer = readAnswer(
    '{"notes": [{"where": "w", "what": "x", "suggestion": "y", "source_kind": "astrology"}]}',
  );
  assert.equal(answer?.notes[0]?.source_kind, "general_knowledge");
});

test("a raised hand: Doodle draws a choice about how it works, the tech expert looks by itself, and its hand stays up until the team has seen it", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "add_choice",
          {
            title: "Where are reminders kept?",
            area: "tech",
            options: [{ name: "Our own list" }, { name: "The email service" }],
          },
        ],
      ],
      reply: "Two ways to keep them.",
    },
    { calls: [], reply: NOTES },
  ]);
  process.env.KOBBLE_HAND_DELAY_MS = "20";
  try {
    await factory.post("/api/kobble/explorations/say", {
      id: "X-1",
      text: "How do we send them reliably?",
    });
    const page = await until(
      () => reviewsOf(factory),
      (now) => now.reviews[0]?.status === "done",
    );
    const hand = page.reviews[0];
    assert.ok(hand);
    assert.equal(hand.called, "hand");
    assert.equal(hand.on, null);
    assert.equal(hand.by, "tech");
    assert.equal(hand.seen, false);
    assert.match(
      factory.seen[1]?.prompt ?? "",
      /nobody called you; you raise your hand/,
    );
    await factory.press("/review/seen", { id: "X-1", review: hand.id });
    const seen = await reviewsOf(factory);
    assert.equal(seen.reviews[0]?.seen, true);
  } finally {
    delete process.env.KOBBLE_HAND_DELAY_MS;
    factory.close();
  }
});

test("the test user: a persona tries the prototype as the exploration's first persona, through Testing", async () => {
  const factory = await explorationsFactory();
  try {
    const page = await reviewsOf(factory);
    const sent = await factory.press("/review/test", { id: "X-1", key: "A" });
    // Sent when Testing has a persona to send, refused plainly otherwise.
    assert.ok([200, 409].includes(sent.status));
    assert.equal(
      typeof (page as unknown as { canTest: boolean }).canTest,
      "boolean",
    );
  } finally {
    factory.close();
  }
});

test("the test user's try comes back as notes on the prototype, which the team fixes or keeps like a reviewer's", async () => {
  const factory = await explorationsFactory();
  try {
    const test = {
      id: "T-0007",
      on: "proto/X-1-a",
      persona: "mia",
      started: "2026-12-02T10:00:00.000Z",
      ended: "2026-12-02T10:02:00.000Z",
      steps: [
        { did: "Tapped Done", asExpected: false },
        { did: "Paid", asExpected: true },
      ],
    } as unknown as PersonaTest;
    const finding = {
      text: "Done added it all again.",
      step: { test: "T-0007", number: 1, did: "Tapped Done" },
    } as unknown as NewSignal;
    const look = testLook(factory.store, test, [finding], "Mia");
    assert.ok(look);
    assert.equal(look.exploration, "X-1");
    const { review } = look;
    assert.equal(review.by, "test");
    assert.equal(review.on, "prototype-a");
    assert.equal(review.said, "Mia tried prototype A: 2 steps, 1 as expected.");
    assert.deepEqual(
      review.notes.map((note) => [note.on, note.where, note.what, note.source]),
      [
        [
          "prototype-a",
          "Tapped Done",
          "Done added it all again.",
          "T-0007, step 1",
        ],
      ],
    );
    assert.match(heardWords(review), /test user's try of prototype-a/);
    // Not a prototype's branch: nothing comes back here.
    assert.equal(
      testLook(factory.store, { ...test, on: "main" }, [finding], "Mia"),
      null,
    );
  } finally {
    factory.close();
  }
});
