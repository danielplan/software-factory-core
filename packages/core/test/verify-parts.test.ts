import assert from "node:assert/strict";
import { test } from "node:test";

import {
  commandWords,
  partsAtOnce,
  productSchema,
  runParts,
  type VerifyPart,
} from "../src/index.ts";

const PARTS: VerifyPart[] = [
  { name: "build", command: "b" },
  { name: "test", command: "t", after: "build" },
  { name: "lint", command: "l" },
  { name: "types", command: "y" },
];

// Runs the parts with each one ending only when the test lets it, noting what
// was running together.
async function watched(parts: VerifyPart[], atOnce: number) {
  const events: string[] = [];
  let running = 0;
  let most = 0;
  const results = await runParts(
    parts,
    async (part) => {
      events.push(`start ${part.name}`);
      most = Math.max(most, ++running);
      await new Promise((resolve) => setImmediate(resolve));
      running--;
      events.push(`end ${part.name}`);
      return part.name;
    },
    atOnce,
  );
  return { results, events, most };
}

test("parts run side by side, one that needs another after it", async () => {
  const { results, events, most } = await watched(PARTS, 4);
  assert.deepEqual(results, ["build", "test", "lint", "types"]);
  assert.equal(most, 3);
  assert.ok(events.indexOf("end build") < events.indexOf("start test"));
});

test("on one core the parts run one after another", async () => {
  const { results, most } = await watched(PARTS, 1);
  assert.equal(most, 1);
  assert.equal(results.length, 4);
});

test("the number at once follows the cores", () => {
  assert.equal(partsAtOnce(1), 1);
  assert.equal(partsAtOnce(2), 1);
  assert.equal(partsAtOnce(4), 2);
  assert.equal(partsAtOnce(12), 4);
  assert.equal(partsAtOnce(64), 4);
});

test("a product's check is one command or a list of named parts", () => {
  const of = (verify: unknown) =>
    productSchema.safeParse({
      id: "a",
      name: "A",
      kind: "k",
      commands: { verify },
    }).success;
  assert.ok(of("npm run verify"));
  assert.ok(of(PARTS));
  assert.ok(!of([]));
  assert.ok(!of([PARTS[0], PARTS[0]]), "names are said once");
  assert.ok(!of([PARTS[1], PARTS[0]]), "`after` names an earlier part");
  assert.equal(commandWords("x"), "x");
  assert.equal(commandWords(PARTS), "b && t && l && y");
});
