import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { retiredStepsLeftOut } from "../src/upgrade/lines-steps.ts";

// 0.16.6: Refactor and Record learnings are steps no more, so the team's own
// lines lose their names.

test("the retired steps are taken out of the team's lines, said in one line", () => {
  const root = mkdtempSync(join(tmpdir(), "upgrade-lines-"));
  const line = { id: "short", name: "Short", about: "Small." };
  const file = join(root, "lines.json");
  writeFileSync(
    file,
    JSON.stringify({
      lines: [{ ...line, leaveOut: ["refactor", "check-feature"] }],
    }),
  );
  const { done } = retiredStepsLeftOut(root);
  assert.equal(done.length, 1);
  assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), {
    lines: [{ ...line, leaveOut: ["check-feature"] }],
  });
  assert.deepEqual(retiredStepsLeftOut(root), { done: [], left: [] });
});
