import assert from "node:assert/strict";
import { test } from "node:test";

import { describeEvent, TOOL_FAILED } from "../src/agents/activity.ts";

const workspace = "/work/build";

function answer(
  content: string | { type: string; text: string }[],
  isError: boolean,
) {
  return {
    type: "user",
    message: {
      content: [{ type: "tool_result", is_error: isError, content }],
    },
  };
}

test("a tool that answered with an error is a line of its own, with why", () => {
  assert.deepEqual(
    describeEvent(
      answer([{ type: "text", text: "board.json does not fit:\n bad" }], true),
      workspace,
    ),
    [`${TOOL_FAILED}board.json does not fit: bad`],
  );
  assert.deepEqual(
    describeEvent(answer("Too long, so said short", true), workspace),
    [`${TOOL_FAILED}Too long, so said short`],
  );
  assert.deepEqual(describeEvent(answer("Fine", false), workspace), []);
});
