import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { allKits } from "@software-factory/kits";

import {
  type Check,
  checksAgain,
  runChecks,
} from "../src/extensions/factory/builder/checks.ts";

// After a red round the factory runs again only what failed (the product's
// recheck command, else its verify) and the products changed since: a fix
// never starts the whole suite over.

const COPY = "/copy";
const web: Check = {
  name: "web",
  folder: "/copy/apps/web",
  command: "npm run verify",
  recheck: "npm run recheck",
};
const api: Check = {
  name: "api",
  folder: "/copy/apps/api",
  command: "npm run verify",
};

test("a failed check runs again with its recheck command", () => {
  assert.deepEqual(checksAgain(COPY, [web, api], ["web"], []), [
    { ...web, command: "npm run recheck", full: "npm run verify" },
  ]);
});

test("a failed check without a recheck command runs its verify again", () => {
  assert.deepEqual(checksAgain(COPY, [web, api], ["api"], []), [api]);
});

test("a check that passed runs again in full only when its product changed since", () => {
  assert.deepEqual(
    checksAgain(COPY, [web, api], ["web"], ["apps/api/src/upload.ts"]),
    [{ ...web, command: "npm run recheck", full: "npm run verify" }, api],
  );
  assert.deepEqual(checksAgain(COPY, [web, api], [], ["docs/notes.md"]), []);
});

test("a kit finds a product's recheck script", () => {
  const folder = mkdtempSync(join(tmpdir(), "recheck-"));
  writeFileSync(
    join(folder, "package.json"),
    JSON.stringify({
      name: "web",
      devDependencies: { "@sveltejs/kit": "2.0.0" },
      scripts: { verify: "x", recheck: "y" },
    }),
  );
  const kit = allKits.find((one) => one.id === "sveltekit-app");
  assert.ok(kit);
  const found = kit.detect(folder);
  assert.equal(found?.commands.recheck, "npm run recheck");
  assert.equal(found.commands.verify, "npm run verify");
});

// A recheck can have nothing to run: the saved list of failed tests is empty
// (an earlier run passed them all) and the test tool answers "No tests found".
// That is no failure; the product's full check runs instead.

const EMPTY = "Error: No tests found\nRun with --list to list the tests";

function shellAnswering(
  answers: Record<string, { ok: boolean; output: string }>,
  ran: string[],
) {
  return async (_cwd: string, command: string) => {
    ran.push(command);
    return answers[command] ?? { ok: true, output: "" };
  };
}

test("a recheck that finds no tests runs the full check and uses its result", async () => {
  const ran: string[] = [];
  const [again] = checksAgain(COPY, [web], ["web"], []);
  assert.ok(again);
  const outcome = await runChecks(
    COPY,
    [again],
    shellAnswering({ "npm run recheck": { ok: false, output: EMPTY } }, ran),
  );
  assert.equal(outcome.passed, true);
  assert.deepEqual(
    ran.filter((c) => c.startsWith("npm run")),
    ["npm run recheck", "npm run verify"],
  );
});

test("the full check that follows an empty recheck can still fail", async () => {
  const [again] = checksAgain(COPY, [web], ["web"], []);
  assert.ok(again);
  const outcome = await runChecks(
    COPY,
    [again],
    shellAnswering(
      {
        "npm run recheck": { ok: false, output: EMPTY },
        "npm run verify": { ok: false, output: "1 failed: checkout" },
      },
      [],
    ),
  );
  assert.equal(outcome.passed, false);
  assert.deepEqual(outcome.failed, ["web"]);
  assert.match(outcome.report, /npm run verify/);
});

test("a recheck that reports a real failing test stays red", async () => {
  const ran: string[] = [];
  const [again] = checksAgain(COPY, [web], ["web"], []);
  assert.ok(again);
  const outcome = await runChecks(
    COPY,
    [again],
    shellAnswering(
      { "npm run recheck": { ok: false, output: "1 failed: checkout" } },
      ran,
    ),
  );
  assert.equal(outcome.passed, false);
  assert.ok(!ran.includes("npm run verify"));
});

test("a product without a recheck command is not run twice", async () => {
  const ran: string[] = [];
  const [again] = checksAgain(COPY, [api], ["api"], []);
  assert.ok(again);
  const outcome = await runChecks(
    COPY,
    [again],
    shellAnswering(
      { "npm run verify": { ok: false, output: "No tests found" } },
      ran,
    ),
  );
  assert.equal(outcome.passed, false);
  assert.deepEqual(
    ran.filter((c) => c.startsWith("npm run")),
    ["npm run verify"],
  );
});
