import assert from "node:assert/strict";
import { test } from "node:test";

import { withThing } from "../src/extensions/explorations/board-things.ts";
import { explorationsFactory } from "./explorations-factory.ts";
import { made } from "./prototype-helpers.ts";

// A variant's own card, moved by a person, keeps its place with the
// prototype; a card of a variant it does not have is refused.

test("a variant's card keeps where a person put it", async () => {
  const factory = await explorationsFactory();
  try {
    factory.store.saveBoard(
      "X-1",
      withThing(factory.store.board("X-1"), {
        ...made(factory, "A"),
        variants: [
          { key: "A", name: "By text", difference: "a text" },
          { key: "B", name: "By email", difference: "an email" },
        ],
      }),
    );
    const id = made(factory, "A").id;
    const move = (card: string) =>
      factory.press("/board", {
        id: "X-1",
        do: { act: "move", id: card, x: 120, y: 340 },
      });
    assert.equal((await move(`${id}~B`)).status, 200);
    assert.deepEqual(made(factory, "A").variantPlaces, {
      B: { x: 120, y: 340 },
    });
    // The prototype's own place is not changed.
    assert.equal(made(factory, "A").place, null);
    assert.equal((await move(`${id}~C`)).status, 409);
  } finally {
    factory.close();
  }
});
