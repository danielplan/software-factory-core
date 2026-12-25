import assert from "node:assert/strict";
import { test } from "node:test";

import { prepareCopyTools } from "../src/extensions/factory/builder/copy-tools.ts";
import { outcomeOf } from "../src/extensions/factory/builder/walk.ts";

test("the factory provisions the assigned copy and probes before dispatch", async () => {
  const registry = [{ path: "/project", name: "project" }];
  const commands: string[] = [];
  let probes = 0;
  const output = await prepareCopyTools(
    "/project",
    "/lane-a",
    () => {},
    async (cwd, command) => {
      assert.equal(cwd, "/lane-a");
      commands.push(command);
      if (command === "gortex repos --json")
        return { ok: true, output: JSON.stringify(registry) };
      if (command === "gortex track . --as-worktree") {
        registry.push({ path: "/lane-a", name: "lane-a@card" });
        return { ok: true, output: "" };
      }
      assert.match(command, /--index \./);
      return { ok: ++probes === 2, output: "" };
    },
  );
  assert.equal(output.ok, true);
  assert.match(output.guide, /repo: "lane-a@card"/);
  assert.equal(commands.length, 5);
});

test("persistent setup failures do not produce an owner question", async () => {
  const output = await prepareCopyTools(
    "/project",
    "/lane-a",
    () => {},
    async () => ({
      ok: false,
      output: "cannot connect",
    }),
    true,
  );
  assert.equal(output.ok, false);
  assert.deepEqual(
    outcomeOf({ status: "blocked", text: "Can you set up the tool?" }),
    {
      kind: "stop",
      note: "setup-failed",
      text: "Can you set up the tool?",
      // Something went wrong, not a question: tried again first.
      again: true,
    },
  );
});

test("a real choice and an authority request still go to the owner", () => {
  const question = {
    question: "Which behavior should people get?",
    where: "The retention plan is incomplete.",
  };
  const ask = (fields: object) =>
    "<!-- software-factory:ask\n" +
    JSON.stringify({ ...question, ...fields }) +
    "\n-->";
  const options = ask({
    answers: [
      { answer: "Expire", means: "Records expire after 30 days." },
      { answer: "Keep", means: "People retain records indefinitely." },
    ],
  });
  const authority = ask({ needs: "authority" });
  for (const text of [options, authority]) {
    const outcome = outcomeOf({ status: "blocked", text });
    assert.equal(outcome.kind === "stop" && outcome.note, "blocked");
  }
});
