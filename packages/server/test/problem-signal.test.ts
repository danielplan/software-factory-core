import assert from "node:assert/strict";
import { test } from "node:test";

import { finishAnswer } from "../src/extensions/factory/builder/finish.ts";
import { readFinish } from "../src/extensions/factory/builder/finish-mark.ts";
import { reportFactoryProblem } from "../src/extensions/factory/builder/problem-signal.ts";
import type { ReportInput } from "../src/feedback/report.ts";
import type { NewSignal } from "../src/plugs/signals.ts";

const card = { number: 7, title: "Export orders" };

async function reported(
  text: string,
  note: "setup-failed" | "failed",
  toKobble?: (input: ReportInput) => Promise<string | null>,
) {
  const signals: NewSignal[] = [];
  const said = await reportFactoryProblem(
    {
      signals: () => ({ report: (more) => signals.push(...more) }),
      ...(toKobble ? { toKobble } : {}),
    },
    card,
    { text, note },
    new Date(),
  );
  return { signals: signals.map((one) => one.text), said };
}

test("every problem of the project's is a signal, also one that came without a finish", async () => {
  const install = await reported(
    "Installing the packages failed:\n\nno space",
    "setup-failed",
  );
  assert.deepEqual(install.signals, [
    "Export orders: Installing the packages failed: no space",
  ]);
  const gaveUp = await reported("It could not finish.", "failed");
  assert.deepEqual(gaveUp.signals, []);
});

const kobbles = finishAnswer({
  result: "factory_problem",
  failed: "The finish tool refused a whole answer.",
  tried: "Twice.",
  instead: "Ended.",
  kobble: {
    title: "The finish tool refuses a whole answer",
    what: "It refused.",
    expected: "It takes it.",
  },
}).text;

test("Kobble's own problem goes to its board in general words, never to Signals, and the stop keeps where", async () => {
  const posts: ReportInput[] = [];
  const { signals, said } = await reported(kobbles, "setup-failed", (input) => {
    posts.push(input);
    return Promise.resolve("https://board/12");
  });
  assert.deepEqual(posts, [
    {
      kind: "bug",
      title: "The finish tool refuses a whole answer",
      what: "It refused.",
      expected: "It takes it.",
    },
  ]);
  assert.deepEqual(signals, []);
  assert.deepEqual(readFinish(said), {
    ...readFinish(kobbles),
    sent: "https://board/12",
  });
});

test("a problem that was not sent (switched off, or the board unreachable) says nothing of it", async () => {
  for (const toKobble of [
    () => Promise.resolve(null),
    () => Promise.reject(new Error("offline")),
    undefined,
  ]) {
    const { said } = await reported(kobbles, "setup-failed", toKobble);
    assert.equal(said, kobbles);
  }
});
