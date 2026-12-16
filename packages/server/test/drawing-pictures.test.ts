import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { type Board, KobbleStore } from "@software-factory/core";

import { cardSpec, EMPTY_CARD } from "../src/extensions/explorations/card.ts";
import {
  agreedDrawings,
  pictureDrawings,
} from "../src/extensions/explorations/drawing-pictures.ts";
import { pictureLinkOf } from "../src/extensions/github/picture-link.ts";
import { cardText } from "../src/extensions/explorations/hand-off-result.ts";

// A drawing that shows what was agreed goes with the card as a picture, with
// its labels as text under it; drawings of ways not picked stay out.

const fresh = { agreed: false, place: null, by: "kobold" };
const html = (words: string) => ({ form: "html", html: `<div>${words}</div>` });

const board = {
  things: [
    {
      id: "drawing-1",
      kind: "drawing",
      title: "The stage line when the builder works differently",
      drawing: html("Done | Building | 3 | 4"),
      ...fresh,
    },
    {
      id: "drawing-2",
      kind: "drawing",
      title: "Way A: bars",
      way: "A",
      reaction: "yes",
      drawing: html("Bars"),
      ...fresh,
    },
    {
      id: "drawing-3",
      kind: "drawing",
      title: "Way B: dots",
      way: "B",
      drawing: html("Dots"),
      ...fresh,
    },
    {
      id: "drawing-4",
      kind: "drawing",
      title: "Turned down",
      reaction: "no",
      drawing: html("Nope"),
      ...fresh,
    },
    {
      id: "drawing-5",
      kind: "drawing",
      title: "Set aside",
      aside: true,
      drawing: html("Aside"),
      ...fresh,
    },
    {
      id: "drawing-6",
      kind: "drawing",
      title: "The order",
      drawing: { form: "timeline", points: [{ at: "Mon", text: "Order" }] },
      ...fresh,
    },
  ],
  links: [],
} as unknown as Board;

function aStore() {
  const factory = mkdtempSync(join(tmpdir(), "drawing-pictures-"));
  const store = new KobbleStore(factory);
  store.put("explorations", {
    id: "X-32",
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

// A browser that writes a picture file, and remembers what it was asked.
function photographer() {
  const asked: { page: string; size: string; full?: boolean }[] = [];
  const photograph = async (
    url: string,
    file: string,
    size: string,
    full?: boolean,
  ) => {
    asked.push({
      page: readFileSync(new URL(url), "utf8"),
      size,
      ...(full ? { full } : {}),
    });
    writeFileSync(file, "PNG");
  };
  return { photograph, asked };
}

test("only a drawing in HTML that shows what was agreed is made a picture: the ways not picked and the ones turned down stay out", () => {
  assert.deepEqual(
    agreedDrawings(board).map((one) => one.id),
    ["drawing-1", "drawing-2"],
  );
});

test("each agreed drawing is drawn by the browser and kept in the exploration's pictures, whole", async () => {
  const store = aStore();
  const { photograph, asked } = photographer();
  const made = await pictureDrawings({
    store,
    exploration: "X-32",
    board,
    photograph,
    link: (path) => `https://host/${path}?raw=true`,
  });
  assert.deepEqual([...made.keys()], ["drawing-1", "drawing-2"]);
  const one = made.get("drawing-1");
  assert.match(one?.file ?? "", /^drawing-1-[0-9a-f]{8}\.png$/);
  assert.equal(
    one?.link,
    `https://host/factory/kobble/explorations/X-32/pictures/${one?.file ?? ""}?raw=true`,
  );
  assert.ok(store.ownFile("X-32", "pictures", one.file));
  assert.match(asked[0]?.page ?? "", /<div>Done \| Building \| 3 \| 4<\/div>/);
  assert.equal(asked[0]?.full, true);
  // As wide as the board draws it and as short as a window can be: the whole
  // page is taken, so a short drawing's picture ends where the drawing ends.
  assert.equal(asked[0]?.size, "480,1");
  // The page that fits a wide drawing down to that width.
  assert.match(asked[0]?.page ?? "", /<script nonce="[^"]+">.*scale\(/);
  // The same drawing keeps the same file name: a hand-off again adds none.
  const again = await pictureDrawings({
    store,
    exploration: "X-32",
    board,
    photograph,
    link: (path) => path,
  });
  assert.equal(again.get("drawing-1")?.file, one.file);
});

test("a card whose board has no link maker gets the path to the picture", async () => {
  const { photograph } = photographer();
  const made = await pictureDrawings({
    store: aStore(),
    exploration: "X-32",
    board,
    photograph,
  });
  assert.match(
    made.get("drawing-1")?.link ?? "",
    /^factory\/kobble\/explorations\/X-32\/pictures\/drawing-1-/,
  );
});

test("the spec shows the agreed drawing as an image with its title and its labels as text under it", async () => {
  const { photograph } = photographer();
  const pictured = await pictureDrawings({
    store: aStore(),
    exploration: "X-32",
    board,
    photograph,
    link: (path) => `https://host/${path}`,
  });
  const spec = cardSpec(EMPTY_CARD, board, pictured);
  assert.match(
    spec,
    /\*\*The stage line when the builder works differently\*\*\n\n!\[The stage line when the builder works differently\]\(https:\/\/host\/factory\/kobble\/explorations\/X-32\/pictures\/drawing-1-[0-9a-f]{8}\.png\)\n\nLabels in the drawing: Done \| Building \| 3 \| 4/,
  );
  assert.match(spec, /\*\*Way A: bars\*\*\n\n!\[/);
  // The ways not picked and the ones turned down are not on the card at all.
  assert.doesNotMatch(spec, /Way B|Dots|Turned down|Nope|Set aside/);
  // A drawing that is not HTML stays in words.
  assert.match(spec, /\*\*The order\*\*: Mon: Order/);
});

test("a drawing that could not be drawn stays as its labels, and the card says the picture is missing", async () => {
  const made = await pictureDrawings({
    store: aStore(),
    exploration: "X-32",
    board,
    photograph: () => Promise.reject(new Error("no browser")),
  });
  assert.equal(made.size, 0);
  const spec = cardSpec(EMPTY_CARD, board, made);
  assert.match(
    spec,
    /\*\*The stage line when the builder works differently\*\*: Done \| Building \| 3 \| 4 \(no picture could be made: look at it in the exploration's board\)/,
  );
});

test("a browser that never answers does not hold the hand-off: the drawing stays as its labels", async () => {
  const made = await pictureDrawings({
    store: aStore(),
    exploration: "X-32",
    board,
    photograph: () => new Promise<void>(() => undefined),
    waitMs: 20,
  });
  assert.equal(made.size, 0);
});

test("the card names its exploration and where to read it", () => {
  const text = cardText(
    { spec: "The plan.", estimate: null },
    { id: "X-32", title: "Stage line", heard: [] } as never,
    undefined,
  );
  assert.match(
    text,
    /Explored in X-32: read `factory\/kobble\/explorations\/X-32\/` \(conversation\.md, board\.json, pictures\/\)/,
  );
  assert.match(text, /factory:kobble exploration=X-32/);
});

test("a GitHub card's page shows the picture from the default branch, raw", () => {
  assert.equal(
    pictureLinkOf("acme/shop")(
      "factory/kobble/explorations/X-1/pictures/a.png",
    ),
    "https://github.com/acme/shop/blob/HEAD/factory/kobble/explorations/X-1/pictures/a.png?raw=true",
  );
});
