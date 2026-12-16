import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  notProvenFor,
  proofFor,
  proofProblemOf,
  provenOrStop,
} from "../src/extensions/factory/builder/not-proven.ts";

// What a feature check's Proof may look like, and what the factory does with
// one it cannot read: a formatting slip never reaches the owner.

function copyWith(text: string): string {
  const copy = mkdtempSync(join(tmpdir(), "proof-formats-"));
  const runs = join(copy, "factory", "runs");
  mkdirSync(runs, { recursive: true });
  writeFileSync(join(runs, "issue-7-x.md"), text);
  return copy;
}

// A Proof as a numbered list, each item with a Verdict but no "Promise:"
// label: what a check wrote once, for a card about releases.
const NUMBERED = `## Result

### Proof

Not proven: promises 1, 2 and 3.

The card's promises:

1. Merging changes never restarts the running factory.
   - **Did:** read the update path and ran the restart tests.
   - **Saw:** 38 tests pass; no running hub was there.
   - **Verdict:** Not proven: only the tests show it.
2. When a release is published, the factory moves to it
   once no kobold is at work.
   - **Did:** ran the restart tests.
   - **Saw:** they pass; no real release was there.
   - **Verdict:** Not proven: needs a real release.
3. Started again by hand, it comes back on the released version.
   - **Did:** looked at the links in node_modules/.bin.
   - **Saw:** the links point at the release.
   - **Verdict:** Not proven: the wiring is right, but the release was never
     seen serving its page here.
4. Settings says quietly how many changes are merged.
   - **Did:** opened Settings; changed the count in the browser answer.
   - **Saw:** "7 changes merged" in small text.
     ![seven](factory/runs/issue-7-seven.png)
   - **Verdict:** Proven: the pictures differ by that line.
5. The line wraps on a phone.
   - **Did:** resized to 390 px.
   - **Saw:** it wraps cleanly.
   - **Verdict:** Proven.
6. The line is in three languages.
   - **Verdict:** Proven.

The card's "Checks" list, against these: all as above.

### Journeys

1. Opened Settings.
`;

test("a numbered Proof whose items have a Verdict is read as promises", () => {
  const proof = proofFor(copyWith(NUMBERED), 7, (file) => `L/${file}`);
  assert.ok(proof);
  assert.equal(proof.promises.length, 6);
  assert.deepEqual(
    proof.promises.map((one) => one.verdict),
    ["not-proven", "not-proven", "not-proven", "proven", "proven", "proven"],
  );
  // A promise that wraps over two lines is read whole, without its number.
  assert.equal(
    proof.promises[1]?.promise,
    "When a release is published, the factory moves to it once no kobold is at work.",
  );
  assert.equal(
    proof.promises[2]?.why,
    "the wiring is right, but the release was never seen serving its page here.",
  );
  const fourth = proof.promises[3];
  assert.ok(fourth);
  assert.equal(fourth.why, "the pictures differ by that line.");
  assert.deepEqual(fourth.screenshots, [
    { name: "seven", url: "L/factory/runs/issue-7-seven.png" },
  ]);
});

test("a Proof with the Promise label is read as before, and one numbered item does not need it", () => {
  const labelled = `### Proof\n\n1. **Promise:** It greets.\n   - **Verdict:** Proven.\n2. **Promise:** It says bye.\n   - **Verdict:** Not proven: no screen.\n`;
  const proof = proofFor(copyWith(labelled), 7);
  assert.deepEqual(
    proof?.promises.map((one) => [one.promise, one.verdict]),
    [
      ["It greets.", "proven"],
      ["It says bye.", "not-proven"],
    ],
  );
});

test("what is wrong with a Proof the factory cannot read is said, and no Proof at all is another thing", () => {
  assert.deepEqual(proofProblemOf(copyWith(NUMBERED), 7), null);
  assert.deepEqual(proofProblemOf(copyWith("## Result\n\nFine.\n"), 7), {
    kind: "none",
  });
  assert.deepEqual(proofProblemOf(copyWith("### Proof\n\n"), 7), {
    kind: "none",
  });
  const noVerdicts = proofProblemOf(
    copyWith(
      "### Proof\n\nAll six promises hold: I opened the page and saw each.\n",
    ),
    7,
  );
  assert.equal(noVerdicts?.kind, "unreadable");
  assert.match(JSON.stringify(noVerdicts), /Verdict/);
  // Items without a Verdict are no promises.
  const items = proofProblemOf(
    copyWith("### Proof\n\n1. It greets.\n   - **Did:** opened it.\n"),
    7,
  );
  assert.equal(items?.kind, "unreadable");
});

test("a Result with really no Proof stops the card with a message that names what is missing", () => {
  const outcome = provenOrStop(copyWith("## Result\n\nFine.\n"), 7);
  const text = JSON.stringify(outcome);
  assert.match(text, /no Proof/);
  assert.match(text, /### Proof/);
  assert.match(text, /Verdict/);
});

// The owner's word counts: the check writes what the owner said, and the
// card goes on to Review with the promises as not proven.
const WAIVED = `## Result

### Proof

Not proven: promises 2 and 3.

1. **Promise:** The page greets.
   - **Verdict:** Proven, seen.
2. **Promise:** The greeting changes with the release.
   - **Verdict:** Not proven: the owner said no proof is needed.
3. **Promise:** It comes back after a restart.
   - **Verdict:** Not proven: the owner said no proof is needed.

### Proof waived by the owner

The owner wrote on the card: "no need for a proof for the release part, it is hard to test". Promises 2 and 3.
`;

test("promises the owner waived let the check pass, and Review shows them as not proven", () => {
  const copy = copyWith(WAIVED);
  assert.equal(provenOrStop(copy, 7), null);
  assert.deepEqual(notProvenFor(copy, 7, ""), [
    "The greeting changes with the release: the owner said no proof is needed.",
    "It comes back after a restart: the owner said no proof is needed.",
  ]);
});

test("a Proof waived for all promises needs no Proof, and Review says the owner did", () => {
  const copy = copyWith(
    '## Result\n\n### Proof waived by the owner\n\nThe owner wrote: "no need for a proof in this case". All promises.\n',
  );
  assert.equal(provenOrStop(copy, 7), null);
  const lines = notProvenFor(copy, 7, "");
  assert.equal(lines.length, 1);
  assert.match(lines[0] ?? "", /^The owner said no proof is needed: /);
  assert.match(lines[0] ?? "", /no need for a proof in this case/);
});

test("a promise proven with a mock shows the mock's name beside its verdict", () => {
  const proof = proofFor(
    copyWith(`### Proof

1. **Promise:** The line shows the count of merged changes.
   - **Did:** Opened Settings with the count changed in the browser's answer.
   - **Mocked:** the answer's count (7), changed in the browser; the line is the card's own.
   - **Saw:** "7 changes merged".
   - **Verdict:** Proven: the line shows the count.
2. **Promise:** It greets.
   - **Verdict:** Proven.
`),
    7,
  );
  assert.deepEqual(
    proof?.promises.map((one) => one.why),
    [
      "the line shows the count. Mocked: the answer's count (7), changed in the browser; the line is the card's own.",
      "",
    ],
  );
  assert.equal(proof.promises[0]?.verdict, "proven");
});
