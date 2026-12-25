import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

import { KobbleStore, loadFactory } from "@software-factory/core";
import { allKits } from "@software-factory/kits";
import { GIT } from "@software-factory/knowledge-base";

import { CASES } from "../../../scripts/demo-case/cases.ts";
import { makeCase } from "../../../scripts/demo-case/make.ts";
import { shownOf } from "../src/extensions/factory/builder/review-note.ts";
import { codeOf } from "../src/extensions/factory/builder/kept.ts";
import {
  branchReady,
  mergeOne,
} from "../src/extensions/factory/merge-routes.ts";
import { localCards } from "../src/extensions/local/cards.ts";
import { localCodeHost } from "../src/extensions/local/code-host.ts";

// `npm run demo:case` (scripts/demo-case): each case is made in a demo
// project as it says, Merge treats its card as any other, nothing happens
// outside a demo, and a case that fails halfway leaves nothing behind.

const repo = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const parent = mkdtempSync(join(tmpdir(), "demo-case-test-"));
const project = join(parent, "project");
const home = join(project, ".git", "kobble-home.git");
const factory = join(project, "factory");
const copies = `${project}-factory-copies`;

const git = (folder: string, ...args: string[]) =>
  execFileSync(GIT, ["-C", folder, ...args], { encoding: "utf8" });

before(() => {
  execFileSync(
    process.execPath,
    [
      "--experimental-strip-types",
      "--disable-warning=ExperimentalWarning",
      join(repo, "scripts", "make-environment.ts"),
      project,
    ],
    { cwd: repo, stdio: "ignore" },
  );
});

after(() => {
  rmSync(parent, { recursive: true, force: true });
});

const store = () => new KobbleStore(factory);
const host = () => localCodeHost(home, store);
const cards = () => localCards(store);

// Everything a case may change.
const state = (folder = project) => ({
  refs: git(join(folder, ".git", "kobble-home.git"), "for-each-ref"),
  local: git(folder, "for-each-ref", "refs/heads"),
  files: git(folder, "status", "--porcelain"),
  cards: store().all("cards"),
  requests: store().all("requests"),
});

// The tests of a branch of the demo, run as its product's checks run them.
function testsPass(branch: string): boolean {
  const at = mkdtempSync(join(parent, "checkout-"));
  git(parent, "clone", "--quiet", "--branch", branch, home, at);
  // Without what tells a test run it is inside another one.
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const ran = spawnSync(process.execPath, ["--test"], {
    cwd: join(at, "till"),
    env,
  });
  return ran.status === 0;
}

// Whether Merge would merge the card at once, had all tests passed on its
// branch as it is: then only the newest main can be missing.
async function holdsMain(number: number): Promise<boolean> {
  git(project, "fetch", "--quiet", "origin");
  const ref = `origin/factory/issue-${String(number)}`;
  const code = await codeOf(project, ref);
  return await branchReady(project, "main", number, code);
}

// Merge as the board asks it, with a merge queue that only takes the job in.
const merging = () => ({
  cards: cards(),
  host: host(),
  ready: holdsMain,
  take: () => Promise.resolve(),
  queue: {
    add: () => ({ after: null }),
    busy: () => false,
    has: () => false,
    stop: () => undefined,
    of: () => null,
  },
});

const job = { merging: true, after: null };

async function inReview(name: string) {
  const { number } = await makeCase(project, name);
  const card = await cards().show(number);
  const pr = await host().find(`factory/issue-${String(number)}`);
  assert.equal(card.stage, "review");
  assert.equal(pr?.state, "OPEN");
  assert.deepEqual(shownOf(card.comments).proven?.open, []);
  return { number, conflicting: pr.conflicting };
}

test("the product the cases change fits the demo's factory", () => {
  const loaded = loadFactory(factory, { kits: allKits, extensions: [] });
  assert.ok(!("problem" in loaded));
  assert.deepEqual(
    loaded.problems.filter((problem) => problem.includes("till")),
    [],
  );
});

test("ready to merge: once its tests passed, Merge merges it at once; twice makes two cards", async () => {
  const first = await inReview("ready-to-merge");
  const second = await inReview("ready-to-merge");
  assert.notEqual(first.number, second.number);
  assert.equal(testsPass(`factory/issue-${String(first.number)}`), true);
  assert.deepEqual(Object.keys(await mergeOne(merging(), first.number)), [
    "merged",
  ]);
  assert.equal((await cards().show(first.number)).stage, "done");
  assert.equal((await cards().show(second.number)).stage, "review");
});

test("main moved on: no clash, and Merge starts a merge job", async () => {
  const made = await inReview("main-moved-on");
  assert.equal(made.conflicting, false);
  assert.deepEqual(await mergeOne(merging(), made.number), job);
});

test("clashes: the pull request clashes, and Merge starts a merge job", async () => {
  const made = await inReview("clashes");
  assert.equal(made.conflicting, true);
  assert.deepEqual(await mergeOne(merging(), made.number), job);
});

test("red tests: the card's branch has a failing test", async () => {
  const made = await inReview("red-tests");
  assert.equal(made.conflicting, false);
  assert.equal(testsPass(`factory/issue-${String(made.number)}`), false);
});

test("unfinished work: a copy with a commit not pushed and changes not committed", async () => {
  const { number } = await makeCase(project, "unfinished-work");
  const copy = join(copies, `card-${String(number)}`);
  const branch = `factory/issue-${String(number)}`;
  assert.equal((await cards().show(number)).stage, "doing");
  assert.equal(git(copy, "branch", "--show-current").trim(), branch);
  assert.equal(
    git(copy, "rev-list", "--count", "origin/main..HEAD").trim(),
    "1",
  );
  assert.equal(git(home, "branch", "--list", branch).trim(), "");
  const changed = git(copy, "status", "--porcelain");
  assert.match(changed, /^ M till\/card-\d+\.mjs$/m);
  assert.match(changed, /^\?\? till\/card-\d+\.test\.mjs$/m);
});

test("outside a demo project it refuses and changes nothing", async () => {
  // A copy of the demo's card, and a project like the demo without the mark.
  const copy = join(
    copies,
    readdirSync(copies).find((n) => /^card-/.test(n))!,
  );
  const real = join(parent, "real");
  cpSync(project, real, { recursive: true });
  rmSync(join(real, ".git", "kobble-demo.json"));
  const was = state();
  const copyWas = git(copy, "status", "--porcelain");
  for (const folder of [copy, real, parent])
    for (const one of CASES)
      await assert.rejects(makeCase(folder, one.name), /is not a demo project/);
  assert.deepEqual(state(), was);
  assert.equal(git(copy, "status", "--porcelain"), copyWas);
  // A demo whose code would go elsewhere is none either.
  git(project, "remote", "set-url", "origin", join(parent, "elsewhere.git"));
  await assert.rejects(makeCase(project, "clashes"), /is not a demo project/);
  git(project, "remote", "set-url", "origin", home);
  assert.deepEqual(state(), was);
});

test("a case that fails after its push leaves nothing behind", async () => {
  const requests = join(factory, "kobble", "requests");
  const kept = join(parent, "requests-kept");
  cpSync(requests, kept, { recursive: true });
  const was = state();
  rmSync(requests, { recursive: true });
  // A file where the merge requests are kept: writing one fails.
  writeFileSync(requests, "");
  await assert.rejects(
    makeCase(project, "clashes"),
    /could not be made, and nothing of it was left/,
  );
  rmSync(requests);
  cpSync(kept, requests, { recursive: true });
  rmSync(kept, { recursive: true });
  assert.deepEqual(state(), was);
});

test("unfinished work that fails halfway takes its claim and card back", async () => {
  const kept = `${copies}-kept`;
  const was = state();
  cpSync(copies, kept, { recursive: true, verbatimSymlinks: true });
  rmSync(copies, { recursive: true });
  writeFileSync(copies, "");
  await assert.rejects(
    makeCase(project, "unfinished-work"),
    /nothing of it was left/,
  );
  rmSync(copies);
  cpSync(kept, copies, { recursive: true, verbatimSymlinks: true });
  rmSync(kept, { recursive: true });
  assert.deepEqual(state(), was);
  assert.equal(existsSync(join(copies, "card-999")), false);
});

test("with no name or an unknown one, the command lists the cases", () => {
  const command = (...args: string[]) =>
    spawnSync(
      process.execPath,
      [
        "--experimental-strip-types",
        "--disable-warning=ExperimentalWarning",
        join(repo, "scripts", "demo-case.ts"),
        ...args,
      ],
      { encoding: "utf8" },
    );
  for (const [args, status] of [
    [[], 0],
    [["nonsense"], 1],
  ] as const) {
    const ran = command(...args);
    assert.equal(ran.status, status);
    for (const one of CASES) assert.ok(ran.stdout.includes(one.name));
  }
});
