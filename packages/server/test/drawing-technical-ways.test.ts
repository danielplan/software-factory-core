import assert from "node:assert/strict";
import { test } from "node:test";

import { waysWaiting } from "../src/extensions/explorations/drawings.ts";
import { drawing, way } from "./drawing-ways-helpers.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// Card #621: technical ways (a pipeline, a data model, where the AI sits)
// stand beside the ways a person sees, and each set is picked on its own.

const technical = (
  title: string,
  letter: string,
): [string, Record<string, unknown>] => {
  const [tool, args] = way(title, letter);
  return [tool, { ...args, technical: true }];
};

test("technical ways stand beside product ways, each set picked on its own: a pick never takes the other set off the board", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        way("A list", "A"),
        way("Tiles", "B"),
        technical("Flat rows", "A"),
        technical("Codebook", "B"),
      ],
      reply: "Two ways to see it, two to build it.",
    },
    { calls: [], reply: "Tiles." },
    { calls: [], reply: "Codebook." },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    await factory.settled("X-3");
    const left = async (id: string) => {
      await factory.press("/board", { id: "X-3", do: { act: "pick-way", id } });
      const after = await factory.settled("X-3");
      return after.board.things.flatMap((one) =>
        one.kind === "drawing" ? [one.title] : [],
      );
    };
    assert.deepEqual(await left("drawing-2"), [
      "Tiles",
      "Flat rows",
      "Codebook",
    ]);
    assert.match(factory.seen.at(-1)?.prompt ?? "", /I pick way B: Tiles\./);
    assert.deepEqual(await left("drawing-4"), ["Tiles", "Codebook"]);
    assert.match(
      factory.seen.at(-1)?.prompt ?? "",
      /I pick the technical way B: Codebook\./,
    );
    assert.match(
      factory.seen.at(-1)?.prompt ?? "",
      /Codebook \(technical way B, picked: work on this one\)/,
    );
  } finally {
    await factory.close();
  }
});

test("each set of ways waits for its own pick: one way of each kind is not a pair", () => {
  const board = (...things: unknown[]) => ({ things, links: [] }) as never;
  assert.equal(
    waysWaiting(
      board(
        drawing("drawing-1", { way: "A" }),
        drawing("drawing-2", { way: "A", technical: true }),
      ),
    ),
    null,
  );
  assert.equal(
    waysWaiting(
      board(
        drawing("drawing-1", { way: "A", reaction: "yes" }),
        drawing("drawing-2", { way: "A", technical: true }),
        drawing("drawing-3", { way: "B", technical: true }),
      ),
    ),
    "the technical ways side by side",
  );
});
