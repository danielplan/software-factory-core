import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  notCheckedFor,
  notProvenFor,
  proofFor,
  provenOrStop,
} from "../src/extensions/factory/builder/not-proven.ts";

// A card whose feature check proved its points is not stuck by a note the
// builder wrote before the check, nor by a list of what was not covered. The
// run files are shaped like two real ones that were stopped that way.

function copyWith(text: string): string {
  const copy = mkdtempSync(join(tmpdir(), "not-stuck-"));
  const runs = join(copy, "factory", "runs");
  mkdirSync(runs, { recursive: true });
  writeFileSync(join(runs, "issue-7-x.md"), text);
  return copy;
}

const proven = (n: number, promise: string) =>
  `${String(n)}. **Promise:** ${promise}\n   - **Did:** tried it.\n   - **Saw:** it.\n   - **Verdict:** Proven.\n`;

const PROOF = `### Proof\n\nIt works as intended: all 2 promises proven.\n\n${proven(1, "It asks one question.")}\n${proven(2, "A reload keeps the answer.")}`;

// The builder's note from before the check: a copy had no AI key then.
const BUILDERS = `## Checks

- The tests play the answers.

## Not proven

- The real AI: a copy has no AI key.
- The flow in a browser with the real AI.

## Result

Built.

## Feature check

### What was built

The question.

${PROOF}
### Builder's doubts, settled

- The real AI: tried, promises 1 and 2.

### Later

- A small thing.
`;

const stoppedText = (run: string) => {
  const outcome = provenOrStop(copyWith(run), 7);
  return outcome?.kind === "stop" ? outcome.text : null;
};

test("the builder's note from before the check neither stops a proven card nor shows as not proven", () => {
  const copy = copyWith(BUILDERS);
  assert.equal(provenOrStop(copy, 7), null);
  assert.deepEqual(notProvenFor(copy, 7, ""), []);
  assert.deepEqual(notCheckedFor(copy, 7, proofFor(copy, 7)), []);
});

test("what the check itself writes as not proven, under its Proof, still stops the card", () => {
  const text = stoppedText(
    `${BUILDERS}\n### Not proven\n\n- The hand-off was never made.\n`,
  );
  assert.match(text ?? "", /The hand-off was never made/);
  assert.doesNotMatch(text ?? "", /no AI key/);
});

test("a note between two rounds of the check was written before the last one", () => {
  const rounds = `## Check, round 1\n\n${PROOF}\n## Fix after the check\n\n### Not proven\n\n- The fix, not seen.\n\n## Result, round 2\n\n${PROOF}`;
  assert.equal(provenOrStop(copyWith(rounds), 7), null);
});

// Every promise proven, and a list of what the check did not cover.
const COVERAGE = `## Result

${PROOF}
## Not checked

- Safari and Firefox.
- The page in three languages.
- One screen with many rows.
`;

test("a proven card with only a Not checked list goes on, the list kept apart from what was not proven", () => {
  const copy = copyWith(COVERAGE);
  assert.equal(provenOrStop(copy, 7), null);
  assert.deepEqual(notProvenFor(copy, 7, ""), []);
  assert.deepEqual(notCheckedFor(copy, 7, proofFor(copy, 7)), [
    "Safari and Firefox.",
    "The page in three languages.",
    "One screen with many rows.",
  ]);
});

// #571: the card's main promise was never seen.
test("a promise with the verdict Not proven still stops the card, a Not checked list or not", () => {
  const unseen = COVERAGE.replace(
    "A reload keeps the answer.\n   - **Did:** tried it.\n   - **Saw:** it.\n   - **Verdict:** Proven.",
    "The data changes on screen.\n   - **Verdict:** Not proven: the page never reads it.",
  );
  assert.match(stoppedText(unseen) ?? "", /The data changes on screen/);
});

test("without a Proof nothing changes: the builder's note and the Not checked list are what was not proven", () => {
  const run = "## Not proven\n\n- A.\n\n## Not checked\n\n- B.\n";
  const copy = copyWith(run);
  assert.match(stoppedText(run) ?? "", /no Proof/);
  assert.deepEqual(notProvenFor(copy, 7, ""), ["A.", "B."]);
  assert.deepEqual(notCheckedFor(copy, 7, null), []);
});
