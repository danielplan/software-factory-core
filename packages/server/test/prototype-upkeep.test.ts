import assert from "node:assert/strict";
import { cpSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { readCompany, saveCompany } from "@software-factory/core";

import type { Card, Cards } from "../src/cards/cards.ts";
import {
  checkSetup,
  fileUpkeep,
  newUpkeepMemory,
  setupMissing,
  UPKEEP_TITLE,
  upkeepText,
} from "../src/extensions/explorations/prototype-upkeep.ts";

// The prototype setup the factory keeps (decision 0055): what it lacks or
// what is in its way is one card for the builder, in To do, one at a time.

const ACME = join(import.meta.dirname, "..", "..", "..", "examples", "acme");

function acme(prototype?: {
  start: string;
  demo?: string;
  reset?: string;
}) {
  const folder = join(mkdtempSync(join(tmpdir(), "upkeep-")), "acme");
  cpSync(ACME, folder, { recursive: true });
  const root = join(folder, "factory");
  const read = readCompany(join(root, "factory.json"));
  assert.ok("company" in read);
  const company = { ...read.company };
  delete company.prototype;
  saveCompany(root, prototype ? { ...company, prototype } : company);
  return root;
}

function board(cards: Partial<Card>[] = []) {
  const made: { title: string; body: string; stage: string | undefined }[] = [];
  const all = cards as Card[];
  const fake = {
    list: () => Promise.resolve(all),
    create: (title: string, body: string, stage?: string) => {
      made.push({ title, body, stage });
      return Promise.resolve({ number: 7, title } as Card);
    },
  } as unknown as Cards;
  return { fake, made };
}

test("a setup without its start or its demo says what it lacks", () => {
  assert.match(setupMissing(acme()) ?? "", /no prototype start command/);
  assert.match(
    setupMissing(acme({ start: "npm run proto" })) ?? "",
    /names no demo/,
  );
  assert.match(
    setupMissing(acme({ start: "npm run proto", demo: "examples" })) ?? "",
    /no prototype reset command/,
  );
  assert.equal(
    setupMissing(
      acme({
        start: "npm run proto",
        demo: "examples",
        reset: "npm run proto -- --reseed",
      }),
    ),
    null,
  );
});

test("what is in the way is one card in To do, not a second while it is open", async () => {
  const empty = board();
  assert.equal(
    await fileUpkeep(
      empty.fake,
      "it opens on a sign-in page.",
      newUpkeepMemory(),
    ),
    7,
  );
  const [card] = empty.made;
  assert.ok(card);
  assert.equal(card.title, UPKEEP_TITLE);
  assert.equal(card.stage, "todo");
  assert.match(card.body, /it opens on a sign-in page/);

  const open = board([{ title: UPKEEP_TITLE, stage: "doing" }]);
  assert.equal(await fileUpkeep(open.fake, "again", newUpkeepMemory()), null);
  assert.equal(open.made.length, 0);

  const done = board([{ title: UPKEEP_TITLE, stage: "done" }]);
  assert.equal(await fileUpkeep(done.fake, "again", newUpkeepMemory()), 7);
});

test("two reasons at once file one card, also while the board does not list it yet", async () => {
  // The board lists nothing yet, as GitHub can a moment after a new card.
  const lagging = board();
  const memory = newUpkeepMemory();
  const both = await Promise.all([
    fileUpkeep(lagging.fake, "the start command stopped working.", memory),
    fileUpkeep(lagging.fake, "the start command stopped working.", memory),
  ]);
  assert.deepEqual(both, [7, null]);
  assert.equal(lagging.made.length, 1);
  assert.equal(await fileUpkeep(lagging.fake, "later", memory), null);
  // Once the board lists that card done, the next reason is a new card.
  const later = board([{ number: 7, title: UPKEEP_TITLE, stage: "done" }]);
  assert.equal(await fileUpkeep(later.fake, "again", memory), 7);
});

test("once the factory runs, a setup that lacks its demo or its reset is filed", async () => {
  const filed = board();
  // Its own memory: a card another test filed is not this board's.
  checkSetup({
    root: acme({ start: "npm run proto" }),
    cards: () => filed.fake,
    memory: newUpkeepMemory(),
  });
  await new Promise((done) => setTimeout(done, 20));
  assert.equal(filed.made.length, 1);
  const noReset = board();
  checkSetup({
    root: acme({ start: "npm run proto", demo: "examples" }),
    cards: () => noReset.fake,
    memory: newUpkeepMemory(),
  });
  await new Promise((done) => setTimeout(done, 20));
  assert.equal(noReset.made.length, 1);
  const kept = board();
  checkSetup({
    root: acme({
      start: "npm run proto",
      demo: "examples",
      reset: "npm run proto -- --reseed",
    }),
    cards: () => kept.fake,
    memory: newUpkeepMemory(),
  });
  await new Promise((done) => setTimeout(done, 20));
  assert.equal(kept.made.length, 0);
});

test("a project with no board connected does not stop the factory", async () => {
  const refused = () => {
    throw new Error("No board is connected yet.");
  };
  assert.doesNotThrow(() => {
    checkSetup({ root: acme({ start: "npm run proto" }), cards: refused });
  });
  await new Promise((done) => setTimeout(done, 20));
});

test("the card says what the setup must do", () => {
  const text = upkeepText("x.");
  for (const part of [
    /prototype\.start/,
    /prototype\.demo/,
    /prototype\.reset/,
    /signed in/i,
    /frame/,
  ])
    assert.match(text, part);
});
