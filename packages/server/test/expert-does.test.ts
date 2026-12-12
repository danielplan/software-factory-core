import assert from "node:assert/strict";
import { test } from "node:test";

import type { Said } from "@software-factory/core";

import { explorationsFactory } from "./explorations-factory.ts";

// The team presses Do it on the Expert's point and the Expert makes the
// change itself, with the board's tools, only on what its point is about:
// the things it touched carry its label with what they were, its steps tick
// off on the point, the chat gets one quiet line and Doodle hears what
// changed. Keep and Undo come from the label. A point with no change is a
// remark with no Do it; when the Expert needs input first it asks under the
// point, which stays open.

const POINT = {
  area: "product",
  what: "Mia's day has no step for the reminder.",
  todo: "Add the reminder.",
  change: "I'd add the reminder to Mia's day, with a note.",
  why: "She forgets the basket by night.",
  steps: ["Mia fills the basket.", "Nothing reminds her."],
  rule: "WCAG 1.4.1",
  on: "diagram-1",
};
const lookAt = (point: object) =>
  `\`\`\`json\n${JSON.stringify({ point })}\n\`\`\``;
const LOOK = lookAt(POINT);

const DIAGRAM =
  "flowchart LR\n  A[Fills the basket on the tram] --> B[Reminder at 8 pm]";

type Factory = Awaited<ReturnType<typeof explorationsFactory>>;
type Call = [string, Record<string, unknown>];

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
const thing = (factory: Factory, id: string) =>
  factory.store.board("X-1").things.find((one) => one.id === id);

// The Expert raised its point on the diagram, and the team pressed Do it
// while the Expert's turn made these calls.
async function didIt(calls: Call[], reply = "Added the reminder.") {
  const factory = await explorationsFactory(
    [
      { calls: [], reply: LOOK },
      { calls, reply },
    ],
    undefined,
    true,
  );
  await factory.press("/say", { id: "X-1", text: "@Expert the day" });
  const [raised] = experts(
    await until(
      () => said(factory),
      (now) => experts(now).length === 1,
    ),
  );
  const point = raised?.point?.id ?? "";
  const pressed = await factory.press("/expert/do", { id: "X-1", point });
  return { factory, point, pressed };
}

const pointOf = async (factory: Factory, point: string) =>
  experts(await said(factory)).find((one) => one.point?.id === point)?.point;

const DOES: Call[] = [
  ["change_thing", { id: "diagram-1", diagram: DIAGRAM }],
  ["add_note", { text: "Reminder at 8 pm", from: "diagram-1" }],
  ["change_thing", { id: "choice-1", title: "Something else" }],
];

test("Do it: the Expert changes only what its point is about, labels each thing, and the chat gets one quiet line", async () => {
  const { factory, point, pressed } = await didIt(DOES);
  try {
    assert.equal(pressed.status, 200);
    const done = await until(
      () => pointOf(factory, point),
      (now) => now?.state === "done",
    );
    // Its own turn, read-only, with the board's tools and its guide.
    const turn = factory.seen[1];
    assert.equal(turn?.readOnly, true);
    assert.match(turn.mcp?.url ?? "", /expert-mcp\/X-1\/E-/);
    assert.match(turn.instructions ?? "", /The Expert, doing its point/);
    assert.match(turn.prompt, /I'd add the reminder to Mia's day/);
    // The change to the diagram, the new note, and the refusal.
    assert.equal(
      (thing(factory, "diagram-1") as { diagram: string }).diagram,
      DIAGRAM,
    );
    assert.match(factory.answers[0]?.[2] ?? "", /not about choice-1/);
    assert.equal(
      (thing(factory, "choice-1") as { title: string }).title,
      "How does the basket wait until they pay?",
    );
    // Labelled, with the point and what it did; the steps tick off.
    const diagram = thing(factory, "diagram-1");
    assert.equal(diagram?.by, "expert");
    assert.deepEqual(diagram.expert, {
      point,
      act: "changed",
      did: "I'd add the reminder to Mia's day, with a note.",
    });
    const note = thing(factory, "note-2");
    assert.equal(note?.by, "expert");
    assert.equal(note.expert?.act, "added");
    assert.equal(thing(factory, "choice-1")?.expert, undefined);
    assert.deepEqual(
      done?.work?.map((one) => [one.act, one.kind, one.thing, one.done]),
      [
        ["change", "diagram", "diagram-1", true],
        ["add", "note", "note-2", true],
      ],
    );
    // One quiet line in the chat, with the things it changed.
    const line = experts(await said(factory)).at(-1);
    assert.deepEqual(line?.changed, {
      point,
      things: ["diagram-1", "note-2"],
    });
    // Doodle takes no turn for it, and hears what changed with the team's
    // next words.
    assert.equal(factory.seen.length, 2);
    await factory.press("/say", { id: "X-1", text: "Good" });
    await until(
      async () => factory.seen.length,
      (seen) => seen === 3,
    );
    assert.match(
      factory.seen[2]?.prompt ?? "",
      /the team pressed Do it on the Expert's point .*changed diagram-1.*added note-2.*Do not redo it/,
    );
    assert.match(
      factory.seen[2]?.prompt ?? "",
      /diagram-1 \(diagram, changed by the Expert\)/,
    );
  } finally {
    await factory.close();
  }
});

test("Undo puts a changed thing back and takes an added one off; Keep drops the label", async () => {
  const { factory, point } = await didIt(DOES);
  try {
    await until(
      () => pointOf(factory, point),
      (now) => now?.state === "done",
    );
    const keep = await factory.press("/expert/keep-change", {
      id: "X-1",
      point,
      thing: "note-2",
    });
    assert.deepEqual(keep.body, {});
    assert.equal(keep.status, 200);
    assert.equal(thing(factory, "note-2")?.expert?.kept, true);
    const undo = await factory.press("/expert/undo", {
      id: "X-1",
      point,
      thing: "diagram-1",
    });
    assert.equal(undo.status, 200);
    const back = thing(factory, "diagram-1") as {
      diagram: string;
      by: string;
      expert?: unknown;
    };
    assert.match(back.diagram, /E\[Pays\]/);
    assert.equal(back.by, "kobold");
    assert.equal(back.expert, undefined);
    // Decided once only; the point is not undone while a change is kept.
    const again = await factory.press("/expert/undo", {
      id: "X-1",
      point,
      thing: "diagram-1",
    });
    assert.equal(again.status, 409);
    assert.equal((await pointOf(factory, point))?.state, "done");
  } finally {
    await factory.close();
  }
});

test("undoing everything the Expert did shows the point as undone, and Doodle hears it", async () => {
  const { factory, point } = await didIt(DOES.slice(0, 2));
  try {
    await until(
      () => pointOf(factory, point),
      (now) => now?.state === "done",
    );
    for (const id of ["diagram-1", "note-2"])
      assert.equal(
        (await factory.press("/expert/undo", { id: "X-1", point, thing: id }))
          .status,
        200,
      );
    assert.equal(thing(factory, "note-2"), undefined);
    assert.equal((await pointOf(factory, point))?.state, "undone");
    await factory.press("/say", { id: "X-1", text: "Hm" });
    await until(
      async () => factory.seen.length,
      (seen) => seen === 3,
    );
    assert.match(
      factory.seen[2]?.prompt ?? "",
      /undid the Expert's change to note note-2/,
    );
  } finally {
    await factory.close();
  }
});

test("when the Expert needs input first it asks under its point, which stays open", async () => {
  const { factory, point } = await didIt(
    [],
    "Which of the two reminders: 8 pm or morning?",
  );
  try {
    const asked = await until(
      () => said(factory),
      (now) => experts(now).length === 2,
    );
    assert.equal(asked.at(-1)?.reply?.point, point);
    assert.match(asked.at(-1)?.text ?? "", /8 pm or morning/);
    const open = await pointOf(factory, point);
    assert.equal(open?.state, "open");
    assert.deepEqual(open.work, []);
  } finally {
    await factory.close();
  }
});

test("a point with no change is a remark: no Do it; the Expert's tools are for a point being done only", async () => {
  const factory = await explorationsFactory(
    [
      {
        calls: [],
        reply: lookAt({ ...POINT, change: undefined }),
      },
    ],
    undefined,
    true,
  );
  try {
    await factory.press("/say", { id: "X-1", text: "@Expert the day" });
    const [raised] = experts(
      await until(
        () => said(factory),
        (now) => experts(now).length === 1,
      ),
    );
    assert.equal(raised?.point?.change, undefined);
    const remark = await factory.press("/expert/do", {
      id: "X-1",
      point: raised?.point?.id ?? "",
    });
    assert.equal(remark.status, 409);
    const nobody = await fetch(
      `${factory.base}/api/kobble/explorations/expert-mcp/X-1/E-none`,
      { method: "POST", body: "{}" },
    );
    assert.equal(nobody.status, 404);
  } finally {
    await factory.close();
  }
});

test("once the exploration moved on, what the Expert changed counts as kept", async () => {
  const { factory, point } = await didIt(DOES.slice(0, 1));
  try {
    await until(
      () => pointOf(factory, point),
      (now) => now?.state === "done",
    );
    const exploration = factory.store.get("explorations", "X-1");
    assert.ok(exploration);
    factory.store.put("explorations", { ...exploration, status: "later" });
    const undo = await factory.press("/expert/undo", {
      id: "X-1",
      point,
      thing: "diagram-1",
    });
    assert.equal(undo.status, 409);
    assert.match(String(undo.body.error), /counts as kept/);
  } finally {
    await factory.close();
  }
});
