import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";

import type { Available } from "@software-factory/core";
import { GIT } from "@software-factory/knowledge-base";

import type { Cards } from "../src/cards/cards.ts";
import {
  type Check,
  type CheckOutcome,
  type CheckResult,
} from "../src/extensions/factory/builder/checks.ts";
import {
  failingFiles,
  LEFT_FOR_MAIN,
  type MainOptions,
  pastMainFailures,
} from "../src/extensions/factory/builder/main-fails.ts";
import { Paused } from "../src/extensions/factory/builder/usage-limit.ts";

// A failure the card did not cause (in files it did not change) that main has
// too is checked once on main and shared; the card goes on past it, and one
// card tells the owner "Main fails <check>".

// A failing test's words, with its file in the folder it ran in.
const failure = (
  root: string,
  file = "name.test.ts",
) => `✖ rejects an empty name
  location: 'file://${root}/web/test/${file}:12:3'
✖ 1 failed`;
const AVAILABLE = {} as Available;
const left: string[] = [];

afterEach(() => {
  for (const folder of left.splice(0)) rmSync(folder, { recursive: true });
});

function gitIn(copy: string, ...args: string[]): void {
  const ran = spawnSync(GIT, ["-C", copy, ...args], { encoding: "utf8" });
  assert.equal(ran.status, 0, ran.stderr);
}

function repo(): string {
  const copy = mkdtempSync(join(tmpdir(), "main-fails-"));
  left.push(copy);
  const git = (...args: string[]) => {
    gitIn(copy, ...args);
  };
  git("init", "--quiet", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  mkdirSync(join(copy, "web"));
  writeFileSync(join(copy, "web", "a.txt"), copy);
  git("add", ".");
  git("commit", "--quiet", "-m", "main");
  git("update-ref", "refs/remotes/origin/main", "HEAD");
  return copy;
}

function moveMain(copy: string): void {
  writeFileSync(join(copy, "web", "b.txt"), "b");
  const git = (...args: string[]) => {
    gitIn(copy, ...args);
  };
  git("add", ".");
  git("commit", "--quiet", "-m", "main moves");
  git("update-ref", "refs/remotes/origin/main", "HEAD");
}

function failedOutcome(copy: string, output = failure(copy)): CheckOutcome {
  const check: Check = { name: "web", folder: join(copy, "web"), command: "v" };
  const result: CheckResult = { ...check, ok: false, output };
  return {
    passed: false,
    report: "report",
    failed: ["web"],
    results: [result],
  };
}

type Setup = {
  options: MainOptions;
  ran: string[];
  made: string[];
  commented: number[];
  activity: string[];
};

function setup(
  copy: string,
  mainSays: { ok: boolean; says: (root: string) => string },
  changed: string[] = [],
  existing: { number: number; title: string; closed: boolean }[] = [],
): Setup {
  const s: Setup = {
    ran: [],
    made: [],
    commented: [],
    activity: [],
    options: undefined as never,
  };
  const cards = {
    list: async () => existing,
    create: async (title: string) => {
      s.made.push(title);
      return { number: 900 };
    },
    comment: async (number: number) => {
      s.commented.push(number);
    },
  } as unknown as Cards;
  s.options = {
    copy,
    available: AVAILABLE,
    base: "main",
    changed,
    card: 436,
    cards,
    shell: async () => ({ ok: true, output: "" }),
    runIn: async (folder, checks) => {
      s.ran.push(folder);
      left.push(folder);
      return {
        passed: mainSays.ok,
        report: "",
        results: checks.map((c) => ({
          ...c,
          ok: mainSays.ok,
          output: mainSays.says(folder),
        })),
      };
    },
    onActivity: (line) => s.activity.push(line),
  };
  return s;
}

test("a failure main has too lets the card through and files one main card", async () => {
  const copy = repo();
  const s = setup(copy, { ok: false, says: failure });
  const outcome = await pastMainFailures(s.options, failedOutcome(copy));
  assert.equal(outcome.passed, true);
  assert.deepEqual(outcome.failed, []);
  assert.equal(outcome.report, "");
  assert.equal(s.ran.length, 1);
  assert.deepEqual(s.made, ["Main fails web"]);
  assert.ok(s.activity.some((line) => line.startsWith(LEFT_FOR_MAIN)));
});

test("main is not run on a full disk: the card waits, and nothing is kept for main", async () => {
  const copy = repo();
  const full = setup(copy, { ok: false, says: failure });
  full.options.disk = { room: () => Promise.resolve(1), full: () => true };
  await assert.rejects(
    pastMainFailures(full.options, failedOutcome(copy)),
    Paused,
  );
  assert.equal(full.ran.length, 0);
  assert.deepEqual(full.made, []);

  const roomy = setup(copy, { ok: false, says: failure });
  await pastMainFailures(roomy.options, failedOutcome(copy));
  assert.equal(roomy.ran.length, 1);
});

test("a second card at the same time reuses the result", async () => {
  const copy = repo();
  const first = setup(copy, { ok: false, says: failure });
  const second = setup(copy, { ok: false, says: failure });
  const [one, two] = await Promise.all([
    pastMainFailures(first.options, failedOutcome(copy)),
    pastMainFailures(second.options, failedOutcome(copy)),
  ]);
  assert.equal(one.passed && two.passed, true);
  assert.equal(first.ran.length + second.ran.length, 1);
  assert.equal(first.made.length + second.made.length, 1);
});

test("on a newer main commit the open card gets a comment, not a second card", async () => {
  const copy = repo();
  const open = [{ number: 77, title: "Main fails web", closed: false }];
  const s = setup(copy, { ok: false, says: failure }, [], open);
  moveMain(copy);
  await pastMainFailures(s.options, failedOutcome(copy));
  assert.deepEqual(s.commented, [77]);
  assert.deepEqual(s.made, []);
});

test("a failure in a file the card changed stays the card's, and main is not run", async () => {
  const copy = repo();
  const s = setup(copy, { ok: false, says: failure }, [
    "web/test/name.test.ts",
  ]);
  const outcome = await pastMainFailures(s.options, failedOutcome(copy));
  assert.equal(outcome.passed, false);
  assert.equal(s.ran.length, 0);
});

test("a check main passes stays failed", async () => {
  const copy = repo();
  const s = setup(copy, { ok: true, says: () => "" });
  const outcome = await pastMainFailures(s.options, failedOutcome(copy));
  assert.equal(outcome.passed, false);
  assert.deepEqual(outcome.failed, ["web"]);
  assert.deepEqual(s.made, []);
});

test("a failure main does not have in the same files stays the card's", async () => {
  const copy = repo();
  const s = setup(copy, {
    ok: false,
    says: (root) => failure(root, "other.test.ts"),
  });
  const outcome = await pastMainFailures(s.options, failedOutcome(copy));
  assert.equal(outcome.passed, false);
});

test("the files a failure names are its failing lines' own, without packages", () => {
  const output = [
    "✔ passes (3ms)",
    "  location: 'file:///copy/test/kept.test.ts:1:1'",
    "✖ breaks",
    "  location: 'file:///copy/test/broken.test.ts:9:1'",
    "    at x (node:internal/a.js:1:1)",
    "    at y (/copy/node_modules/lib/index.js:2:2)",
    "src/app.ts(3,4): error TS2322: nope",
    "lib/style.css",
    "  1:1  error  no",
  ].join("\n");
  assert.deepEqual(failingFiles(output, "/copy"), [
    "lib/style.css",
    "src/app.ts",
    "test/broken.test.ts",
  ]);
});
