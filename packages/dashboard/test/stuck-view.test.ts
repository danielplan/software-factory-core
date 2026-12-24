import assert from "node:assert/strict";
import { test } from "node:test";

import type { WorkView } from "../src/api/client.ts";
import {
  kindOf,
  reasonOf,
  reported,
  saidOf,
  type Stuck,
  stuckFor,
  tallyOf,
} from "../src/lib/stuck-view.ts";
import { waitingOf } from "../src/lib/home-view.ts";

const stuck = (over: Partial<Stuck>): Stuck => ({
  number: 214,
  title: "Pay by bank transfer",
  url: "https://github.com/acme/shop/issues/214",
  text: "",
  note: "blocked",
  ask: null,
  since: "2026-11-19T10:00:00Z",
  ...over,
});

test("a stuck card says why in one plain line", () => {
  assert.equal(
    reasonOf(stuck({ note: "checks-failed", text: "Long report" })),
    "The checks stayed red after three tries.",
  );
  assert.equal(
    reasonOf(stuck({ note: "failed", text: "The build stopped: x" })),
    "The build stopped: x",
  );
  assert.equal(
    reasonOf(stuck({ note: "failed", text: "" })),
    "The builder could not finish it.",
  );
  assert.equal(
    reasonOf(stuck({ note: "out-of-sessions", text: "Step 3 is next." })),
    "It used its three sessions and is not finished yet. Continue gives it three more.",
  );
  assert.equal(
    reasonOf(
      stuck({
        text: "I need one decision.",
        ask: {
          about: "",
          where: "",
          question: "Which bank should it use?",
          answers: [],
          suggested: null,
        },
      }),
    ),
    "The builder asks: Which bank should it use?",
  );
  // Without the question's shape: its first paragraph, on one line.
  assert.equal(
    reasonOf(stuck({ text: "Which bank\nshould it use?\n\nMore words." })),
    "Which bank should it use?",
  );
  assert.equal(
    reasonOf(stuck({ text: "" })),
    "The builder stopped and asks you.",
  );
  assert.equal(reasonOf(stuck({ text: "x".repeat(400) })).length, 220);
  // Its branch open by hand elsewhere: where.
  assert.equal(
    reasonOf(
      stuck({
        note: "by-hand",
        text: "The branch is open …",
        heldIn: { folder: "/work/shop-2", clean: true },
      }),
    ),
    "Its branch is open in `/work/shop-2`.",
  );
});

test("a stuck card is one of four kinds: a card that only ran out of sessions is Paused, not Could not finish", () => {
  const ask = {
    about: "",
    where: "",
    question: "Include archived notes?",
    answers: [],
    suggested: null,
  };
  assert.equal(kindOf(stuck({ note: "out-of-sessions" })), "paused");
  assert.equal(
    kindOf(
      stuck({
        note: "out-of-sessions",
        finish: {
          result: "continue",
          done: "Two of three.",
          next: "The tag list.",
        },
      }),
    ),
    "paused",
  );
  assert.equal(kindOf(stuck({ note: "blocked", ask })), "needs-answer");
  const answers = [{ key: "A", answer: "Yes", means: "They are shown." }];
  assert.equal(
    kindOf(stuck({ note: "blocked", ask: { ...ask, answers } })),
    "needs-you",
  );
  assert.equal(kindOf(stuck({ note: "setup-failed" })), "factory-problem");
  assert.equal(
    kindOf(
      stuck({
        note: "setup-failed",
        finish: {
          result: "factory_problem",
          failed: "x",
          tried: "y",
          instead: "z",
        },
      }),
    ),
    "factory-problem",
  );
  // Every other give-up is Could not finish.
  assert.equal(kindOf(stuck({ note: "failed" })), "gave-up");
  assert.equal(kindOf(stuck({ note: "checks-failed" })), "gave-up");
  assert.equal(
    kindOf(
      stuck({
        note: "failed",
        finish: { result: "gave_up", done: "a", missing: "b", why: "c" },
      }),
    ),
    "gave-up",
  );
});

test("the explanation line comes from the finish, in plain words", () => {
  assert.equal(
    reasonOf(
      stuck({
        finish: {
          result: "needs_you",
          question: "include archived notes in the export?",
          why: "w",
          answers: [],
          suggested: "A",
          finished: "f",
        },
      }),
    ),
    "It will not guess: include archived notes in the export?",
  );
  assert.equal(
    reasonOf(
      stuck({
        note: "setup-failed",
        finish: {
          result: "factory_problem",
          failed: "The app would not open, so nothing could be tried.",
          tried: "t",
          instead: "It read the code instead (unchecked).",
        },
      }),
    ),
    "The app would not open, so nothing could be tried. It read the code instead (unchecked).",
  );
  assert.equal(
    reasonOf(
      stuck({
        note: "failed",
        finish: {
          result: "gave_up",
          done: "a",
          missing: "b",
          why: "Two data sources, could not pick one.",
        },
      }),
    ),
    "Two data sources, could not pick one.",
  );
});

test("a card says it was reported only when it was sent", () => {
  const problem = {
    result: "factory_problem" as const,
    failed: "x",
    tried: "y",
    instead: "z",
  };
  assert.equal(reported(stuck({ finish: problem })), false);
  assert.equal(
    reported(stuck({ finish: { ...problem, sent: "https://board/1" } })),
    true,
  );
});

test("a stop shows what stopped it and what is next, wherever the agent wrote them", () => {
  const report = "I looked at the page.\n\nStopped: no key.\nNext: add it.";
  assert.equal(saidOf(report), "Stopped: no key.\nNext: add it.");
  assert.equal(
    saidOf("Report.\n**Stopped:** no key.\n\n**Next:** add it.\n\nMore."),
    "**Stopped:** no key.\n**Next:** add it.",
  );
  assert.equal(
    reasonOf(stuck({ note: "failed", text: report })),
    "Stopped: no key. Next: add it.",
  );
  const long = `Stopped: ${"x".repeat(300)}.\nNext: add it.`;
  assert.match(
    reasonOf(stuck({ note: "failed", text: long })),
    /Next: add it\.$/,
  );
  // The agent's last notes are not its reason.
  const none =
    "The agent did not say why.\n\n**Its last notes:**\n\nStopped: a\nNext: b";
  assert.equal(saidOf(none), "The agent did not say why.");
});

test("how long a card has been stuck, in plain words", () => {
  const since = "2026-11-19T10:00:00Z";
  const at = (iso: string) => stuckFor(since, new Date(iso));
  assert.equal(at("2026-11-19T10:00:30Z"), "just now");
  assert.equal(at("2026-11-19T10:20:00Z"), "20 min");
  assert.equal(at("2026-11-19T12:00:00Z"), "2 h");
  assert.equal(at("2026-11-20T11:00:00Z"), "1 d");
  assert.equal(at("2026-11-23T10:00:00Z"), "4 d");
});

test("Home lists a stuck card among what waits, leading to the Factory page", () => {
  const work = {
    cards: [],
    problem: null,
    read: null,
    builder: { on: true } as WorkView["builder"],
    coach: { on: false } as WorkView["coach"],
    stuck: [stuck({ note: "checks-failed" })],
  } as WorkView;
  const [item] = waitingOf({ work, signals: [], fresh: 0, exploring: [] });
  assert.deepEqual(item, {
    id: "answer-214",
    kind: "Answer",
    title: "Pay by bank transfer",
    about: "The checks stayed red after three tries.",
    number: "#214",
    href: "/factory",
    outside: false,
  });
});

test("the count line leaves paused cards out of what it could not finish", () => {
  const paused = stuck({ note: "out-of-sessions" });
  assert.deepEqual(tallyOf([paused, stuck({ note: "failed" }), stuck({})]), {
    unfinished: 2,
    paused: 1,
    asking: 0,
  });
});

test("sessions that added nothing are a give-up, not Paused", () => {
  const stalled = stuck({
    note: "failed",
    finish: { result: "continue", done: "the button", next: "the screen" },
  });
  assert.equal(kindOf(stalled), "gave-up");
  assert.equal(
    reasonOf(stalled),
    "Two sessions in a row added nothing, so it stopped.",
  );
});
