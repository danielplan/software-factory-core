import assert from "node:assert/strict";
import { test } from "node:test";

import { reportFactoryProblem } from "../src/extensions/factory/builder/problem-signal.ts";
import type { NewSignal } from "../src/plugs/signals.ts";

const card = { number: 7, title: "Export orders" };
const reported = (text: string, note: "setup-failed" | "failed") => {
  const signals: NewSignal[] = [];
  reportFactoryProblem(
    () => ({ report: (more) => signals.push(...more) }),
    card,
    { text, note },
    new Date(),
  );
  return signals.map((one) => one.text);
};

test("every factory problem is reported, also one that came without a finish", () => {
  assert.deepEqual(
    reported("Installing the packages failed:\n\nno space", "setup-failed"),
    ["Export orders: Installing the packages failed: no space"],
  );
  assert.deepEqual(reported("It could not finish.", "failed"), []);
});
