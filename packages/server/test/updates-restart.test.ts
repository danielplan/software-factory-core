import assert from "node:assert/strict";
import { test } from "node:test";

import {
  afterUpdate,
  WAITING_FOR_KOBOLDS,
  whenCurrent,
} from "../src/updates/served.ts";

// What follows an update: installing, and starting the products or the
// factory itself again on a new Kobble.

function steps() {
  const said: string[] = [];
  const done: string[] = [];
  const options = {
    install: () => {
      done.push("install");
      return Promise.resolve();
    },
    newKobble: () => false,
    restartRunning: () => {
      done.push("products");
      return Promise.resolve();
    },
    restartFactory: () => {
      done.push("factory");
      return Promise.resolve();
    },
  };
  const say = (step: string) => said.push(step);
  return { said, done, options, say };
}

test("after an update without package changes, the running products start again", async () => {
  const { said, done, options, say } = steps();
  await afterUpdate(options)(["src/app.ts"], say);
  assert.deepEqual(done, ["products"]);
  assert.deepEqual(said, ["Starting the products again"]);
});

test("changed package files are installed; a new Kobble starts the factory again", async () => {
  const one = steps();
  await afterUpdate(one.options)(["web/package-lock.json"], one.say);
  assert.deepEqual(one.done, ["install", "products"]);
  const two = steps();
  await afterUpdate({ ...two.options, newKobble: () => true })(
    ["package.json"],
    two.say,
  );
  assert.deepEqual(two.done, ["install", "factory"]);
  assert.deepEqual(two.said, [
    "Installing what the changes need",
    "Starting the factory again on the new Kobble",
  ]);
  const three = steps();
  await afterUpdate({
    ...three.options,
    newKobble: () => true,
    restartFactory: undefined,
  })(["package.json"], three.say);
  assert.deepEqual(three.done, ["install", "products"]);
});

test("a Kobble on disk that is not the one running starts the factory again, after an update or when nothing came", async () => {
  // Coval, 11 Dec: the upgrade came by a pull by hand; the update after it
  // changed no package file, and the factory kept the old Kobble.
  const one = steps();
  await afterUpdate({ ...one.options, oldKobble: () => true })(
    ["src/app.ts"],
    one.say,
  );
  assert.deepEqual(one.done, ["factory"]);
  const two = steps();
  await whenCurrent({ ...two.options, oldKobble: () => true })(two.say);
  assert.deepEqual(two.done, ["factory"]);
  assert.deepEqual(two.said, ["Starting the factory again on the new Kobble"]);
  const three = steps();
  await whenCurrent({ ...three.options, oldKobble: () => false })(three.say);
  await whenCurrent({
    ...three.options,
    oldKobble: () => true,
    restartFactory: undefined,
  })(three.say);
  assert.deepEqual(three.done, []);
});

test("a new Kobble waits until the kobolds are done; the builder takes no new card meanwhile", async () => {
  const { said, done, options, say } = steps();
  let looks = 0;
  const held: (string | null)[] = [];
  await afterUpdate({
    ...options,
    newKobble: () => true,
    // At work for the first three looks.
    working: () => {
      looks++;
      if (looks <= 3) done.push("waiting");
      return looks <= 3;
    },
    hold: (why) => held.push(why),
    waitMs: 1,
  })(["package.json"], say);
  assert.deepEqual(done, [
    "install",
    "waiting",
    "waiting",
    "waiting",
    "factory",
  ]);
  assert.deepEqual(held, [WAITING_FOR_KOBOLDS]);
  assert.deepEqual(said, [
    "Installing what the changes need",
    WAITING_FOR_KOBOLDS,
    "Starting the factory again on the new Kobble",
  ]);
});

test("nobody at work: the factory starts again at once; a failed start lets the builder take cards again", async () => {
  const { said, done, options, say } = steps();
  const held: (string | null)[] = [];
  await afterUpdate({
    ...options,
    newKobble: () => true,
    working: () => false,
    hold: (why) => held.push(why),
  })(["package.json"], say);
  assert.deepEqual(done, ["install", "factory"]);
  assert.ok(!said.includes(WAITING_FOR_KOBOLDS));
  const two = steps();
  const heldTwo: (string | null)[] = [];
  await assert.rejects(
    afterUpdate({
      ...two.options,
      newKobble: () => true,
      working: () => false,
      hold: (why) => heldTwo.push(why),
      restartFactory: () => Promise.reject(new Error("no start")),
    })(["package.json"], two.say),
  );
  assert.deepEqual(heldTwo, [WAITING_FOR_KOBOLDS, null]);
});

test("Kobble's own factory starts again when an update changed the source it runs from", async () => {
  const own = steps();
  const ownSource = (changed: string[]) =>
    changed.some((file) => file.startsWith("packages/"));
  await afterUpdate({ ...own.options, ownSource })(
    ["packages/server/src/app.ts"],
    own.say,
  );
  assert.deepEqual(own.done, ["factory"]);
  // Only docs changed: the products start again, the factory stays.
  const docs = steps();
  await afterUpdate({ ...docs.options, ownSource })(["docs/a.md"], docs.say);
  assert.deepEqual(docs.done, ["products"]);
});

test("Kobble's own factory builds its page again when an update changed the page's source", async () => {
  const one = steps();
  const built: string[] = [];
  const ownSource = () => true;
  const buildPage = async () => {
    built.push("page");
  };
  await afterUpdate({ ...one.options, ownSource, buildPage })(
    ["packages/dashboard/src/app.tsx"],
    one.say,
  );
  assert.deepEqual(built, ["page"]);
  assert.equal(one.said[0], "Building Kobble's page");
  const two = steps();
  await afterUpdate({ ...two.options, ownSource, buildPage })(
    ["packages/server/src/app.ts"],
    two.say,
  );
  assert.deepEqual(built, ["page"]);
});
