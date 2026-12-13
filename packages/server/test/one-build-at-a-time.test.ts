import assert from "node:assert/strict";
import { test } from "node:test";

import type { Claude } from "@software-factory/core";

import { BuildLine } from "../src/extensions/explorations/build-line.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// Doodle builds the prototypes itself: one at a time in each exploration,
// and the chat waits while it builds.

// A build that ends when the test says.
function heldBuild(log: string[], name: string) {
  let end = () => {};
  const build = () => {
    log.push(`start ${name}`);
    return new Promise<void>((resolve) => {
      end = () => {
        log.push(`end ${name}`);
        resolve();
      };
    });
  };
  return {
    build,
    end: () => {
      end();
    },
  };
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

test("builds asked at once in one exploration run one after another, in the order asked", async () => {
  const line = new BuildLine();
  const log: string[] = [];
  const a = heldBuild(log, "A");
  const b = heldBuild(log, "B");
  const c = heldBuild(log, "C");
  assert.equal(line.run("X-1", a.build), "now");
  assert.equal(line.run("X-1", b.build), "inLine");
  assert.equal(line.run("X-1", c.build), "inLine");
  assert.deepEqual(log, ["start A"]);
  a.end();
  await tick();
  assert.deepEqual(log, ["start A", "end A", "start B"]);
  b.end();
  await tick();
  c.end();
  await tick();
  assert.deepEqual(log, [
    "start A",
    "end A",
    "start B",
    "end B",
    "start C",
    "end C",
  ]);
});

test("another exploration does not wait, a failed build lets the next one start, and dropped ones never start", async () => {
  const line = new BuildLine();
  const log: string[] = [];
  const a = heldBuild(log, "A");
  assert.equal(line.run("X-1", a.build), "now");
  assert.equal(line.run("X-2", heldBuild(log, "other").build), "now");
  assert.equal(
    line.run("X-1", () => Promise.reject(new Error("could not"))),
    "inLine",
  );
  const c = heldBuild(log, "C");
  line.run("X-1", c.build);
  a.end();
  await tick();
  await tick();
  assert.deepEqual(log, ["start A", "start other", "end A", "start C"]);
  // Handed off: what still waits is not built.
  const d = heldBuild(log, "D");
  line.run("X-1", d.build);
  line.drop("X-1");
  c.end();
  await tick();
  assert.equal(log.includes("start D"), false);
});

// Builds (the runs that write code) wait for `release`; Doodle's turns do not.
function holdBuilds(claude: Claude) {
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const run = claude.run.bind(claude);
  let builds = 0;
  claude.run = async (options) => {
    if (!options.readOnly) {
      builds += 1;
      await gate;
    }
    return run(options);
  };
  return { release, builds: () => builds };
}

async function until(check: () => Promise<boolean>): Promise<void> {
  while (!(await check()))
    await new Promise((resolve) => setTimeout(resolve, 20));
}

test("while Doodle builds, the chat waits and a second prototype waits its turn; then both are built one after another", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        ["change_prototype", { prototype: "A", change: "Bigger button" }],
        ["change_prototype", { prototype: "B", change: "Bold title" }],
      ],
      reply: "I'm making the button bigger, then the title bold.",
    },
    { calls: [], reply: "I made the button bigger." },
    { calls: [], reply: "I made the title bold." },
    { calls: [], reply: "Ready to try." },
  ]);
  const held = holdBuilds(factory.claude);
  try {
    await factory.press("/say", { id: "X-1", text: "Bigger, and bold" });
    const making = async () =>
      (await factory.settled("X-1")).runs.filter((run) => run.making);
    await until(async () => (await making()).length === 2);
    await until(() => Promise.resolve(held.builds() === 1));
    // One build at a time: A is built, B waits its turn.
    await new Promise((resolve) => setTimeout(resolve, 200));
    assert.equal(held.builds(), 1);
    const waiting = (await making()).find((run) => run.version === "B");
    assert.match(waiting?.activity ?? "", /Waiting/);
    assert.match(factory.answers[0]?.[0] ?? "", /You are changing prototype A/);
    assert.match(factory.answers[0]?.[1] ?? "", /one at a time/);
    assert.doesNotMatch(factory.answers[0]?.join("\n") ?? "", /Tinker/);
    // The chat waits, with a plain reason.
    const refused = await factory.press("/say", { id: "X-1", text: "And?" });
    assert.notEqual(refused.status, 200);
    assert.match(
      String(refused.body.error),
      /^Doodle is building the prototype; you can write again once it is ready\.$/,
    );
    held.release();
    await until(async () => (await making()).length === 0);
    assert.equal(held.builds(), 2);
    assert.match(factory.seen[1]?.prompt ?? "", /Change prototype A/);
    assert.match(factory.seen[2]?.prompt ?? "", /Change prototype B/);
    // The build speaks as Doodle, in the first person.
    assert.match(factory.seen[1]?.prompt ?? "", /You are Doodle/);
    // Ready: the team writes again.
    const said = await factory.press("/say", { id: "X-1", text: "Nice" });
    assert.equal(said.status, 200);
  } finally {
    held.release();
    await factory.close();
  }
});
