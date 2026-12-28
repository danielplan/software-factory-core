import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { after, test } from "node:test";

import { closeLog, openLog, readLog } from "@software-factory/core";

import { upgradeKobble } from "../src/updates/self-upgrade.ts";
import {
  ChecksFailed,
  upgradeProblem,
} from "../src/updates/upgrade-problem.ts";
import {
  aborting,
  crashProject,
  type CrashProject,
} from "./upgrade-crash-stage.ts";

// Node crashing in one test file does not stop Kobble's upgrade: that file
// runs again alone, as for a card. Anything else red still stops it.

const made: string[] = [];
after(() => {
  closeLog();
  for (const folder of made) rmSync(folder, { recursive: true, force: true });
});

function project(options: CrashProject) {
  const where = crashProject(options);
  made.push(where.root);
  openLog({ home: where.root });
  const said = () =>
    readLog(where.root, { limit: 100 })
      .filter((line) => line.what === "update.test-again")
      .map((line) => line.why);
  const ran = (name: string) => readFileSync(where.runs(name), "utf8").length;
  return { ...where, said, ran };
}

const upgrade = (where: ReturnType<typeof project>) =>
  upgradeKobble("0.11.1", "0.12.0", where.steps).then(
    () => null,
    (thrown: unknown) => thrown,
  );

const crashing = (times: number): CrashProject["tests"] => {
  return (marker) => ({
    "merge.test.js": aborting(marker("merge.test.js"), times),
    "other.test.js": `require("node:test").test("adds", () => {});\n`,
  });
};

// Lefthook's summary as in a terminal, and as with NO_COLOR.
for (const plain of [false, true]) {
  test(`a test file that kills Node once: it passes alone and the pull request opens (plain: ${String(plain)})`, async () => {
    const where = project({ tests: crashing(1), plain });
    assert.equal(await upgrade(where), null);
    assert.deepEqual(where.opened, ["kobble/upgrade-0.12.0"]);
    assert.equal(where.pushed(), true);
    assert.equal(where.ran("merge.test.js"), 2);
    const [again, passed] = where.said();
    assert.match(again ?? "", /app\/test\/merge\.test\.js: running it again/);
    assert.match(passed ?? "", /passed alone, so it goes on/);
  });

  test(`a linter failing beside the crash stops it and is named (plain: ${String(plain)})`, async () => {
    const where = project({
      tests: crashing(1),
      plain,
      jobs: `    - name: lint\n      run: echo unused; exit 1\n`,
    });
    const error = await upgrade(where);
    assert.ok(error instanceof ChecksFailed);
    assert.match(upgradeProblem(error).what, /lint/);
    assert.equal(where.pushed(), false);
    assert.equal(where.ran("merge.test.js"), 1);
  });
}

test("a file that fails alone too stops the upgrade with that failure", async () => {
  const where = project({ tests: crashing(99) });
  const error = await upgrade(where);
  assert.ok(error instanceof ChecksFailed);
  assert.match(error.message, /merge\.test\.js/);
  assert.equal(where.pushed(), false);
  assert.equal(where.ran("merge.test.js"), 2);
  assert.match(where.said()[1] ?? "", /did not pass alone, so it stops/);
});

test("more than five failed files stop it, as for a card", async () => {
  const names = [1, 2, 3, 4, 5, 6].map((n) => `t${String(n)}.test.js`);
  const where = project({
    tests: (marker) =>
      Object.fromEntries(names.map((n) => [n, aborting(marker(n), 1)])),
  });
  assert.ok((await upgrade(where)) instanceof ChecksFailed);
  assert.equal(where.ran("t1.test.js"), 1);
});

test("a failed file the upgrade changed stops it", async () => {
  let marker = "";
  const writes: Record<string, string> = {};
  const where = project({
    tests: (at) => {
      marker = at("merge.test.js");
      return { "merge.test.js": `require("node:test").test("a", () => {});\n` };
    },
    writes,
  });
  writes["test/merge.test.js"] = aborting(marker, 1);
  assert.ok((await upgrade(where)) instanceof ChecksFailed);
  assert.equal(where.pushed(), false);
  assert.equal(where.ran("merge.test.js"), 1);
});
