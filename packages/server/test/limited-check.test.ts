import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { limitedCheckOf } from "../src/extensions/factory/builder/limited-check.ts";

// A feature check that could only look at part of a card says so in the run
// file's Result; the hand-over reads it from there.

function copyWith(name: string | null, text = ""): string {
  const copy = mkdtempSync(join(tmpdir(), "limited-"));
  if (name !== null) {
    const runs = join(copy, "factory", "runs");
    mkdirSync(runs, { recursive: true });
    writeFileSync(join(runs, name), text);
  }
  return copy;
}

test("no run folder, no run file of the card or no section: not limited", () => {
  assert.equal(limitedCheckOf(copyWith(null), 7), null);
  assert.equal(
    limitedCheckOf(
      copyWith("issue-8-x.md", "### Feature check limited\n\nA"),
      7,
    ),
    null,
  );
  assert.equal(
    limitedCheckOf(copyWith("issue-7-x.md", "## Result\n\nHolds up.\n"), 7),
    null,
  );
});

test("the section is what lies between its heading and the next one", () => {
  const text =
    "## Result\n\n### Feature check limited\n\nNeeds sign-in.\n\n- Not tried: the inbox.\n\n### Later\n\nOther.\n";
  assert.equal(
    limitedCheckOf(copyWith("issue-7-x.md", text), 7),
    "Needs sign-in.\n\n- Not tried: the inbox.",
  );
});

test("a section at the end of the file counts, an empty one says it has no reason", () => {
  assert.equal(
    limitedCheckOf(
      copyWith("issue-7-x.md", "## Feature check limited\nNeeds live AI."),
      7,
    ),
    "Needs live AI.",
  );
  assert.equal(
    limitedCheckOf(copyWith("issue-7-x.md", "### Feature check limited\n"), 7),
    "It does not say what was left.",
  );
});
