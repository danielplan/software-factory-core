import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  linesOfSection,
  notProvenFor,
  notProvenInProof,
  provenOrStop,
  proofFor,
} from "../src/extensions/factory/builder/not-proven.ts";
import {
  notProvenIn,
  proofIn,
} from "../src/extensions/factory/builder/not-seen.ts";
import {
  markComment,
  notProvenMark,
  proofMark,
  stripMarker,
} from "../src/extensions/factory/builder/protocol.ts";

// The lines a check or a builder wrote under "Not proven" ride on the
// card's review-ready note, so Review can show them and Merge can ask.

function copyWith(name: string | null, text = ""): string {
  const copy = mkdtempSync(join(tmpdir(), "not-proven-"));
  if (name !== null) {
    const runs = join(copy, "factory", "runs");
    mkdirSync(runs, { recursive: true });
    writeFileSync(join(runs, name), text);
  }
  return copy;
}

test("a list gives its items, a paragraph its text, and 'none' nothing", () => {
  assert.deepEqual(linesOfSection("- A\n- B wraps\n  here\n* C"), [
    "A",
    "B wraps here",
    "C",
  ]);
  assert.deepEqual(linesOfSection("No new data was seen."), [
    "No new data was seen.",
  ]);
  assert.deepEqual(linesOfSection("None."), []);
  assert.deepEqual(linesOfSection("- Nothing"), []);
});

test("the run file and the description both count, without repeats", () => {
  const run = "## Result\n\n### Not proven\n\n- Data changing on screen.\n";
  const description =
    "## Card\n\n### Not proven\n\n- Data changing on screen.\n- Phone width.\n\n### Later\n\n- x";
  assert.deepEqual(
    notProvenFor(copyWith("issue-7-x.md", run), 7, description),
    ["Data changing on screen.", "Phone width."],
  );
});

test("no run file, another card's file, no section or an empty one", () => {
  assert.deepEqual(notProvenFor(copyWith(null), 7, "Built."), []);
  assert.deepEqual(
    notProvenFor(copyWith("issue-8-x.md", "### Not proven\n\n- A"), 7, ""),
    [],
  );
  assert.deepEqual(
    notProvenFor(copyWith("issue-7-x.md", "## Result\n\nHolds up.\n"), 7, ""),
    [],
  );
  assert.deepEqual(
    notProvenFor(copyWith("issue-7-x.md", "### Not proven\n"), 7, ""),
    ["It does not say what was not proven."],
  );
  assert.deepEqual(
    notProvenFor(copyWith("issue-7-x.md", "### Not proven\n\nNone.\n"), 7, ""),
    [],
  );
});

test("the mark rides on a review-ready note and is hidden from its text", () => {
  const lines = ["Data changing, 100% sure?", "Phone: <width>"];
  const body = markComment(`Built.\n\n${notProvenMark(lines)}`, "review-ready");
  assert.equal(stripMarker(body), "Built.");
  const message = (text: string) => ({
    author: "factory",
    body: text,
    at: "2026-01-01",
    where: "card" as const,
  });
  assert.deepEqual(notProvenIn([message(body)]), lines);
  assert.deepEqual(
    notProvenIn([
      message(body),
      message(markComment("Built.", "review-ready")),
    ]),
    [],
  );
  assert.deepEqual(notProvenIn([message("A person's words")]), []);
  assert.deepEqual(
    notProvenIn([message(markComment(notProvenMark(["x"]), "blocked"))]),
    [],
  );
});

const PROOF = `## Result

### Proof

Not proven: promises 2.

1. **Promise:** Picking a situation shows its data.
   - **Did:** Opened the page, picked "Late shift".
   - **Saw:** The list changed. ![before](factory/runs/issue-7-before.png) ![after](factory/runs/issue-7-after.png)
   - **Verdict:** Proven, the rows differ.

2. **Promise:** Picking it twice shows other data again.
   - **Did:** Picked "Night" after "Late shift".
   - **Saw:** The same rows.
   - **Verdict:** **Not proven** — the prototype never reads the world.

3. **Promise:** An empty situation says so.
   - **Saw:** Nothing.
   - **Verdict:** unclear

### Later

- A small thing.
`;

test("the proof list gives each promise with verdict, why and screenshots", () => {
  const proof = proofFor(
    copyWith("issue-7-x.md", PROOF),
    7,
    (file) => `L/${file}`,
  );
  assert.ok(proof);
  assert.equal(proof.promises.length, 3);
  assert.deepEqual(proof.promises[0], {
    promise: "Picking a situation shows its data.",
    verdict: "proven",
    why: "the rows differ.",
    short: "",
    tryIt: "",
    screenshots: [
      { name: "before", url: "L/factory/runs/issue-7-before.png" },
      { name: "after", url: "L/factory/runs/issue-7-after.png" },
    ],
  });
  const [, second, third] = proof.promises;
  assert.ok(second && third);
  assert.equal(second.verdict, "not-proven");
  assert.equal(second.why, "the prototype never reads the world.");
  // A verdict that does not say Proven is not proven.
  assert.equal(third.verdict, "not-proven");
});

test("no proof section, or no promise in it, is no proof list", () => {
  assert.equal(proofFor(copyWith(null), 7), null);
  assert.equal(
    proofFor(copyWith("issue-7-x.md", "## Result\n\nFine."), 7),
    null,
  );
  assert.equal(
    proofFor(copyWith("issue-7-x.md", "### Proof\n\nSoon."), 7),
    null,
  );
});

test("a promise not proven is a line of what was not proven, and the builder's doubts do not add to it", () => {
  const copy = copyWith("issue-7-x.md", PROOF);
  const proof = proofFor(copy, 7);
  assert.deepEqual(notProvenInProof(proof), [
    "Picking it twice shows other data again: the prototype never reads the world.",
    "An empty situation says so: unclear",
  ]);
  // With the check's Proof, only it sets the mark: the check was given the
  // builder's doubts to settle.
  assert.deepEqual(
    notProvenFor(copy, 7, "### Not proven\n\n- Phone width, not opened."),
    notProvenInProof(proof),
  );
  assert.deepEqual(notProvenInProof(null), []);
});

test("every promise proven leaves nothing not proven", () => {
  const copy = copyWith(
    "issue-7-x.md",
    "### Proof\n\n1. **Promise:** It works.\n   - **Verdict:** Proven.\n",
  );
  assert.deepEqual(notProvenFor(copy, 7, "Built it."), []);
});

test("the proof list rides on the review-ready note as a hidden mark", () => {
  const proof = proofFor(copyWith("issue-7-x.md", PROOF), 7);
  assert.ok(proof);
  const body = markComment(`Built.\n\n${proofMark(proof)}`, "review-ready");
  assert.equal(stripMarker(body), "Built.");
  const thread = [
    { author: "f", body, at: "2026-01-01", where: "card" as const },
  ];
  assert.deepEqual(proofIn(thread), proof);
  assert.equal(proofIn([{ ...thread[0]!, body: "plain" }]), null);
  assert.equal(
    proofIn([
      { ...thread[0]!, body: "x <!-- software-factory:proof %7Bnot-json -->" },
    ]),
    null,
  );
});

test("a check that says done with a promise not proven stops the card, unless it was a limited check", () => {
  const stopped = provenOrStop(copyWith("issue-7-x.md", PROOF), 7);
  assert.deepEqual(stopped && { ...stopped, text: "" }, {
    kind: "stop",
    text: "",
    note: "blocked",
  });
  assert.match(
    stopped?.kind === "stop" ? stopped.text : "",
    /not proven or not checked/,
  );
  assert.match(
    stopped?.kind === "stop" ? stopped.text : "",
    /Picking it twice shows other data again/,
  );
  assert.equal(
    provenOrStop(
      copyWith(
        "issue-7-x.md",
        `${PROOF}\n### Feature check limited\n\nNeeds sign-in.\n`,
      ),
      7,
    ),
    null,
  );
  const proven = PROOF.replace(/Not proven\*\*/, "Proven**").replace(
    "unclear",
    "Proven, it says so.",
  );
  assert.equal(provenOrStop(copyWith("issue-7-x.md", proven), 7), null);
});

const ALL_PROVEN =
  "## Result\n\n### Proof\n\n1. **Promise:** It works.\n   - **Verdict:** Proven, seen.\n";
const stoppedText = (copy: string) => {
  const outcome = provenOrStop(copy, 7);
  return outcome?.kind === "stop" ? outcome.text : null;
};

test("a report shaped like #571's, with no Proof and the promise under Not checked, stops the card", () => {
  const report =
    "## Result\n\n### Journeys\n\n1. Reloaded the page.\n\n### Not checked\n\n- Visible data change in the frame: the demo prototype never reads the world.\n";
  assert.match(stoppedText(copyWith("issue-7-x.md", report)) ?? "", /no Proof/);
  // No run file at all is no Proof either.
  assert.match(stoppedText(copyWith(null)) ?? "", /no Proof/);
  // Even a limited check needs its Proof.
  assert.match(
    stoppedText(
      copyWith(
        "issue-7-x.md",
        `${report}\n### Feature check limited\n\nNeeds sign-in.\n`,
      ),
    ) ?? "",
    /no Proof/,
  );
});

test("a Not checked list in a check's Result stops the card, unless it holds nothing or the check was limited", () => {
  const listed = `${ALL_PROVEN}\n### Not checked\n\n- Phone width.\n`;
  const text = stoppedText(copyWith("issue-7-x.md", listed)) ?? "";
  assert.match(text, /Phone width/);
  assert.equal(
    provenOrStop(
      copyWith(
        "issue-7-x.md",
        `${listed}\n### Feature check limited\n\nNeeds sign-in.\n`,
      ),
      7,
    ),
    null,
  );
  assert.equal(
    provenOrStop(
      copyWith("issue-7-x.md", `${ALL_PROVEN}\n### Not checked\n\nNone.\n`),
      7,
    ),
    null,
  );
  assert.equal(provenOrStop(copyWith("issue-7-x.md", ALL_PROVEN), 7), null);
});

test("without a Proof, what the Result lists under Not checked is read like Not proven in Review", () => {
  const copy = copyWith(
    "issue-7-x.md",
    "## Result\n\n### Not checked\n\n- Phone width.\n",
  );
  assert.deepEqual(notProvenFor(copy, 7, ""), ["Phone width."]);
  // With a Proof that proves everything, nothing is left not proven.
  assert.deepEqual(
    notProvenFor(
      copyWith("issue-7-x.md", `${ALL_PROVEN}\n### Not checked\n\n- Phone.\n`),
      7,
      "### Not proven\n\n- A doubt.",
    ),
    [],
  );
  // The builder's own description has no such heading.
  assert.deepEqual(
    notProvenFor(copyWith(null), 7, "### Not checked\n\n- Phone width."),
    [],
  );
});
