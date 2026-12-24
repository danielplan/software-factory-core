import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

import { cardPictures, picturesSection } from "../src/cards/pictures.ts";

// The card's pictures as files an agent can open, wherever the card says
// they are.

const DRAWING = "factory/kobble/explorations/X-1/pictures/d1.png";
const ATTACHED = "https://github.com/user-attachments/assets/abc-123";

function project(): string {
  const folder = mkdtempSync(join(tmpdir(), "pictured-"));
  mkdirSync(join(folder, dirname(DRAWING)), { recursive: true });
  writeFileSync(join(folder, DRAWING), "drawing");
  return folder;
}

const card = (body: string, comments: string[] = []) => ({
  number: 7,
  body,
  comments: comments.map((one) => ({ body: one })),
});

test("a picture the card names by its path, or by the old web address, is copied to the agent", async () => {
  const from = project();
  const into = join(mkdtempSync(join(tmpdir(), "copy-")), "pictures");
  const old = `https://github.com/acme/shop/blob/HEAD/${DRAWING}?raw=true`;
  for (const target of [DRAWING, old]) {
    const [one] = await cardPictures(
      {},
      from,
      card(`![The line](${target})`),
      into,
    );
    assert.equal(one?.title, "The line");
    const file = one.file ?? "";
    assert.equal(readFileSync(file, "utf8"), "drawing");
    assert.ok(file.startsWith(into));
  }
});

test("an attached picture is read through the board, from the text and the comments", async () => {
  const asked: string[] = [];
  const cards = {
    readPictures: async (_number: number, targets: string[]) => {
      asked.push(...targets);
      return targets.map(() => Buffer.from("downloaded"));
    },
  };
  const found = await cardPictures(
    cards,
    project(),
    card(`![A](${ATTACHED})`, [`<img width="10" src="${ATTACHED}-2" />`]),
    mkdtempSync(join(tmpdir(), "into-")),
  );
  assert.deepEqual(asked, [ATTACHED, `${ATTACHED}-2`]);
  assert.equal(found.length, 2);
  assert.equal(readFileSync(found[0]?.file ?? "", "utf8"), "downloaded");
});

test("a picture that is not there is said; other pictures of the card are left alone", async () => {
  const found = await cardPictures(
    {},
    project(),
    card(
      [
        "![Gone](factory/kobble/explorations/X-1/pictures/gone.png)",
        "![Proof](https://github.com/acme/shop/blob/abc123/factory/runs/a.png?raw=true)",
        "![Badge](https://img.example.test/a.png)",
      ].join("\n"),
    ),
    mkdtempSync(join(tmpdir(), "into-")),
  );
  assert.deepEqual(found, [{ title: "Gone", file: null }]);
  assert.match(picturesSection(found), /Not there: “Gone”/);
  assert.equal(picturesSection([]), "");
});

test("a link out of the factory's folder is never copied", async () => {
  const from = project();
  writeFileSync(join(from, "secret.png"), "secret");
  symlinkSync(join(from, "secret.png"), join(from, "factory/kobble/out.png"));
  const [one] = await cardPictures(
    {},
    from,
    card("![Out](factory/kobble/out.png)"),
    mkdtempSync(join(tmpdir(), "into-")),
  );
  assert.equal(one?.file, null);
});
