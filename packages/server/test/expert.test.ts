import assert from "node:assert/strict";
import { test } from "node:test";

import type { Said } from "@software-factory/core";

import {
  lastJson,
  POINT_LIMITS,
  pointProblem,
  readAnswer,
} from "../src/extensions/explorations/expert-prompt.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// The Expert in the exploration's chat: it jumps in only at the moments
// that matter, with at most one point resting on a rule from its
// rulebooks, never after a small fix; it answers @Expert any time, and
// Doodle takes no turn for it.

const POINT = `I opened the pictures.

\`\`\`json
{"point": {"area": "screens", "what": "Free and full slots differ only by colour.", "todo": "Write full on the full ones.", "change": "I'd write Full on the full slots.", "why": "About one in twelve men cannot tell red from green (WCAG 1.4.1).", "steps": ["Tom opens the week view.", "Monday has free and full slots side by side.", "Only their colour differs, red or green."], "rule": "WCAG 1.4.1", "on": "prototype-a", "source": "WCAG 1.4.1 Use of colour"}}
\`\`\``;

const NOTHING = `\`\`\`json
{"point": null}
\`\`\``;

const ANSWER = `\`\`\`json
{"point": {"area": "screens", "what": "In the sun the grey full slots almost disappear.", "todo": "A darker grey, or the word in bold.", "why": "Outdoor light washes out low contrast; WCAG asks 3:1.", "steps": ["Tom checks the week outside.", "The full slots are light grey and fade in the sun."], "rule": "WCAG 1.4.11"}}
\`\`\``;

type Factory = Awaited<ReturnType<typeof explorationsFactory>>;

async function until<T>(read: () => Promise<T>, done: (value: T) => boolean) {
  for (let tries = 0; tries < 500; tries++) {
    const value = await read();
    if (done(value)) return value;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error("It never got there.");
}

const said = async (factory: Factory) =>
  (await factory.settled("X-1")).talk.messages;
const experts = (messages: Said[]) =>
  messages.filter((one) => one.from === "expert");
const tinkerDone = (messages: Said[]) =>
  messages.some((one) => one.from === "tinker" && one.job?.state !== "working");

// Doodle passes a change on to Tinker; `bigger` when it is a new screen,
// layout or step.
const changeTurn = (bigger: boolean) => ({
  calls: [
    [
      "change_prototype",
      { prototype: "A", change: "Slots as a week", bigger },
    ] as [string, Record<string, unknown>],
  ],
  reply: "Passed on to Tinker. A few minutes.",
});

test("a bigger change is a moment: the Expert posts one point, the rest folded, and Doodle takes no turn for it", async () => {
  const factory = await explorationsFactory(
    [
      changeTurn(true),
      { calls: [], reply: "Made the week view." },
      { calls: [], reply: POINT },
      { calls: [], reply: "Good point." },
    ],
    undefined,
    true,
  );
  try {
    await factory.press("/say", { id: "X-1", text: "Show a week" });
    const messages = await until(
      () => said(factory),
      (now) => experts(now).length === 1,
    );
    const [point] = experts(messages);
    assert.equal(point?.text, "Free and full slots differ only by colour.");
    assert.equal(point.point?.area, "screens");
    assert.equal(point.point.todo, "Write full on the full ones.");
    assert.equal(point.point.prototype, "A");
    assert.equal(point.point.on, "prototype-a");
    assert.equal(point.point.state, "open");
    assert.equal(point.point.change, "I'd write Full on the full slots.");
    // Its own conversation, read-only, with its guide and the moment.
    const look = factory.seen[2];
    assert.equal(look?.readOnly, true);
    assert.ok(look.deny?.includes("Bash(git push:*)"));
    assert.match(look.instructions ?? "", /# The Expert/);
    assert.match(look.prompt, /changed prototype A with a new screen/);
    assert.match(look.prompt, /proto\/X-1-a/);
    // No turn of Doodle's after it: the last word is the Expert's.
    assert.equal(factory.seen.length, 3);
    assert.equal(messages.at(-1)?.from, "expert");
    assert.equal((await factory.page("X-1")).expert.thinking, false);
    // Doodle hears of it with the team's next words, and teaches with a
    // concept card when the point needs it.
    await factory.press("/say", { id: "X-1", text: "Hm" });
    await until(
      () => said(factory),
      (now) => now.at(-1)?.from === "kobold",
    );
    assert.match(
      factory.seen[3]?.prompt ?? "",
      /the Expert posted in the chat \(screens\): Free and full .*; it would change: I'd write Full on the full slots\..*Do it, Leave it or Why\?.*explain that idea in a drawing/,
    );
    // Kept in conversation.md with its point.
    assert.equal(
      experts(factory.store.conversation("X-1").messages)[0]?.point?.area,
      "screens",
    );
  } finally {
    await factory.close();
  }
});

test("a small fix is no moment: the Expert stays quiet, and Doodle follows up once", async () => {
  const factory = await explorationsFactory(
    [
      changeTurn(false),
      { calls: [], reply: "Made it green." },
      { calls: [], reply: "Ready to hand off." },
    ],
    undefined,
    true,
  );
  try {
    await factory.press("/say", { id: "X-1", text: "Make it green" });
    await until(() => said(factory), tinkerDone);
    await until(
      async () => factory.seen.length,
      (seen) => seen === 3,
    );
    assert.match(
      factory.seen[2]?.prompt ?? "",
      /Your build is done and nobody/,
    );
    const page = await factory.settled("X-1");
    assert.deepEqual(experts(page.talk.messages), []);
    assert.deepEqual(
      page.talk.messages.slice(-2).map((one) => [one.from, one.text]),
      [
        ["tinker", "Made it green."],
        ["kobold", "Ready to hand off."],
      ],
    );
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.equal(factory.seen.length, 3);
  } finally {
    await factory.close();
  }
});

test("a tech choice drawn is a moment; it waits for Doodle's turn to end, and when nothing clears the bar it posts nothing", async () => {
  const factory = await explorationsFactory(
    [
      {
        calls: [
          [
            "choice",
            {
              title: "Where are bookings kept?",
              area: "tech",
              ways: [
                { name: "Our own list", means: "We keep it ourselves" },
                { name: "The shop's till", means: "The till keeps it" },
              ],
            },
          ],
        ],
        reply: "Two ways to keep them.",
      },
      { calls: [], reply: NOTHING },
    ],
    undefined,
    true,
  );
  try {
    await factory.press("/say", { id: "X-1", text: "Where do they live?" });
    await until(
      async () => factory.seen.length,
      (seen) => seen === 2,
    );
    // It looked only once Doodle had answered.
    assert.match(factory.seen[1]?.prompt ?? "", /choice-2 on the board/);
    const page = await until(
      () => factory.page("X-1"),
      (now) => !now.expert.thinking,
    );
    assert.deepEqual(experts(page.talk.messages), []);
    assert.equal(page.talk.messages.at(-1)?.from, "kobold");
  } finally {
    await factory.close();
  }
});

test("@Expert gets an answer, with jumps in off too; Doodle takes no turn", async () => {
  const factory = await explorationsFactory(
    [
      changeTurn(true),
      { calls: [], reply: "Made it." },
      { calls: [], reply: "Anything else for the week view?" },
      { calls: [], reply: ANSWER },
    ],
    undefined,
    true,
  );
  try {
    await factory.press("/expert/jumps-in", { on: false });
    assert.equal((await factory.page("X-1")).expert.jumpsIn, false);
    // Off: a bigger change is no moment.
    await factory.press("/say", { id: "X-1", text: "A week view" });
    await until(() => said(factory), tinkerDone);
    // No Expert look; Doodle follows up after Tinker.
    await until(
      async () => factory.seen.length,
      (seen) => seen === 3,
    );
    await factory.settled("X-1");
    // Asked, it answers.
    await factory.press("/say", {
      id: "X-1",
      text: "@Expert does the green work outside in the sun?",
    });
    const messages = await until(
      () => said(factory),
      (now) => experts(now).length === 1,
    );
    const [answer] = experts(messages);
    assert.equal(
      answer?.point?.asked,
      "@Expert does the green work outside in the sun?",
    );
    assert.match(factory.seen[3]?.prompt ?? "", /The team asks you/);
    assert.deepEqual(
      messages.slice(-2).map((one) => one.from),
      ["you", "expert"],
    );
    assert.equal(factory.seen.length, 4);
  } finally {
    await factory.close();
  }
});

test("Doodle asks the Expert on the team's word; a persona's test needs no task", async () => {
  const factory = await explorationsFactory([
    {
      calls: [["call_expert", { asked: "Is this worth it?" }]],
      reply: "The Expert is looking.",
    },
    { calls: [], reply: ANSWER },
  ]);
  try {
    await factory.press("/say", { id: "X-1", text: "Ask the expert" });
    await until(
      () => said(factory),
      (now) => experts(now).length === 1,
    );
    assert.match(factory.answers[0]?.[0] ?? "", /The Expert is looking/);
    assert.match(factory.seen[1]?.prompt ?? "", /Is this worth it\?/);
    const sent = await factory.press("/test", { id: "X-1", key: "A" });
    // Sent when Testing has a persona to send, refused plainly otherwise.
    assert.ok([200, 409].includes(sent.status));
  } finally {
    await factory.close();
  }
});

test("its answer is read from its last JSON block, fenced or not", () => {
  assert.deepEqual(lastJson('Hm.\n{"point": null}'), { point: null });
  assert.equal(lastJson("no json here"), null);
});

const LONG = `\`\`\`json
{"point": {"area": "product", "what": "Readings arrive hours apart today, not every minute, so after 10 minutes nearly every unit on the owner's Home would show the red line all day long, every day.", "todo": "Find out how often a real unit sends a reading.", "why": "Short.", "steps": ["The owner opens the app.", "Every unit shows the red line."], "rule": "Try it with figures"}, "smaller": []}
\`\`\``;

test("a point is short enough to read at a glance; a longer one is asked for again, fixed, once", async () => {
  assert.deepEqual(POINT_LIMITS, {
    what: 110,
    step: 90,
    todo: 120,
    change: 140,
    why: 160,
  });
  assert.equal(readAnswer(LONG), null);
  assert.match(pointProblem(LONG) ?? "", /`what` at most 110 letters/);
  assert.equal(pointProblem(POINT), null);
  assert.equal(pointProblem("no json"), null);
  const factory = await explorationsFactory(
    [
      changeTurn(true),
      { calls: [], reply: "Made the week view." },
      { calls: [], reply: LONG },
      { calls: [], reply: POINT },
    ],
    undefined,
    true,
  );
  try {
    await factory.press("/say", { id: "X-1", text: "Show a week" });
    const messages = await until(
      () => said(factory),
      (now) => experts(now).length === 1,
    );
    assert.equal(
      experts(messages)[0]?.text,
      "Free and full slots differ only by colour.",
    );
    const again = factory.seen.at(-1);
    assert.match(again?.prompt ?? "", /Say the same point again/);
    const [look, shorter] = factory.seen.slice(-2).map((one) => one.session);
    assert.deepEqual(shorter, { id: look?.id, resume: true });
  } finally {
    await factory.close();
  }
});
