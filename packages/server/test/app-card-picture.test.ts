// A plan's picture of the card that runs the app (card #985): sent, it is the
// picture kept of the app's version, not the card's one line of words.

import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { type Board, KobbleStore } from "@software-factory/core";

import { newExploration } from "../src/extensions/explorations/actions.ts";
import { pictureDrawings } from "../src/extensions/explorations/drawing-pictures.ts";
import {
  pictureName,
  picturesFolder,
} from "../src/extensions/explorations/version-pictures.ts";

const commit = "a".repeat(40);
const board = {
  things: [
    {
      id: "card-a",
      kind: "card",
      title: "Trying it",
      key: "A",
      branch: "proto/X-1-a",
      versions: [{ content: "The start page.", format: "markdown" }],
      history: [
        { commit, pictures: [""], at: "2026-12-25T10:00:00Z", what: "x" },
      ],
    },
  ],
} as unknown as Board;

test("a card that runs the app goes with the plan as the picture of the app", async () => {
  const root = mkdtempSync(join(tmpdir(), "app-picture-"));
  try {
    const store = new KobbleStore(root);
    newExploration(store, { title: "Sold out", idea: "Say so." }, null);
    const on = {
      store,
      root,
      exploration: "X-1",
      board,
      plan: "![Trying it](card:card-a)",
      photograph: () => Promise.reject(new Error("The words were drawn.")),
    };
    // No picture was taken: named in words only.
    assert.equal((await pictureDrawings(on)).size, 0);
    const folder = picturesFolder(root, "X-1");
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, pictureName("A", commit, "")), "the app");
    const picture = (await pictureDrawings(on)).get("card-a");
    assert.ok(picture);
    assert.ok(picture.link.endsWith(`/X-1/pictures/${picture.file}`));
    const kept = store.ownFile("X-1", "pictures", picture.file);
    assert.ok(kept && existsSync(kept));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
