import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { copyParts } from "../src/extensions/factory/builder/copy-servers.ts";
import { productsSection } from "../src/extensions/factory/builder/copy-products.ts";
import { available, copyWithShop } from "./copy-with-shop.ts";

// What the feature check is told its copy has where the owner's keys are
// missing: stand-ins for the outside world, and the real AI (#649).

// A product declares how its stand-ins are switched on; the factory turns
// them on for the feature check's copy only.
function copyWithStandIns(): string {
  const copy = copyWithShop();
  writeFileSync(
    join(copy, "shop", "product.json"),
    JSON.stringify({
      id: "shop",
      name: "Shop",
      kind: "react-web-app",
      port: 4711,
      standIns: {
        about: "The AI answers are pretend; the code host is a fake board.",
        env: { PRETEND_AI: "1", FAKE_BOARD: "{copy}/fake" },
      },
    }),
  );
  return copy;
}

test("stand-ins are on in the feature check's products and off everywhere else", () => {
  const copy = copyWithStandIns();
  const shop = (parts: ReturnType<typeof copyParts>) =>
    parts.find((part) => part.id === "shop");
  assert.equal(shop(copyParts(copy, available))?.env?.PRETEND_AI, undefined);
  const on = shop(copyParts(copy, available, { standIns: true }));
  assert.equal(on?.env?.PRETEND_AI, "1");
  assert.equal(on.env.FAKE_BOARD, `${copy}/fake`);
  // A product without any is left as it is.
  const plain = copyWithShop();
  assert.equal(
    shop(copyParts(plain, available, { standIns: true }))?.env?.PRETEND_AI,
    undefined,
  );
});

test("the check is told which stand-ins run, and only for products it started", () => {
  const copy = copyWithStandIns();
  const running = productsSection(copy, available, [
    { id: "shop", address: "http://127.0.0.1:20099/" },
  ]);
  assert.match(running, /Stand-ins are switched on/);
  assert.match(running, /the code host is a fake board/);
  assert.doesNotMatch(productsSection(copy, available), /Stand-ins/);
  assert.doesNotMatch(productsSection(copy, available, []), /Stand-ins/);
});

test("the check is told when a product's copy has the real AI, and how to bring it into a situation", () => {
  const copy = copyWithShop();
  writeFileSync(
    join(copy, "shop", "product.json"),
    JSON.stringify({
      id: "shop",
      name: "Shop",
      kind: "react-web-app",
      port: 4711,
      standIns: { about: "The code host is a fake board.", env: {} },
      realAi: {
        about: "The assistant is the computer's own claude.",
        how: "Open an exploration and write a first message; the project is {copy}-demo.",
      },
    }),
  );
  const started = [{ id: "shop", address: "http://127.0.0.1:20099/" }];
  const running = productsSection(copy, available, started);
  assert.match(running, /real AI/);
  assert.match(running, /The assistant is the computer's own claude\./);
  assert.ok(
    running.includes(
      `Open an exploration and write a first message; the project is ${copy}-demo.`,
    ),
  );
  // The stand-in beside it is still told, and the AI is no longer one of them.
  assert.match(running, /The code host is a fake board\./);
  // Not for a product the factory did not start, nor for one that says nothing.
  assert.doesNotMatch(productsSection(copy, available), /real AI/);
  assert.doesNotMatch(productsSection(copy, available, []), /real AI/);
  assert.doesNotMatch(
    productsSection(copyWithShop(), available, started),
    /real AI/,
  );
});
