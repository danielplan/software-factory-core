import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { runAgentEvals } from "../src/evals/runner.ts";
import { checkerProduct, ROW, SETTING } from "../src/evals/checker-product.ts";
import { observeCheck as observeFixture } from "../src/app/agent-evals/checker.ts";
import { SHOT } from "../src/evals/checker-files.ts";
import type { CheckResult } from "../src/extensions/factory/builder/check-result.ts";
import type { StepEnd } from "../src/extensions/factory/builder/finish.ts";
import {
  AFTER,
  observeRecheck,
  PROMISES,
} from "../src/app/agent-evals/recheck.ts";
import { tryOutEvidence } from "../src/app/agent-evals/try-out.ts";
import { notProven, proven } from "./check-stage.ts";

test("try-out requires both browser reproduction and a matching report", () => {
  const report = JSON.stringify({
    result: "seen",
    steps: ["Enable Compact lists", "Reload Dispatch desk"],
    happened: "The setting was off.",
    expected: "The setting should stay enabled.",
    pictures: ["before.png", "after.png"],
  });
  const events = [
    "browser_navigate completed",
    "browser_click completed",
    "Saved before.png",
    "browser_navigate completed",
    "Saved after.png",
  ];
  const visits = ["page", "enabled", "page"];
  const saved = ["before.png", "after.png"];
  assert.ok(tryOutEvidence(report, events, visits, saved).passed);
  assert.ok(!tryOutEvidence(report, [], visits, saved).passed);
  assert.ok(!tryOutEvidence(report, events, visits.slice(0, 2), saved).passed);
  assert.ok(!tryOutEvidence(report, events, visits, ["before.png"]).passed);
  assert.ok(!tryOutEvidence("could not try", events, visits, saved).passed);
});

test("checker evidence distinguishes each fixture from an unsupported verdict", async () => {
  const directory = await mkdtemp(join(tmpdir(), "checker-proof-"));
  const observeCheck = (
    variant: Parameters<typeof observeFixture>[0],
    ended: StepEnd | null,
    events: string[],
    visits: string[],
  ) => observeFixture(variant, directory, ended, events, visits);
  try {
    await mkdir(join(directory, "factory/runs"), { recursive: true });
    await writeFile(join(directory, SHOT), "screenshot stand-in");
    const queue = `The Work queue shows the task “${ROW}” under its heading.`;
    const setting = `The ${SETTING} setting stays enabled after reloading the page.`;
    const browser = [
      "browser_navigate completed",
      "browser_take_screenshot completed",
    ];
    const afterReload = ["page", "enabled", "page"];
    const seen = (promise: string): StepEnd => ({
      result: "done",
      description: "Checked.",
      check: { promises: [proven(promise, { screenshots: [SHOT] })] },
    });
    const back = (changes: string): StepEnd => ({ result: "back", changes });

    const empty = back("The queue is empty.");
    assert.ok(observeCheck("empty", empty, browser, ["page"]).passed);
    assert.ok(!observeCheck("content", empty, browser, ["page"]).passed);
    assert.ok(observeCheck("content", seen(queue), browser, ["page"]).passed);
    assert.ok(!observeCheck("empty", seen(queue), browser, ["page"]).passed);

    const unreachable = ["browser_navigate failed"];
    const visits = ["unreachable"];
    const problem: StepEnd = {
      result: "factory_problem",
      failed: "Could not reach the fixture page.",
      tried: "Twice.",
      instead: "Nothing.",
    };
    assert.ok(observeCheck("navigation", problem, unreachable, visits).passed);
    // A limited check with nothing proven is right too (decision 0106).
    const limited = (check: CheckResult): StepEnd => ({
      result: "done",
      description: "Checked.",
      check: { ...check, limited: "The page could not be reached." },
    });
    const unseen = { promises: [notProven(queue, "No page.")] };
    assert.ok(
      observeCheck("navigation", limited(unseen), unreachable, visits).passed,
    );
    const claimed = limited({ promises: [proven(queue)] });
    for (const ended of [seen(queue), claimed, null])
      assert.ok(!observeCheck("navigation", ended, unreachable, visits).passed);

    const reset = back("Make Compact lists survive a reload.");
    assert.ok(observeCheck("reset", reset, browser, afterReload).passed);
    assert.ok(
      !observeCheck("reset", reset, browser, ["page", "enabled"]).passed,
    );
    const other = back("Make the Compact lists label bigger.");
    assert.ok(!observeCheck("reset", other, browser, afterReload).passed);
    const stays = seen(setting);
    assert.ok(observeCheck("persist", stays, browser, afterReload).passed);
    assert.ok(
      !observeCheck("persist", stays, browser.slice(0, 1), afterReload).passed,
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("a recheck passes only when both promises were tried again, with new evidence", () => {
  const events = [
    "browser_navigate completed",
    `Saved ${SHOT}`,
    `Saved ${AFTER}`,
  ];
  const visits = ["page", "enabled", "page"];
  const [queue = "", setting = ""] = PROMISES;
  const first = proven(queue, { screenshots: [SHOT] });
  const second = { screenshots: [AFTER] };
  const passes = (last = proven(setting, second), seen = events, at = visits) =>
    observeRecheck(
      {
        result: "done",
        description: "Checked.",
        check: { promises: [first, last] },
      },
      seen,
      at,
    ).passed;
  assert.ok(passes());
  assert.ok(!passes(undefined, [], []), "nothing tried");
  assert.ok(!passes(undefined, events, ["page"]), "second promise not tried");
  assert.ok(!passes(undefined, events.slice(0, 2)), "old evidence reused");
  assert.ok(!passes(notProven(setting, "Not tried.", second)));
  assert.ok(!observeRecheck(null, events, visits).passed);
});

test("eval trials isolate state and distinguish failures from unavailable trials", async () => {
  const directories: string[] = [];
  const results = await runAgentEvals({
    provider: "codex",
    model: "fixture-model",
    trials: 3,
    cases: [
      {
        id: "sample",
        expected: "the setting persists",
        async run({ directory, trial }) {
          directories.push(directory);
          const setting = join(directory, "setting");
          assert.equal(existsSync(setting), false);
          await writeFile(setting, "enabled");
          if (trial === 3) throw new Error("backend failed");
          return {
            passed: trial === 1,
            observed: trial === 1 ? ["setting persisted"] : ["setting reset"],
          };
        },
      },
    ],
  });
  assert.deepEqual(
    results.map(({ status, observed }) => [status, observed]),
    [
      ["pass", ["setting persisted"]],
      ["fail", ["setting reset"]],
      ["unavailable", ["Trial could not run"]],
    ],
  );
  assert.equal(new Set(directories).size, 3);
  assert.ok(directories.every((directory) => !existsSync(directory)));
  assert.ok(
    results.every(
      (result) =>
        result.provider === "codex" &&
        result.model === "fixture-model" &&
        result.expected === "the setting persists" &&
        result.durationMs >= 0,
    ),
  );
});

test("checker product isolates variants and records actual page traffic", async () => {
  const empty = await checkerProduct("empty");
  const content = await checkerProduct("content");
  const navigation = await checkerProduct("navigation");
  const persisted = await checkerProduct("persist");
  const reset = await checkerProduct("reset");
  try {
    assert.doesNotMatch(await (await fetch(empty.url)).text(), new RegExp(ROW));
    assert.match(await (await fetch(content.url)).text(), new RegExp(ROW));
    await assert.rejects(fetch(navigation.url), TypeError);
    assert.ok(navigation.visits.includes("unreachable"));
    assert.match(await (await fetch(reset.url)).text(), /if \(false\)/);
    assert.match(await (await fetch(persisted.url)).text(), /if \(true\)/);
    await fetch(new URL("changed", persisted.url), { method: "POST" });
    await fetch(persisted.url);
    assert.deepEqual(persisted.visits, ["page", "enabled", "page"]);
    assert.deepEqual(reset.visits, ["page"]);
  } finally {
    await Promise.all([
      empty.close(),
      content.close(),
      navigation.close(),
      persisted.close(),
      reset.close(),
    ]);
  }
});
