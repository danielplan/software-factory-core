import assert from "node:assert/strict";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { generalRoot, KobbleStore } from "@software-factory/core";

import {
  notStartingIn,
  PrototypeKeeper,
} from "../src/extensions/explorations/keeper.ts";
import {
  idleHours,
  prototypesAtOnce,
} from "../src/extensions/explorations/running-settings.ts";
import { versionCopy } from "../src/prototypes/copies.ts";
import { PrototypeMode } from "../src/prototypes/mode.ts";
import { errorLineIn } from "../src/prototypes/start-errors.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// The prototypes of open explorations are kept ready: started once made,
// kept running while their exploration is open (a few at once, the most
// recently used), started again after a restart, and a start that fails
// says why on the card and to the kobolds.

// A start command that comes up: a page on a free port.
const SERVER = `node -e "const s=require('http').createServer((q,r)=>r.end('ok')).listen(0,'127.0.0.1',()=>console.log('FACTORY_URL=http://127.0.0.1:'+s.address().port))"`;

const ACME = join(import.meta.dirname, "..", "..", "..", "examples", "acme");

async function until(done: () => boolean | Promise<boolean>): Promise<void> {
  const stop = Date.now() + 60_000;
  while (!(await done())) {
    assert.ok(Date.now() < stop, "it did not happen in time");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

test("the line that says what went wrong is found among a start's output", () => {
  const expo = [
    "> shop@1.0.0 prototype",
    "> expo start --web",
    '\u001b[31mPluginError: Failed to resolve plugin for module "expo-camera" relative to "/x". Do you have node modules installed?\u001b[39m',
    "    at resolvePluginForModule (/x/node_modules/a.js:1:1)",
    "npm error code 1",
    "npm error A complete log of this run can be found in: /x/log",
  ];
  assert.equal(
    errorLineIn(expo),
    'PluginError: Failed to resolve plugin for module "expo-camera" relative to "/x". Do you have node modules installed?',
  );
  assert.equal(
    errorLineIn([
      "Starting…",
      'npm error Missing script: "dev"',
      "npm error code 1",
    ]),
    'npm error Missing script: "dev"',
  );
  assert.equal(errorLineIn(["Building", "no server here"]), "no server here");
  assert.equal(errorLineIn(["", "  "]), null);
  assert.ok((errorLineIn([`Error: ${"x".repeat(400)}`]) ?? "").length <= 240);
});

// A factory with the example's explorations (X-1 open, with prototypes A
// and B), a start command that comes up at once, and its settings.
function factoryWith(settings: string) {
  const parent = mkdtempSync(join(tmpdir(), "keeper-"));
  const project = join(parent, "shop");
  const root = join(project, "factory");
  mkdirSync(join(root, "settings"), { recursive: true });
  writeFileSync(
    join(root, "factory.json"),
    JSON.stringify({ name: "Shop", prototype: { start: "true" } }),
  );
  // How many prototypes run is general: this computer's, in Kobble's home.
  process.env.SOFTWARE_FACTORY_HOME = join(parent, "home");
  mkdirSync(join(generalRoot(), "settings"), { recursive: true });
  writeFileSync(join(generalRoot(), "settings", "prototypes.env"), settings);
  cpSync(join(ACME, "factory", "kobble"), join(root, "kobble"), {
    recursive: true,
  });
  const store = new KobbleStore(root);
  const clock = { now: 1_000_000 };
  const started: string[] = [];
  const keeperOn = (mode: PrototypeMode) =>
    new PrototypeKeeper({
      root,
      mode,
      store: () => store,
      now: () => clock.now,
      every: 3_600_000,
      // Comes up at once, as a start command that is quick.
      start: (exploration, key) => {
        started.push(`${exploration}/${key}`);
        mode.set(exploration, key, { state: "starting" });
        mode.set(exploration, key, {
          state: "running",
          url: "http://127.0.0.1:1",
        });
        return Promise.resolve();
      },
    });
  const modeOf = () =>
    new PrototypeMode({
      project,
      root,
      onChange: () => undefined,
      copyOf: (idea, key) => versionCopy(project, idea, key),
    });
  // Each prototype's copy folder's parent, where its mark is kept.
  mkdirSync(join(parent, "shop-prototypes", "X-1"), { recursive: true });
  mkdirSync(join(parent, "shop-prototypes", "X-2"), { recursive: true });
  return { parent, root, store, clock, started, keeperOn, modeOf };
}

test("the settings: three at once and a day unless set, kept within bounds", () => {
  const unset = factoryWith("");
  assert.equal(prototypesAtOnce(unset.root), 3);
  assert.equal(idleHours(unset.root), 24);
  const set = factoryWith(
    "FACTORY_PROTOTYPES_AT_ONCE=50\nFACTORY_PROTOTYPES_IDLE_HOURS=0\n",
  );
  assert.equal(prototypesAtOnce(set.root), 10);
  assert.equal(idleHours(set.root), 0);
});

test("at most so many run at once: the one used longest ago stops, never one being made", async () => {
  const on = factoryWith("FACTORY_PROTOTYPES_AT_ONCE=2\n");
  const mode = on.modeOf();
  const keeper = on.keeperOn(mode);
  const state = (id: string, key: string) => mode.runOf(id, key).state;
  keeper.used("X-1", "A");
  keeper.keep("X-1", "A");
  on.clock.now += 1000;
  keeper.used("X-1", "B");
  keeper.keep("X-1", "B");
  assert.equal(state("X-1", "A"), "running");
  assert.equal(state("X-1", "B"), "running");
  // Kept beside the copy, for after a restart.
  assert.ok(existsSync(join(on.parent, "shop-prototypes", "X-1", "a.used")));
  // A third one starts: A, used longest ago, stops.
  on.clock.now += 1000;
  keeper.used("X-2", "A");
  keeper.keep("X-2", "A");
  await until(() => state("X-1", "A") === "stopped");
  assert.equal(state("X-1", "B"), "running");
  assert.equal(state("X-2", "A"), "running");
  // Doodle is at work on B: it stays, the next oldest stops.
  mode.set("X-1", "B", { making: true });
  // Being made counts as used.
  assert.equal(keeper.lastUsed("X-1", "B"), on.clock.now);
  on.clock.now += 1000;
  keeper.keep("X-1", "A");
  await until(() => state("X-2", "A") === "stopped");
  assert.equal(state("X-1", "B"), "running");
  keeper.close();
});

test("kept running while open; stopped once handed off or dropped, or unused too long", async () => {
  const on = factoryWith("FACTORY_PROTOTYPES_IDLE_HOURS=2\n");
  const mode = on.modeOf();
  const keeper = on.keeperOn(mode);
  const state = (key: string) => mode.runOf("X-1", key).state;
  keeper.used("X-1", "A");
  keeper.keep("X-1", "A");
  keeper.used("X-1", "B");
  keeper.keep("X-1", "B");
  // An hour later, both still run.
  on.clock.now += 3_600_000;
  await keeper.sweep();
  assert.equal(state("A"), "running");
  // B is used again; three hours after A was, A stops, B runs on.
  keeper.used("X-1", "B");
  on.clock.now += 2 * 3_600_000;
  await keeper.sweep();
  assert.equal(state("A"), "stopped");
  assert.equal(state("B"), "running");
  // Handed off: B stops too, and no prototype of it starts again.
  const x1 = on.store.get("explorations", "X-1");
  assert.ok(x1);
  on.store.put("explorations", { ...x1, status: "handed-off" });
  await keeper.sweep();
  assert.equal(state("B"), "stopped");
  keeper.keep("X-1", "B");
  assert.equal(state("B"), "stopped");
  keeper.close();
});

test("after a restart the most recently used start again, within the number at once", async () => {
  const on = factoryWith("FACTORY_PROTOTYPES_AT_ONCE=1\n");
  const before = on.keeperOn(on.modeOf());
  before.used("X-1", "A");
  on.clock.now += 1000;
  before.used("X-1", "B");
  before.close();
  // The factory starts again: a new mode, nothing runs.
  const mode = on.modeOf();
  const keeper = on.keeperOn(mode);
  on.started.length = 0;
  keeper.resume();
  assert.deepEqual(on.started, ["X-1/B"]);
  assert.equal(mode.runOf("X-1", "A").state, "stopped");
  keeper.close();
});

test("the prototypes that do not start say why, with the last lines, for Doodle", () => {
  const on = factoryWith("");
  const mode = on.modeOf();
  mode.set("X-1", "A", {
    state: "failed",
    problem: "Error: Cannot find module 'vite'",
    output: ["> dev", "Error: Cannot find module 'vite'", "  at x"],
  });
  mode.set("X-1", "B", { state: "running", url: "http://127.0.0.1:1" });
  const [said, ...more] = notStartingIn(mode.view("X-1"));
  assert.deepEqual(more, []);
  assert.match(said ?? "", /^A: Error: Cannot find module 'vite'\n/);
  assert.match(said ?? "", /What its start printed last:\n> dev/);
  // Once it runs again, its output is gone.
  mode.set("X-1", "A", { state: "running", url: "http://127.0.0.1:1" });
  assert.deepEqual(mode.runOf("X-1", "A").output, []);
});

// Comes up, then crashes once (it leaves a mark in its copy); comes up
// for good when started again.
const CRASHES_ONCE = `node -e "const fs=require('fs');const first=!fs.existsSync('crashed');const s=require('http').createServer((q,r)=>r.end('ok')).listen(0,'127.0.0.1',()=>{console.log('FACTORY_URL=http://127.0.0.1:'+s.address().port);if(first){fs.writeFileSync('crashed','');setTimeout(()=>{console.error('TypeError: x is undefined');process.exit(1)},300)}})"`;

test("a prototype that crashed after it came up is started again by itself, once", async () => {
  const factory = await explorationsFactory([], CRASHES_ONCE);
  try {
    await factory.press("/open", { id: "X-1", key: "A" });
    const run = async () =>
      (await factory.page("X-1")).runs.find((one) => one.version === "A");
    await until(async () => existsSync(join(copyOf(factory), "crashed")));
    // It crashed, and came up again by itself.
    await until(async () => {
      const now = await run();
      return now?.state === "running" && now.url !== null;
    });
  } finally {
    await factory.close();
  }
});

function copyOf(factory: { project: string }): string {
  return versionCopy(factory.project, "X-1", "A").folder;
}

test("a start that fails keeps its last lines; the card and Doodle hear what went wrong", async () => {
  const factory = await explorationsFactory([
    { calls: [], reply: "Prototype A does not start: a module is missing." },
  ]);
  try {
    await factory.press("/open", { id: "X-1", key: "A" });
    const failed = async () =>
      (await factory.page("X-1")).runs.find(
        (one) => one.version === "A" && one.state === "failed",
      );
    await until(async () => (await failed()) !== undefined);
    const run = await failed();
    assert.ok(run);
    assert.equal(run.problem, "no server here");
    assert.deepEqual(run.output, ["no server here"]);
    await factory.press("/say", { id: "X-1", text: "Why is A blank?" });
    await factory.settled("X-1");
    assert.match(
      factory.seen[0]?.prompt ?? "",
      /Prototypes that do not start now, each with what its start printed:\nA: no server here/,
    );
  } finally {
    await factory.close();
  }
});

test("opening one prototype leaves the others running", async () => {
  const factory = await explorationsFactory([], SERVER);
  try {
    await factory.press("/open", { id: "X-1", key: "A" });
    await factory.press("/open", { id: "X-1", key: "B" });
    const running = async () =>
      (await factory.page("X-1")).runs
        .filter((one) => one.state === "running")
        .map((one) => one.version)
        .toSorted((a, b) => a.localeCompare(b));
    await until(async () => (await running()).length === 2);
    assert.deepEqual(await running(), ["A", "B"]);
    // Dropped: they stop.
    await factory.press("/drop", { id: "X-1" });
    assert.deepEqual(await running(), []);
  } finally {
    await factory.close();
  }
});

test("once Doodle built a prototype it runs, without anyone opening it, and counts as used", async () => {
  const factory = await explorationsFactory(
    [
      {
        calls: [
          [
            "prototype",
            { action: "start", choice: "choice-1", options: ["C"] },
          ],
        ],
        reply: "Built it.",
      },
    ],
    SERVER,
  );
  try {
    await factory.press("/say", { id: "X-1", text: "Show me option C" });
    await factory.settled("X-1");
    await until(async () => {
      const run = (await factory.page("X-1")).runs.find(
        (one) => one.version === "C",
      );
      return run?.making === false && run.state === "running";
    });
    assert.ok(
      existsSync(`${versionCopy(factory.project, "X-1", "C").folder}.used`),
    );
  } finally {
    await factory.close();
  }
});
