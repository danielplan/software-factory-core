import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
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
    { id: "shop", address: "http://127.0.0.1:20099/", screen: true },
  ]);
  assert.match(running, /Stand-ins are switched on/);
  assert.match(running, /the code host is a fake board/);
  assert.doesNotMatch(productsSection(copy, available), /Stand-ins/);
  assert.doesNotMatch(productsSection(copy, available, []), /Stand-ins/);
});

test("the check is given the stand-in sign-in to use, and never to make an account", () => {
  const copy = copyWithShop();
  const write = (standIns: object) => {
    writeFileSync(
      join(copy, "shop", "product.json"),
      JSON.stringify({
        id: "shop",
        name: "Shop",
        kind: "react-web-app",
        port: 4711,
        standIns,
      }),
    );
  };
  const started = [
    { id: "shop", address: "http://127.0.0.1:20099/", screen: true },
  ];
  write({
    about: "A made-up user is made when the product starts.",
    env: { PRETEND_USER: "1" },
    signIn: { user: "check@example.test", password: "made-up-pass-1" },
  });
  const running = productsSection(copy, available, started);
  assert.match(running, /sign-in/i);
  assert.match(running, /check@example\.test/);
  assert.match(running, /made-up-pass-1/);
  // The page says it was used; no account is made.
  assert.match(running, /say on the page that you used it/i);
  assert.match(running, /never make an account/i);
  // Only for a started product, and only when the product declares one.
  assert.doesNotMatch(productsSection(copy, available, []), /check@example/);
  write({ about: "A fake board.", env: {} });
  assert.doesNotMatch(productsSection(copy, available, started), /sign-in/i);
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
  const started = [
    { id: "shop", address: "http://127.0.0.1:20099/", screen: true },
  ];
  const running = productsSection(copy, available, started);
  assert.match(running, /The AI is made up in your copy/);
  assert.ok(running.includes(join(copy, "factory", "scratch", "real-ai")));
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

test("the situations a product has are one line in the first message", () => {
  const copy = copyWithShop();
  assert.doesNotMatch(productsSection(copy, available), /start with/);
  writeFileSync(
    join(copy, "shop", "product.json"),
    JSON.stringify({
      id: "shop",
      name: "Shop",
      kind: "react-web-app",
      world: "world",
    }),
  );
  mkdirSync(join(copy, "shop", "world"));
  for (const key of ["sold-out", "normal-day"])
    writeFileSync(
      join(copy, "shop", "world", `${key}.json`),
      JSON.stringify({
        name: key,
        about: "",
        clock: "2026-01-05T09:00:00.000Z",
        signed_in: {},
        tables: {},
      }),
    );
  assert.match(
    productsSection(copy, available),
    /You can start with: normal day, sold out\./,
  );
});
