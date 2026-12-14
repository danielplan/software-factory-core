import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { withThing } from "../src/extensions/explorations/board-things.ts";
import { cardPicture } from "../src/extensions/explorations/card-picture.ts";
import { explorationsFactory } from "./explorations-factory.ts";
import { made, prototypesOf, SERVER } from "./prototype-helpers.ts";
import {
  picturesFolder,
  pictureName,
} from "../src/extensions/explorations/version-pictures.ts";

// An exploration's card shows the live picture of its prototype once the
// server took one, and the board's preview until then.

test("the card's picture is the prototype's last picture; none before one was taken", async () => {
  const factory = await explorationsFactory([], SERVER);
  prototypesOf(factory);
  try {
    const board = () => factory.store.board("X-1");
    const kobble = factory.store.root;
    assert.equal(cardPicture(kobble, "X-1", board()), null);
    const commit = "abcdef1234567";
    const a = made(factory, "A");
    factory.store.saveBoard(
      "X-1",
      withThing(board(), {
        ...a,
        history: [
          {
            at: "2026-12-14T10:00:00.000Z",
            kind: "made",
            commit,
            what: "A",
            pictures: [""],
          },
        ],
      }),
    );
    // The history says it was photographed, but the file is not there.
    assert.equal(cardPicture(kobble, "X-1", board()), null);
    const folder = picturesFolder(factory.root, "X-1");
    mkdirSync(folder, { recursive: true });
    const name = pictureName("A", commit, "");
    writeFileSync(join(folder, name), "png");
    assert.deepEqual(cardPicture(kobble, "X-1", board()), {
      name,
      at: "2026-12-14T10:00:00.000Z",
    });
  } finally {
    await factory.close();
  }
});
