import assert from "node:assert/strict";
import { cpSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { allKits } from "@software-factory/kits";
import { orderFlow } from "@software-factory/core";

import { withPlan } from "../src/cards/cards.ts";
import { extension as factory } from "../src/extensions/factory/index.ts";
import { flowView } from "../src/flow-view.ts";
import { cardFlow, lineNameOf, teamLines } from "../src/lines.ts";
import {
  type Kept,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";

// A team's own line (factory/lines.json): a card with its label walks the
// default line without the steps the line leaves out; the others walk the
// whole line.

const FLOW = orderFlow([factory]);

function folderWith(lines: unknown): string {
  const folder = mkdtempSync(join(tmpdir(), "lines-"));
  writeFileSync(join(folder, "lines.json"), JSON.stringify(lines));
  return folder;
}

const SHORT = {
  id: "short",
  name: "Short line",
  about: "Small changes, built and merged quickly.",
  // Refactor and Record learnings are steps no more: a line naming them loads.
  leaveOut: ["check-feature", "refactor", "record-learnings"],
};

test("the team's lines from the factory's folder", () => {
  const empty = mkdtempSync(join(tmpdir(), "lines-"));
  assert.deepEqual(teamLines(empty, FLOW), { lines: [], problems: [] });

  const broken = mkdtempSync(join(tmpdir(), "lines-"));
  writeFileSync(join(broken, "lines.json"), "{ not json");
  assert.match(teamLines(broken, FLOW).problems[0] ?? "", /not JSON/);

  const folder = folderWith({ lines: [SHORT] });
  assert.deepEqual(
    cardFlow(folder, FLOW, ["line: short"]).line.map((step) => step.id),
    [
      "take",
      "sync",
      "check-main",
      "implement",
      "checks",
      "pull-request",
      "proven",
      "merge",
    ],
  );
  assert.equal(cardFlow(folder, FLOW, ["type: bug"]), FLOW);
  // A bug is always tried, whatever its line leaves out.
  assert.ok(
    cardFlow(folder, FLOW, ["line: short", "type: bug"]).line.some(
      (step) => step.id === "check-feature",
    ),
  );
});

test("a card with a line's label is built on that line", async () => {
  const { copy } = await project();
  const folder = folderWith({ lines: [SHORT] });
  const kept = new Map<number, Kept>([
    [
      2,
      {
        title: "A small change",
        stage: "todo",
        body: withPlan("Say hello.", "Add HELLO.md."),
        comments: [],
        labels: ["line: short"],
      },
    ],
  ]);
  // Implement adds a file: a branch with no change has no pull request.
  const { claude, prompts } = pretendClaude((options) => {
    if (options.prompt.includes("building card"))
      writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    return "Done.\nSTATUS: done";
  });
  const asked: string[][] = [];
  const { work } = setUp(kept, claude, copy, [true], 1, {
    flow: (labels) => {
      asked.push(labels);
      return cardFlow(folder, FLOW, labels);
    },
  });
  work.switch("build", true);
  await settled(work);

  assert.deepEqual(asked, [["line: short"]]);
  assert.equal(kept.get(2)?.stage, "review");
  // Only Implement asked the agent: no refactor, check or learnings turn.
  assert.ok(!prompts.some((p) => p.includes("## Your step: Refactor")));
  assert.ok(!prompts.some((p) => p.includes("## Your step: Demo")));
  assert.ok(!prompts.some((p) => p.includes("## Your step: Record learnings")));
});

test("How it builds shows the team's lines, and a card its line's name", () => {
  const view = flowView([factory], [SHORT]);
  assert.deepEqual(view.lines, [{ ...SHORT, label: "line: short" }]);
  assert.deepEqual(flowView([factory]).lines, []);

  const root = mkdtempSync(join(tmpdir(), "lines-factory-"));
  cpSync(
    join(import.meta.dirname, "../../../examples/acme/factory/factory.json"),
    join(root, "factory.json"),
  );
  writeFileSync(join(root, "lines.json"), JSON.stringify({ lines: [SHORT] }));
  const available = { kits: allKits, extensions: [factory] };
  assert.equal(lineNameOf(root, available, ["line: short"]), "Short line");
  assert.equal(lineNameOf(root, available, []), null);
  assert.equal(
    lineNameOf(join(root, "none"), available, ["line: short"]),
    null,
  );
});
