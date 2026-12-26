import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import type { KobbleStore, Said } from "@software-factory/core";

import {
  expertWhen,
  lastJson,
  pointProblem,
  readAnswer,
} from "../src/extensions/explorations/expert-prompt.ts";
import type { Talk } from "../src/coach/talk.ts";
import { ExpertInChat } from "../src/extensions/explorations/expert.ts";
import { inEnvironment } from "./environment.ts";
import { explorationsFactory } from "./explorations-factory.ts";
import { pretendClaude } from "./pretend-claude.ts";
import { waitTime } from "./waiting.ts";

// The Expert in the exploration's chat: nothing in the code makes it look;
// it answers when Doodle or "@Expert" asks, with at most one point resting
// on an established principle, and Doodle takes no turn for it.

const POINT = `I opened the pictures.

\`\`\`json
{"point": {"area": "screens", "what": "Free and full slots differ only by colour.", "todo": "Write full on the full ones.", "change": "I'd write Full on the full slots.", "why": "About one in twelve men cannot tell red from green (WCAG 1.4.1).", "steps": ["Tom opens the week view.", "Monday has free and full slots side by side.", "Only their colour differs, red or green."], "rule": {"name": "WCAG 1.4.1", "says": "Colour and contrast are easy to see.", "link": "https://www.w3.org/TR/WCAG21/"}, "on": "prototype-a", "source": "WCAG 1.4.1 Use of colour"}}
\`\`\``;

const ANSWER = `\`\`\`json
{"point": {"area": "screens", "what": "In the sun the grey full slots almost disappear.", "todo": "A darker grey, or the word in bold.", "why": "Outdoor light washes out low contrast; WCAG asks 3:1.", "steps": ["Tom checks the week outside.", "The full slots are light grey and fade in the sun."], "rule": {"name": "WCAG 1.4.11", "says": "Colour and contrast are easy to see.", "link": "https://www.w3.org/TR/WCAG21/"}}}
\`\`\``;

type Factory = Awaited<ReturnType<typeof explorationsFactory>>;

async function until<T>(read: () => Promise<T>, done: (value: T) => boolean) {
  for (const inTime = waitTime(); inTime();) {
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
// Doodle changes the prototype, then asks the Expert as its own words say.
const changeTurn = {
  calls: [
    [
      "run_app",
      { action: "start", card: "prototype-a", change: "Slots as a week" },
    ],
    ["call_expert", { asked: "The app runs" }],
  ] as [string, Record<string, unknown>][],
  reply: "Made the week view.",
};

const builtDone = async (factory: Factory) => {
  await factory.settled("X-1");
  await until(
    async () => (await factory.page("X-1")).runs.some((run) => run.making),
    (making) => !making,
  );
};

test("@Expert gets an answer; a change built wakes nobody by itself", async () => {
  const factory = await explorationsFactory([
    { ...changeTurn, calls: changeTurn.calls.slice(0, 1) },
    { calls: [], reply: ANSWER },
  ]);
  try {
    await factory.press("/say", { id: "X-1", text: "A week view" });
    await builtDone(factory);
    // No Expert look.
    await new Promise((resolve) => setTimeout(resolve, 100));
    await until(
      async () => factory.seen.length,
      (length) => length >= 1,
    );
    assert.equal(factory.seen.length, 1);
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
    assert.match(factory.seen[1]?.prompt ?? "", /You are asked/);
    assert.deepEqual(
      messages.slice(-2).map((one) => one.from),
      ["you", "expert"],
    );
    assert.equal(factory.seen.length, 2);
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

const UNFOUNDED = `\`\`\`json
{"point": {"area": "product", "what": "Readings arrive hours apart, so every unit shows the red line all day.", "todo": "Find out how often a real unit sends a reading.", "why": "Short.", "rule": "Try it with figures"}}
\`\`\``;

test("a long point is taken whole; one without a principle is asked for again, fixed, once", async () => {
  const long = POINT.replace(
    "Write full on the full ones.",
    "Write full on the full ones. ".repeat(20).trim(),
  );
  assert.ok(readAnswer(long)?.point);
  assert.equal(pointProblem(long), null);
  assert.match(pointProblem(UNFOUNDED) ?? "", /`rule` must name/);
  assert.equal(pointProblem(POINT), null);
  assert.equal(pointProblem("no json"), null);
  const factory = await explorationsFactory([
    changeTurn,
    { calls: [], reply: UNFOUNDED },
    { calls: [], reply: POINT },
  ]);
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
    assert.ok(again.session);
    const { id } = again.session;
    const look = factory.seen.find(
      (turn) => turn.session?.id === id && !turn.session.resume,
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
    // Its read of the plan cannot run here, so the first press says so.
    for (let press = 0; press < 2; press++) {
      const handed = await env.press("/api/kobble/explorations/hand-off", {
        id: "X-1",
      });
      assert.equal(handed.status, 200, JSON.stringify(handed.body));
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.deepEqual(
      pretend.seen.filter(
        (run) =>
          /Exploration X-1/.test(run.prompt) &&
          !/is about to be sent/.test(run.prompt),
      ),
      [],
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
    expert.ask("X-1", "Is this worth it?", "person");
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
  const factory = await explorationsFactory([
    {
      calls: [["call_expert", { asked: "The app runs" }]],
      reply: "The Expert is looking.",
    },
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
  ]);
  try {
    await factory.press("/say", { id: "X-1", text: "Show a week" });
    await until(
      async () =>
        factory.seen.some((run) =>
          /You are asked, in the chat/.test(run.prompt),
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

test("when it is asked unasked is its own words, and a project's own wins", () => {
  const root = mkdtempSync(join(tmpdir(), "expert-when-"));
  try {
    assert.match(expertWhen(root), /before the first sketch, after a way/i);
    mkdirSync(join(root, "expert"), { recursive: true });
    writeFileSync(
      join(root, "expert", "SKILL.md"),
      "---\nname: expert\ndescription: Only before it is sent.\n---\n",
    );
    assert.equal(expertWhen(root), "Only before it is sent.");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
