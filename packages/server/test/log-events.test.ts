import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { test } from "node:test";
import { setImmediate } from "node:timers/promises";

import {
  type Child,
  type Claude,
  closeLog,
  currentRun,
  LOG_EVENTS,
  logEvent,
  type LogEvent,
  openLog,
  readLog,
  type RunOptions,
  WarmClaude,
} from "@software-factory/core";

import { ReleaseHook } from "../src/extensions/releases/release-hook.ts";
import { closeRunsCutOff } from "../src/extensions/factory/builder/close-cut.ts";
import { runsFileIn } from "../src/extensions/factory/builder/build-runs.ts";
import { MergeQueue } from "../src/extensions/factory/builder/merge-queue.ts";
import { TestDatabases } from "../src/extensions/factory/builder/test-database.ts";
import { keepRunning } from "../src/keep-running.ts";
import { endLife, startLife } from "../src/log/life.ts";
import { upgradeKobble } from "../src/updates/self-upgrade.ts";
import { ProjectUpdates } from "../src/updates/project-updates.ts";
import { Restarts } from "../src/updates/restarts.ts";
import {
  type Kept,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";
import { pretendClaude as pretendKobold } from "./pretend-claude.ts";
import { pretendDocker } from "./pretend-docker.ts";
import { kobbleStage } from "./stage.ts";
import { killedKobble } from "./log-process.ts";
import { aborting, crashProject } from "./upgrade-crash-stage.ts";

// Every kind of event Kobble writes into its log, made to happen by the code
// that writes it, and its line read back. A new kind of event without one
// here does not type check.

const home = mkdtempSync(join(tmpdir(), "log-events-"));

// A card built by a builder whose Claude answers as `turn` says.
async function build(
  turn: ((options: RunOptions) => string | null) | Claude,
  checks: boolean[] = [],
  before: (runs: string) => void = () => {},
) {
  const { copy } = await project();
  const kept = new Map<number, Kept>([
    [2, { title: "Greet", stage: "todo", body: "Say hello.", comments: [] }],
  ]);
  const claude = typeof turn === "function" ? pretendClaude(turn).claude : turn;
  const staged = setUp(kept, claude, copy, checks);
  before(staged.runs);
  staged.work.switch("build", true, "by the test");
  await settled(staged.work);
  return staged;
}

const writes = (options: RunOptions) => {
  writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
  return "Added a greeting.\nSTATUS: done";
};

function gitFor() {
  let merged = 0;
  return (args: string[]) => {
    const line = args.join(" ");
    let log: string[] = [];
    if (line.startsWith("rev-list --count --first-parent"))
      log = [merged === 0 ? "2" : "0"];
    else if (line.startsWith("rev-list --count")) log = ["0"];
    else if (line.startsWith("branch")) log = ["main"];
    else if (line.startsWith("merge")) merged += 1;
    return Promise.resolve({ ok: true, log });
  };
}

async function update(after: () => Promise<void>) {
  const updates = new ProjectUpdates({
    root: join(home, "shop"),
    branch: "main",
    git: gitFor(),
    after,
  });
  await updates.update().catch(() => undefined);
}

async function merges(run: () => Promise<Record<string, never>>) {
  const queue = new MergeQueue({
    file: undefined,
    run: (_job, on) => {
      on.phase("main");
      return run();
    },
    interrupt: () => {},
    onChange: () => {},
  });
  queue.add(3, true);
  await setImmediate();
}

// An upgrade whose checks met a test file whose Node dies once.
async function upgradePastCrash() {
  const where = crashProject({
    tests: (marker) => ({ "a.test.js": aborting(marker("a"), 1) }),
  });
  await upgradeKobble("0.11.1", "0.12.0", where.steps);
}

async function releaseHook() {
  const folder = join(home, "released");
  mkdirSync(folder, { recursive: true });
  writeFileSync(
    join(folder, "factory.json"),
    JSON.stringify({ name: "Co", hooks: { "release.after": "true" } }),
  );
  mkdirSync(join(folder, "factory"), { recursive: true });
  writeFileSync(
    join(folder, "factory", "hooks.yml"),
    "release.after: 'true'\n",
  );
  const hook = new ReleaseHook({ project: folder, changed: () => {} });
  // The folder is no git repository, so the hook's copy cannot be made: it
  // runs, and says it failed.
  hook.declared = () => true;
  hook.start("1.0.0");
  while (hook.shown()?.state === "running") await setImmediate();
}

function claudeThatEnds() {
  const stdout = new PassThrough();
  let close: ((code: number | null) => void) | undefined;
  const child: Child = {
    stdin: new PassThrough(),
    stdout,
    stderr: null,
    kill: () => true,
    on: (event: string, listener: never) => {
      if (event === "close") close = listener;
    },
  };
  const claude = new WarmClaude("claude", { start: () => child });
  const answer = claude.run({
    cwd: join(home, "shop-factory-copies", "card-7"),
    prompt: "Hello",
    session: { id: "one", resume: false },
    readOnly: false,
    onActivity: () => {},
  });
  close?.(3);
  return answer;
}

const waiting = async () => {
  const restarts = new Restarts({ restart: () => Promise.resolve() });
  let looks = 0;
  restarts.join({
    name: "shop",
    folder: home,
    atWork: () => (looks++ === 0 ? { cards: [4] } : null),
    hold: () => {},
    waits: () => {},
    ending: () => {},
    parts: () => [],
  });
  await restarts.ask({ project: "shop", from: "1.0.0", to: "1.1.0" });
};

async function refused() {
  const staged = await kobbleStage(pretendKobold([]).claude);
  staged.session.createCompany({ name: "Acme", about: "" });
  openLog({ home });
  const answer = await staged.post("/api/work/answer", { number: 1 });
  assert.notEqual(answer.status, 200);
  staged.server.closeAllConnections();
  staged.server.close();
}

const errorCaught = () => {
  keepRunning(() => {});
  const uncaught = process.listeners("uncaughtException").at(-1);
  const unhandled = process.listeners("unhandledRejection").at(-1);
  assert.ok(uncaught && unhandled);
  process.removeListener("uncaughtException", uncaught);
  process.removeListener("unhandledRejection", unhandled);
  uncaught(new Error("boom"), "uncaughtException");
};

let killed: Promise<void> | null = null;
// A real Kobble, started, killed and started again (log-process.ts).
const process9 = () => (killed ??= killedKobble(home));

// A test database started for a step, and removed when it ends.
async function testDatabase() {
  const given = new TestDatabases({
    copy: home,
    docker: pretendDocker().docker,
  });
  await given.start({ kind: "postgres", image: "postgres:17" });
  await given.close();
}

// The card's line, step by step.
let built: Promise<unknown> | null = null;
const oneBuild = () => (built ??= build(writes));

const HAPPENS: Record<LogEvent, () => unknown> = {
  "kobble.started": process9,
  "kobble.stopped": process9,
  "kobble.crashed": process9,
  "kobble.ended-unknown": process9,
  "kobble.restarting": () => {
    startLife(home, "A test");
    endLife("kobble.restarting", "A new version is installed");
  },
  "kobble.error": errorCaught,
  "update.found": () => update(() => Promise.resolve()),
  "update.taken": () => update(() => Promise.resolve()),
  "update.installed": () => update(() => Promise.resolve()),
  "update.failed": () => update(() => Promise.reject(new Error("no"))),
  "update.waiting": waiting,
  "card.step-begun": oneBuild,
  "card.step-ended": oneBuild,
  "card.waiting": () =>
    build({
      run: () =>
        Promise.resolve({
          ok: false,
          text: "",
          error: "You've hit your session limit · resets 7:50pm (Europe/Rome)",
        }),
    }),
  "card.retried": () =>
    build(() => {
      throw new Error("Something broke");
    }),
  "card.paused": async () => {
    const { copy } = await project();
    const kept = new Map<number, Kept>([
      [2, { title: "Greet", stage: "todo", body: "Hi.", comments: [] }],
    ]);
    const claude = pretendClaude((options) => {
      staged.jobs.holds.ask(2, "The owner pressed Pause");
      return writes(options);
    });
    const staged = setUp(kept, claude.claude, copy, []);
    staged.work.switch("build", true, "by the test");
    await settled(staged.work);
  },
  "card.resumed": () =>
    build(writes, [], (runs) => {
      const step = (name: string) => ({
        step: name,
        outcome: "passed",
        at: "2026-01-01T00:00:00Z",
        note: null,
      });
      writeFileSync(
        runs,
        JSON.stringify({
          runs: [
            {
              card: 2,
              started: "2026-01-01T00:00:00Z",
              ended: null,
              steps: [step("take"), step("sync")],
            },
          ],
        }),
      );
    }),
  "card.cut-off": () => {
    const copies = join(home, "copies");
    mkdirSync(copies, { recursive: true });
    writeFileSync(
      runsFileIn(copies),
      JSON.stringify({
        runs: [
          {
            card: 9,
            started: "2026-01-01T00:00:00Z",
            ended: null,
            steps: [],
            kobble: "gone",
          },
        ],
      }),
    );
    closeRunsCutOff(join(home, "shop"), copies, new Date(), home);
  },
  "card.gave-up": () => build(writes, Array<boolean>(20).fill(false)),
  "agent.begun": claudeThatEnds,
  "agent.ended": claudeThatEnds,
  "merge.asked": () => merges(() => Promise.resolve({})),
  "merge.step": () => merges(() => Promise.resolve({})),
  "merge.ended": () => merges(() => Promise.resolve({})),
  "update.test-again": upgradePastCrash,
  "release.step": releaseHook,
  "release.ended": releaseHook,
  "builder.switched": oneBuild,
  "builder.held": async () => {
    const { copy } = await project();
    const kept = new Map<number, Kept>();
    const { work } = setUp(kept, pretendClaude(() => "").claude, copy, []);
    work.hold("Another board is connected");
  },
  refused,
  "passed-over": () => merges(() => Promise.reject(new Error("out of reach"))),
  "database.started": testDatabase,
  "database.removed": testDatabase,
  "database.unavailable": async () => {
    await new TestDatabases({
      copy: home,
      docker: pretendDocker({ installed: false }).docker,
    }).start({ kind: "postgres", image: "postgres:17" });
  },
};

test("every kind of event leaves its line", async (t) => {
  t.after(closeLog);
  for (const what of LOG_EVENTS)
    await t.test(what, async () => {
      openLog({ home });
      // What happened once for another event is read, not made again.
      await HAPPENS[what]();
      const found = readLog(home, { limit: 10_000 }).filter(
        (line) => line.what === what,
      );
      assert.ok(found.length > 0, `no line for ${what}`);
      for (const line of found) {
        assert.ok(line.why.length > 0, `${what} says no why`);
        assert.ok(line.version && line.at && line.run, `${what} is not whole`);
      }
    });
  assert.ok(currentRun());
  logEvent({ what: "refused", why: "the end" });
});
