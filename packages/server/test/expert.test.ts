import assert from "node:assert/strict";
import { test } from "node:test";

import type { Said } from "@software-factory/core";

import {
  decisionsOf,
  houseRulesOf,
} from "../src/extensions/explorations/expert-files.ts";
import {
  lastJson,
  POINT_LIMITS,
  pointProblem,
  readAnswer,
} from "../src/extensions/explorations/expert-prompt.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// The Expert in the exploration's chat: it jumps in only at the moments
// that matter, with at most one point resting on a rule from its
// rulebooks, never after a small fix; it answers @Expert any time; Fix it
// hands the point to Tinker, Keep it may become a house rule, Why?
// answers in the chat; and Doodle takes no turn for it.

const POINT = `I opened the pictures.

\`\`\`json
{"point": {"area": "screens", "what": "Free and full slots differ only by colour.", "todo": "Write full on the full ones.", "why": "About one in twelve men cannot tell red from green (WCAG 1.4.1).", "steps": ["Tom opens the week view.", "Monday has free and full slots side by side.", "Only their colour differs, red or green."], "rule": "WCAG 1.4.1", "on": "prototype-a", "source": "WCAG 1.4.1 Use of colour"},
 "smaller": [{"area": "product", "what": "Most pick-ups are for today.", "todo": "Open on today."}, {"area": "tech", "what": "Two people could book the last place.", "todo": "Hold it while paying."}]}
\`\`\``;

const NOTHING = `\`\`\`json
{"point": null, "smaller": [{"area": "screens", "what": "The title wraps.", "todo": "Shorten it."}]}
\`\`\``;

const ANSWER = `\`\`\`json
{"point": {"area": "screens", "what": "In the sun the grey full slots almost disappear.", "todo": "A darker grey, or the word in bold.", "why": "Outdoor light washes out low contrast; WCAG asks 3:1.", "steps": ["Tom checks the week outside.", "The full slots are light grey and fade in the sun."], "rule": "WCAG 1.4.11"}, "smaller": []}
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
    assert.deepEqual(
      point.point.smaller.map((one) => one.area),
      ["product", "tech"],
    );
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
      /the Expert posted in the chat \(screens\): Free and full .* with 2 smaller notes folded under it.*explain_concept/,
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
    assert.match(factory.seen[2]?.prompt ?? "", /Tinker is done and nobody/);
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
            "add_choice",
            {
              title: "Where are bookings kept?",
              area: "tech",
              options: [{ name: "Our own list" }, { name: "The shop's till" }],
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

test("Fix it starts a Tinker job; Why? answers as a reply; Keep it with why proposes a house rule the team confirms", async () => {
  const factory = await explorationsFactory(
    [
      { calls: [], reply: POINT },
      { calls: [], reply: ANSWER },
      { calls: [], reply: "Wrote full on the full slots." },
      {
        calls: [],
        reply:
          '```json\n{"proposals": [{"by": "screens", "text": "Shown in shops, in daylight", "from": ["D-2"]}]}\n```',
      },
    ],
    undefined,
    true,
  );
  try {
    await factory.press("/say", { id: "X-1", text: "@Expert colours ok?" });
    await until(
      () => said(factory),
      (now) => experts(now).length === 1,
    );
    await factory.press("/say", { id: "X-1", text: "@Expert and outside?" });
    const both = experts(
      await until(
        () => said(factory),
        (now) => experts(now).length === 2,
      ),
    );
    const first = both[0]?.point?.id ?? "";
    const second = both[1]?.point?.id ?? "";
    // Why?: the Expert's reasons, as a reply quoting the point.
    await factory.press("/expert/why", { id: "X-1", point: first });
    const why = experts(await said(factory)).at(-1);
    assert.equal(why?.reply?.point, first);
    assert.equal(why.reply.quote, "Free and full slots differ only by colour.");
    assert.match(why.text, /WCAG 1\.4\.1/);
    // Fix it: Tinker's job message appears, with what to do.
    await factory.press("/expert/fix", { id: "X-1", point: first });
    const fixed = await until(
      () => said(factory),
      (now) => now.some((one) => one.from === "tinker"),
    );
    const job = fixed.find((one) => one.from === "tinker");
    assert.equal(job?.job?.act, "change");
    assert.equal(job.job.prototype, "A");
    await until(
      async () => factory.seen.length,
      (seen) => seen === 3,
    );
    assert.match(
      factory.seen[2]?.prompt ?? "",
      /Write full on the full ones\. \(The Expert's point: Free and full/,
    );
    assert.equal(
      experts(fixed).find((one) => one.point?.id === first)?.point?.state,
      "fix",
    );
    // Decided once only.
    assert.equal(
      (await factory.press("/expert/fix", { id: "X-1", point: first })).status,
      409,
    );
    // Keep it, with why: logged, and a house rule proposed from it.
    await factory.press("/expert/keep", {
      id: "X-1",
      point: second,
      reason: "Our customers pick up inside the shop",
    });
    const rules = await until(
      async () => houseRulesOf(factory.store).rules,
      (now) => now.length === 1,
    );
    assert.deepEqual(
      decisionsOf(factory.store).decisions.map((one) => [
        one.point,
        one.by,
        one.act,
      ]),
      [
        [first, "screens", "fix"],
        [second, "screens", "kept"],
      ],
    );
    assert.equal(rules[0]?.state, "proposed");
    await factory.press("/house-rule", { rule: "H-1", act: "confirm" });
    assert.equal(houseRulesOf(factory.store).rules[0]?.state, "confirmed");
    // No Doodle turn for any of it: two looks, Tinker, the house rules.
    assert.equal(factory.seen.length, 4);
    const since = (await said(factory)).slice(-6).map((one) => one.from);
    assert.ok(!since.includes("kobold"));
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
  assert.deepEqual(POINT_LIMITS, { what: 110, step: 90, todo: 120, why: 160 });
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
