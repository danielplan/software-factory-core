import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board, Said } from "@software-factory/core";

import { withOptionNotes } from "../src/extensions/explorations/expert-options.ts";
import { fixWords } from "../src/extensions/explorations/expert-words.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// The Expert in the team's flow: its thoughts on a choice's options go
// under the options before anything is picked; a point it fixes is named
// in a few words while Tinker works on it; its small things on how a
// prototype looks go on the prototype's card and Tidy up hands them to
// Tinker as one change; and Doodle says where things stand once they have
// settled, under its answer.

type Thing = Board["things"][number];
type Factory = Awaited<ReturnType<typeof explorationsFactory>>;

const LOOK = `\`\`\`json
{"point": {"area": "screens", "what": "Free and full slots differ only by colour.", "todo": "Write full on the full ones.", "fixing": "Full written on full slots", "why": "About one in twelve men cannot tell red from green.", "steps": ["Tom opens the week view.", "Only their colour differs."], "rule": "WCAG 1.4.1", "on": "prototype-a"},
 "options": [{"choice": "choice-1", "option": "A", "note": "Good to know: it needs a card reader."}, {"choice": "choice-1", "option": "Z", "note": "Not there."}],
 "smaller": [{"area": "screens", "look": "cut", "what": "The title is cut off.", "todo": "Shorten it."}, {"area": "screens", "look": "nonsense", "what": "The two buttons sit apart.", "todo": "Line them up."}]}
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

test("a point with no prototype to fix is said to Doodle in the team's words", () => {
  assert.equal(
    fixWords({ todo: "Ask how often a unit sends a reading." } as never),
    "Let's do what the Expert suggests: Ask how often a unit sends a reading.",
  );
});

test("its look puts notes under the options, names the fix while Tinker works, and Tidy up sends the small things on the card as one change", async () => {
  const factory = await explorationsFactory(
    [
      { calls: [], reply: LOOK },
      { calls: [], reply: "Wrote full on the full slots." },
      { calls: [], reply: "Shortened the title, lined the buttons up." },
    ],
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
    const id = point?.point?.id ?? "";
    assert.equal(point?.point?.fixing, "Full written on full slots");
    assert.deepEqual(
      point.point.smaller.map((one) => one.look),
      ["cut", "other"],
    );
    assert.deepEqual(
      choiceOf(factory)?.options.map((one) => one.expert),
      ["Good to know: it needs a card reader.", undefined, undefined],
    );
    // Tidy up: one change to Tinker with both small things.
    const tidy = await factory.press("/expert/tidy", { id: "X-1", point: id });
    assert.equal(tidy.status, 200);
    await until(
      async () => factory.seen.length,
      (seen) => seen === 2,
    );
    assert.match(factory.seen[1]?.prompt ?? "", /Shorten it/);
    assert.match(factory.seen[1]?.prompt ?? "", /Line them up/);
    const tidied = experts(await said(factory)).find(
      (one) => one.point?.id === id,
    );
    assert.equal(tidied?.point?.tidied, true);
    // Once only, and the point itself is still open.
    assert.equal(tidied.point.state, "open");
    assert.equal(
      (await factory.press("/expert/tidy", { id: "X-1", point: id })).status,
      409,
    );
  } finally {
    await factory.close();
  }
});

test("Tidy up needs small things on a prototype that is still on the board", async () => {
  const factory = await explorationsFactory(
    [{ calls: [], reply: LOOK }],
    undefined,
    true,
  );
  try {
    await factory.press("/say", { id: "X-1", text: "@Expert check A" });
    const [point] = experts(
      await until(
        () => said(factory),
        (now) => experts(now).length === 1,
      ),
    );
    const board = factory.store.board("X-1");
    factory.store.saveBoard("X-1", {
      ...board,
      things: board.things.filter((one) => one.kind !== "prototype"),
    });
    const gone = await factory.press("/expert/tidy", {
      id: "X-1",
      point: point?.point?.id ?? "",
    });
    assert.equal(gone.status, 409);
    assert.match(String(gone.body.error), /no longer on the board/);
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
