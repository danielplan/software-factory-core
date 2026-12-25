import assert from "node:assert/strict";
import { test } from "node:test";

import { experts, type Factory, said, until } from "./expert-helpers.ts";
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
  on: "card-1",
};
const lookAt = (point: object) =>
  `\`\`\`json\n${JSON.stringify({ point })}\n\`\`\``;
const LOOK = lookAt(POINT);

const DAY = "Fills the basket, is reminded at 8 pm.";

type Call = [string, Record<string, unknown>];

const thing = (factory: Factory, id: string) =>
  factory.store.board("X-1").things.find((one) => one.id === id);

// Two cards on the board: the point's, and one it is not about.
function seed(factory: Factory) {
  const board = factory.store.board("X-1");
  const card = (id: string, title: string, content: string) => ({
    id,
    kind: "card" as const,
    by: "kobold" as const,
    agreed: false,
    place: null,
    title,
    shown: 0,
    versions: [
      {
        title,
        content,
        format: "md" as const,
        at: "2026-12-25T10:00:00.000Z",
        by: "kobold" as const,
      },
    ],
  });
  factory.store.saveBoard("X-1", {
    ...board,
    things: [
      ...board.things,
      card("card-1", "Mia's day", "Fills the basket, pays."),
      card("card-2", "Something else", "Not about the point."),
    ],
  });
}

// The Expert raised its point on the card, and the team pressed Do it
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
  seed(factory);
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
  ["card", { id: "card-1", content: DAY }],
  ["card", { title: "Reminder", content: "<b>Reminder at 8 pm</b>" }],
  ["card", { id: "card-2", content: "Changed." }],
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
    // The change to the card, the new card, and the refusal.
    const shown = (id: string) => {
      const found = thing(factory, id);
      assert.ok(found?.kind === "card");
      return found.versions[found.shown]?.content;
    };
    assert.equal(shown("card-1"), DAY);
    assert.match(factory.answers[0]?.[2] ?? "", /not about card-2/);
    assert.equal(shown("card-2"), "Not about the point.");
    // Labelled, with the point and what it did; the steps tick off.
    const changed = thing(factory, "card-1");
    assert.equal(changed?.by, "expert");
    assert.deepEqual(changed.expert, {
      point,
      act: "changed",
      did: "I'd add the reminder to Mia's day, with a note.",
    });
    const added = thing(factory, "card-3");
    assert.equal(added?.by, "expert");
    assert.equal(added.expert?.act, "added");
    assert.equal(thing(factory, "card-2")?.expert, undefined);
    assert.deepEqual(
      done?.work?.map((one) => [one.act, one.kind, one.thing, one.done]),
      [
        ["change", "card", "card-1", true],
        ["add", "card", "card-3", true],
      ],
    );
    // One quiet line in the chat, with the things it changed.
    const line = experts(await said(factory)).at(-1);
    assert.deepEqual(line?.changed, {
      point,
      things: ["card-1", "card-3"],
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
      /the team pressed Do it on the Expert's point .*changed card-1.*added card-3.*Do not redo it/,
    );
    assert.match(
      factory.seen[2]?.prompt ?? "",
      /card-1 \(card, changed by the Expert\)/,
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
      thing: "card-3",
    });
    assert.deepEqual(keep.body, {});
    assert.equal(keep.status, 200);
    assert.equal(thing(factory, "card-3")?.expert?.kept, true);
    const undo = await factory.press("/expert/undo", {
      id: "X-1",
      point,
      thing: "card-1",
    });
    assert.equal(undo.status, 200);
    const back = thing(factory, "card-1");
    assert.ok(back?.kind === "card");
    // Back to what it showed; the Expert's version is kept.
    assert.equal(back.shown, 0);
    assert.equal(back.versions.length, 2);
    assert.equal(back.by, "kobold");
    assert.equal(back.expert, undefined);
    // Decided once only; the point is not undone while a change is kept.
    const again = await factory.press("/expert/undo", {
      id: "X-1",
      point,
      thing: "card-1",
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
    for (const id of ["card-1", "card-3"])
      assert.equal(
        (await factory.press("/expert/undo", { id: "X-1", point, thing: id }))
          .status,
        200,
      );
    assert.equal(thing(factory, "card-3"), undefined);
    assert.equal((await pointOf(factory, point))?.state, "undone");
    await factory.press("/say", { id: "X-1", text: "Hm" });
    await until(
      async () => factory.seen.length,
      (seen) => seen === 3,
    );
    assert.match(
      factory.seen[2]?.prompt ?? "",
      /undid the Expert's change to card card-3/,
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
      thing: "card-1",
    });
    assert.equal(undo.status, 409);
    assert.match(String(undo.body.error), /counts as kept/);
  } finally {
    await factory.close();
  }
});
