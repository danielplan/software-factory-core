import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board, Said } from "@software-factory/core";

import { withOptionNotes } from "../src/extensions/explorations/expert-options.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// The Expert in the team's flow: its thoughts on a choice's options go
// under the options before anything is picked; its point says in one
// sentence what it would change, with a preview when that is visual; and
// Doodle says where things stand once they have settled, under its answer.

type Thing = Board["things"][number];
type Factory = Awaited<ReturnType<typeof explorationsFactory>>;

const LOOK = `\`\`\`json
{"point": {"area": "screens", "what": "Free and full slots differ only by colour.", "todo": "Write full on the full ones.", "change": "I'd write Full on the full slots.", "preview": {"title": "Booking", "diagram": "flowchart TD\\n  A[Pick a slot] --> B[Full]"}, "why": "About one in twelve men cannot tell red from green.", "steps": ["Tom opens the week view.", "Only their colour differs."], "rule": "WCAG 1.4.1", "on": "prototype-a"},
 "options": [{"choice": "choice-1", "option": "A", "note": "Good to know: it needs a card reader."}, {"choice": "choice-1", "option": "Z", "note": "Not there."}]}
\`\`\``;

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

function unpicked(factory: Factory): void {
  const board = factory.store.board("X-1");
  factory.store.saveBoard("X-1", {
    ...board,
    things: board.things.map((one) =>
      one.kind === "choice" ? { ...one, chosen: null } : one,
    ),
  });
}

const choiceOf = (factory: Factory) =>
  factory.store
    .board("X-1")
    .things.find(
      (one): one is Extract<Thing, { kind: "choice" }> => one.kind === "choice",
    );

test("its notes go under a choice's options, only before anything is picked, a new one in the old one's place", () => {
  const board = {
    things: [
      {
        id: "c",
        kind: "choice",
        chosen: null,
        options: [{ key: "A" }, { key: "B" }],
      },
      { id: "d", kind: "choice", chosen: "A", options: [{ key: "A" }] },
      { id: "n", kind: "note" },
    ],
  } as unknown as Board;
  const noted = withOptionNotes(board, [
    { choice: "c", option: "A", note: "old" },
    { choice: "c", option: "A", note: " new " },
    { choice: "d", option: "A", note: "picked already" },
    { choice: "n", option: "A", note: "no choice" },
  ]);
  const [first, second, third] = noted?.things ?? [];
  assert.ok(first?.kind === "choice");
  assert.deepEqual(
    first.options.map((one) => one.expert),
    ["new", undefined],
  );
  assert.equal(second, board.things[1]);
  assert.equal(third, board.things[2]);
  assert.equal(
    withOptionNotes(board, [{ choice: "c", option: "Z", note: "x" }]),
    null,
  );
});

test("its look puts notes under the options and says in one sentence what it would change", async () => {
  const factory = await explorationsFactory(
    [{ calls: [], reply: LOOK }],
    undefined,
    true,
  );
  try {
    unpicked(factory);
    await factory.press("/say", { id: "X-1", text: "@Expert check A" });
    const [point] = experts(
      await until(
        () => said(factory),
        (now) => experts(now).length === 1,
      ),
    );
    assert.equal(point?.point?.change, "I'd write Full on the full slots.");
    assert.deepEqual(point.point.preview, {
      title: "Booking",
      diagram: "flowchart TD\n  A[Pick a slot] --> B[Full]",
    });
    assert.equal(point.point.smaller, undefined);
    assert.deepEqual(
      choiceOf(factory)?.options.map((one) => one.expert),
      ["Good to know: it needs a card reader.", undefined, undefined],
    );
  } finally {
    await factory.close();
  }
});

test("Doodle says where things stand under its answer, once they have settled", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "wrap_up",
          {
            open: [" Who pays the delivery "],
            next: " Send it to be built ",
          },
        ],
      ],
      reply: "That is all for now.",
    },
  ]);
  try {
    await factory.press("/say", { id: "X-1", text: "Are we done?" });
    const doodle = (await said(factory)).at(-1);
    assert.equal(doodle?.from, "kobold");
    assert.deepEqual(doodle.wrap, {
      open: ["Who pays the delivery"],
      next: "Send it to be built",
    });
    // Kept with the conversation.
    assert.deepEqual(
      factory.store.conversation("X-1").messages.at(-1)?.wrap?.open,
      ["Who pays the delivery"],
    );
  } finally {
    await factory.close();
  }
});
