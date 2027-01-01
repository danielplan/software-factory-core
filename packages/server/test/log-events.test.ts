import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { test } from "node:test";

import {
  type Child,
  type Claude,
  closeLog,
  currentRun,
  KobbleStore,
  LOG_EVENTS,
  logEvent,
  logFolderIn,
  type LogEvent,
  openLog,
  readLog,
  run,
  type RunOptions,
  WarmClaude,
} from "@software-factory/core";

import { askDoor, CARD_DOOR, withCardDoor } from "../src/cards/door.ts";
import {
  explorationForTalk,
  removeIfEmpty,
} from "../src/extensions/explorations/beginning.ts";
import { runWatched } from "../src/extensions/signals/watched-run.ts";
import { closeRunsCutOff } from "../src/extensions/factory/builder/close-cut.ts";
import { runsFileIn } from "../src/extensions/factory/builder/build-runs.ts";
import { waitFor } from "../src/extensions/factory/builder/wait-for.ts";
import { keepRunning } from "../src/keep-running.ts";
import { endLife, startLife } from "../src/log/life.ts";
import { upgradeKobble } from "../src/updates/self-upgrade.ts";
import { ProjectUpdates } from "../src/updates/project-updates.ts";
import { Restarts } from "../src/updates/restarts.ts";
import { planDropped, signalsRun } from "./auto-stage.ts";
import {
  type Kept,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";
import { pretendClaude as pretendKobold } from "./pretend-claude.ts";
import { kobbleStage } from "./stage.ts";
import { killedKobble, leftBehind } from "./log-process.ts";
import {
  browserRestarted,
  checksRun,
  codeChanged,
  noDatabase,
  testDatabase,
  gitFor,
  heldCard,
  merges,
  ownerTried,
  releaseHook,
} from "./log-stages.ts";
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

async function update(after: () => Promise<void>) {
  const updates = new ProjectUpdates({
    root: join(home, "shop"),
    branch: "main",
    git: gitFor(),
    after,
  });
  await updates.update().catch(() => undefined);
}

// An upgrade whose checks met a test file whose Node dies once.
async function upgradePastCrash() {
  const where = crashProject({
    tests: (marker) => ({ "a.test.js": aborting(marker("a"), 1) }),
  });
  await upgradeKobble("0.11.1", "0.12.0", where.steps);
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
  const restarts = new Restarts({
    restart: () => Promise.resolve(),
    waitMs: 1,
  });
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

// The card's line, step by step.
let built: Promise<unknown> | null = null;
const oneBuild = () => (built ??= build(writes));

const HAPPENS: Record<LogEvent, () => unknown> = {
  "kobble.started": process9,
  "kobble.stopped": process9,
  "kobble.crashed": process9,
  "kobble.ended-unknown": process9,
  "kobble.told-to-stop": process9,
  "kobble.switched-off": () => {
    // What a Kobble leaves behind when its computer goes off.
    const marker = join(logFolderIn(home), "alive", "gone-with-the-computer");
    mkdirSync(join(logFolderIn(home), "alive"), { recursive: true });
    writeFileSync(marker, "1");
    utimesSync(marker, new Date(0), new Date(0));
    startLife(home, "After a restart of the computer");
    endLife("kobble.stopped", "The test is done");
  },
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
  "agent.leftovers": leftBehind,
  "checks.code-changed": () => codeChanged(writes),
  "step.temp-removed": () =>
    build((options) => {
      writeFileSync(join(options.tempFolder ?? "", "tmp.left"), "");
      return writes(options);
    }),
  "browser.restarted": browserRestarted,
  "program.stopped": () =>
    assert.rejects(
      runWatched(process.execPath, ["-e", "setInterval(() => {}, 1000)"], {
        quietMs: 500,
      }),
    ),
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
  "card.kobble-older": async () => {
    const { copy, source } = await project();
    const git = (...args: string[]) => run("git", ["-C", source, ...args]);
    const file = join(source, "factory", "factory.json");
    const settings = JSON.parse(readFileSync(file, "utf8")) as object;
    writeFileSync(file, JSON.stringify({ ...settings, core: "99.0.0" }));
    await git("commit", "--quiet", "-am", "newer");
    await git("push", "--quiet", "origin", "main");
    const kept = new Map<number, Kept>([
      [2, { title: "Greet", stage: "todo", body: "Hi.", comments: [] }],
    ]);
    const { claude } = pretendClaude(writes);
    const staged = setUp(kept, claude, copy, [], 1, { project: source });
    staged.work.switch("build", true, "by the test");
    await settled(staged.work);
    staged.work.stop();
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
  "card.held": () => heldCard(join(home, "shop")),
  "agent.begun": claudeThatEnds,
  "agent.ended": claudeThatEnds,
  "merge.asked": () => merges(() => Promise.resolve({})),
  "merge.step": () => merges(() => Promise.resolve({})),
  "merge.ended": () => merges(() => Promise.resolve({})),
  "checks-run.asked": checksRun,
  "checks-run.ended": checksRun,
  "checks-run.own": ownerTried,
  "update.test-again": upgradePastCrash,
  "release.step": () => releaseHook(home),
  "release.ended": () => releaseHook(home),
  "builder.switched": oneBuild,
  "builder.held": async () => {
    const { copy } = await project();
    const kept = new Map<number, Kept>();
    const { work } = setUp(kept, pretendClaude(() => "").claude, copy, []);
    work.hold("Another board is connected");
  },
  "bug.sent": () => signalsRun(true),
  "bug.waits": () => signalsRun(true, { failing: true }),
  "signals.started": () => signalsRun(false),
  "signals.paused": () => signalsRun(false, { limited: true }),
  "plan.made": () => signalsRun(false),
  "plan.asks": () =>
    signalsRun(false, { plans: [{ explore: "A page, or the order?" }] }),
  "plan.failed": () => signalsRun(false, { plans: ["Hm."] }),
  "plan.dropped": planDropped,
  refused,
  "passed-over": () => merges(() => Promise.reject(new Error("out of reach"))),
  "wait.failed": async () => {
    await waitFor(
      { words: "done" },
      {
        watch: () => () => Promise.reject(new Error("Session not found")),
        wait: async () => {},
        about: { project: "shop", card: 7 },
      },
    );
  },
  "database.started": () => testDatabase(home),
  "database.removed": () => testDatabase(home),
  "agent.card-failed": async () => {
    const codex: Claude = {
      run: async (options) => {
        const door = options.env?.[CARD_DOOR] ?? "";
        await askDoor(door, ["list"], () => undefined);
        return { ok: true, text: "" };
      },
    };
    await withCardDoor(codex, () =>
      Promise.reject(new Error("the board is gone")),
    ).run({
      cwd: home,
      prompt: "",
      readOnly: false,
      codexFullAccess: true,
      onActivity: () => undefined,
    });
  },
  "exploration.removed": () => {
    const store = new KobbleStore(mkdtempSync(join(home, "explorations-")));
    const { id } = explorationForTalk(store);
    assert.ok(removeIfEmpty(store, id, "nobody said anything in it"));
  },
  "database.unavailable": noDatabase,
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
