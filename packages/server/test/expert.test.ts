import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import type { KobbleStore, Said } from "@software-factory/core";

import {
  lastJson,
  POINT_LIMITS,
  pointProblem,
  readAnswer,
} from "../src/extensions/explorations/expert-prompt.ts";
import type { Talk } from "../src/coach/talk.ts";
import { ExpertInChat } from "../src/extensions/explorations/expert.ts";
import { inEnvironment } from "./environment.ts";
import { explorationsFactory } from "./explorations-factory.ts";
import { pretendClaude } from "./pretend-claude.ts";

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
// Doodle changes the prototype itself; `bigger` when it is a new screen,
// layout or step. The turn is over once the factory has checked it.
const changeTurn = (bigger: boolean) => ({
  calls: [
    [
      "prototype",
      { action: "start", prototype: "A", change: "Slots as a week", bigger },
    ] as [string, Record<string, unknown>],
  ],
  reply: "Made the week view.",
});

const builtDone = async (factory: Factory) => {
  await factory.settled("X-1");
  await until(
    async () => (await factory.page("X-1")).runs.some((run) => run.making),
    (making) => !making,
  );
};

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
      (seen) => seen >= 2,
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
      { calls: [], reply: "Plan card updated." },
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
    await builtDone(factory);
    // No Expert look.
    await new Promise((resolve) => setTimeout(resolve, 100));
    await until(
      async () => factory.seen.length,
      (length) => length >= 2,
    );
    assert.equal(factory.seen.length, 2);
    assert.match(factory.seen[1]?.prompt ?? "", /Bring the plan card/);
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
    assert.match(factory.seen[2]?.prompt ?? "", /The team asks you/);
    assert.deepEqual(
      messages.slice(-2).map((one) => one.from),
      ["you", "expert"],
    );
    assert.equal(factory.seen.length, 3);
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
      { calls: [], reply: LONG },
      { calls: [], reply: POINT },
      { calls: [], reply: "Plan card updated." },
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
    const again = factory.seen.find((turn) =>
      /Say the same point again/.test(turn.prompt),
    );
    assert.ok(again);
    const look = factory.seen.find(
      (turn) =>
        turn.session !== undefined &&
        turn.session.id === again.session?.id &&
        !turn.session.resume,
    );
    assert.deepEqual(again.session, { id: look?.session?.id, resume: true });
  } finally {
    await factory.close();
  }
});

test('handing off starts no Expert look: no "Expert is thinking…" on a plan that is a card already', async () => {
  const pretend = pretendClaude([]);
  const env = await inEnvironment(pretend.claude);
  try {
    const handed = await env.press("/api/kobble/explorations/hand-off", {
      id: "X-1",
    });
    assert.equal(handed.status, 200, JSON.stringify(handed.body));
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.equal(
      pretend.seen.some((run) => /Exploration X-1/.test(run.prompt)),
      false,
    );
    const page = await env.read<{ expert: { thinking: boolean } }>(
      "/api/kobble/exploration?id=X-1",
    );
    assert.equal(page.expert.thinking, false);
  } finally {
    await env.close();
  }
});

test("a look that waited for Doodle does not start once the exploration left exploring", async () => {
  const root = mkdtempSync(join(tmpdir(), "expert-closed-"));
  let status = "exploring";
  let working = true;
  const asked: string[] = [];
  const talk = {
    get working() {
      return working;
    },
    messages: [],
    after: [],
  };
  const expert = new ExpertInChat({
    claude: {
      run: (options: { prompt: string }) => {
        asked.push(options.prompt);
        return Promise.resolve({ ok: false, text: "" });
      },
    },
    project: root,
    root,
    store: () => ({ root, get: () => ({ status }) }) as unknown as KobbleStore,
    talk: () => talk as unknown as Talk,
    onChange: () => undefined,
  });
  try {
    expert.moment("X-1", { kind: "choice", choice: "choice-1" }, "choice-1");
    // Doodle is still answering: nothing looks yet.
    assert.equal(expert.thinking("X-1"), false);
    status = "handed-off";
    working = false;
    expert.quiet("X-1");
    assert.equal(expert.thinking("X-1"), false);
    assert.deepEqual(asked, []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a point that arrives after the exploration left exploring is dropped", async () => {
  const factory = await explorationsFactory(
    [
      changeTurn(true),
      {
        // The look is under way when the team hands the plan off.
        calls: () => {
          const now = factory.store.get("explorations", "X-1");
          if (now)
            factory.store.put("explorations", { ...now, status: "handed-off" });
          return [];
        },
        reply: POINT,
      },
    ],
    undefined,
    true,
  );
  try {
    await factory.press("/say", { id: "X-1", text: "Show a week" });
    await until(
      async () =>
        factory.seen.some((run) =>
          /Doodle just changed prototype/.test(run.prompt),
        ),
      Boolean,
    );
    const page = await until(
      () => factory.page("X-1"),
      (now) => !now.expert.thinking,
    );
    assert.deepEqual(experts(page.talk.messages), []);
  } finally {
    await factory.close();
  }
});
