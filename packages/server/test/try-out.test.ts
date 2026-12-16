import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { CopyProblem } from "../src/plugs/work.ts";
import { group, saveShots, SEEN, setup } from "./try-out-fixture.ts";

test("a bug that is seen: the steps, the cause with its file, the pictures that exist, other bugs, and the copy's way of starting the product", async () => {
  const { tries, store, runs, closed, seen, thing } = setup({
    run: (_run, copy) => {
      saveShots(copy);
      return Promise.resolve(SEEN);
    },
  });
  const started = tries.start("G-1");
  assert.equal(started.state, "waiting");
  assert.equal(thing()?.tryOut?.state, "waiting");
  await tries.settled();
  const result = thing()?.tryOut;
  assert.equal(result?.state, "seen");
  assert.ok(result);
  assert.deepEqual(result.steps, [
    "Open the basket",
    "Add gloves",
    "Reload the page",
  ]);
  assert.equal(result.file, "src/basket.ts");
  assert.match(result.cause, /Likely/);
  // The picture it named but never saved is not kept.
  assert.deepEqual(result.pictures, ["before.png", "after.png"]);
  const folder = join(store.root, "signals", "tryouts", "G-1");
  assert.ok(existsSync(join(folder, "after.png")));
  assert.deepEqual(
    result.others.map((one) => [one.id, one.title, one.added]),
    [["O-1", "The total ignores the discount", false]],
  );
  assert.deepEqual(seen, ["G-1"]);
  assert.equal(closed.length, 1);
  // Read-only, the browser the only other tool, in the copy, 15 minutes.
  const [run] = runs;
  assert.ok(run);
  assert.equal(run.readOnly, true);
  assert.deepEqual(run.tools, ["Read", "Grep", "Glob"]);
  assert.equal(run.mcp?.name, "browser");
  assert.equal(run.timeLimitMs, 15 * 60_000);
  assert.match(run.cwd, /copy$/);
  assert.match(run.prompt, /The basket is empty after a reload/);
  assert.match(run.prompt, /running at http:\/\/localhost:20099/);
  assert.match(run.prompt, /scratch.*<what>\.png/);
  assert.match(run.instructions ?? "", /You are Sieve/);
  assert.match(run.instructions ?? "", /# The try-out skill/);
  assert.match(run.instructions ?? "", /Use a copy/);
});

test("what works is Not seen, with what was tried and what it would need, and no bug made up", async () => {
  const { tries, thing } = setup({
    run: () =>
      Promise.resolve(
        JSON.stringify({
          result: "not-seen",
          tried: ["Added gloves and reloaded", "Did it twice", "Went back"],
          needs: "Which page the person had open",
          others: [],
        }),
      ),
  });
  tries.start("G-1");
  await tries.settled();
  const result = thing()?.tryOut;
  assert.equal(result?.state, "not-seen");
  assert.ok(result);
  assert.equal(result.tried.length, 3);
  assert.equal(result.needs, "Which page the person had open");
  assert.deepEqual(result.steps, []);
  assert.equal(thing()?.type, "bug");
});

test("Could not try: a product that does not start says why, and an answer that cannot be read is never Not seen", async () => {
  const down = setup({
    inCopy: () =>
      Promise.reject(
        new CopyProblem("The product did not start in a copy of its own."),
      ),
  });
  down.tries.start("G-1");
  await down.tries.settled();
  assert.equal(down.thing()?.tryOut?.state, "could-not");
  assert.equal(
    down.thing()?.tryOut?.why,
    "The product did not start in a copy of its own.",
  );
  assert.equal(down.runs.length, 0);

  for (const said of [
    "I could not tell.",
    JSON.stringify({ result: "seen", steps: [], happened: "" }),
    JSON.stringify({ result: "not-seen", tried: [] }),
    JSON.stringify({ result: "could-not", why: "No account to sign in with." }),
  ]) {
    const one = setup({ run: () => Promise.resolve(said) });
    one.tries.start("G-1");
    await one.tries.settled();
    assert.equal(one.thing()?.tryOut?.state, "could-not", said);
  }
  const account = setup({
    run: () =>
      Promise.resolve(
        JSON.stringify({
          result: "could-not",
          why: "No account to sign in with.",
        }),
      ),
  });
  account.tries.start("G-1");
  await account.tries.settled();
  assert.equal(account.thing()?.tryOut?.why, "No account to sign in with.");
});

test("a wish or feedback is not tried; one already trying is not started again", async () => {
  const { tries, runs, thing } = setup({
    groups: [group({ id: "G-2", type: "wish", kind: "explore" }), group()],
  });
  assert.throws(() => tries.start("G-2"), /Only a bug is tried out/);
  tries.auto(["G-2"]);
  await tries.settled();
  assert.equal(thing("G-2")?.tryOut, null);
  assert.equal(runs.length, 0);
  tries.start("G-1");
  assert.throws(() => tries.start("G-1"), /already/);
  assert.throws(() => tries.start("G-9"), /no signal/);
  await tries.settled();
});

test("two bugs at once go one after the other", async () => {
  const order: string[] = [];
  let release: () => void = () => undefined;
  const first = new Promise<void>((done) => {
    release = done;
  });
  const { tries, thing } = setup({
    groups: [group(), group({ id: "G-2", title: "Another bug" })],
    run: async (run) => {
      order.push(run.prompt.includes("Another") ? "second" : "first");
      if (order.length === 1) await first;
      return JSON.stringify({ result: "not-seen", tried: ["A try"] });
    },
  });
  tries.start("G-1");
  tries.start("G-2");
  await new Promise((done) => setTimeout(done, 20));
  assert.deepEqual(order, ["first"]);
  assert.equal(thing("G-1")?.tryOut?.state, "running");
  assert.equal(thing("G-2")?.tryOut?.state, "waiting");
  release();
  await tries.settled();
  assert.deepEqual(order, ["first", "second"]);
  assert.equal(thing("G-2")?.tryOut?.state, "not-seen");
});

test("it waits while the builder is working, and never slows a build", async () => {
  let building = true;
  const { tries, runs, thing } = setup({ busy: () => building });
  tries.start("G-1");
  await new Promise((done) => setTimeout(done, 30));
  assert.equal(runs.length, 0);
  assert.equal(thing()?.tryOut?.state, "waiting");
  building = false;
  await tries.settled();
  assert.equal(runs.length, 1);
  assert.equal(thing()?.tryOut?.state, "seen");
});
