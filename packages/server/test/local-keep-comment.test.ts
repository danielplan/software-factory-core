import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { KobbleStore } from "@software-factory/core";

import { localCards } from "../src/extensions/local/cards.ts";

// A comment kept up to date on this computer's board (a wait's note).

test("it is rewritten, not added again", async () => {
  const factory = mkdtempSync(join(tmpdir(), "local-keep-"));
  const cards = localCards(() => new KobbleStore(factory));
  const { number } = await cards.create("Wait", "");
  const isWait = (body: string) => body.startsWith("waiting");
  await cards.keepComment?.(number, "waiting until 1", isWait);
  await cards.keepComment?.(number, "waiting until 2", isWait);
  const { comments } = await cards.show(number);
  assert.deepEqual(
    comments.map((one) => one.body),
    ["waiting until 2"],
  );
});
