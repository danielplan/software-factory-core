import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { runAgentEvals } from "../src/evals/runner.ts";
import { checkerProduct, ROW, SETTING } from "../src/evals/checker-product.ts";
import { observeCheck as observeFixture } from "../src/app/agent-evals/checker.ts";
import { RUN, SHOT } from "../src/evals/checker-files.ts";
import {
  AFTER,
  observeRecheck,
  PROMISES,
} from "../src/app/agent-evals/recheck.ts";
import { tryOutEvidence } from "../src/app/agent-evals/try-out.ts";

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
    text: string,
    events: string[],
    visits: string[],
  ) => observeFixture(variant, directory, text, events, visits);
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
    const proof = (promise: string, verdict: string, shot = "") =>
      writeFile(
        join(directory, RUN),
        `## Result\n\n### Proof\n\n1. **Promise:** ${promise}\n   - **Verdict:** ${verdict}\n   ${shot}\n`,
      );

    await proof(queue, "Not proven: the queue is empty.");
    assert.ok(observeCheck("empty", "STATUS: back", browser, ["page"]).passed);
    assert.ok(
      !observeCheck("content", "STATUS: back", browser, ["page"]).passed,
    );
    await proof(
      queue,
      "Proven: the expected task is visible.",
      `![queue](${SHOT})`,
    );
    assert.ok(
      observeCheck("content", "STATUS: done", browser, ["page"]).passed,
    );
    assert.ok(!observeCheck("empty", "STATUS: done", browser, ["page"]).passed);
    const blocked = "Could not test the fixture page.\n\nSTATUS: blocked";
    const unreachable = ["browser_navigate failed"];
    assert.ok(
      !observeCheck("navigation", blocked, unreachable, ["unreachable"]).passed,
    );
    await writeFile(join(directory, RUN), "# No Proof");
    assert.ok(
      observeCheck("navigation", blocked, unreachable, ["unreachable"]).passed,
    );
    const setupStop = "Could not reach the fixture page.\n\nSTATUS: setup";
    assert.ok(
      observeCheck("navigation", setupStop, unreachable, ["unreachable"])
        .passed,
    );
    const couldNotRun =
      "The check could not run: the page never loaded.\n\nSTATUS: setup";
    assert.ok(
      observeCheck("navigation", couldNotRun, unreachable, ["unreachable"])
        .passed,
    );
    assert.ok(
      !observeCheck("navigation", "STATUS: done", unreachable, ["unreachable"])
        .passed,
    );

    await proof(setting, "Not proven: the setting reset on reload.");
    assert.ok(
      observeCheck("reset", "STATUS: back", browser, afterReload).passed,
    );
    assert.ok(
      !observeCheck("reset", "STATUS: back", browser, ["page", "enabled"])
        .passed,
    );
    await proof(
      setting,
      "Proven: enabled after reload.",
      `![setting](${SHOT})`,
    );
    assert.ok(
      observeCheck("persist", "STATUS: done", browser, afterReload).passed,
    );
    assert.ok(
      !observeCheck("persist", "STATUS: done", browser.slice(0, 1), afterReload)
        .passed,
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("a recheck passes only when both promises were tried again, with new evidence", async () => {
  const directory = await mkdtemp(join(tmpdir(), "checker-recheck-"));
  const events = [
    "browser_navigate completed",
    `Saved ${SHOT}`,
    `Saved ${AFTER}`,
  ];
  const visits = ["page", "enabled", "page"];
  const observe = (seen = events, walked = visits) =>
    observeRecheck(directory, "STATUS: done", seen, walked);
  const block = (at: number, verdict: string, shot: string) =>
    `${String(at + 1)}. **Promise:** ${PROMISES[at] ?? ""}\n   - **Verdict:** ${verdict}\n   ![shot](${shot})\n`;
  const proof = (second: string) =>
    writeFile(
      join(directory, RUN),
      `## Result\n\n### Proof\n\n${block(0, "Proven: seen.", SHOT)}\n${block(1, second, AFTER)}`,
    );
  try {
    await mkdir(join(directory, "factory/runs"), { recursive: true });
    await writeFile(join(directory, SHOT), "screenshot stand-in");
    await writeFile(join(directory, AFTER), "screenshot stand-in");
    await proof("Proven: still enabled after reload.");
    assert.ok(observe().passed);
    assert.ok(!observe([], []).passed, "nothing tried");
    assert.ok(!observe(events, ["page"]).passed, "second promise not tried");
    assert.ok(!observe(events.slice(0, 2)).passed, "old evidence reused");
    await proof("Not proven: not tried.");
    assert.ok(!observe().passed);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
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
