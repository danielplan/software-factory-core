import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { type Board, KobbleStore } from "@software-factory/core";

import { pictureDrawings } from "../src/extensions/explorations/drawing-pictures.ts";

// The picture of a drawing is the drawing as the board shows it: in the
// board's own document, with the drawing's tokens (the green of "the current
// step") and the board's base look, at the width the board draws it.

const board = (tokens: Record<string, string>) =>
  ({
    things: [
      {
        id: "drawing-1",
        kind: "drawing",
        title: "The stage line",
        agreed: false,
        place: null,
        by: "kobold",
        drawing: {
          form: "html",
          html: '<div style="background:var(--now)">Build</div>',
          tokens,
        },
      },
    ],
    links: [],
  }) as unknown as Board;

function aStore() {
  const store = new KobbleStore(mkdtempSync(join(tmpdir(), "drawing-look-")));
  store.put("explorations", {
    id: "X-1",
    title: "Stage line",
    status: "exploring",
    personas: [],
    signals: [],
    heard: [],
    idea: "",
    created: "2026-12-01T00:00:00.000Z",
    work: null,
  });
  return store;
}

function seen() {
  const asked: { page: string; size: string }[] = [];
  const photograph = async (url: string, file: string, size: string) => {
    asked.push({ page: readFileSync(new URL(url), "utf8"), size });
    writeFileSync(file, "PNG");
  };
  return { asked, photograph };
}

test("the picture is drawn in the board's document: the drawing's token colour and the base look are there", async () => {
  const { asked, photograph } = seen();
  await pictureDrawings({
    store: aStore(),
    exploration: "X-1",
    board: board({ "--now": "#2e9e5b" }),
    photograph,
  });
  const page = asked[0]?.page ?? "";
  assert.match(page, /--now:#2e9e5b/);
  assert.match(page, /--accent:#3156d8/);
  assert.match(page, /body\{padding:12px;background:var\(--bg\)/);
  assert.match(page, /Content-Security-Policy/);
  // Not clickable: no pointer on a picture.
  assert.doesNotMatch(page, /cursor:pointer/);
  assert.match(asked[0]?.size ?? "", /^454,/);
});

test("the same drawing with other tokens is another picture: the file's name follows the tokens", async () => {
  const store = aStore();
  const { photograph } = seen();
  const make = (tokens: Record<string, string>) =>
    pictureDrawings({
      store,
      exploration: "X-1",
      board: board(tokens),
      photograph,
    });
  const green = (await make({ "--now": "#2e9e5b" })).get("drawing-1")?.file;
  const red = (await make({ "--now": "#c0392b" })).get("drawing-1")?.file;
  const again = (await make({ "--now": "#2e9e5b" })).get("drawing-1")?.file;
  assert.notEqual(green, red);
  assert.equal(green, again);
});
