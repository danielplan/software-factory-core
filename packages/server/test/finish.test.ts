import assert from "node:assert/strict";
import { test } from "node:test";

import { Refused } from "../src/refused.ts";
import {
  checkFinish,
  finishAnswer,
  type FinishInput,
} from "../src/extensions/factory/builder/finish.ts";
import { readFinish } from "../src/extensions/factory/builder/finish-mark.ts";
import {
  ownerAsk,
  stripMarker,
} from "../src/extensions/factory/builder/protocol.ts";

const COPY = "/copy";
const endBuild = (input: FinishInput) =>
  checkFinish(input, { ending: "build", copy: COPY });

const question = {
  result: "needs_you",
  question: "Include archived notes in the export?",
  why: "The card does not say, and both are plausible.",
  answers: [
    { answer: "Include them", means: "The export has every note." },
    { answer: "Only active notes", means: "Archived notes stay out." },
  ],
  suggested: "B",
  finished: "Button, format, tests.",
};

test("a finish is refused until every field its result needs is there, and says which", () => {
  assert.throws(
    () => endBuild({ result: "gave_up", done: "Some." }),
    (error) => {
      assert.ok(error instanceof Refused);
      assert.match(error.message, /`missing`/);
      assert.match(error.message, /`why`/);
      assert.doesNotMatch(error.message, /`done`/);
      return true;
    },
  );
  assert.throws(() => endBuild({ result: "nope" }), /must be one of/);
  assert.throws(
    () => endBuild({ ...question, answers: question.answers.slice(0, 1) }),
    /`answers`/,
  );
  assert.throws(() => endBuild({ ...question, suggested: "D" }), /`suggested`/);
  assert.throws(
    () =>
      endBuild({
        ...question,
        answers: [
          { answer: "Yes", means: "Same." },
          { answer: "No", means: "same." },
        ],
      }),
    /different things/,
  );
});

test("each result becomes the status the build line knows, with the finish kept in its words", () => {
  const needs = finishAnswer(endBuild(question));
  assert.equal(needs.status, "blocked");
  assert.equal(ownerAsk(needs.text)?.suggested, "B");
  assert.equal(readFinish(needs.text)?.result, "needs_you");
  // The finish and the ask are hidden from the words people read.
  assert.doesNotMatch(stripMarker(needs.text), /software-factory/);

  const problem = finishAnswer(
    endBuild({
      result: "factory_problem",
      failed: "The app would not open.",
      tried: "Twice, with the supported fix.",
      instead: "Read the code (unchecked).",
    }),
  );
  assert.equal(problem.status, "setup");
  assert.equal(readFinish(problem.text)?.result, "factory_problem");

  assert.equal(
    finishAnswer(
      endBuild({ result: "gave_up", done: "a", missing: "b", why: "c" }),
    ).status,
    "failed",
  );
  assert.equal(
    finishAnswer(endBuild({ result: "continue", done: "a", next: "b" })).status,
    "continue",
  );
  assert.equal(
    finishAnswer(
      endBuild({ result: "done", description: "All.", already_done: true }),
    ).status,
    "already-done",
  );
});

test("Kobble's own factory problem carries its public words, both or none", () => {
  const whole = {
    result: "factory_problem",
    failed: "The tool refused.",
    tried: "Twice.",
    instead: "Ended.",
  };
  assert.throws(
    () => endBuild({ ...whole, kobble_title: "The tool refuses" }),
    /`kobble_what`/,
  );
  const made = finishAnswer(
    endBuild({
      ...whole,
      kobble_title: "The tool refuses",
      kobble_what: "It refused a whole call.",
    }),
  );
  const read = readFinish(made.text);
  assert.deepEqual(read?.result === "factory_problem" && read.kobble, {
    title: "The tool refuses",
    what: "It refused a whole call.",
    expected: "",
  });
});

test("a finish whose words hold --> cannot close its comment early", () => {
  const made = finishAnswer(
    endBuild({ result: "gave_up", done: "a --> b", missing: "c", why: "d" }),
  );
  const read = readFinish(made.text);
  assert.equal(read?.result === "gave_up" && read.done, "a --> b");
});

test("each ending offers its own results", () => {
  const back = { result: "back", changes: "The list is empty." };
  assert.throws(() => endBuild(back), /must be one of done, continue/);
  assert.deepEqual(
    finishAnswer(checkFinish(back, { ending: "step", copy: COPY })),
    { status: "back", text: "The list is empty." },
  );
  assert.throws(
    () => checkFinish({ result: "back" }, { ending: "check", copy: COPY }),
    /`changes`/,
  );
  const main = { ending: "main", copy: COPY } as const;
  assert.equal(
    finishAnswer(
      checkFinish({ result: "already_fixed", description: "#30 did." }, main),
    ).status,
    "already-fixed",
  );
  assert.throws(() => checkFinish(question, main), /done, already_fixed/);
});

test("what the builder did not prove is kept, and listed in the pull request's description", () => {
  const made = finishAnswer(
    endBuild({
      result: "done",
      description: "Added a greeting.",
      not_proven: ["The page on a phone, not opened.", " "],
    }),
  );
  assert.deepEqual(made.notProven, ["The page on a phone, not opened."]);
  assert.equal(
    made.text,
    "Added a greeting.\n\n### Not proven\n\n- The page on a phone, not opened.",
  );
});

test("a picture is refused when it is not in the copy, is captioned with its file name, or is a before with nothing it belongs to", () => {
  const done = { result: "done", description: "Built." };
  const picture = { path: "a.png", caption: "a.png", kind: "before" as const };
  assert.throws(
    () => endBuild({ ...done, pictures: [picture] }),
    (error) => {
      assert.ok(error instanceof Refused);
      assert.match(error.message, /`a\.png` is not in your copy/);
      assert.match(error.message, /not the file's name/);
      assert.match(error.message, /`group`/);
      return true;
    },
  );
});
